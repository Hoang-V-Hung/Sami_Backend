import { SETTINGS, type Settings } from '../config/settings.js'
import { StudioDraftRepository } from './infrastructure/persistence/relational/repositories/studio-draft.repository.js'
import { ForbiddenException, Inject, Injectable, UnauthorizedException, UnprocessableEntityException } from '@nestjs/common'
import { bookDocument } from '../../shared/story.js'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { JsonStore } from '../database/json-store.service.js'
import { valid as validDocument } from '../../shared/schema.js'
import type { StudioDoc } from '../../shared/model.js'

// The original, independent Studio sandbox remains separate from staff projects.
@Injectable()
export class StudioService {
  constructor(@Inject(JsonStore) private readonly store: JsonStore,
    @Inject(SETTINGS) private readonly settings: Settings,
    @Inject(StudioDraftRepository) private readonly drafts: StudioDraftRepository) {}

  private requireEditor(user: StaffUser | undefined) {
    if (!user) throw new UnauthorizedException('Vui lòng đăng nhập lại vào Studio.')
    if (user.role !== 'editor' && user.role !== 'admin') {
      throw new ForbiddenException('Chỉ biên tập viên và quản trị viên có quyền mở bản nháp Studio.')
    }
  }

  async load(user: StaffUser | undefined) {
    this.requireEditor(user)
    if (this.settings.databaseUrl) return (await this.drafts.load()) ?? bookDocument()
    return this.store.read<StudioDoc>('studio', bookDocument, validDocument)
  }

  save(user: StaffUser, doc: unknown) {
    this.requireEditor(user)
    if (!validDocument(doc)) throw new UnprocessableEntityException('Cấu trúc kịch bản không hợp lệ.')
    if (this.settings.databaseUrl) return this.drafts.save(doc)
    return this.store.save('studio', doc)
  }
}
