import { Entity, PrimaryColumn, Column } from 'typeorm'

@Entity({ name: 'assignments' })
export class AssignmentEntity {
  @PrimaryColumn('uuid') id!: string
  @Column('uuid') class_id!: string
  @Column('text') project_id!: string
  @Column('boolean') guide!: boolean
  @Column('timestamptz') created_at!: Date
}
