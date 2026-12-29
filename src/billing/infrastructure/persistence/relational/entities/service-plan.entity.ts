import { Entity, PrimaryColumn, Column } from 'typeorm'

@Entity({ name: 'service_plans' })
export class ServicePlanEntity {
  @PrimaryColumn('text') id!: string
  @Column('text') name!: string
  @Column('int') price!: number
  @Column('int') days!: number
  @Column('text') benefits!: string
  @Column('boolean') active!: boolean
  @Column('text') coupon!: string
  @Column('int') discount!: number
}
