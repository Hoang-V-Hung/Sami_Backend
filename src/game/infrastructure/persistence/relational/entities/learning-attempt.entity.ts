import { Entity, PrimaryColumn, Column } from 'typeorm'

@Entity({ name: 'learning_attempts' })
export class LearningAttemptEntity {
  @PrimaryColumn('uuid') id!: string
  @Column('uuid') owner_id!: string
  @Column('text') project_id!: string
  @Column('int') revision!: number
  @Column('timestamptz') updated_at!: Date
  @Column('boolean') completed!: boolean
  @Column('bytea') payload!: Buffer
}
