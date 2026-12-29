import { Entity, PrimaryColumn, Column, DeleteDateColumn } from 'typeorm'
import type { ProjectRow } from '../../../../../../shared/project.js'

@Entity({ name: 'projects' })
export class ProjectEntity {
  @PrimaryColumn('text') id!: string
  @Column('integer') revision!: number
  @Column('text') status!: ProjectRow['status']
  @Column('jsonb') metadata!: ProjectRow
  @Column({ type: 'text', insert: false, update: false }) topic!: string
  @Column('timestamptz', { name: 'updated_at' }) updatedAt!: Date
  @DeleteDateColumn({ type: 'timestamptz', name: 'archived_at' }) archivedAt!: Date | null
}
