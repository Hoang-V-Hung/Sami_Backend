import { ConflictException, ForbiddenException } from '@nestjs/common'
import { safetyReason } from '../../../../../../shared/family.js'
import type { StaffUser } from '../../../../../auth/domain/staff-user.js'
import { AuditEventRepository } from '../../../../../audit-logs/infrastructure/persistence/relational/repositories/audit-event.repository.js'
import { Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import type { Repository } from 'typeorm'
import type { Report } from '../../../../../../shared/project.js'
import { ContentReportEntity } from '../entities/content-report.entity.js'

@Injectable()
export class ContentReportRepository {
  constructor(@InjectRepository(ContentReportEntity) private readonly rows: Repository<ContentReportEntity>) {}

  async list(reason?: string): Promise<Report[]> {
    const query = this.rows.createQueryBuilder('r').orderBy('r.created_at', 'DESC')
    if (reason) query.where("r.report->>'reason' = :reason", { reason })
    return (await query.getMany()).map(r => r.report)
  }

  async create(report: Report) {
    await this.rows.insert({ id: report.id, report, createdAt: new Date(report.createdAt) })
  }

  async triage(user: StaffUser, id:string, decision: NonNullable<Report['decision']>) {
    return this.rows.manager.transaction(async tx => {
      const row = await tx.findOne(ContentReportEntity,{where:{id},lock:{mode:'pessimistic_write'}})
      if (!row) throw new NotFoundException()
      if (user.role === 'reviewer' && row.report.reason !== safetyReason) throw new ForbiddenException()
      if (row.report.resolved) throw new ConflictException('Báo cáo đã được xử lý.')
      const assigned = user.identity ?? user.name
      const report = { ...row.report, assigned, decision, decidedAt:new Date().toISOString() }
      await tx.update(ContentReportEntity,id,{report})
      await AuditEventRepository.record(tx,assigned,'triage-'+decision,id)
      return report
    })
  }

  async resolve(id: string, actor:string) {
    await this.rows.manager.transaction(async tx => {
      const updated = await tx.update(ContentReportEntity, { id }, { report: () => "jsonb_set(report,'{resolved}','true')" })
      if (!updated.affected) throw new NotFoundException('Không tìm thấy báo cáo.')
      await AuditEventRepository.record(tx,actor,'report-resolve',id)
    })
  }
}
