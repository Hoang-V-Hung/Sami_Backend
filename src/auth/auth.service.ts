import { randomUUID } from 'node:crypto'
import { Injectable, UnauthorizedException } from '@nestjs/common'
import { names, type StaffUser } from './domain/staff-user.js'
import { parseLogin } from './dto/login.dto.js'

const accounts = new Map([
  ['be.minh', { name: 'Minh', role: 'child' }],
  ['phuhuynh', { name: 'Phụ huynh Minh', role: 'parent' }],
])

// Roles exist only on the server. A staff login never takes a client-provided role.
const staffRoles = new Map<string, StaffUser['role']>([
  ['bientap', 'editor'],
  ['kiemduyet', 'reviewer'],
  ['quantri', 'admin'],
])

function authenticate<T>(input: unknown, directory: Map<string, T>): T {
  const { identity, password } = parseLogin(input)
  const entry = directory.get(identity)
  if (!entry || password !== '12giay-demo') {
    throw new UnauthorizedException('Tài khoản hoặc mật khẩu mẫu không đúng.')
  }
  return entry
}

@Injectable()
export class AuthService {
  private readonly users = new Map<string, StaffUser>()

  login(input: unknown) {
    return authenticate(input, accounts)
  }

  loginStaff(input: unknown) {
    const role = authenticate(input, staffRoles)
    const user: StaffUser = { role, name: names.get(role)! }
    const token = randomUUID()
    this.users.set(token, user)
    return { token, user }
  }

  private token(header?: string) {
    return /^Bearer (\S+)$/i.exec(header ?? '')?.[1] ?? ''
  }

  lookup(header?: string) {
    return this.users.get(this.token(header))
  }

  logout(header: string) {
    this.users.delete(this.token(header))
    return { ok: true }
  }
}
