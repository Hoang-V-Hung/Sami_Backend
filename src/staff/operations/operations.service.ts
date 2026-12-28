import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common'
import { FamilyStore } from '../../game/family/store.js'
import { type Employee, type Records, audit, findMember, revoke } from '../../game/family/records.js'
import { invalid, passwordHash } from '../../game/family/credentials.js'
import { AuthService, builtins } from '../../auth/auth.service.js'
import type { StaffUser } from '../../auth/domain/staff-user.js'
import { fields } from '../../utils/dto/fields.js'
import { overview } from './overview.js'

function manage(data: Records, id: string, action: string, date?: unknown) {
  if (action === 'resolve') {
    const ticket = data.tickets.find(t => t.id === id)
    if (!ticket) throw new NotFoundException()
    ticket.resolved = true
    return
  }
  const target = findMember(data, m => m.id === id)
  if (!target) throw new NotFoundException()
  const { member, family } = target
  const affected = member.role === 'parent' ? [member, ...member.children] : [member]
  switch (action) {
    case 'confirm':
    case 'complete': {
      const trial = family.trial
      if (member !== family || !trial || trial.date !== date || trial.status !== (action === 'confirm' ? 'pending' : 'confirmed')) {
        throw new ConflictException('Phiên đã thay đổi. Hãy tải lại danh sách.')
      }
      trial.status = action === 'confirm' ? 'confirmed' : 'done'
      break
    }
    case 'disable':
    case 'enable':
      member.disabled = action === 'disable'
      if (member.disabled) for (const m of affected) revoke(data, m.id)
      break
    case 'erase': {
      if (!member.deletion) throw new ForbiddenException('Chỉ xóa khi có yêu cầu từ chủ hồ sơ.')
      const ids = new Set(affected.map(m => m.id))
      data.sessions = data.sessions.filter(s => !ids.has(s.owner))
      data.tickets = data.tickets.filter(t => !ids.has(t.owner))
      data.log = data.log.filter(entry => !ids.has(entry.actor) && !ids.has(entry.target))
      if (member === family) data.parents = data.parents.filter(p => p !== family)
      else family.children = family.children.filter(c => c !== member)
      break
    }
    default: return invalid()
  }
}

@Injectable()
export class Operations {
  constructor(@Inject(FamilyStore) private readonly store: FamilyStore, @Inject(AuthService) private readonly auth: AuthService) {}

  list(user: StaffUser) {
    if (user.role !== 'admin') throw new ForbiddenException()
    return this.store.transact(overview, { readOnly: true })
  }

  async change(user: StaffUser, input: unknown) {
    if (user.role !== 'admin') throw new ForbiddenException()
    fields(input, ['id','action','password','role','date'])
    const { id, action, role, password } = input
    if (typeof id !== 'string' || typeof action !== 'string') return invalid()
    const result = await this.store.transact(async data => {
      if (action === 'employee' || action === 'lock' || action === 'unlock') {
        if (!/^[a-z0-9][a-z0-9._-]{3,31}$/.test(id) || builtins.has(id) || user.identity === id) return invalid()
        const staff = data.employees ??= []
        const current = staff.find(e => e.identity === id)
        if (action === 'employee') {
          if (role !== 'admin' && role !== 'editor' && role !== 'reviewer') return invalid()
          const secret = current && !password ? current.secret : await passwordHash(password)
          const member: Employee = { identity: id, role, secret, disabled: current?.disabled ?? false }
          if (current) Object.assign(current, member)
          else staff.push(member)
        } else if (current) current.disabled = action === 'lock'
        else throw new NotFoundException()
      } else manage(data, id, action, input.date)
      audit(data, user.identity ?? user.name, action, id)
      return overview(data)
    })
    if (['employee','lock','unlock'].includes(action)) this.auth.revoke(id)
    return result
  }
}
