import { Inject, Injectable, NotFoundException } from '@nestjs/common'
import type { Project } from '../../../../../shared/project.js'
import { StaffRepository, type StaffState } from '../../../../staff/infrastructure/persistence/staff.repository.js'
import { metadata, publicCard } from '../../../domain/workflow.js'
import { ProjectRepository } from '../project.repository.js'

function requireProject(state: StaffState, id: string, publishedOnly = false) {
  const item = state.projects.find(p => p.id === id && (!publishedOnly || p.status === 'published'))
  if (!item) throw new NotFoundException('Không tìm thấy kịch bản.')
  return item
}

@Injectable()
export class ProjectDocumentRepository extends ProjectRepository {
  constructor(@Inject(StaffRepository) private readonly store: StaffRepository) { super() }

  async snapshot(id: string, revision: number) {
    const p = requireProject(await this.store.read(), id)
    if (p.revision !== revision) throw new NotFoundException()
    return p
  }

  async list(reviewer: boolean) {
    return (await this.store.read()).projects.filter(p => !reviewer || p.status !== 'draft')
      .map(metadata).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }

  async published() {
    return (await this.store.read()).projects.filter(p => p.status === 'published')
      .map(p => publicCard({ ...metadata(p), cover: p.doc.scenes[0]?.bg ?? 0 }))
  }

  async find(id: string, publishedOnly: boolean) {
    return requireProject(await this.store.read(), id, publishedOnly)
  }

  create(project: Project) {
    return this.store.update(state => {
      state.projects.unshift(project)
      return project
    })
  }

  update(id: string, change: (project: Project) => Project) {
    return this.store.update(state => change(requireProject(state, id)))
  }

  archive(id: string, _actor: string, check: (project: Project) => void) {
    return this.store.update(state => {
      check(requireProject(state, id))
      state.projects = state.projects.filter(p => p.id !== id)
    })
  }
}
