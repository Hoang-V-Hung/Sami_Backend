import type { MigrationInterface, QueryRunner } from 'typeorm'

export class LinkAccountRoles1790000001013 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      ALTER TABLE staff_accounts ADD CONSTRAINT staff_role FOREIGN KEY(role) REFERENCES roles(code);
      ALTER TABLE staff_sessions ADD CONSTRAINT session_role FOREIGN KEY(role) REFERENCES roles(code);
      ALTER TABLE reader_accounts ADD COLUMN role text GENERATED ALWAYS AS
        (CASE WHEN parent_id IS NULL THEN 'parent' ELSE 'child' END) STORED;
      ALTER TABLE reader_accounts ADD CONSTRAINT reader_role FOREIGN KEY(role) REFERENCES roles(code);
    `)
  }

  async down(q: QueryRunner) {
    await q.query(`ALTER TABLE reader_accounts DROP COLUMN role;
      ALTER TABLE staff_sessions DROP CONSTRAINT session_role;
      ALTER TABLE staff_accounts DROP CONSTRAINT staff_role;`)
  }
}
