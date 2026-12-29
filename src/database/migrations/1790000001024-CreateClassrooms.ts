import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateClassrooms1790000001024 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      CREATE TABLE classrooms (
        id uuid PRIMARY KEY,
        organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        name text NOT NULL,
        code text NOT NULL UNIQUE,
        created_at timestamptz NOT NULL DEFAULT now()
      );
    `)
  }

  async down(q: QueryRunner) {
    await q.query('DROP TABLE classrooms')
  }
}
