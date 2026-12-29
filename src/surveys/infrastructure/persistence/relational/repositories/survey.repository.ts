import { Injectable, NotFoundException } from '@nestjs/common'
import { InjectDataSource } from '@nestjs/typeorm'
import type { DataSource, EntityManager } from 'typeorm'
import { StorySurveyEntity } from '../entities/story-survey.entity.js'

type SurveyFields = Pick<StorySurveyEntity, 'rating' | 'highlight' | 'comment_body' | 'contact' | 'owner_id'>
type SurveyRow = Pick<StorySurveyEntity, 'id' | 'rating' | 'highlight' | 'comment_body'> & {
  at: Date
  handledAt: Date | null
  pending: boolean
  revision: number
  title: string
}

@Injectable()
export class SurveyRepository {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  static breakdown(tx: EntityManager): Promise<{ rating: number | null; highlight: string | null; total: number }[]> {
    return tx.query(`SELECT rating, highlight, count(*)::int AS total
      FROM story_surveys GROUP BY rating, highlight`)
  }

  static async save(tx: EntityManager, id: string, fields: SurveyFields) {
    await tx.query(`
      INSERT INTO story_surveys(id, rating, highlight, contact, owner_id, consented_at, comment_body)
      VALUES ($1, $2, $3, $4, $5, CASE WHEN $4::bytea IS NULL THEN NULL ELSE now() END, $6)
      ON CONFLICT (id) DO NOTHING`, [
      id, fields.rating, fields.highlight, fields.contact, fields.owner_id, fields.comment_body,
    ])
  }

  async list(page: number, pending: boolean) {
    const size = 20
    const rows = await this.db.query<SurveyRow[]>(`
      SELECT s.id, s.submitted_at AS at, s.rating, s.highlight, s.comment_body, s.handled_at AS "handledAt",
        s.contact IS NOT NULL AS pending, c.revision, v.snapshot->>'title' AS title
      FROM story_surveys s JOIN story_completions c ON c.id=s.id
      JOIN project_versions v ON v.project_id=c.project_id AND v.revision=c.revision
      WHERE ($1::boolean = false OR s.contact IS NOT NULL)
      ORDER BY s.submitted_at DESC, s.id DESC LIMIT $2 OFFSET $3`, [pending, size + 1, (page - 1) * size])
    return { items: rows.slice(0, size), more: rows.length > size }
  }

  static async contact(tx: EntityManager, id: string) {
    const record = await tx.findOneBy(StorySurveyEntity, { id })
    if (!record?.contact) throw new NotFoundException('Không còn thông tin liên hệ.')
    return record.contact
  }

  static async finish(tx: EntityManager, id: string, remove: boolean) {
    const result = remove
      ? await tx.delete(StorySurveyEntity, { id })
      : await tx.createQueryBuilder().update(StorySurveyEntity)
        .set({ contact: null, owner_id: null, handled_at: () => 'now()' })
        .where('id = :id AND contact IS NOT NULL', { id }).execute()
    if (!result.affected) throw new NotFoundException('Phản hồi đã được xử lý hoặc đã xóa.')
  }
}
