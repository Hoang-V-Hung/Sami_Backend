import type { MigrationInterface, QueryRunner } from 'typeorm'

export class LinkProjectTopic1790000001014 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      ALTER TABLE projects ADD COLUMN topic text GENERATED ALWAYS AS
        (coalesce(metadata->>'topic','friendship')) STORED;
      ALTER TABLE projects ADD CONSTRAINT project_topic FOREIGN KEY(topic) REFERENCES topics(code);
      CREATE INDEX published_topic ON projects(topic, updated_at DESC)
        WHERE status='published' AND archived_at IS NULL;
    `)
  }

  async down(q: QueryRunner) {
    await q.query(`ALTER TABLE projects DROP COLUMN topic`)
  }
}
