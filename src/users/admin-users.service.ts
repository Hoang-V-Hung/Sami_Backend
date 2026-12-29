import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { SETTINGS, type Settings } from '../config/settings.js'
import { audit } from './domain/records.js'
import { manageReader } from './domain/manage-reader.js'
import { FamilyStore } from './infrastructure/persistence/family.store.js'
import { ReaderAccountRepository } from './infrastructure/persistence/relational/repositories/reader-account.repository.js'

@Injectable()
export class AdminUsersService {
  constructor(@Inject(SETTINGS) private readonly settings: Settings,
    @Inject(FamilyStore) private readonly store: FamilyStore,
    @Inject(ReaderAccountRepository) private readonly accounts: ReaderAccountRepository) {}

  async list(page: number, limit: number, id?: string) {
    if (this.settings.databaseUrl) return this.accounts.list(id, page, limit)
    return this.store.transact(data => data.parents.flatMap(p => [p, ...p.children])
      .filter(m => !id || m.id === id).slice((page - 1) * limit, page * limit)
      .map(({ id, role, disabled, created, deletion }) => ({ id, role, disabled, created, deletion })), { readOnly: true })
  }

  async find(id: string) {
    const [row] = await this.list(1, 1, id)
    if (!row) throw new NotFoundException()
    return row
  }

  async change(user: StaffUser, id: string, action: 'disable' | 'enable' | 'erase') {
    if (user.role !== 'admin') throw new ForbiddenException()
    await this.store.transact(data => {
      manageReader(data, id, action)
      audit(data, user.identity ?? user.name, action, id)
    }, { ownerId: id })
  }
}
