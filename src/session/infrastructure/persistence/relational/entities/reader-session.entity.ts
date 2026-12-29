import { Entity, PrimaryColumn, Index, Column } from 'typeorm'

@Entity({ name: 'reader_sessions' })
export class ReaderSessionEntity {
  @PrimaryColumn('char', { name: 'token_hash', length: 64 }) hash!: string
  @Index('reader_sessions_owner')
  @Column('uuid', { name: 'owner_id' }) owner!: string
  @Index('reader_sessions_expiry')
  @Column('timestamptz', { name: 'expires_at' }) expiresAt!: Date
}
