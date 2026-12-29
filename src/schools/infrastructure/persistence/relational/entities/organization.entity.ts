import { Entity, PrimaryColumn, Column } from 'typeorm'

@Entity({ name: 'organizations' })
export class OrganizationEntity {
  @PrimaryColumn('uuid') id!: string
  @Column('text') name!: string
  @Column('text') status!: string
  @Column('timestamptz') expires_at!: Date
  @Column('timestamptz') created_at!: Date
  @Column('text') creator!: string
}
