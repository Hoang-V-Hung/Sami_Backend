import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateRuntimeSettings1790000001022 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      CREATE TABLE runtime_settings (
        id text PRIMARY KEY,
        value jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      );
      INSERT INTO runtime_settings VALUES ('general','{"banner":"","trials":true,"rewards":true,"billing":true,"schools":true}',now());
    `)
  }

  async down(q: QueryRunner) {
    await q.query('DROP TABLE runtime_settings')
  }
}
