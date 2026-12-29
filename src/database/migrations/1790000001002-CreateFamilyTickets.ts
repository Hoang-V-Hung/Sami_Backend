import type { MigrationInterface, QueryRunner } from 'typeorm'
import { fromInitialSchema } from '../config/initial-schema.js'

export class CreateFamilyTickets1790000001002 implements MigrationInterface {
  async up(q: QueryRunner) {
    if (await fromInitialSchema(q, 'family_tickets')) return
    await q.query(`
      CREATE TABLE family_tickets (
        id uuid PRIMARY KEY,
        owner_id uuid NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
        body bytea NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX family_ticket_owner ON family_tickets(owner_id);
    `)
  }

  async down(q: QueryRunner) {
    if (await fromInitialSchema(q, 'family_tickets')) return
    await q.query(`DROP TABLE family_tickets`)
  }
}
