import type { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateStoryCompletions1790000001029 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`
      CREATE TABLE story_completions (
        id uuid PRIMARY KEY,
        project_id text NOT NULL,
        revision int NOT NULL,
        completed_at timestamptz NOT NULL DEFAULT now(),
        FOREIGN KEY (project_id, revision) REFERENCES project_versions(project_id, revision)
      );
      CREATE INDEX completions_by_story ON story_completions(project_id, completed_at DESC);
    `)
  }

  async down(q: QueryRunner) {
    await q.query('DROP TABLE story_completions')
  }
}
