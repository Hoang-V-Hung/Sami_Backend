import { Column, Entity, PrimaryColumn } from 'typeorm'

@Entity({ name: 'story_surveys' })
export class StorySurveyEntity {
  @PrimaryColumn('uuid') id!: string
  @Column('timestamptz') submitted_at!: Date
  @Column('smallint', { nullable: true }) rating!: number | null
  @Column('bytea', { nullable: true }) comment_body!: Buffer | null
  @Column('text', { nullable: true }) highlight!: string | null
  @Column('uuid', { nullable: true }) owner_id!: string | null
  @Column('bytea', { nullable: true }) contact!: Buffer | null
  @Column('timestamptz', { nullable: true }) consented_at!: Date | null
  @Column('timestamptz', { nullable: true }) handled_at!: Date | null
}
