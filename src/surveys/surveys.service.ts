import { ForbiddenException, Inject, Injectable, UnprocessableEntityException } from '@nestjs/common'
import { InjectDataSource } from '@nestjs/typeorm'
import type { DataSource } from 'typeorm'
import { AuditEventRepository } from '../audit-logs/infrastructure/persistence/relational/repositories/audit-event.repository.js'
import { CompletionRepository } from '../game/infrastructure/persistence/relational/repositories/completion.repository.js'
import { Attempts, authorize } from '../users/domain/credentials.js'
import { FamilyStore } from '../users/infrastructure/persistence/family.store.js'
import { PrivateFields } from '../users/infrastructure/persistence/relational/mappers/private-fields.js'
import type { Contact } from '../../shared/survey.js'
import { parseCompletion } from './dto/completion.dto.js'
import { SurveyRepository } from './infrastructure/persistence/relational/repositories/survey.repository.js'

@Injectable()
export class SurveysService {
  private readonly attempts = new Attempts()

  constructor(
    @InjectDataSource() private readonly db: DataSource,
    @Inject(FamilyStore) private readonly family: FamilyStore,
    @Inject(PrivateFields) private readonly privateFields: PrivateFields,
    @Inject(SurveyRepository) private readonly surveys: SurveyRepository,
  ) {}

  async record(id: string, input: unknown, ip: string, header?: string) {
    this.attempts.check(ip, 120)
    const { story, revision, survey } = parseCompletion(input)
    const contact = survey?.contact
    const owner = contact && header ? await this.family.transact(data => {
      const { member } = authorize(data, header)
      if (member.role !== 'parent') throw new ForbiddenException('Chỉ phụ huynh được gửi thông tin liên hệ.')
      return data.demo ? undefined : member.id
    }, { header, readOnly: true }) : undefined
    await this.db.transaction(async tx => {
      await CompletionRepository.record(tx, id, story, revision)
      if (!survey) return
      await SurveyRepository.save(tx, id, {
        rating: survey.rating ?? null,
        highlight: survey.highlight ?? null,
        comment_body: survey.comment ? this.privateFields.seal('survey-comment:' + id, survey.comment) : null,
        contact: contact ? this.privateFields.seal('survey:' + id, contact) : null,
        owner_id: owner ?? null,
      })
    })
    return { ok: true }
  }

  async list(page: string, filter?: string) {
    if (!/^[1-9]\d{0,5}$/.test(page) || (filter && filter !== 'pending')) {
      throw new UnprocessableEntityException('Trang hoặc bộ lọc không hợp lệ.')
    }
    const { items, more } = await this.surveys.list(Number(page), filter === 'pending')
    return {
      items: items.map(({ comment_body, ...item }) => ({
        ...item,
        comment: comment_body ? this.privateFields.open<string>('survey-comment:' + item.id, comment_body) : null,
      })),
      more,
    }
  }

  contact(id: string, actor: string) {
    return this.db.transaction(async tx => {
      const payload = await SurveyRepository.contact(tx, id)
      const contact = this.privateFields.open<Contact | { channel: string }>('survey:' + id, payload)
      await AuditEventRepository.record(tx, actor, 'survey-contact', id)
      // Older encrypted records can be closed without returning retired contact details.
      return contact.channel === 'email' ? contact : { channel: 'legacy' }
    })
  }

  finish(id: string, actor: string, remove: boolean) {
    return this.db.transaction(async tx => {
      await SurveyRepository.finish(tx, id, remove)
      await AuditEventRepository.record(tx, actor, remove ? 'survey-delete' : 'survey-done', id)
      return { ok: true }
    })
  }
}
