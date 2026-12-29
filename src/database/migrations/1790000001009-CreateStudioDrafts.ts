import type { MigrationInterface, QueryRunner } from 'typeorm'
import { fromInitialSchema } from '../config/initial-schema.js'

export class CreateStudioDrafts1790000001009 implements MigrationInterface {
  async up(q: QueryRunner) {
    if (await fromInitialSchema(q, 'studio_drafts')) return
    await q.query(`
      CREATE TABLE studio_drafts (
        id text PRIMARY KEY, document jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
      );
    `)
  }

  async down(q: QueryRunner) {
    if (await fromInitialSchema(q, 'studio_drafts')) return
    await q.query(`DROP TABLE studio_drafts`)
  }
}
