import { Body, Controller, Get, Inject, Put, UseGuards } from '@nestjs/common'
import { StaffGuard } from '../../auth/guards/staff.guard.js'
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js'
import type { StaffUser } from '../../auth/domain/staff-user.js'
import { Operations } from './operations.service.js'

@Controller('staff/operations')
@UseGuards(StaffGuard)
export class OperationsController {
  constructor(@Inject(Operations) private readonly operations: Operations) {}

  @Get()
  list(@CurrentUser() user: StaffUser) {
    return this.operations.list(user)
  }

  @Put()
  change(@CurrentUser() user: StaffUser, @Body() input: unknown) {
    return this.operations.change(user, input)
  }
}
