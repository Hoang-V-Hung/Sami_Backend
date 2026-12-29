import type { MigrationInterface, QueryRunner } from 'typeorm'
import { fromInitialSchema } from '../config/initial-schema.js'

export class CreateProjectVersions1790000001007 implements MigrationInterface {
  async up(q: QueryRunner) {
    if (await fromInitialSchema(q, 'project_versions')) return
    await q.query(`
      CREATE TABLE project_versions (
        project_id text REFERENCES projects(id),
        revision int NOT NULL,
        snapshot jsonb NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY(project_id, revision),
        CHECK(snapshot->>'id'=project_id AND (snapshot->>'revision')::int=revision)
      );
      ALTER TABLE projects ADD CONSTRAINT project_current_version FOREIGN KEY(id,revision)
        REFERENCES project_versions(project_id,revision) DEFERRABLE INITIALLY DEFERRED;
    `)
  }

  async down(q: QueryRunner) {
    if (await fromInitialSchema(q, 'project_versions')) return
    await q.query(`ALTER TABLE projects DROP CONSTRAINT project_current_version; DROP TABLE project_versions`)
  }
}
