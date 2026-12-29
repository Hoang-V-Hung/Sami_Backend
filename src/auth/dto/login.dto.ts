import { UnauthorizedException } from '@nestjs/common'
import { fields } from '../../utils/dto/fields.js'

interface LoginDto {
  identity: string
  password: string
  remember: boolean
}

export function parseLogin(input: unknown): LoginDto {
  fields(input, ['identity', 'password', 'remember'])
  if (typeof input.identity !== 'string' || typeof input.password !== 'string' ||
      (input.remember !== undefined && typeof input.remember !== 'boolean')) {
    throw new UnauthorizedException('Tài khoản hoặc mật khẩu mẫu không đúng.')
  }
  return { identity: input.identity.trim().toLowerCase(), password: input.password, remember: input.remember === true }
}
