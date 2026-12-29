import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateRoles1790000001011 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      CREATE TABLE roles (
        code text PRIMARY KEY,
        title text NOT NULL,
        portal text NOT NULL CHECK(portal IN ('family','staff'))
      );
      INSERT INTO roles(code,title,portal) VALUES
        ('parent','Phụ huynh','family'),('child','Học sinh','family'),
        ('editor','Biên tập viên','staff'),('reviewer','Kiểm duyệt viên','staff'),('admin','Quản trị viên','staff');
    `)
  }

  async down(q: QueryRunner) {
    await q.query(`DROP TABLE roles`)
  }
}
