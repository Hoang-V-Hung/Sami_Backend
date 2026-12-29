import type { MigrationInterface, QueryRunner } from 'typeorm'
import { fromInitialSchema } from '../config/initial-schema.js'

export class CreateReaderSessions1790000001001 implements MigrationInterface {
  async up(q: QueryRunner) {
    if (await fromInitialSchema(q, 'reader_sessions')) return
    await q.query(`
      CREATE TABLE reader_sessions (
        token_hash char(64) PRIMARY KEY,
        owner_id uuid NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
        expires_at timestamptz NOT NULL
      );
      CREATE INDEX reader_sessions_owner ON reader_sessions(owner_id);
      CREATE INDEX reader_sessions_expiry ON reader_sessions(expires_at);
    `)
  }

  async down(q: QueryRunner) {
    if (await fromInitialSchema(q, 'reader_sessions')) return
    await q.query(`DROP TABLE reader_sessions`)
  }
}
