import { ConflictException, ForbiddenException } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import type { Action } from '../../../shared/family.js'
import { restore, type Script } from '../../../shared/progress.js'
import type { Topic } from '../../../shared/topics.js'
import { invalid } from '../../users/domain/credentials.js'
import { audit, type Child, type Records } from '../../users/domain/records.js'

export interface Reading { script: Script; title: string; topic: Topic; revision: number }

export function study(data: Records, child: Child, input: Action, reading: Reading) {
  if (input.action !== 'resume' && input.action !== 'begin' && input.action !== 'progress' && input.action !== 'quiz') throw new ForbiddenException()
  const { script, revision, topic, title } = reading
  const at = new Date().toISOString()
  const existing = child.journeys.find(j => j.story === input.story)
  const stale = () => new ConflictException('Lượt chơi hoặc phiên bản truyện đã thay đổi. Hãy mở lại truyện.')
  if (input.action === 'begin') {
    if (input.assent !== true || (input.before !== undefined && typeof input.before !== 'boolean')) return invalid()
    if (input.revision !== revision) throw stale()
    child.journeys = child.journeys.filter(j => j.story !== input.story)
    child.journeys.unshift({ story: input.story, title, topic, at, revision, completed: existing?.completed ?? 0,
      attempt: randomUUID(), active: true, path: '', before: input.before })
    audit(data, child.id, 'assent', input.story)
    return
  }
  if (!existing || existing.revision !== revision || existing.attempt !== input.attempt) throw stale()
  if (input.action === 'resume') {
    if (!existing.active || !restore(script, existing.path)) throw stale()
    return
  }
  if (input.action === 'progress') {
    if (typeof input.path !== 'string' || !/^[mabn0-5]{1,50000}$/.test(input.path)) return invalid()
    if (existing.path === input.path) return
    if (!existing.active || !input.path.startsWith(existing.path)) throw stale()
    const position = restore(script, input.path)
    if (!position) return invalid('Không thể khôi phục đường đi này.')
    existing.path = input.path
    if (position.stage === 'end') {
      existing.active = false
      existing.completed++
      audit(data, child.id, 'finish', input.story)
    }
    existing.at = at
  } else {
    if (existing.active || !Number.isInteger(input.score) || input.score < 0 || input.score > input.total ||
      !Number.isInteger(input.total) || input.total < 1 || input.total > 3) return invalid()
    existing.score = input.score
    existing.total = input.total
  }
}
