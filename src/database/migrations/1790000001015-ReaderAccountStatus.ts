import type { MigrationInterface, QueryRunner } from 'typeorm'
import { PrivateFields } from '../../users/infrastructure/persistence/relational/mappers/private-fields.js'

export class ReaderAccountStatus1790000001015 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`ALTER TABLE reader_accounts ADD COLUMN disabled boolean NOT NULL DEFAULT false,
      ADD COLUMN deletion_requested_at timestamptz;
      CREATE INDEX reader_created ON reader_accounts(created_at DESC,id)`)
    // Backfill installations that already stored account state inside encrypted profiles.
    const fields = new PrivateFields(Buffer.from(process.env.FAMILY_DATA_KEY?.trim() ?? '', 'hex'))
    let cursor = '00000000-0000-0000-0000-000000000000'
    for (;;) {
      const rows = await q.query('SELECT id,profile FROM reader_accounts WHERE id>$1 ORDER BY id LIMIT 100', [cursor])
      if (!rows.length) break
      for (const row of rows) {
        const member = fields.open<{ disabled?: boolean; deletion?: string }>(row.id, row.profile)
        if (member.disabled || member.deletion) await q.query(
          'UPDATE reader_accounts SET disabled=$2, deletion_requested_at=$3 WHERE id=$1',
          [row.id, !!member.disabled, member.deletion ?? null])
        cursor = row.id
      }
    }
  }

  async down(q: QueryRunner) {
    await q.query('DROP INDEX reader_created; ALTER TABLE reader_accounts DROP COLUMN disabled, DROP COLUMN deletion_requested_at')
  }
}
