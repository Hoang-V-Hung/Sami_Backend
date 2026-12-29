import { Entity, PrimaryColumn, Index, Column, CreateDateColumn } from 'typeorm'

@Entity({ name: 'family_tickets' })
export class FamilyTicketEntity {
  @PrimaryColumn('uuid') id!: string
  @Index('family_ticket_owner')
  @Column('uuid', { name: 'owner_id' }) owner!: string
  @Column('bytea') body!: Buffer
  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' }) createdAt!: Date
}
