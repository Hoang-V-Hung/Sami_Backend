import { Entity, PrimaryColumn, Column } from 'typeorm'

@Entity({ name: 'classrooms' })
export class ClassroomEntity {
  @PrimaryColumn('uuid') id!: string
  @Column('uuid') organization_id!: string
  @Column('text') name!: string
  @Column('text') code!: string
  @Column('timestamptz') created_at!: Date
}
