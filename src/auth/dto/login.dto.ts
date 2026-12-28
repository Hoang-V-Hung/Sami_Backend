import { UnauthorizedException } from '@nestjs/common'
import { fields } from '../../utils/dto/fields.js'

export interface LoginDto {
  identity: string
  password: string
}

export function parseLogin(input: unknown): LoginDto {
  fields(input, ['identity', 'password'])
  if (typeof input.identity !== 'string' || typeof input.password !== 'string') {
    throw new UnauthorizedException('Tài khoản hoặc mật khẩu mẫu không đúng.')
  }
  return { identity: input.identity.trim().toLowerCase(), password: input.password }
}
