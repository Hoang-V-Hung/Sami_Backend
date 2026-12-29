import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateStorySurveys1790000001030 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      CREATE TABLE story_surveys (
        id uuid PRIMARY KEY REFERENCES story_completions(id),
        submitted_at timestamptz NOT NULL DEFAULT now(),
        rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 3),
        highlight text CHECK (highlight IN ('story','characters','art','voice','choices')),
        owner_id uuid REFERENCES reader_accounts(id) ON DELETE CASCADE,
        contact bytea,
        consented_at timestamptz,
        handled_at timestamptz,
        CHECK (contact IS NULL OR (consented_at IS NOT NULL AND handled_at IS NULL)),
        CHECK (owner_id IS NULL OR contact IS NOT NULL)
      );
      CREATE INDEX recent_surveys ON story_surveys(submitted_at DESC, id DESC);
      CREATE INDEX pending_contacts ON story_surveys(submitted_at DESC, id DESC) WHERE contact IS NOT NULL;
    `)
  }

  async down(q: QueryRunner) {
    await q.query('DROP TABLE story_surveys')
  }
}
