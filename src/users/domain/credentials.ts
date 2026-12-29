import { ConflictException, HttpException, UnauthorizedException, UnprocessableEntityException } from '@nestjs/common'
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { findMember, type Records } from './records.js'

const derive = promisify(scrypt)
export const token = () => randomBytes(24).toString('base64url')
export const digest = (text: string) => createHash('sha256').update(text).digest('hex')
export const invalid = (message = 'Hãy kiểm tra thông tin đã nhập.'): never => { throw new UnprocessableEntityException(message) }
export function nickname(name: unknown) {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 24) return invalid('Biệt danh cần từ 1 đến 24 ký tự.')
  return name.trim()
}
export function identityOf(value: unknown) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}
export async function passwordHash(value: unknown, salt = token()) {
  if (typeof value !== 'string' || value.trim().length < 8 || value.length > 128) return invalid('Mật khẩu cần từ 8 đến 128 ký tự.')
  const hash = await derive(value, salt, 64) as Buffer
  return salt + ':' + hash.toString('hex')
}
export async function matches(value: unknown, stored: string) {
  if (typeof value !== 'string' || value.length > 128) return false
  const [salt, hash] = stored.split(':')
  return timingSafeEqual(await derive(value, salt, 64) as Buffer, Buffer.from(hash, 'hex'))
}

export const demoLogins = { parent: 'phuhuynh', child: 'be.minh' } as const
export const isDemoLogin = (identity: string) => identity === demoLogins.parent || identity === demoLogins.child

export async function newMember(data: Records, input: { identity: unknown; name: unknown; password: unknown }) {
  const identity = identityOf(input.identity)
  if (!/^[a-z0-9][a-z0-9._-]{3,31}$/.test(identity)) return invalid('Tên đăng nhập cần 4–32 ký tự, dùng chữ không dấu, số, dấu chấm, gạch ngang hoặc gạch dưới.')
  if (findMember(data, m => m.identity === identity) || isDemoLogin(identity) || ['bientap','kiemduyet','quantri'].includes(identity)) {
    throw new ConflictException('Tên đăng nhập này đã được sử dụng.')
  }
  return { id: randomUUID(), name: nickname(input.name), identity, avatar: 0, notifications: false,
    created: new Date().toISOString(), secret: await passwordHash(input.password), saved: [] }
}

export const sessionHash = (header?: string) => digest(/^Bearer (\S+)$/i.exec(header ?? '')?.[1] ?? '')
export function authorize(data: Records, header?: string) {
  const session = data.sessions.find(s => s.hash === sessionHash(header))
  const current = session && findMember(data, m => m.id === session.owner)
  if (!current || current.family.deletion || current.member.deletion || current.family.disabled || current.member.disabled ||
      (current.member.role === 'child' && !current.member.consent)) {
    throw new UnauthorizedException('Phiên đã hết hạn hoặc quyền tham gia đã dừng. Vui lòng đăng nhập lại.')
  }
  return current
}

export class Attempts {
  private entries = new Map<string, { count: number; until: number }>()
  check(key: string, limit = 8) {
    const now = Date.now()
    for (const [k, entry] of this.entries) if (entry.until <= now) this.entries.delete(k)
    const attempts = this.entries.get(key) ?? { count: 0, until: now + 60_000 }
    this.entries.set(key, attempts)
    if (++attempts.count > limit) throw new HttpException('Bạn thử quá nhiều lần. Hãy đợi một phút.', 429)
  }
}
