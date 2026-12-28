import { randomUUID } from 'node:crypto'
import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common'
import { safetyReason } from '../../shared/family.js'
import { newDocument } from '../../shared/document.js'
import type { StaffUser } from '../auth/domain/staff-user.js'
import type { Project, Published } from '../../shared/project.js'
import { createProject, editProject, metadata, requireRole, transition } from './domain/workflow.js'
import { parseCreate, parseUpdate, parseReview } from './dto/project.dto.js'
import { parseReport } from './dto/report.dto.js'
import { StaffRepository, type StaffState } from './infrastructure/persistence/staff.repository.js'

function findProject(state: StaffState, id: string, publicOnly = false) {
  const project = state.projects.find((p) => p.id === id)
  if (!project || (publicOnly && project.status !== 'published')) {
    throw new NotFoundException('Không tìm thấy kịch bản.')
  }
  return project
}

function canView(user: StaffUser, project: Project) {
  return user.role !== 'reviewer' || project.status !== 'draft'
}

@Injectable()
export class StaffService {
  constructor(@Inject(StaffRepository) private readonly repository: StaffRepository) {}

  async dashboard(user: StaffUser) {
    const { projects, reports } = await this.repository.read()
    return {
      user,
      projects: projects
        .filter((p) => canView(user, p))
        .map(metadata)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      reports: user.role === 'admin' ? reports : user.role === 'reviewer' ? reports.filter(r => r.reason === safetyReason) : [],
    }
  }

  async project(user: StaffUser, id: string) {
    const project = findProject(await this.repository.read(), id)
    if (!canView(user, project)) {
      throw new ForbiddenException('Kiểm duyệt viên chỉ xem được kịch bản đã gửi duyệt.')
    }
    return project
  }

  async published(): Promise<Published[]> {
    const state = await this.repository.read()
    return state.projects
      .filter(p => p.status === 'published')
      .map(p => ({ ...metadata(p), note: '', cover: p.doc.scenes[0]?.bg ?? 0 }))
  }

  async publicProject(id: string) {
    return findProject(await this.repository.read(), id, true)
  }

  async publishedDocument(id: string) {
    return (await this.publicProject(id)).doc
  }

  create(user: StaffUser, input: unknown) {
    requireRole(user, 'editor')
    const { title, summary, topic, template } = parseCreate(input)
    const doc = template ? { ...structuredClone(template), title } : newDocument(title)
    return this.repository.update((state) => {
      const project = createProject(randomUUID(), doc, summary, user.name, { topic })
      state.projects.unshift(project)
      return project
    })
  }

  edit(user: StaffUser, id: string, input: unknown) {
    return this.repository.update((state) => editProject(findProject(state, id), user, parseUpdate(input)))
  }

  transition(user: StaffUser, id: string, action: string, input: unknown) {
    return this.repository.update((state) =>
      transition(findProject(state, id), user, action, parseReview(input)),
    )
  }

  report(input: unknown) {
    const { reason, story } = parseReport(input)
    return this.repository.update((state) => {
      state.reports.unshift({
        id: randomUUID(),
        reason, story,
        createdAt: new Date().toISOString(),
        resolved: false,
      })
      return { ok: true }
    })
  }

  resolve(user: StaffUser, id: string) {
    requireRole(user, 'admin')
    return this.repository.update((state) => {
      const report = state.reports.find((r) => r.id === id)
      if (!report) throw new NotFoundException('Không tìm thấy báo cáo.')
      report.resolved = true
      return { ok: true }
    })
  }
}
