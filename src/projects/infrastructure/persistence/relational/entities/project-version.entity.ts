import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm'
import type { Project } from '../../../../../../shared/project.js'

@Entity({ name: 'project_versions' })
export class ProjectVersionEntity {
  @PrimaryColumn('text', { name: 'project_id' }) projectId!: string
  @PrimaryColumn('integer') revision!: number
  @Column('jsonb') snapshot!: Project
  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' }) createdAt!: Date
}
