import { Entity, PrimaryColumn, Column } from 'typeorm'

@Entity({ name: 'family_activities' })
export class FamilyActivityEntity {
  @PrimaryColumn('uuid') id!: string
  @Column('uuid') owner_id!: string
  @Column('timestamptz') created_at!: Date
  @Column('bytea') payload!: Buffer
}
