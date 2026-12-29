import { fields } from '../utils/dto/fields.js'
import { invalid } from '../users/domain/credentials.js'
import { Inject, Injectable, NotFoundException } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { safetyReason } from '../../shared/family.js'
import { SETTINGS, type Settings } from '../config/settings.js'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { StaffRepository } from '../staff/infrastructure/persistence/staff.repository.js'
import { ContentReportRepository } from './infrastructure/persistence/relational/repositories/content-report.repository.js'
import { parseReport } from './dto/report.dto.js'

@Injectable()
export class ContentReportsService {
  constructor(@Inject(SETTINGS) private readonly settings: Settings,
    @Inject(StaffRepository) private readonly documents: StaffRepository,
    @Inject(ContentReportRepository) private readonly rows: ContentReportRepository) {}

  async list(user: StaffUser) {
    if (user.role === 'editor') return []
    const reason = user.role === 'reviewer' ? safetyReason : undefined
    if (this.settings.databaseUrl) return this.rows.list(reason)
    return (await this.documents.read()).reports.filter(r => !reason || r.reason === reason)
  }

  async create(input: unknown) {
    const report = { ...parseReport(input), id: randomUUID(), createdAt: new Date().toISOString(), resolved: false }
    if (this.settings.databaseUrl) await this.rows.create(report)
    else await this.documents.update(state => state.reports.unshift(report))
    return { ok: true }
  }

  async triage(actor: StaffUser, id:string, input:unknown) {
    fields(input,['decision'])
    const {decision} = input
    if (decision !== 'review' && decision !== 'urgent' && decision !== 'safe') return invalid()
    return this.rows.triage(actor,id,decision)
  }

  async resolve(id: string, actor:string) {
    if (this.settings.databaseUrl) await this.rows.resolve(id,actor)
    else await this.documents.update(state => {
      const report = state.reports.find(r => r.id === id)
      if (!report) throw new NotFoundException('Không tìm thấy báo cáo.')
      report.resolved = true
    })
    return { ok: true }
  }
}
