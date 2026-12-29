import type { MigrationInterface, QueryRunner } from 'typeorm'
import { fromInitialSchema } from '../config/initial-schema.js'

export class CreateStaffAccounts1790000001003 implements MigrationInterface {
  async up(q: QueryRunner) {
    if (await fromInitialSchema(q, 'staff_accounts')) return
    await q.query(`
      CREATE TABLE staff_accounts (
        identity text PRIMARY KEY,
        role text NOT NULL CHECK(role IN ('editor','admin','reviewer')),
        password_hash text NOT NULL,
        disabled boolean NOT NULL DEFAULT false
      );
    `)
  }

  async down(q: QueryRunner) {
    if (await fromInitialSchema(q, 'staff_accounts')) return
    await q.query(`DROP TABLE staff_accounts`)
  }
}
