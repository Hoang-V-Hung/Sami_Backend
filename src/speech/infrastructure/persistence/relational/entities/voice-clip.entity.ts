import { Entity, PrimaryColumn, Column } from 'typeorm'

@Entity({ name: 'voice_clips' })
export class VoiceClipEntity {
  @PrimaryColumn('text') id!: string
  @Column('text') voice!: string
  @Column('bytea') audio!: Buffer
  @Column('timestamptz') created_at!: Date
}
