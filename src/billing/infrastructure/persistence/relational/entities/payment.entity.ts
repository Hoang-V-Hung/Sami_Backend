import { Entity, PrimaryColumn, Column } from 'typeorm'

@Entity({ name: 'payments' })
export class PaymentEntity {
  @PrimaryColumn('uuid') id!: string
  @Column('uuid') owner_id!: string
  @Column('text') plan_id!: string
  @Column('int') amount!: number
  @Column('text') coupon!: string
  @Column('timestamptz') created_at!: Date
  @Column('timestamptz') expires_at!: Date
  @Column('boolean') simulated!: boolean
}
