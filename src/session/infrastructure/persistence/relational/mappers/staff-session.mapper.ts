import { names, type StaffUser } from '../../../../../auth/domain/staff-user.js'
import type { StaffSessionEntity } from '../entities/staff-session.entity.js'

export class StaffSessionMapper {
  static toDomain(session: StaffSessionEntity): StaffUser {
    const { role, identity } = session
    return { identity, role, name: names.get(role)! }
  }

  static toPersistence(hash: string, user: StaffUser, expires: number): StaffSessionEntity {
    return { hash, identity: user.identity!, role: user.role, expiresAt: new Date(expires) }
  }
}
