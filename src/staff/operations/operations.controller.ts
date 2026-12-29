import { JsonExample } from '../../utils/decorators/json-example.decorator.js'
import { Roles, RolesGuard } from '../../roles/roles.guard.js'
import { Body, Controller, Get, Inject, Put, Query, UseGuards } from '@nestjs/common'
import { StaffGuard } from '../../auth/guards/staff.guard.js'
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js'
import type { StaffUser } from '../../auth/domain/staff-user.js'
import { Operations } from './operations.service.js'

@Controller('staff/operations')
@UseGuards(StaffGuard, RolesGuard)
@Roles('admin')
export class OperationsController {
  constructor(@Inject(Operations) private readonly operations: Operations) {}

  @Get()
  list(@CurrentUser() user: StaffUser, @Query('view') view?: string, @Query('charts') charts?: string) {
    if (view === 'completions') return this.operations.completions(charts === '1')
    return this.operations.list(user)
  }

  @Get('report')
  report(@CurrentUser() user: StaffUser) {
    return this.operations.report(user)
  }

  @Put()
  @JsonExample({ id: 'editor01', action: 'lock' })
  change(@CurrentUser() user: StaffUser, @Body() input: unknown) {
    return this.operations.change(user, input)
  }
}
