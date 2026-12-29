import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import type { EntityManager, Repository } from 'typeorm'
import { AuditEventRepository } from '../../../../../audit-logs/infrastructure/persistence/relational/repositories/audit-event.repository.js'
import { StaffSessionRepository } from '../../../../../session/infrastructure/persistence/relational/repositories/staff-session.repository.js'
import type { Employee } from '../../../../domain/employee.js'
import { StaffAccountEntity } from '../entities/staff-account.entity.js'

@Injectable()
export class StaffAccountRepository {
  constructor(@InjectRepository(StaffAccountEntity) private readonly rows: Repository<StaffAccountEntity>) {}

  static list(tx: EntityManager) {
    return tx.find(StaffAccountEntity, { order: { identity: 'ASC' } })
  }

  list() { return StaffAccountRepository.list(this.rows.manager) }

  find(identity: string) {
    return this.rows.findOneBy({ identity })
  }

  credentials(identity: string) {
    return this.rows.findOne({ where: {identity}, select: {identity:true, disabled:true, role:true, secret:true} })
  }

  change<T>(id: string, actor: string, action: string, update: (staff: Employee[]) => Promise<T>) {
    return this.rows.manager.transaction(async tx => {
      await tx.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 88))', [id])
      const rows = await tx.find(StaffAccountEntity, {
        where: { identity: id }, select: {identity:true, disabled:true, role:true, secret:true},
      })
      const result = await update(rows)
      if (rows.length) await tx.upsert(StaffAccountEntity, rows[0], ['identity'])
      else await tx.delete(StaffAccountEntity, { identity: id })
      await StaffSessionRepository.revoke(tx, id)
      await AuditEventRepository.record(tx, actor, action, id)
      return result
    })
  }
}
