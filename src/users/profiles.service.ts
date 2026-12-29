import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common'
import { avatars } from '../../shared/family.js'
import { readerAges } from '../../shared/lessons.js'
import { fields } from '../utils/dto/fields.js'
import { Accounts } from './accounts.service.js'
import { authorize, invalid, nickname } from './domain/credentials.js'
import { audit, profile } from './domain/records.js'
import { FamilyStore } from './infrastructure/persistence/family.store.js'

@Injectable()
export class Profiles {
  constructor(@Inject(FamilyStore) private readonly store: FamilyStore, @Inject(Accounts) private readonly accounts: Accounts) {}

  async children(header: string) {
    const parent = await this.accounts.current(header)
    if (parent.role !== 'parent') throw new ForbiddenException()
    return parent.children
  }

  async child(header: string, id: string) {
    const child = (await this.children(header)).find(c => c.id === id)
    if (!child) throw new NotFoundException('Không tìm thấy hồ sơ con.')
    return child
  }

  edit(header: string, input: unknown, childId?: string) {
    fields(input, childId ? ['name','avatar','age'] : ['name','avatar'])
    if (!Object.keys(input).length) return invalid()
    return this.store.transact(data => {
      const actor = authorize(data, header)
      if (data.demo || (childId && actor.member.role !== 'parent')) throw new ForbiddenException()
      const target = childId ? actor.family.children.find(c => c.id === childId) : actor.member
      if (!target) throw new NotFoundException('Không tìm thấy hồ sơ con.')
      if (target.deletion || (target.role === 'child' && !target.consent)) throw new ForbiddenException()
      if (input.name !== undefined) target.name = nickname(input.name)
      if (input.avatar !== undefined) {
        if (typeof input.avatar !== 'number' || !Number.isInteger(input.avatar) || !avatars[input.avatar]) return invalid()
        target.avatar = input.avatar
      }
      if (input.age !== undefined) {
        if (target.role !== 'child' || typeof input.age !== 'number' || !readerAges.includes(input.age)) return invalid()
        target.age = input.age
      }
      audit(data, actor.member.id, 'update-profile', target.id)
      const view = profile(data, actor)
      return childId && view.role === 'parent' ? view.children.find(c => c.id === childId) : view
    }, { header })
  }
}
