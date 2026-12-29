import type { StaffUser } from '../../../auth/domain/staff-user.js'

export abstract class SessionRepository {
  abstract issue(hash: string, user: StaffUser, expires: number, passwordHash?: string): Promise<void>
  abstract lookup(hash: string): Promise<StaffUser | undefined>
  abstract logout(hash: string): Promise<void>
}
