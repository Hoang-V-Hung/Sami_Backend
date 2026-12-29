import type { MigrationInterface, QueryRunner } from 'typeorm'
import { fromInitialSchema } from '../config/initial-schema.js'

export class CreateReaderAccounts1790000001000 implements MigrationInterface {
  async up(q: QueryRunner) {
    if (await fromInitialSchema(q, 'reader_accounts')) return
    await q.query(`
      CREATE TABLE reader_accounts (
        id uuid PRIMARY KEY,
        parent_id uuid REFERENCES reader_accounts(id) ON DELETE CASCADE,
        login_key char(64) UNIQUE NOT NULL,
        profile bytea NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        CHECK (parent_id IS DISTINCT FROM id)
      );
      CREATE INDEX reader_household ON reader_accounts(parent_id);
    `)
  }

  async down(q: QueryRunner) {
    if (await fromInitialSchema(q, 'reader_accounts')) return
    await q.query(`DROP TABLE reader_accounts`)
  }
}
