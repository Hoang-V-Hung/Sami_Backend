import type { MigrationInterface, QueryRunner } from 'typeorm'

export class TopicVisibility1790000001027 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      ALTER TABLE topics ADD COLUMN visible boolean NOT NULL DEFAULT true;
      CREATE UNIQUE INDEX unique_topic_name ON topics(lower(title));
      CREATE OR REPLACE VIEW sami_api.published WITH (security_barrier=true) AS
        SELECT id, revision, metadata->>'title' AS title, metadata->>'summary' AS summary,
          metadata->>'topic' AS topic, (metadata->>'chapterCount')::int AS chapter_count,
          (metadata->>'sceneCount')::int AS scene_count, updated_at
        FROM projects WHERE status='published' AND archived_at IS NULL
        AND EXISTS (SELECT 1 FROM topics t WHERE t.code=projects.topic AND t.visible);
    `)
  }

  async down(q: QueryRunner) {
    await q.query(`
      CREATE OR REPLACE VIEW sami_api.published WITH (security_barrier=true) AS
        SELECT id, revision, metadata->>'title' AS title, metadata->>'summary' AS summary,
          metadata->>'topic' AS topic, (metadata->>'chapterCount')::int AS chapter_count,
          (metadata->>'sceneCount')::int AS scene_count, updated_at
        FROM projects WHERE status='published' AND archived_at IS NULL;
      DROP INDEX unique_topic_name;
      ALTER TABLE topics DROP COLUMN visible;
    `)
  }
}
