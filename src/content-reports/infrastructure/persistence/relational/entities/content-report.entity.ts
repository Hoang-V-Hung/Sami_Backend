import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm'
import type { Report } from '../../../../../../shared/project.js'

@Entity({ name: 'content_reports' })
export class ContentReportEntity {
  @PrimaryColumn('text') id!: string
  @Column('jsonb') report!: Report
  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' }) createdAt!: Date
}
