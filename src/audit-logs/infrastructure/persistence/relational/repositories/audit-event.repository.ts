import { In, type EntityManager } from 'typeorm'
import { AuditEventEntity } from '../entities/audit-event.entity.js'

export class AuditEventRepository {
  static async list(tx: EntityManager) {
    const rows = await tx.find(AuditEventEntity, { order: {id: 'DESC'} })
    return rows.map(({ actor, action, target, occurredAt }) => ({ actor, action, target, at: occurredAt.toISOString() }))
  }

  static async record(tx: EntityManager, actor: string, action: string, target: string, at = new Date()) {
    await tx.insert(AuditEventEntity, { actor, action, target, occurredAt: at })
  }

  static async erase(tx: EntityManager, ids: string[]) {
    await tx.delete(AuditEventEntity, [{ actor: In(ids) }, { target: In(ids) }])
  }
}
