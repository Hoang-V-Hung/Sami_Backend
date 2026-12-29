import { Entity, PrimaryColumn, Index, Column, CreateDateColumn } from 'typeorm'

@Entity({ name: 'reader_accounts' })
export class ReaderAccountEntity {
  @PrimaryColumn('uuid') id!: string
  @Index('reader_household')
  @Column('uuid', { name: 'parent_id', nullable: true }) parentId!: string | null
  @Column('char', { name: 'login_key', length: 64, unique: true, select: false }) loginKey!: string
  @Column('bytea', { select: false }) profile!: Buffer
  @Column({ type: 'text', insert: false, update: false }) role!: 'child' | 'parent'
  @Column('boolean', { default: false }) disabled!: boolean
  @Column('timestamptz', { name: 'deletion_requested_at', nullable: true }) deletion!: Date | null
  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' }) createdAt!: Date
}
