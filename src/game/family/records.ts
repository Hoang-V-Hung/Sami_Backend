import { ForbiddenException } from '@nestjs/common'
import type { Journey, ParentView, ChildView, Reader, RecordSummary, Role, Student } from '../../../shared/family.js'

interface Member extends Reader {
  secret: string
  saved: string[]
  notifications: boolean
  disabled?: boolean
  created: string
}
export interface Child extends Member {
  role: 'child'
  age: number
  consent: boolean
  shared: boolean
  invited?: string
  suggestion?: string
  journeys: Journey[]
}
export interface Parent extends Member, Pick<ParentView, 'activities' | 'trial' | 'interest' | 'intention' | 'reminder'> {
  role: 'parent'
  recovery: string
  children: Child[]
  visits: string[]
  guides: string[]
}
export interface Ticket { id: string; owner: string; reason: string; at: string; resolved: boolean }
export interface Employee {
  identity: string
  secret: string
  role: 'admin' | 'reviewer' | 'editor'
  disabled: boolean
}
export interface Records {
  demo?: true
  employees?: Employee[]
  parents: Parent[]
  sessions: { hash: string; owner: string; expires: number }[]
  tickets: Ticket[]
  log: { at: string; actor: string; action: string; target: string }[]
}
export interface Principal { family: Parent; member: Child | Parent }
export function findMember(records: Records, match: (member: Member & { role: Role }) => boolean): Principal | undefined {
  for (const family of records.parents) {
    const member = match(family) ? family : family.children.find(match)
    if (member) return { family, member }
  }
}

function summary({ story, title, topic, at, active, completed }: Journey): RecordSummary {
  return { story, title, topic, at, active, completed }
}

function publicProfile({ id, name, identity, avatar, deletion }: Member): Reader {
  return { id, name, identity, avatar, deletion }
}

function linked(child: Child): Student {
  const { age, shared, consent, suggestion, invited } = child
  return { ...publicProfile(child), age, shared, consent, suggestion, invited,
    history: shared && consent ? child.journeys.map(summary) : undefined }
}

// Build each view from an explicit allowlist. A parent never receives private routes or quiz responses.
export function profile(records: Records, { member }: Principal): ParentView | ChildView {
  const tickets = records.tickets.filter(t => t.owner === member.id).map(({ id, at, reason, resolved }) => ({ id, at, reason, resolved }))
  const common = { ...publicProfile(member), demo: records.demo, saved: member.saved, notifications: member.notifications, tickets }
  if (member.role === 'child') {
    const { age, consent, shared, journeys, invited, suggestion } = member
    return { ...common, role: 'child', age, consent, shared, journeys, invited, suggestion }
  }
  const { interest, children, activities, trial, intention, reminder } = member
  return { ...common, role: 'parent', interest, children: children.map(linked), activities, trial, intention, reminder }
}
export function revoke(data: Records, id: string) {
  data.sessions = data.sessions.filter(s => s.owner !== id)
}
export function audit(data: Records, actor: string, action: string, target: string) {
  data.log.unshift({ at: new Date().toISOString(), actor, action, target })
}

export function authorizeDeletion(member: Child | Parent, child?: string) {
  if (child === undefined) return member
  const target = member.role === 'parent' && member.children.find(c => c.id === child)
  if (!target) throw new ForbiddenException()
  return target
}
