import { Entity, PrimaryColumn, Column } from 'typeorm'

@Entity({ name: 'subscriptions' })
export class SubscriptionEntity {
  @PrimaryColumn('uuid') owner_id!: string
  @Column('text') plan_id!: string
  @Column('timestamptz') expires_at!: Date
  @Column('boolean') renew!: boolean
}
