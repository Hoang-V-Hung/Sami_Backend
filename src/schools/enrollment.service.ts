import { randomUUID } from 'node:crypto'
import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common'
import { InjectDataSource } from '@nestjs/typeorm'
import type { DataSource } from 'typeorm'
import type { ClassWork } from '../../shared/services.js'
import { ReaderAccess } from '../users/reader-access.service.js'
import { SettingsService } from '../settings/settings.service.js'
import { fields } from '../utils/dto/fields.js'
import { invalid } from '../users/domain/credentials.js'
import { AuditEventRepository } from '../audit-logs/infrastructure/persistence/relational/repositories/audit-event.repository.js'
import { EnrollmentEntity } from './infrastructure/persistence/relational/entities/enrollment.entity.js'

@Injectable()
export class EnrollmentService {
  constructor(@InjectDataSource() private readonly db: DataSource, @Inject(ReaderAccess) private readonly readers: ReaderAccess,
    @Inject(SettingsService) private readonly settings: SettingsService) {}

  async list(header: string): Promise<ClassWork[]> {
    const {user} = await this.readers.current(this.db.manager,header)
    const teaching = (await this.settings.read()).schools
    const rows = await this.db.query(`SELECT e.id,c.name,o.name AS school,e.owner_id,
      coalesce(jsonb_agg(jsonb_build_object('title',p.metadata->>'title','id',p.id,'guide',a.guide,
        'age',coalesce((p.metadata->'education'->>'minimumAge')::int,10))) FILTER(WHERE p.id IS NOT NULL),'[]') AS lessons
      FROM enrollments e JOIN classrooms c ON c.id=e.class_id JOIN organizations o ON o.id=c.organization_id
      JOIN reader_accounts r ON r.id=e.owner_id
      LEFT JOIN assignments a ON a.class_id=c.id AND o.expires_at>now() AND o.status='active' AND $2::boolean
      LEFT JOIN projects p ON p.id=a.project_id AND p.id IN (SELECT id FROM sami_api.published)
      WHERE (r.parent_id=$1 OR r.id=$1) AND r.deletion_requested_at IS NULL AND NOT r.disabled
      GROUP BY e.id,c.name,o.name`,[user.id,teaching])
    for (const row of rows) {
      const age = user.role === 'child' ? user.age : (await this.readers.linked(this.db.manager,user.id,row.owner_id)).age
      row.lessons = row.lessons.filter((l: {age:number}) => l.age <= age)
    }
    return rows
  }

  async join(header: string, input: unknown) {
    fields(input,['child','code','agree'])
    const { child,code,agree } = input
    if (typeof child !== 'string' || !/^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(child) ||
      typeof code !== 'string' || !/^[A-F0-9]{12}$/.test(code) || agree !== true) return invalid()
    await this.db.transaction(async tx => {
      const parent = await this.readers.lockParent(tx, header)
      await this.settings.require('schools',tx)
      await this.readers.linked(tx,parent,child)
      const [row] = await tx.query(`SELECT c.id FROM classrooms c JOIN organizations o ON o.id=c.organization_id
        WHERE c.code=$1 AND o.status='active' AND o.expires_at>now() FOR SHARE`,[code])
      if (!row) throw new NotFoundException('Mã lớp không đúng hoặc đã hết hạn.')
      const result = await tx.query(`INSERT INTO enrollments (id,class_id,owner_id) VALUES ($1,$2,$3)
        ON CONFLICT DO NOTHING RETURNING id`,[randomUUID(),row.id,child])
      if (!result.length) throw new ConflictException('Hồ sơ đã tham gia lớp.')
      await AuditEventRepository.record(tx,parent,'class-consent',child)
    })
    return this.list(header)
  }

  async leave(header: string, id: string) {
    await this.db.transaction(async tx => {
      const {user} = await this.readers.current(tx,header)
      const row = await tx.findOneBy(EnrollmentEntity,{id})
      if (!row) throw new NotFoundException()
      if (user.role === 'parent') await this.readers.linked(tx,user.id,row.owner_id)
      else if (row.owner_id !== user.id) throw new ForbiddenException()
      await tx.delete(EnrollmentEntity,id)
      await AuditEventRepository.record(tx,user.id,'class-leave',row.owner_id)
    })
    return this.list(header)
  }
}
