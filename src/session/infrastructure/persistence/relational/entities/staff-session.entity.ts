import { Entity, PrimaryColumn, Index, Column } from 'typeorm'
import type { StaffUser } from '../../../../../auth/domain/staff-user.js'

@Entity({ name: 'staff_sessions' })
export class StaffSessionEntity {
  @PrimaryColumn('char', { name: 'token_hash', length: 64 }) hash!: string
  @Index('staff_sessions_identity')
  @Column('text') identity!: string
  @Column('text') role!: StaffUser['role']
  @Index('staff_sessions_expiry')
  @Column('timestamptz', { name: 'expires_at' }) expiresAt!: Date
}
