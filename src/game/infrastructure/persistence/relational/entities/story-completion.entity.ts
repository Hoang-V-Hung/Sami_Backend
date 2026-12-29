import { Column, Entity, PrimaryColumn } from 'typeorm'

@Entity({ name: 'story_completions' })
export class StoryCompletionEntity {
  @PrimaryColumn('uuid') id!: string
  @Column('text') project_id!: string
  @Column('int') revision!: number
  @Column('timestamptz') completed_at!: Date
}
