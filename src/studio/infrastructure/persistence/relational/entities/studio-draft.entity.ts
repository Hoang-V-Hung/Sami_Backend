import { Entity, PrimaryColumn, Column, UpdateDateColumn } from 'typeorm'
import type { StudioDoc } from '../../../../../../shared/model.js'

@Entity({ name: 'studio_drafts' })
export class StudioDraftEntity {
  @PrimaryColumn('text') id!: string
  @Column('jsonb') document!: StudioDoc
  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' }) updatedAt!: Date
}
