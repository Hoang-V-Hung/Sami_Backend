import type { EntityManager } from 'typeorm'
import { isDeepStrictEqual } from 'node:util'
import type { Journey } from '../../../../../../shared/family.js'
import type { PrivateFields } from '../../../../../users/infrastructure/persistence/relational/mappers/private-fields.js'
import type { Child, Parent } from '../../../../../users/domain/records.js'
import { LearningAttemptEntity } from '../entities/learning-attempt.entity.js'

const children = (parents: Parent[]) => parents.flatMap(p => p.children)

export class LearningAttemptRepository {
  static async load(tx: EntityManager, fields: PrivateFields, parents: Parent[]) {
    const byId = new Map(children(parents).map(child => [child.id, child]))
    if (!byId.size) return
    const rows = await tx.query(`SELECT DISTINCT ON (owner_id,project_id) owner_id,id,payload
      FROM learning_attempts WHERE owner_id=ANY($1::uuid[]) ORDER BY owner_id,project_id,updated_at DESC,id`, [[...byId.keys()]])
    for (const row of rows) {
      const child = byId.get(row.owner_id)!
      const journey = fields.open<Journey>('attempt:' + row.id, row.payload)
      if (!child.journeys.some(j => j.story === journey.story)) child.journeys.push(journey)
    }
    for (const child of byId.values()) child.journeys.sort((a,b) => b.at.localeCompare(a.at))
  }

  static async save(tx: EntityManager, fields: PrivateFields, prev: Parent[], next: Parent[], legacy: Set<string>) {
    const old = new Map(children(prev).flatMap(c => c.journeys.map(j => [j.attempt,j] as const)))
    for (const child of children(next)) {
      for (const j of child.journeys) {
        if (legacy.has(child.id) || !isDeepStrictEqual(old.get(j.attempt), j)) await this.store(tx, fields, child, j)
      }
    }
  }

  private static async store(tx: EntityManager, fields: PrivateFields, child: Child, j: Journey) {
    await tx.upsert(LearningAttemptEntity, {
      id: j.attempt, owner_id: child.id, project_id: j.story, revision: j.revision,
      updated_at: new Date(j.at), completed: !j.active, payload: fields.seal('attempt:' + j.attempt, j),
    }, ['id'])
  }
}
