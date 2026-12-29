import { randomUUID } from 'node:crypto'
import { demoLogins, passwordHash } from '../../../users/domain/credentials.js'
import type { Records } from '../../../users/domain/records.js'

// Public examples from the README. The family exists only in the demo store.
export async function seedDemoFamily(): Promise<Records> {
  const [parentSecret, childSecret] = await Promise.all([passwordHash('SamiMe@12'), passwordHash('SamiMinh@12')])
  const created = new Date().toISOString()
  return {
    demo: true, sessions: [], tickets: [], log: [],
    parents: [{
      id: randomUUID(), identity: demoLogins.parent, name: 'Mẹ Minh', role: 'parent', avatar: 2,
      secret: parentSecret, recovery: '', created, notifications: true, saved: [],
      visits: [], activities: [], guides: [],
      children: [{
        id: randomUUID(), identity: demoLogins.child, name: 'Minh', role: 'child', avatar: 0,
        secret: childSecret, created, notifications: true, saved: [], age: 12,
        consent: true, shared: false, journeys: [],
      }],
    }],
  }
}
