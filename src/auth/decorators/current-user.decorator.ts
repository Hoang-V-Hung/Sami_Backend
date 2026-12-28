import { createParamDecorator, type ExecutionContext } from '@nestjs/common'
import type { StaffRequest } from '../guards/staff.guard.js'

export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<StaffRequest>().staff,
)
