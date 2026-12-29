import { InjectDataSource } from '@nestjs/typeorm'
import type { DataSource } from 'typeorm'
import { AuditEventRepository } from '../../audit-logs/infrastructure/persistence/relational/repositories/audit-event.repository.js'
import { updateTrial } from '../../users/domain/trial.js'
import { resolveTicket } from '../../support/domain/ticket.js'
import { manageReader } from '../../users/domain/manage-reader.js'
import { ForbiddenException, Inject, Injectable } from '@nestjs/common'
import { FamilyStore } from '../../users/infrastructure/persistence/family.store.js'
import { audit } from '../../users/domain/records.js'
import { invalid } from '../../users/domain/credentials.js'
import { EmployeesService } from '../../employees/employees.service.js'
import type { StaffUser } from '../../auth/domain/staff-user.js'
import { fields } from '../../utils/dto/fields.js'
import { overview } from './overview.js'
import { CompletionRepository } from '../../game/infrastructure/persistence/relational/repositories/completion.repository.js'
import { SurveyRepository } from '../../surveys/infrastructure/persistence/relational/repositories/survey.repository.js'

@Injectable()
export class Operations {
  constructor(@InjectDataSource() private readonly db: DataSource,
    @Inject(FamilyStore) private readonly store: FamilyStore, @Inject(EmployeesService) private readonly employees: EmployeesService) {}

  list(user: StaffUser) {
    if (user.role !== 'admin') throw new ForbiddenException()
    return this.store.transact(overview, { readOnly: true })
  }

  completions(charts = false) {
    if (!this.db.isInitialized) return { total: 0, today: 0, stories: [], daily: [], feedback: [] }
    if (!charts) return CompletionRepository.summary(this.db.manager)
    return this.db.transaction('REPEATABLE READ', async tx => ({
      ...await CompletionRepository.summary(tx),
      daily: await CompletionRepository.daily(tx),
      feedback: await SurveyRepository.breakdown(tx),
    }))
  }

  async report(user: StaffUser) {
    const {stats} = await this.list(user)
    const { total, today } = await this.completions()
    if (this.db.isInitialized) await AuditEventRepository.record(this.db.manager,user.identity ?? user.name,'export','summary')
    return { 'Lượt hoàn thành toàn web': total, 'Lượt hoàn thành hôm nay': today, ...stats }
  }

  async change(user: StaffUser, input: unknown) {
    if (user.role !== 'admin') throw new ForbiddenException()
    fields(input, ['id','action','password','role','date'])
    const { id, action, role, password } = input
    if (typeof id !== 'string' || typeof action !== 'string') return invalid()
    if (['employee','lock','unlock'].includes(action)) {
      if (action === 'employee') await this.employees.change(user, 'upsert', id, { role, password })
      else await this.employees.change(user, 'edit', id, { disabled: action === 'lock' })
      return this.list(user)
    }
    await this.store.transact(data => {
      if (action === 'resolve') resolveTicket(data.tickets, id)
      else if (action === 'confirm' || action === 'complete') updateTrial(data.parents, id, action, input.date)
      else manageReader(data, id, action)
      audit(data, user.identity ?? user.name, action, id)
    }, action === 'resolve' ? { ticketId: id } : { ownerId: id })
    return this.list(user)
  }
}
