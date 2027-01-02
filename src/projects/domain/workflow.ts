import { criteria, readyToPublish, scopes, scopeName } from '../../../shared/review.js'
import { backdrop } from '../../../shared/artwork.js'
import { bookNames, type StudioDoc } from '../../../shared/model.js'
import { defaultTopic, type Topic } from '../../../shared/topics.js'
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'
import { validate } from '../../../shared/branches.js'
import type { StaffUser } from '../../auth/domain/staff-user.js'
import type { ReviewDto, UpdateProjectDto } from '../dto/project.dto.js'
import type { Project, ProjectRow, Stage } from '../../../shared/project.js'

type Rule = { role: StaffUser['role']; from: Stage[]; to: Stage; label: string }

const editable: Stage[] = ['draft', 'changes']
const transitions = new Map<string, Rule>([
  ['submit', { role: 'editor', from: editable, to: 'review', label: 'Gửi duyệt' }],
  ['approve', { role: 'reviewer', from: ['review'], to: 'approved', label: 'Phê duyệt' }],
  ['reject', { role: 'reviewer', from: ['review'], to: 'draft', label: 'Từ chối phiên bản' }],
  ['changes', { role: 'reviewer', from: ['review'], to: 'changes', label: 'Yêu cầu chỉnh sửa' }],
  ['publish', { role: 'admin', from: ['approved'], to: 'published', label: 'Xuất bản' }],
  ['unpublish', { role: 'admin', from: ['published'], to: 'approved', label: 'Gỡ xuất bản' }],
  ['revise', { role: 'admin', from: ['approved'], to: 'draft', label: 'Chuyển về bản nháp' }],
])

export function requireRole(user: StaffUser, role: StaffUser['role']) {
  if (user.role !== 'admin' && user.role !== role) {
    throw new ForbiddenException('Vai trò này không có quyền thực hiện thao tác.')
  }
}

function actorName(user: StaffUser) {
  return user.identity && !['bientap','kiemduyet','quantri'].includes(user.identity) ? user.identity : user.name
}

function record(project: Project, actor: string, action: string, note = '', at = new Date().toISOString()) {
  project.history.unshift({ at, actor, action, note })
  project.revision++
  project.updatedAt = at
  return project
}

export function createProject(
  id: string,
  doc: StudioDoc,
  summary: string,
  actor: string,
  { at, topic = defaultTopic }: { at?: string; topic?: Topic } = {},
) {
  const title = doc.title
  const project: Project = {
    id,
    title,
    updatedAt: '',
    summary,
    topic,
    status: 'draft',
    revision: 0,
    note: '',
    sceneCount: doc.scenes.length,
    doc: { ...doc, title },
    history: [],
  }
  return record(project, actor, 'Tạo kịch bản', '', at)
}

export function metadata(project: Project) {
  const { id, title, summary, status, revision, updatedAt, note, sceneCount } = project
  const coverImage = backdrop(project.doc.art, project.doc.scenes[0].bg)?.preview
  const chapterCount = project.doc.chapters?.length
  const roleNames = chapterCount ? Object.values(bookNames(project.doc.casting)) : undefined
  return { id, title, summary, education: project.education, topic: project.topic ?? defaultTopic, status,
    revision, updatedAt, note, sceneCount, chapterCount, roleNames,
    reviewed: scopes.filter(scope => !!project.assessment?.[scope]), ...(project.doc.art && { customArt: true }), ...(coverImage && { coverImage }) }
}

export function publicCard({ reviewed: _reviewed, ...card }: ProjectRow) {
  return { ...card, note: '' }
}

function checkRevision(project: Project, revision: number) {
  if (revision !== project.revision) {
    throw new ConflictException('Kịch bản đã thay đổi. Hãy tải lại bản mới nhất trước khi tiếp tục.')
  }
}

export function editProject(project: Project, user: StaffUser, input: UpdateProjectDto) {
  requireRole(user, 'editor')
  checkRevision(project, input.revision)
  if (!editable.includes(project.status)) {
    throw new ConflictException('Chỉ có thể sửa bản nháp hoặc kịch bản được yêu cầu chỉnh sửa.')
  }
  const { doc = project.doc, summary = project.summary, title = doc.title } = input
  project.title = title
  project.summary = summary
  project.topic = input.topic ?? project.topic ?? defaultTopic
  if (input.education) project.education = input.education
  project.doc = { ...doc, title }
  project.sceneCount = doc.scenes.length
  return record(project, actorName(user), 'Cập nhật kịch bản')
}

export function transition(project: Project, user: StaffUser, action: string, input: ReviewDto, at?: string) {
  const rule = transitions.get(action)
  if (!rule) throw new NotFoundException('Không tìm thấy thao tác.')
  if (rule.role === 'reviewer' && user.role !== 'reviewer') {
    throw new ForbiddenException('Chỉ kiểm duyệt viên được thẩm định phiên bản này.')
  }
  requireRole(user, rule.role)
  checkRevision(project, input.revision)
  if (!rule.from.includes(project.status)) {
    throw new ConflictException('Trạng thái hiện tại của kịch bản không cho phép thao tác này.')
  }
  const actor = actorName(user)
  const { scope, checks, note } = input
  const time = at ?? new Date().toISOString()
  let label = rule.label
  let status = rule.to
  if (action === 'approve') {
    if (!scope || !note.trim() || checks?.length !== criteria[scope].length || !checks.every(value => value === true)) {
      throw new UnprocessableEntityException('Chọn phạm vi, kiểm tra đủ các tiêu chí và ghi rõ lý do.')
    }
    // An existing in-review snapshot may predate the two-scope workflow.
    const assessment = project.assessment ?? { revision: project.revision }
    const count = scopes.filter(key => assessment[key]).length
    if (assessment[scope] || project.revision !== assessment.revision + count) {
      throw new ConflictException('Phiếu đã được ghi nhận hoặc bản gửi đã thay đổi.')
    }
    project.assessment = { ...assessment, [scope]: { actor, at: time, note } }
    status = count + 1 === scopes.length ? 'approved' : 'review'
    label = 'Thông qua ' + scopeName[scope].toLowerCase() + ' · v' + assessment.revision
  } else if (action === 'submit') {
    const [issue] = validate(project.doc)
    if (issue) throw new UnprocessableEntityException('Chưa thể gửi duyệt. ' + issue.msg)
    project.assessment = { revision: project.revision + 1 }
  } else if (action === 'publish') {
    if (!readyToPublish(project)) {
      throw new ConflictException('Cần đủ phiếu tâm lý và pháp lý của cùng phiên bản trước khi xuất bản.')
    }
  } else {
    if ((action === 'changes' || action === 'reject') && !note) {
      throw new UnprocessableEntityException('Hãy ghi rõ nội dung cần chỉnh sửa.')
    }
    if (scope && rule.role === 'reviewer') label += ' · ' + scopeName[scope]
    delete project.assessment
  }
  project.note = note
  project.status = status
  return record(project, actor, label, note, time)
}
