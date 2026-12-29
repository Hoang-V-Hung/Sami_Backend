import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateAssignments1790000001026 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      CREATE TABLE assignments (
        id uuid PRIMARY KEY,
        class_id uuid NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
        project_id text NOT NULL REFERENCES projects(id),
        guide boolean NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(class_id,project_id)
      );
    `)
  }

  async down(q: QueryRunner) {
    await q.query('DROP TABLE assignments')
  }
}
