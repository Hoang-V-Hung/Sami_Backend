import { LearningAttemptRepository } from '../../../../../game/infrastructure/persistence/relational/repositories/learning-attempt.repository.js'
import { FamilyActivityRepository } from '../../../../../companion/infrastructure/persistence/relational/repositories/family-activity.repository.js'
import { AuditEventRepository } from '../../../../../audit-logs/infrastructure/persistence/relational/repositories/audit-event.repository.js'
import { StaffAccountRepository } from '../../../../../employees/infrastructure/persistence/relational/repositories/staff-account.repository.js'
import { ReaderSessionRepository } from '../../../../../session/infrastructure/persistence/relational/repositories/reader-session.repository.js'
import { FamilyTicketRepository } from '../../../../../support/infrastructure/persistence/relational/repositories/family-ticket.repository.js'
import { ReaderAccountEntity } from '../entities/reader-account.entity.js'
import type { EntityManager } from 'typeorm'
import type { Child, Parent, Records } from '../../../../domain/records.js'
import { PrivateFields } from './private-fields.js'

export async function loadRecords(tx: EntityManager, fields: PrivateFields, root?: string, legacy = new Set<string>()): Promise<Records> {
  const data: Records = { parents: [], sessions: [], tickets: [], log: [], employees: [] }
  const rows = await tx.find(ReaderAccountEntity, {
    where: root ? [{ id: root }, { parentId: root }] : {},
    select: { id: true, parentId: true, profile: true },
    order: { parentId: { direction: 'ASC', nulls: 'FIRST' }, createdAt: 'ASC', id: 'ASC' },
  })
  const parents = new Map<string, Parent>()
  for (const row of rows) {
    if (row.parentId) {
      const child = fields.open<Child>(row.id, row.profile)
      if (child.journeys?.length) legacy.add(child.id)
      child.journeys ??= []
      parents.get(row.parentId)!.children.push(child)
    } else {
      const parent = fields.open<Parent>(row.id, row.profile)
      if (parent.activities?.length) legacy.add(parent.id)
      parent.activities ??= []
      parent.children = []
      parents.set(row.id, parent)
      data.parents.push(parent)
    }
  }
  await LearningAttemptRepository.load(tx, fields, data.parents)
  await FamilyActivityRepository.load(tx, fields, data.parents)
  if (root && rows.length) {
    const ids = rows.map(r => r.id)
    data.sessions = await ReaderSessionRepository.list(tx, ids)
    data.tickets = await FamilyTicketRepository.list(tx, fields, ids)
  }
  if (!root) {
    data.tickets = await FamilyTicketRepository.list(tx, fields)
    const [sales] = await tx.query(`SELECT array_agg(DISTINCT owner_id) AS paying,coalesce(sum(amount),0) AS income
      FROM payments WHERE NOT simulated`)
    data.paying = sales.paying ?? []
    data.income = Number(sales.income)
    data.employees = await StaffAccountRepository.list(tx)
    data.log = await AuditEventRepository.list(tx)
  }
  return data
}

export function accounts(data: Records) {
  const rows = new Map<string, { identity: string; parent: string | null; profile: Omit<Parent, 'children'> | Child }>()
  for (const { children, ...parent } of data.parents) {
    rows.set(parent.id, { identity: parent.identity, parent: null, profile: { ...parent, activities: [] } })
    for (const child of children) rows.set(child.id, { identity: child.identity, parent: parent.id, profile: { ...child, journeys: [] } })
  }
  return rows
}
