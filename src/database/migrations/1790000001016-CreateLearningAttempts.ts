import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateLearningAttempts1790000001016 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      CREATE TABLE learning_attempts (
        id uuid PRIMARY KEY,
        owner_id uuid NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
        project_id text NOT NULL,
        revision int NOT NULL,
        updated_at timestamptz NOT NULL,
        completed boolean NOT NULL,
        payload bytea NOT NULL
      );
      CREATE INDEX attempts_by_child ON learning_attempts(owner_id,project_id,updated_at DESC);
    `)
  }

  async down(q: QueryRunner) {
    await q.query('DROP TABLE learning_attempts')
  }
}
