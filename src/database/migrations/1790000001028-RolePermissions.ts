import type { MigrationInterface, QueryRunner } from 'typeorm'

export class RolePermissions1790000001028 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query("ALTER TABLE roles ADD COLUMN blocked text[] NOT NULL DEFAULT '{}'")
  }

  async down(q: QueryRunner) {
    await q.query('ALTER TABLE roles DROP COLUMN blocked')
  }
}
