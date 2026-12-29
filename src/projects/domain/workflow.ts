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
import type { Project, Stage } from '../../../shared/project.js'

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
  const chapterCount = project.doc.chapters?.length
  const roleNames = chapterCount ? Object.values(bookNames(project.doc.casting)) : undefined
  return { id, title, summary, education: project.education, topic: project.topic ?? defaultTopic, status,
    revision, updatedAt, note, sceneCount, chapterCount, roleNames }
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
  return record(project, user.identity && !['bientap','kiemduyet','quantri'].includes(user.identity) ? user.identity : user.name, 'Cập nhật kịch bản')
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
  if (action === 'approve' && (input.checks?.length !== 6 || !input.checks.every(Boolean))) {
    throw new UnprocessableEntityException('Chỉ phê duyệt khi cả sáu tiêu chí đều đạt.')
  }
  if ((action === 'changes' || action === 'reject') && !input.note) {
    throw new UnprocessableEntityException('Hãy ghi rõ nội dung cần chỉnh sửa.')
  }
  if (action === 'submit') {
    if (!project.doc.scenes.some(s => s.type === 'choice') || !project.doc.scenes.some(s => s.type === 'effect')) {
      throw new UnprocessableEntityException('Cần ít nhất một điểm lựa chọn và một cảnh hệ quả.')
    }
    const [issue] = validate(project.doc)
    if (issue) throw new UnprocessableEntityException('Chưa thể gửi duyệt. ' + issue.msg)
  }
  if (action === 'publish' && project.history[0]?.action !== 'Phê duyệt') {
    throw new ConflictException('Sau thu hồi, hãy mở lại bản nháp và gửi thẩm định trước khi xuất bản.')
  }
  project.note = input.note
  project.status = rule.to
  return record(project, user.identity && !['bientap','kiemduyet','quantri'].includes(user.identity) ? user.identity : user.name, rule.label, project.note, at)
}
