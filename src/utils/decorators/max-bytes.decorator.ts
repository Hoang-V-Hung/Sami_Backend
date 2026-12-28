import { SetMetadata } from '@nestjs/common'

export const BODY_LIMIT = Symbol('body-limit')
export const MaxBytes = (limit: number) => SetMetadata(BODY_LIMIT, limit)
