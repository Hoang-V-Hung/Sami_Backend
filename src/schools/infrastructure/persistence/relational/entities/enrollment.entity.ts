import { Entity, PrimaryColumn, Column } from 'typeorm'

@Entity({ name: 'enrollments' })
export class EnrollmentEntity {
  @PrimaryColumn('uuid') id!: string
  @Column('uuid') class_id!: string
  @Column('uuid') owner_id!: string
  @Column('timestamptz') created_at!: Date
}
