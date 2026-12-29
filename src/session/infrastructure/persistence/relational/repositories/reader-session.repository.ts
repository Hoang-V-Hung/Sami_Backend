import { In, MoreThan, type EntityManager } from 'typeorm'
import type { Records } from '../../../../../users/domain/records.js'
import { ReaderSessionEntity } from '../entities/reader-session.entity.js'

type Sessions = Records['sessions']

export class ReaderSessionRepository {
  static async household(tx: EntityManager, hash: string) {
    const [row] = await tx.query(`SELECT coalesce(a.parent_id,a.id) AS root FROM reader_sessions s
      JOIN reader_accounts a ON a.id=s.owner_id WHERE token_hash=$1 AND expires_at>now()`, [hash])
    return row?.root as string | undefined
  }

  static async list(tx: EntityManager, owners: string[]): Promise<Sessions> {
    const sessions = await tx.findBy(ReaderSessionEntity, { owner: In(owners), expiresAt: MoreThan(new Date()) })
    return sessions.map(({ hash, owner, expiresAt }) => ({ hash, owner, expires: expiresAt.getTime() }))
  }

  static async save(tx: EntityManager, prev: Sessions, next: Sessions) {
    const active = new Set(next.map(s => s.hash))
    const expired = prev.filter(s => !active.has(s.hash)).map(s => s.hash)
    if (expired.length) await tx.delete(ReaderSessionEntity, { hash: In(expired) })
    const existing = new Set(prev.map(s => s.hash))
    for (const s of next) {
      if (existing.has(s.hash)) continue
      await tx.query('DELETE FROM reader_sessions WHERE expires_at<=now() AND owner_id=$1', [s.owner])
      await tx.insert(ReaderSessionEntity, { hash: s.hash, owner: s.owner, expiresAt: new Date(s.expires) })
    }
  }
}
