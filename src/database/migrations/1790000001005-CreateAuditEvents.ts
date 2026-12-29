import type { MigrationInterface, QueryRunner } from 'typeorm'
import { fromInitialSchema } from '../config/initial-schema.js'

export class CreateAuditEvents1790000001005 implements MigrationInterface {
  async up(q: QueryRunner) {
    if (await fromInitialSchema(q, 'audit_events')) return
    await q.query(`
      CREATE TABLE audit_events (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        actor text NOT NULL, action text NOT NULL, target text NOT NULL,
        occurred_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX audit_target ON audit_events(target);
      CREATE INDEX audit_actor ON audit_events(actor);
    `)
  }

  async down(q: QueryRunner) {
    if (await fromInitialSchema(q, 'audit_events')) return
    await q.query(`DROP TABLE audit_events`)
  }
}
