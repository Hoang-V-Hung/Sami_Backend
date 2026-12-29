import { channels } from '../../shared/services.js'
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common'
import { fields } from '../utils/dto/fields.js'
import { audit, findMember, profile, revoke, type Principal, type Records } from './domain/records.js'
import { Attempts, authorize, digest, identityOf, invalid, isDemoLogin, matches, newMember, passwordHash, sessionHash, token } from './domain/credentials.js'
import { demoPrefix, FamilyStore } from './infrastructure/persistence/family.store.js'

function issue(data: Records, current: Principal, recovery?: string) {
  const access = (data.demo ? demoPrefix : '') + token()
  const { member, family } = current
  const day = new Date().toISOString().slice(0, 10)
  if (!family.visits.includes(day)) family.visits.push(day)
  data.sessions.push({ hash: digest(access), owner: member.id, expires: Date.now() + 8 * 3600_000 })
  return { token: access, profile: profile(data, current), recovery }
}

@Injectable()
export class Accounts {
  private readonly attempts = new Attempts()
  constructor(@Inject(FamilyStore) private readonly store: FamilyStore) {}

  signIn(input: unknown, ip: string, mode: 'register' | 'login' | 'recover') {
    fields(input, mode === 'register' ? ['identity','password','name','guardian','channel']
      : mode === 'recover' ? ['identity','password','recovery'] : ['identity','password'])
    const identity = identityOf(input.identity)
    this.attempts.check('ip:' + ip, 48)
    this.attempts.check('identity:' + digest(identity))
    return this.store.transact(async data => {
      if (mode === 'register') {
        if (input.guardian !== true) return invalid('Cần xác nhận vai trò phụ huynh hoặc người giám hộ.')
        const member = await newMember(data, { name: input.name, identity, password: input.password })
        const recovery = token()
        const channel = typeof input.channel === 'string' && channels.find(c => c === input.channel)
        if (input.channel && !channel) return invalid()
        const family = { ...member, channel: channel || undefined, role: 'parent' as const, recovery: digest(recovery), children: [],
          activities: [], guides: [], visits: [] }
        data.parents.push(family)
        audit(data, member.id, 'register', member.id)
        return issue(data, { family, member: family }, recovery)
      }
      const current = findMember(data, m => m.identity === identity)
      const denied = () => new UnauthorizedException('Thông tin đăng nhập không đúng hoặc quyền truy cập đã dừng.')
      if (!current || current.family.deletion || current.member.deletion || current.family.disabled || current.member.disabled) throw denied()
      const { member } = current
      if (mode === 'recover') {
        if (data.demo || member.role !== 'parent' || typeof input.recovery !== 'string' || digest(input.recovery.trim()) !== member.recovery) throw denied()
        for (const child of member.children) {
          if (await matches(input.password, child.secret)) return invalid('Hãy chọn mật khẩu khác mật khẩu của con.')
        }
        const recovery = token()
        member.secret = await passwordHash(input.password)
        member.recovery = digest(recovery)
        revoke(data, member.id)
        audit(data, member.id, 'recover', member.id)
        return issue(data, current, recovery)
      }
      if (!(await matches(input.password, member.secret)) || (member.role === 'child' && !member.consent)) throw denied()
      return issue(data, current)
    }, { identity, demo: mode !== 'register' && isDemoLogin(identity) })
  }

  current(header: string) {
    return this.store.transact(data => profile(data, authorize(data, header)), { header, readOnly: true })
  }

  logout(header: string) {
    return this.store.transact(data => {
      data.sessions = data.sessions.filter(s => s.hash !== sessionHash(header))
      return { ok: true }
    }, { header })
  }
}
