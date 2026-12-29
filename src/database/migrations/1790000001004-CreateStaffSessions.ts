import type { MigrationInterface, QueryRunner } from 'typeorm'
import { fromInitialSchema } from '../config/initial-schema.js'

export class CreateStaffSessions1790000001004 implements MigrationInterface {
  async up(q: QueryRunner) {
    if (await fromInitialSchema(q, 'staff_sessions')) return
    await q.query(`
      CREATE TABLE staff_sessions (
        token_hash char(64) PRIMARY KEY,
        identity text NOT NULL,
        role text NOT NULL CHECK(role IN ('editor','admin','reviewer')),
        expires_at timestamptz NOT NULL
      );
      CREATE INDEX staff_sessions_identity ON staff_sessions(identity);
      CREATE INDEX staff_sessions_expiry ON staff_sessions(expires_at);
    `)
  }

  async down(q: QueryRunner) {
    if (await fromInitialSchema(q, 'staff_sessions')) return
    await q.query(`DROP TABLE staff_sessions`)
  }
}
