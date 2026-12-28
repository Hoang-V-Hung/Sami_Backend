import { ForbiddenException, Inject, Injectable, UnauthorizedException, UnprocessableEntityException } from '@nestjs/common'
import { bookDocument } from '../../shared/blue-chair/document.js'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { JsonStore } from '../database/json-store.service.js'
import { validDocument, type StudioDoc } from './domain/document.js'

// The original, independent Studio sandbox remains separate from staff projects.
@Injectable()
export class StudioService {
  constructor(@Inject(JsonStore) private readonly store: JsonStore) {}

  private requireEditor(user: StaffUser | undefined) {
    if (!user) throw new UnauthorizedException('Vui lòng đăng nhập lại vào Studio.')
    if (user.role !== 'editor' && user.role !== 'admin') {
      throw new ForbiddenException('Chỉ biên tập viên và quản trị viên có quyền mở bản nháp Studio.')
    }
  }

  load(user: StaffUser | undefined) {
    this.requireEditor(user)
    return this.store.read<StudioDoc>('studio', bookDocument, validDocument)
  }

  save(user: StaffUser, doc: unknown) {
    this.requireEditor(user)
    if (!validDocument(doc)) throw new UnprocessableEntityException('Cấu trúc kịch bản không hợp lệ.')
    return this.store.save('studio', doc)
  }
}
