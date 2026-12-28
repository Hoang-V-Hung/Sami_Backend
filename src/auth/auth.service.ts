import { randomUUID } from 'node:crypto'
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common'
import { names, type StaffUser } from './domain/staff-user.js'
import { parseLogin } from './dto/login.dto.js'
import { FamilyStore } from '../game/family/store.js'
import { Attempts, matches } from '../game/family/credentials.js'

export const builtins = new Map<string, StaffUser['role']>([
  ['bientap', 'editor'], ['kiemduyet', 'reviewer'], ['quantri', 'admin'],
])

@Injectable()
export class AuthService {
  private readonly users = new Map<string, { user: StaffUser; expires: number }>()
  private readonly attempts = new Attempts()
  constructor(@Inject(FamilyStore) private readonly store: FamilyStore) {}

  async loginStaff(input: unknown) {
    const { identity, password } = parseLogin(input)
    this.attempts.check(identity, 12)
    let role = builtins.get(identity)
    const denied = () => new UnauthorizedException('Tài khoản hoặc mật khẩu không đúng.')
    if (role) {
      const local = process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1'
      const expected = process.env['STAFF_' + role.toUpperCase() + '_PASSWORD'] || (local ? '12giay-demo' : '')
      if (!expected || password !== expected) throw denied()
    } else {
      const employee = await this.store.transact(d => d.employees?.find(e => e.identity === identity), { readOnly: true })
      if (!employee || employee.disabled || !(await matches(password, employee.secret))) throw denied()
      role = employee.role
    }
    const user: StaffUser = { role, name: names.get(role)!, identity }
    const token = randomUUID()
    for (const [id, session] of this.users) if (session.expires <= Date.now()) this.users.delete(id)
    this.users.set(token, { user, expires: Date.now() + 8 * 3600_000 })
    return { token, user }
  }

  private token(header?: string) {
    return /^Bearer (\S+)$/i.exec(header ?? '')?.[1] ?? ''
  }

  lookup(header?: string) {
    const session = this.users.get(this.token(header))
    return session && session.expires > Date.now() ? session.user : undefined
  }

  revoke(identity: string) {
    for (const [id, session] of this.users) if (session.user.identity === identity) this.users.delete(id)
  }

  logout(header: string) {
    this.users.delete(this.token(header))
    return { ok: true }
  }
}
