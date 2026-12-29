import type { MigrationInterface, QueryRunner } from 'typeorm'
import { fromInitialSchema } from '../config/initial-schema.js'

export class CreateContentReports1790000001008 implements MigrationInterface {
  async up(q: QueryRunner) {
    if (await fromInitialSchema(q, 'content_reports')) return
    await q.query(`
      CREATE TABLE content_reports (
        id text PRIMARY KEY, report jsonb NOT NULL, created_at timestamptz NOT NULL
      );
    `)
  }

  async down(q: QueryRunner) {
    if (await fromInitialSchema(q, 'content_reports')) return
    await q.query(`DROP TABLE content_reports`)
  }
}
