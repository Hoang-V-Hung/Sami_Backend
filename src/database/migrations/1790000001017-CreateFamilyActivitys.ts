import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateFamilyActivitys1790000001017 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      CREATE TABLE family_activities (
        id uuid PRIMARY KEY,
        owner_id uuid NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
        created_at timestamptz NOT NULL,
        payload bytea NOT NULL
      );
      CREATE INDEX activities_by_owner ON family_activities(owner_id,created_at DESC);
    `)
  }

  async down(q: QueryRunner) {
    await q.query('DROP TABLE family_activities')
  }
}
