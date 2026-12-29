import { randomUUID } from 'node:crypto'
import type { EntityManager } from 'typeorm'
import { In } from 'typeorm'
import type { Activity } from '../../../../../../shared/family.js'
import type { PrivateFields } from '../../../../../users/infrastructure/persistence/relational/mappers/private-fields.js'
import type { Parent } from '../../../../../users/domain/records.js'
import { FamilyActivityEntity } from '../entities/family-activity.entity.js'

export class FamilyActivityRepository {
  static async load(tx: EntityManager, fields: PrivateFields, parents: Parent[]) {
    if (!parents.length) return
    const byId = new Map(parents.map(p => [p.id, p]))
    const rows = await tx.find(FamilyActivityEntity, {
      where: { owner_id: In([...byId.keys()]) }, order: { created_at: 'DESC' },
    })
    for (const row of rows) byId.get(row.owner_id)!.activities.push(fields.open<Activity>('activity:' + row.id, row.payload))
  }

  static async save(tx: EntityManager, fields: PrivateFields, prev: Parent[], next: Parent[], legacy: Set<string>) {
    const counts = new Map(prev.map(p => [p.id, p.activities.length]))
    for (const parent of next) {
      const added = parent.activities.length - (legacy.has(parent.id) ? 0 : counts.get(parent.id) ?? 0)
      for (const a of parent.activities.slice(0, added)) {
        const id = randomUUID()
        await tx.insert(FamilyActivityEntity, {
          id, owner_id: parent.id, created_at: new Date(a.at), payload: fields.seal('activity:' + id, a),
        })
      }
    }
  }
}
