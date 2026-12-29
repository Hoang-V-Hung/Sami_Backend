import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateSubscriptions1790000001020 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      CREATE TABLE subscriptions (
        owner_id uuid PRIMARY KEY REFERENCES reader_accounts(id) ON DELETE CASCADE,
        plan_id text NOT NULL REFERENCES service_plans(id),
        expires_at timestamptz NOT NULL,
        renew boolean NOT NULL DEFAULT false
      );
    `)
  }

  async down(q: QueryRunner) {
    await q.query('DROP TABLE subscriptions')
  }
}
