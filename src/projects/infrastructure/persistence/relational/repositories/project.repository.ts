import { Injectable, UnprocessableEntityException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { type EntityManager, type Repository } from 'typeorm'
import type { Project } from '../../../../../../shared/project.js'
import { AuditEventRepository } from '../../../../../audit-logs/infrastructure/persistence/relational/repositories/audit-event.repository.js'
import { ProjectRepository } from '../../project.repository.js'
import { ProjectEntity } from '../entities/project.entity.js'
import { ProjectMapper } from '../mappers/project.mapper.js'
import { ProjectVersionRepository } from './project-version.repository.js'

export async function storeVersion(tx: EntityManager, project: Project) {
  const row = ProjectMapper.toPersistence(project)
  const [topic] = await tx.query('SELECT title FROM topics WHERE code=$1', [row.metadata.topic])
  if (!topic) throw new UnprocessableEntityException('Không tìm thấy chủ đề đã chọn.')
  project.topicTitle = topic.title
  if (project.revision === 1) await tx.insert(ProjectEntity, row)
  else await tx.update(ProjectEntity, { id: project.id }, row)
  await ProjectVersionRepository.append(tx, project)
  const latest = project.history[0]
  await AuditEventRepository.record(tx,latest.actor,latest.action,project.id+'@'+project.revision)
}

@Injectable()
export class ProjectRelationalRepository extends ProjectRepository {
  constructor(@InjectRepository(ProjectEntity) private readonly rows: Repository<ProjectEntity>) { super() }

  private catalog(scope: 'public' | 'reviewer' | 'staff') {
    const query = this.rows.createQueryBuilder('p').innerJoin('topics','t','t.code=p.topic')
      .select("p.metadata || jsonb_build_object('topicTitle',t.title)",'metadata')
      .orderBy('p.updated_at','DESC').addOrderBy('p.id','ASC')
    if (scope === 'public') query.where("p.status='published' AND t.visible")
    if (scope === 'reviewer') query.where("p.status <> 'draft'")
    return query.getRawMany<Pick<ProjectEntity,'metadata'>>()
  }

  async list(reviewer: boolean) {
    return (await this.catalog(reviewer ? 'reviewer' : 'staff')).map(row => row.metadata)
  }

  async published() {
    return (await this.catalog('public')).map(ProjectMapper.toPublic)
  }

  find(id: string, publishedOnly: boolean, tx = this.rows.manager) {
    return ProjectVersionRepository.current(tx, id, publishedOnly)
  }

  snapshot(id: string, revision: number) {
    return ProjectVersionRepository.snapshot(this.rows.manager,id,revision)
  }

  async create(project: Project) {
    await this.rows.manager.transaction(tx => storeVersion(tx, project))
    return project
  }

  private locked<T>(id: string, task: (tx: EntityManager, project: Project) => Promise<T>) {
    return this.rows.manager.transaction(async tx => {
      await tx.findOne(ProjectEntity, { select: {id:true}, where: {id}, lock: {mode:'pessimistic_write'} })
      return task(tx, await ProjectVersionRepository.current(tx, id))
    })
  }

  update(id: string, change: (project: Project) => Project) {
    return this.locked(id, async (tx, project) => {
      const next = change(project)
      await storeVersion(tx, next)
      return next
    })
  }

  archive(id: string, actor: string, check: (project: Project) => void) {
    return this.locked(id, async (tx, project) => {
      check(project)
      await tx.softDelete(ProjectEntity, id)
      await AuditEventRepository.record(tx, actor, 'archive', id)
    })
  }
}
