import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateTopics1790000001012 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      CREATE TABLE topics (code text PRIMARY KEY, title text NOT NULL);
      INSERT INTO topics(code,title) VALUES ('friendship','Tình bạn'),('emotion','Cảm xúc'),('communication','Giao tiếp');
    `)
  }

  async down(q: QueryRunner) {
    await q.query(`DROP TABLE topics`)
  }
}
