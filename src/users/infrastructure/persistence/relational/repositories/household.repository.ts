import { LearningAttemptRepository } from '../../../../../game/infrastructure/persistence/relational/repositories/learning-attempt.repository.js'
import { FamilyActivityRepository } from '../../../../../companion/infrastructure/persistence/relational/repositories/family-activity.repository.js'
import { ConflictException, Inject, Injectable } from '@nestjs/common'
import { InjectDataSource } from '@nestjs/typeorm'
import { AuditEventRepository } from '../../../../../audit-logs/infrastructure/persistence/relational/repositories/audit-event.repository.js'
import { ReaderSessionRepository } from '../../../../../session/infrastructure/persistence/relational/repositories/reader-session.repository.js'
import { FamilyTicketRepository } from '../../../../../support/infrastructure/persistence/relational/repositories/family-ticket.repository.js'
import { isDeepStrictEqual } from 'node:util'
import { QueryFailedError, type DataSource, type EntityManager } from 'typeorm'
import type { Records } from '../../../../domain/records.js'
import { sessionHash } from '../../../../domain/credentials.js'
import { PrivateFields } from '../mappers/private-fields.js'
import { accounts, loadRecords } from '../mappers/household.mapper.js'

export type HouseholdScope = { ownerId?: string; ticketId?: string; header?: string; identity?: string; readOnly?: boolean }
const absent = '00000000-0000-0000-0000-000000000000'

@Injectable()
export class HouseholdRepository {
  constructor(@InjectDataSource() private readonly db: DataSource, @Inject(PrivateFields) private readonly fields: PrivateFields) {}

  private async scope(tx: EntityManager, opts: HouseholdScope): Promise<string | undefined> {
    if (opts.ownerId !== undefined || opts.ticketId !== undefined) {
      const id = opts.ticketId ?? opts.ownerId!
      if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id)) return absent
      const owner = opts.ticketId ? await FamilyTicketRepository.owner(tx, id) : id
      if (!owner) return absent
      const [row] = await tx.query('SELECT coalesce(parent_id,id) AS root FROM reader_accounts WHERE id=$1', [owner])
      return row?.root ?? absent
    }
    if (opts.identity !== undefined) {
      const [row] = await tx.query('SELECT coalesce(parent_id,id) AS root FROM reader_accounts WHERE login_key=$1',
        [this.fields.loginKey(opts.identity)])
      return row?.root ?? absent
    }
    if ('header' in opts) {
      return (await ReaderSessionRepository.household(tx, sessionHash(opts.header))) ?? absent
    }
  }

  async transact<T>(fn: (data: Records, tx: EntityManager) => T | Promise<T>, opts: HouseholdScope) {
    try {
      return await this.db.transaction(opts.readOnly ? 'REPEATABLE READ' : 'READ COMMITTED', async tx => {
        const root = await this.scope(tx, opts)
        if (!opts.readOnly && !root) throw new Error('Thiếu phạm vi gia đình khi ghi dữ liệu.')
        if (!opts.readOnly && root !== absent) {
          await tx.query('SELECT id FROM reader_accounts WHERE id=$1 FOR UPDATE', [root])
        }
        const legacy = new Set<string>()
        const data = await loadRecords(tx, this.fields, root, legacy)
        if (opts.readOnly) return fn(data, tx)
        const before = structuredClone(data)
        const oldEvents = new Set(data.log)
        const result = await fn(data, tx)
        await this.write(tx, before, data, legacy)
        for (const event of data.log) {
          if (!oldEvents.has(event)) await AuditEventRepository.record(tx, event.actor, event.action, event.target, new Date(event.at))
        }
        return result
      })
    } catch (error) {
      if (error instanceof QueryFailedError && error.driverError.code === '23505') {
        throw new ConflictException('Tên đăng nhập đã tồn tại.')
      }
      throw error
    }
  }

  private async write(tx: EntityManager, prev: Records, next: Records, legacy: Set<string>) {
    const old = accounts(prev)
    const rows = accounts(next)
    const removed = [...old.keys()].filter(id => !rows.has(id))
    if (removed.length) {
      await tx.query('DELETE FROM reader_accounts WHERE id=ANY($1::uuid[])', [removed])
      await AuditEventRepository.erase(tx, removed)
    }
    for (const [id, row] of rows) {
      if (!legacy.has(id) && isDeepStrictEqual(row, old.get(id))) continue
      await tx.query(`INSERT INTO reader_accounts(id,parent_id,login_key,profile,disabled,deletion_requested_at) VALUES($1,$2,$3,$4,$5,$6)
        ON CONFLICT(id) DO UPDATE SET profile=excluded.profile, login_key=excluded.login_key,
          disabled=excluded.disabled, deletion_requested_at=excluded.deletion_requested_at`,
        [id, row.parent, this.fields.loginKey(row.identity), this.fields.seal(id, row.profile),
          !!row.profile.disabled, row.profile.deletion ?? null])
    }
    const withdrawn = next.parents.flatMap(p => p.children.filter(c => !c.consent || c.deletion).map(c => c.id))
    if (withdrawn.length) await tx.query('DELETE FROM enrollments WHERE owner_id=ANY($1::uuid[])',[withdrawn])
    await LearningAttemptRepository.save(tx, this.fields, prev.parents, next.parents, legacy)
    await FamilyActivityRepository.save(tx, this.fields, prev.parents, next.parents, legacy)
    await ReaderSessionRepository.save(tx, prev.sessions, next.sessions)
    await FamilyTicketRepository.save(tx, this.fields, prev.tickets, next.tickets)
  }
}
