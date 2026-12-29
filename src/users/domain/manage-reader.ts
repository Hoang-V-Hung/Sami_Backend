import { ForbiddenException, NotFoundException } from '@nestjs/common'
import { type Records, findMember, revoke } from './records.js'
import { invalid } from './credentials.js'

export function manageReader(data: Records, id: string, action: string) {
  const target = findMember(data, m => m.id === id)
  if (!target) throw new NotFoundException()
  const { member, family } = target
  const affected = member.role === 'parent' ? [member, ...member.children] : [member]
  switch (action) {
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
