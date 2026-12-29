import type { EntityManager } from 'typeorm'
import { PublicationAccess } from './publication-access.service.js'
import { randomUUID } from 'node:crypto'
import { ConflictException, ForbiddenException, Inject, Injectable } from '@nestjs/common'
import { newDocument } from '../../shared/document.js'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { createProject, editProject, requireRole, transition } from './domain/workflow.js'
import { parseCreate, parseUpdate, parseReview } from './dto/project.dto.js'
import { ProjectRepository } from './infrastructure/persistence/project.repository.js'

@Injectable()
export class ProjectsService {
  constructor(@Inject(PublicationAccess) private readonly access: PublicationAccess,
    @Inject(ProjectRepository) private readonly repository: ProjectRepository) {}

  list(user: StaffUser) {
    return this.repository.list(user.role === 'reviewer')
  }

  async project(user: StaffUser, id: string) {
    const project = await this.repository.find(id, false)
    if (user.role === 'reviewer' && project.status === 'draft') {
      throw new ForbiddenException('Kiểm duyệt viên chỉ xem được kịch bản đã gửi duyệt.')
    }
    return project
  }

  published() {
    return this.repository.published()
  }

  async publicProject(id: string, header?: string, tx?: EntityManager) {
    const project = await this.repository.find(id, true, tx)
    await this.access.check(project,header,tx)
    return project
  }

  async publishedDocument(id: string, header?: string) {
    return (await this.publicProject(id, header)).doc
  }

  create(user: StaffUser, input: unknown) {
    requireRole(user, 'editor')
    const { title, summary, topic, template } = parseCreate(input)
    const doc = template ? { ...structuredClone(template), title } : newDocument(title)
    return this.repository.create(createProject(randomUUID(), doc, summary, user.name, { topic }))
  }

  async duplicate(user: StaffUser, id: string, revision: number) {
    requireRole(user,'editor')
    const source = await this.repository.snapshot(id,revision)
    const doc = { ...source.doc, title:'Bản sao · ' + source.title.slice(0,76) }
    const copy = createProject(randomUUID(),doc,source.summary,user.identity ?? user.name,{ topic:source.topic })
    copy.education = source.education
    copy.history[0].note = 'Từ ' + source.title + ' · v' + source.revision
    return this.repository.create(copy)
  }

  edit(user: StaffUser, id: string, input: unknown) {
    return this.repository.update(id, project => editProject(project, user, parseUpdate(input)))
  }

  transition(user: StaffUser, id: string, action: string, input: unknown) {
    return this.repository.update(id, project => transition(project, user, action, parseReview(input)))
  }

  archive(user: StaffUser, id: string, revision: number) {
    requireRole(user, 'editor')
    return this.repository.archive(id, user.identity ?? user.name, project => {
      if (project.status !== 'draft' || project.revision !== revision) {
        throw new ConflictException('Chỉ xóa bản nháp đúng phiên bản. Hãy tải lại danh sách.')
      }
    })
  }
}
