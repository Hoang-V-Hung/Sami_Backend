import { ConflictException } from '@nestjs/common'
import type { EntityManager } from 'typeorm'

export class CompletionRepository {
  // The end screen and the optional form can arrive in either order.
  static async record(tx: EntityManager, id: string, story: string, revision: number) {
    const inserted = await tx.query(`
      INSERT INTO story_completions(id, project_id, revision)
      SELECT $1, id, revision FROM sami_api.published WHERE id=$2 AND revision=$3
      ON CONFLICT (id) DO NOTHING RETURNING id`, [id, story, revision])
    if (inserted.length) return
    const [existing] = await tx.query(
      'SELECT 1 FROM story_completions WHERE id=$1 AND project_id=$2 AND revision=$3',
      [id, story, revision],
    )
    if (!existing) throw new ConflictException('Phiên bản truyện này không còn được phát hành.')
  }

  static daily(tx: EntityManager): Promise<{ date: string; total: number }[]> {
    return tx.query(`
      WITH dates AS (
        SELECT (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - n AS day
        FROM generate_series(0, 29) n
      ), totals AS (
        SELECT (completed_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day, count(*)::int AS total
        FROM story_completions
        WHERE completed_at >= (SELECT min(day)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh' FROM dates)
        GROUP BY 1
      )
      SELECT to_char(day, 'YYYY-MM-DD') AS date, coalesce(total, 0) AS total
      FROM dates LEFT JOIN totals USING(day) ORDER BY day`)
  }

  static async summary(tx: EntityManager) {
    const stories: { id: string; title: string; total: number; today: number }[] = await tx.query(`
      SELECT p.id, p.metadata->>'title' AS title, coalesce(c.total,0) AS total, coalesce(c.today,0) AS today
      FROM projects p LEFT JOIN (
        SELECT project_id, count(*)::int AS total,
          (count(*) FILTER (WHERE completed_at >= date_trunc('day', now(), 'Asia/Ho_Chi_Minh')))::int AS today
        FROM story_completions GROUP BY project_id
      ) c ON p.id=c.project_id
      WHERE c.project_id IS NOT NULL OR p.id IN (SELECT id FROM sami_api.published)
      ORDER BY total DESC, p.id`)
    return {
      total: stories.reduce((n, s) => n + s.total, 0),
      today: stories.reduce((n, s) => n + s.today, 0),
      stories,
    }
  }
}
