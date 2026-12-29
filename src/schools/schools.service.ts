import { randomBytes, randomUUID } from 'node:crypto'
import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common'
import { InjectDataSource } from '@nestjs/typeorm'
import type { DataSource, EntityManager } from 'typeorm'
import type { SchoolView } from '../../shared/services.js'
import { SettingsService } from '../settings/settings.service.js'
import { invalid } from '../users/domain/credentials.js'
import { fields } from '../utils/dto/fields.js'
import { AuditEventRepository } from '../audit-logs/infrastructure/persistence/relational/repositories/audit-event.repository.js'
import { OrganizationEntity } from './infrastructure/persistence/relational/entities/organization.entity.js'
import { ClassroomEntity } from './infrastructure/persistence/relational/entities/classroom.entity.js'
import { AssignmentEntity } from './infrastructure/persistence/relational/entities/assignment.entity.js'

function nameOf(input: unknown) {
  fields(input,['name'])
  if (typeof input.name !== 'string' || !input.name.trim() || input.name.length>80) return invalid()
  return input.name.trim()
}

@Injectable()
export class SchoolsService {
  constructor(@InjectDataSource() private readonly db: DataSource, @Inject(SettingsService) private readonly settings: SettingsService) {}

  async view(): Promise<SchoolView> {
    const schools = await this.db.query('SELECT id,name,status,expires_at FROM organizations ORDER BY created_at DESC')
    const stories = await this.db.query("SELECT id,title FROM sami_api.published")
    const classes = await this.db.query(`SELECT c.id,c.name,c.code,c.organization_id,
      count(DISTINCT e.id)::int AS members, CASE WHEN count(DISTINCT e.id)>=5 THEN count(DISTINCT l.owner_id)::int END AS completed,
      coalesce(jsonb_agg(DISTINCT jsonb_build_object('title',p.metadata->>'title','id',p.id,'guide',a.guide))
      FILTER (WHERE p.id IS NOT NULL),'[]') AS lessons
      FROM classrooms c LEFT JOIN enrollments e ON e.class_id=c.id
      LEFT JOIN assignments a ON a.class_id=c.id LEFT JOIN projects p ON p.id=a.project_id AND p.id IN (SELECT id FROM sami_api.published)
      LEFT JOIN learning_attempts l ON l.owner_id=e.owner_id AND l.project_id=p.id AND l.completed
        AND l.updated_at>=greatest(a.created_at,e.created_at)
      GROUP BY c.id ORDER BY c.created_at DESC`)
    return { schools, stories, classes }
  }

  private async change(actor: string, action: string, id: string, task: (tx: EntityManager) => Promise<unknown>) {
    await this.db.transaction(async tx => {
      await this.settings.require('schools',tx)
      await task(tx)
      await AuditEventRepository.record(tx, actor, action, id)
    })
    return this.view()
  }

  register(actor: string, input: unknown) {
    const id = randomUUID()
    const name = nameOf(input)
    return this.change(actor,'school-register',id,tx => tx.insert(OrganizationEntity, {
      id,name,status:'pending',expires_at:new Date(),creator:actor,
    }))
  }

  license(actor: string, id: string, input: unknown) {
    fields(input,['status','days'])
    const { status,days } = input
    if ((status !== 'active' && status !== 'paused') || typeof days !== 'number' || !Number.isInteger(days) || days < 1 || days > 730) return invalid()
    return this.change(actor,'school-'+status,id,async tx => {
      const updated = await tx.update(OrganizationEntity,id,status === 'paused' ? {status} :
        {status,expires_at:new Date(Date.now()+days*86400000)})
      if (!updated.affected) throw new NotFoundException()
    })
  }

  createClass(actor: string, school: string, input: unknown) {
    const id = randomUUID()
    const name = nameOf(input)
    return this.change(actor,'class-create',id,async tx => {
      const [row] = await tx.query("SELECT id FROM organizations WHERE id=$1 AND status='active' AND expires_at>now() FOR SHARE",[school])
      if (!row) throw new ConflictException('Cần giấy phép còn hiệu lực.')
      await tx.insert(ClassroomEntity, {id, name, organization_id:school, code:randomBytes(6).toString('hex').toUpperCase()})
    })
  }

  assign(actor: string, id: string, body: unknown) {
    fields(body,['project','guide','remove'])
    const { project,guide,remove } = body
    if (typeof project !== 'string' || typeof guide !== 'boolean' || typeof remove !== 'boolean') return invalid()
    return this.change(actor,remove?'class-unassign':'class-assign',id,async tx => {
      const [row] = await tx.query(`SELECT p.id FROM classrooms c JOIN organizations o ON c.organization_id=o.id
        CROSS JOIN projects p WHERE c.id=$1 AND o.status='active' AND o.expires_at>now() AND p.id=$2
        AND p.id IN (SELECT id FROM sami_api.published) FOR SHARE`, [id,project])
      if (!row) throw new ConflictException('Lớp hoặc truyện chưa sẵn sàng.')
      if (remove) return tx.delete(AssignmentEntity,{ class_id:id, project_id:project })
      await tx.query(`INSERT INTO assignments(id,class_id,project_id,guide) VALUES ($1,$2,$3,$4)
        ON CONFLICT(class_id,project_id) DO UPDATE SET guide=excluded.guide`,[randomUUID(),id,project,guide])
    })
  }
}
