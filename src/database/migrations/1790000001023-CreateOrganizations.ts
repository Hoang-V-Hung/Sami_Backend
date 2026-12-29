import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateOrganizations1790000001023 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      CREATE TABLE organizations (
        id uuid PRIMARY KEY,
        name text NOT NULL,
        status text NOT NULL CHECK(status IN ('pending','active','paused')),
        expires_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        creator text NOT NULL
      );
    `)
  }

  async down(q: QueryRunner) {
    await q.query('DROP TABLE organizations')
  }
}
