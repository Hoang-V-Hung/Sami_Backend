import type { MigrationInterface, QueryRunner } from 'typeorm'
import { fromInitialSchema } from '../config/initial-schema.js'

export class PublishedCatalog1790000001010 implements MigrationInterface {
  async up(q: QueryRunner) {
    if (await fromInitialSchema(q, 'sami_api.published')) return
    await q.query(`
      CREATE SCHEMA sami_api;
      CREATE VIEW sami_api.published WITH (security_barrier=true) AS
        SELECT id, revision, metadata->>'title' AS title, metadata->>'summary' AS summary,
          metadata->>'topic' AS topic, (metadata->>'chapterCount')::int AS chapter_count,
          (metadata->>'sceneCount')::int AS scene_count, updated_at
        FROM projects WHERE status='published' AND archived_at IS NULL;
      DO $grant$ BEGIN
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='sami_reader') THEN
          GRANT USAGE ON SCHEMA sami_api TO sami_reader;
          GRANT SELECT ON sami_api.published TO sami_reader;
        END IF;
      END $grant$;
      NOTIFY pgrst, 'reload schema';
    `)
  }

  async down(q: QueryRunner) {
    if (await fromInitialSchema(q, 'sami_api.published')) return
    await q.query(`DROP VIEW sami_api.published; DROP SCHEMA sami_api; NOTIFY pgrst, 'reload schema';`)
  }
}
