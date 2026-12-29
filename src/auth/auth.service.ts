import { SETTINGS, type Settings } from '../config/settings.js'
import { SessionRepository } from '../session/infrastructure/persistence/session.repository.js'
import { StaffAccountRepository } from '../employees/infrastructure/persistence/relational/repositories/staff-account.repository.js'
import { randomUUID } from 'node:crypto'
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common'
import { names, type StaffUser } from './domain/staff-user.js'
import { staffSessionMs } from './staff-session.js'
import { parseLogin } from './dto/login.dto.js'
import { FamilyStore } from '../users/infrastructure/persistence/family.store.js'
import { Attempts, digest, matches } from '../users/domain/credentials.js'

export const builtins = new Map<string, StaffUser['role']>([
  ['bientap', 'editor'], ['kiemduyet', 'reviewer'], ['quantri', 'admin'],
])

@Injectable()
export class AuthService {
  private readonly users = new Map<string, { user: StaffUser; expires: number }>()
  private readonly attempts = new Attempts()
  private readonly sessions?: SessionRepository

  constructor(@Inject(FamilyStore) private readonly store: FamilyStore,
    @Inject(StaffAccountRepository) private readonly accounts: StaffAccountRepository,
    @Inject(SessionRepository) sessions: SessionRepository, @Inject(SETTINGS) settings: Settings) {
    if (settings.databaseUrl) this.sessions = sessions
  }

  async loginStaff(input: unknown) {
    const { identity, password, remember } = parseLogin(input)
    this.attempts.check(identity, 12)
    let passwordHash: string | undefined
    let role = builtins.get(identity)
    const denied = () => new UnauthorizedException('Tài khoản hoặc mật khẩu không đúng.')
    if (role) {
      const local = process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1'
      const expected = process.env['STAFF_' + role.toUpperCase() + '_PASSWORD'] || (local ? '12giay-demo' : '')
      if (!expected || password !== expected) throw denied()
    } else {
      const employee = this.sessions ? await this.accounts.credentials(identity) :
        await this.store.transact(d => d.employees?.find(e => e.identity === identity), { readOnly: true })
      if (!employee || employee.disabled || !(await matches(password, employee.secret))) throw denied()
      role = employee.role
      passwordHash = employee.secret
    }
    const user: StaffUser = { role, name: names.get(role)!, identity }
    const token = randomUUID()
    const expires = Date.now() + staffSessionMs
    if (this.sessions) await this.sessions.issue(digest(token), user, expires, passwordHash)
    else {
      for (const [id, session] of this.users) if (session.expires <= Date.now()) this.users.delete(id)
      this.users.set(token, { user, expires })
    }
    return { token, user, remember }
  }

  private token(header?: string) {
    return /^Bearer (\S+)$/i.exec(header ?? '')?.[1] ?? ''
  }

  async lookup(header?: string) {
    const token = this.token(header)
    if (!token) return
    if (this.sessions) return this.sessions.lookup(digest(token))
    const session = this.users.get(token)
    return session && session.expires > Date.now() ? session.user : undefined
  }

  revoke(identity: string) {
    for (const [id, session] of this.users) if (session.user.identity === identity) this.users.delete(id)
  }

  async logout(header: string) {
    if (this.sessions) await this.sessions.logout(digest(this.token(header)))
    else this.users.delete(this.token(header))
    return { ok: true }
  }
}
