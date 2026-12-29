import { Entity, PrimaryColumn, Column } from 'typeorm'
import type { StaffUser } from '../../../../../auth/domain/staff-user.js'

@Entity({ name: 'staff_accounts' })
export class StaffAccountEntity {
  @PrimaryColumn('text') identity!: string
  @Column('text') role!: StaffUser['role']
  @Column('text', { name: 'password_hash', select: false }) secret!: string
  @Column('boolean', { default: false }) disabled!: boolean
}
