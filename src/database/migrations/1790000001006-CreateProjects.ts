import type { MigrationInterface, QueryRunner } from 'typeorm'
import { fromInitialSchema } from '../config/initial-schema.js'

export class CreateProjects1790000001006 implements MigrationInterface {
  async up(q: QueryRunner) {
    if (await fromInitialSchema(q, 'projects')) return
    await q.query(`
      CREATE TABLE projects (
        id text PRIMARY KEY,
        revision int NOT NULL CHECK(revision > 0),
        status text NOT NULL CHECK(status IN ('draft','changes','review','approved','published')),
        metadata jsonb NOT NULL CHECK(metadata->>'id'=id),
        updated_at timestamptz NOT NULL,
        archived_at timestamptz
      );
      CREATE INDEX project_catalog ON projects(status, updated_at DESC) WHERE archived_at IS NULL;
    `)
  }

  async down(q: QueryRunner) {
    if (await fromInitialSchema(q, 'projects')) return
    await q.query(`DROP TABLE projects`)
  }
}
