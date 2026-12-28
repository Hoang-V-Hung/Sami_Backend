import { UnprocessableEntityException } from '@nestjs/common'

export function fields(input: unknown, allowed: string[]): asserts input is Record<string, unknown> {
  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input) ||
    Object.keys(input).some((key) => !allowed.includes(key))
  ) {
    throw new UnprocessableEntityException('Dữ liệu không đúng cấu trúc.')
  }
}
