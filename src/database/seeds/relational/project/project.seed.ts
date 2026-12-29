import { blueChair } from './blue-chair.js'
import type { EntityManager } from 'typeorm'
import { samples } from '../../../../../shared/stories/index.js'
import { seedStaff } from '../../document/staff.seed.js'
import { createProject } from '../../../../projects/domain/workflow.js'
import { storeVersion } from '../../../../projects/infrastructure/persistence/relational/repositories/project.repository.js'

export async function seedProjects(tx: EntityManager) {
  await tx.query('SELECT pg_advisory_xact_lock(12001)')
  const drafts = [
    ...seedStaff(Date.now()).projects.map(p => createProject(p.id,blueChair(),p.summary,'Seed')),
    ...samples.map(s => createProject('sami-' + s.id, s.doc, s.summary, 'Seed', { topic: s.topic })),
  ]
  let added = 0
  for (const draft of drafts) {
    const [existing] = await tx.query(
      "SELECT 1 FROM projects WHERE id=$1 OR metadata->>'title'=$2 LIMIT 1", [draft.id, draft.title],
    )
    if (existing) continue
    await storeVersion(tx, draft)
    added++
  }
  return added
}
