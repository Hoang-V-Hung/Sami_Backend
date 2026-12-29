import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreatePayments1790000001021 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      CREATE TABLE payments (
        id uuid PRIMARY KEY,
        owner_id uuid NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
        plan_id text NOT NULL REFERENCES service_plans(id),
        amount int NOT NULL CHECK(amount>=0),
        coupon text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        expires_at timestamptz NOT NULL,
        simulated boolean NOT NULL DEFAULT true
      );
      CREATE INDEX payments_by_owner ON payments(owner_id,created_at DESC);
    `)
  }

  async down(q: QueryRunner) {
    await q.query('DROP TABLE payments')
  }
}
