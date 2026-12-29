import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common'
import { AuthService } from '../auth/auth.service.js'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { SETTINGS, type Settings } from '../config/settings.js'
import { invalid } from '../users/domain/credentials.js'
import { audit } from '../users/domain/records.js'
import { FamilyStore } from '../users/infrastructure/persistence/family.store.js'
import { manageEmployee, type Employee, type EmployeeAction } from './domain/employee.js'
import { StaffAccountRepository } from './infrastructure/persistence/relational/repositories/staff-account.repository.js'

@Injectable()
export class EmployeesService {
  constructor(@Inject(StaffAccountRepository) private readonly repository: StaffAccountRepository,
    @Inject(FamilyStore) private readonly store: FamilyStore, @Inject(AuthService) private readonly auth: AuthService,
    @Inject(SETTINGS) private readonly settings: Settings) {}

  list() {
    if (this.settings.databaseUrl) return this.repository.list()
    return this.store.transact(data => (data.employees ?? []).map(({ identity, role, disabled }) =>
      ({ identity, role, disabled })), { readOnly: true })
  }

  async find(identity: string) {
    const row = this.settings.databaseUrl ? await this.repository.find(identity) :
      (await this.list()).find(e => e.identity === identity)
    if (!row) throw new NotFoundException()
    return row
  }

  async change(user: StaffUser, mode: EmployeeAction, id: unknown, input: Record<string, unknown>) {
    if (user.role !== 'admin') throw new ForbiddenException()
    if (typeof id !== 'string') return invalid()
    const update = (rows: Employee[]) => manageEmployee(rows, user.identity, mode, id, input)
    const actor = user.identity ?? user.name
    const action = 'employee-' + mode
    if (this.settings.databaseUrl) return this.repository.change(id, actor, action, update)
    const result = await this.store.transact(async data => {
      const employee = await update(data.employees ??= [])
      audit(data, actor, action, id)
      return employee
    })
    this.auth.revoke(id)
    return result
  }
}
