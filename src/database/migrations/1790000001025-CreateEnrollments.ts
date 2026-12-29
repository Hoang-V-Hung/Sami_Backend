import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateEnrollments1790000001025 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      CREATE TABLE enrollments (
        id uuid PRIMARY KEY,
        class_id uuid NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
        owner_id uuid NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
        created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(class_id,owner_id)
      );
    `)
  }

  async down(q: QueryRunner) {
    await q.query('DROP TABLE enrollments')
  }
}
