import type { MigrationInterface, QueryRunner } from 'typeorm'

export class AddSurveyComments1790000001031 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      ALTER TABLE story_surveys
        ADD COLUMN comment_body bytea,
        ALTER COLUMN rating DROP NOT NULL,
        ADD CONSTRAINT survey_content_required CHECK (rating IS NOT NULL OR comment_body IS NOT NULL)
    `)
  }

  async down(q: QueryRunner) {
    await q.query(`
      ALTER TABLE story_surveys
        ALTER COLUMN rating SET NOT NULL,
        DROP CONSTRAINT survey_content_required,
        DROP COLUMN comment_body
    `)
  }
}
