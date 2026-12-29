import { Entity, PrimaryGeneratedColumn, Index, Column, CreateDateColumn } from 'typeorm'

@Entity({ name: 'audit_events' })
export class AuditEventEntity {
  @PrimaryGeneratedColumn('identity', { type: 'bigint' }) id!: string
  @Index('audit_actor')
  @Column('text') actor!: string
  @Column('text') action!: string
  @Index('audit_target')
  @Column('text') target!: string
  @CreateDateColumn({ type: 'timestamptz', name: 'occurred_at' }) occurredAt!: Date
}
