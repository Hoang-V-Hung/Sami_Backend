import type { EntityManager } from 'typeorm'
import { SettingsService } from '../settings/settings.service.js'
import { SETTINGS, type Settings } from '../config/settings.js'
import { ForbiddenException, Inject, Injectable } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { avatars, supportReasons, type Action } from '../../shared/family.js'
import { previewSample } from '../../shared/stories/index.js'
import { playable } from '../../shared/chapters.js'
import { original, story } from '../../shared/stories/blue-chair.js'
import { ProjectsService } from '../projects/projects.service.js'
import { fields } from '../utils/dto/fields.js'
import { audit, authorizeDeletion, profile, revoke } from './domain/records.js'
import { FamilyStore } from './infrastructure/persistence/family.store.js'
import { authorize, invalid, nickname } from './domain/credentials.js'
import { parenting } from './domain/parent.js'
import { study, type Reading } from '../game/domain/journey.js'

@Injectable()
export class FamilyService {
  constructor(@Inject(FamilyStore) private readonly store: FamilyStore,
    @Inject(SettingsService) private readonly flags: SettingsService,
    @Inject(SETTINGS) private readonly settings: Settings,
    @Inject(ProjectsService) private readonly projects: ProjectsService) {}

  private async reading(tx: EntityManager | undefined, header: string, id: string, age = 15): Promise<Reading> {
    if (typeof id !== 'string') return invalid()
    if (!this.settings.databaseUrl && id === original.id) return { script: { book: story }, title: original.title, revision: original.revision, topic: original.topic }
    const sample = !this.settings.databaseUrl && previewSample(id)
    if (sample) {
      return { script: sample.script, title: sample.doc.title,
        topic: sample.topic, revision: sample.revision }
    }
    const project = await this.projects.publicProject(id,header,tx)
    if (age < (project.education?.minimumAge ?? 10)) throw new ForbiddenException('Truyện chưa phù hợp với độ tuổi hồ sơ.')
    return { script: playable(project.doc, project.summary, true, id), title: project.title,
      topic: project.topic ?? 'friendship', revision: project.revision }
  }

  change(header: string, input: Action) {
    return this.store.transact(async (data,tx) => {
      const current = authorize(data, header)
      const { member } = current
      if (!input || typeof input !== 'object' || Array.isArray(input)) return invalid()
      if (data.demo && ['profile', 'child', 'access', 'consent', 'withdraw', 'delete', 'trial', 'cancel-trial', 'support'].includes(input.action)) {
        throw new ForbiddenException('Vui lòng đăng ký tài khoản riêng để sử dụng chức năng này.')
      }
      const age = member.role === 'child' ? member.age : 15
      const now = new Date().toISOString()
      switch (input.action) {
        case 'profile':
          if (!Number.isInteger(input.avatar) || !avatars[input.avatar]) return invalid()
          member.name = nickname(input.name)
          member.avatar = input.avatar
          break
        case 'read':
          if (!Array.isArray(input.ids) || input.ids.length > 40 ||
            input.ids.some(id => typeof id !== 'string' || !/^[a-z0-9:._-]{1,100}$/i.test(id))) return invalid()
          member.seen = [...new Set([...input.ids, ...member.seen ?? []])].slice(0,100)
          break
        case 'notifications':
          if (typeof input.enabled !== 'boolean') return invalid()
          member.notifications = input.enabled
          break
        case 'support':
          if (!supportReasons.includes(input.reason) || (member.role === 'child' && supportReasons.indexOf(input.reason) < 2)) return invalid()
          data.tickets.unshift({ owner: member.id, at: now, reason: input.reason, id: randomUUID(), resolved: false })
          break
        case 'save':
          if (member.saved.includes(input.story)) member.saved = member.saved.filter(id => id !== input.story)
          else { await this.reading(tx, header, input.story, age); member.saved.push(input.story) }
          break
        case 'delete': {
          const target = authorizeDeletion(member, input.child)
          target.deletion = now
          audit(data, member.id, 'request-delete', target.id)
          if (target.role === 'child') {
            target.shared = target.consent = false
            delete target.invited
            revoke(data, target.id)
            if (target === member) return { ended: true as const }
          } else {
            for (const m of [target, ...target.children]) revoke(data, m.id)
            return { ended: true as const }
          }
          break
        }
        case 'withdraw':
          if (member.role !== 'child') throw new ForbiddenException()
          member.consent = member.shared = false
          delete member.invited
          revoke(data, member.id)
          audit(data, member.id, 'withdraw', member.id)
          return { ended: true as const }
        case 'share':
          if (member.role !== 'child') throw new ForbiddenException()
          if (typeof input.enabled !== 'boolean') return invalid()
          member.shared = input.enabled
          break
        case 'invite':
          if (member.role !== 'child') throw new ForbiddenException()
          await this.reading(tx, header, input.story, age)
          member.invited = member.invited === input.story ? undefined : input.story
          break
        case 'begin':
        case 'resume':
        case 'progress':
        case 'quiz':
          if (member.role !== 'child') throw new ForbiddenException()
          fields(input, input.action === 'resume' ? ['action','story','attempt'] : input.action === 'progress' ? ['action','story','attempt','path'] :
            input.action === 'begin' ? ['action','story','revision','assent','before'] : ['action','story','attempt','score','total'])
          study(data, member, input, await this.reading(tx, header, input.story, age))
          break
        default:
          if (member.role !== 'parent') throw new ForbiddenException()
          if (input.action === 'trial') await this.flags.require('trials',tx)
          if (input.action === 'activity') await this.reading(tx, header, input.data?.story)
          if (input.action === 'suggest') await this.reading(tx, header, input.story, member.children.find(c => c.id === input.child)?.age)
          if (input.action === 'guide') await this.reading(tx, header, input.story)
          await parenting(data, member, input)
      }
      return profile(data, current)
    }, { header })
  }
}
