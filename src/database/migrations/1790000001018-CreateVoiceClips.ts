import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateVoiceClips1790000001018 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      CREATE TABLE voice_clips (
        id text PRIMARY KEY,
        voice text NOT NULL,
        audio bytea NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX recent_audio ON voice_clips(created_at);
    `)
  }

  async down(q: QueryRunner) {
    await q.query('DROP TABLE voice_clips')
  }
}
