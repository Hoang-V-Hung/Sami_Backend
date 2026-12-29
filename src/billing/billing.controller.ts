import { Body, Controller, Get, Headers, Inject, Post, Put, UseGuards } from '@nestjs/common'
import { StaffGuard } from '../auth/guards/staff.guard.js'
import { CurrentUser } from '../auth/decorators/current-user.decorator.js'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { Roles, RolesGuard } from '../roles/roles.guard.js'
import { BillingService } from './billing.service.js'

@Controller('family/membership')
export class MembershipController {
  constructor(@Inject(BillingService) private readonly billing: BillingService) {}

  @Get()
  info(@Headers('authorization') token: string) { return this.billing.membership(token) }

  @Post('simulations')
  pay(@Headers('authorization') token: string, @Body() body: unknown) { return this.billing.simulate(token,body) }

  @Put('cancel')
  cancel(@Headers('authorization') token: string) { return this.billing.cancel(token) }
}

@Controller('staff/billing')
@UseGuards(StaffGuard, RolesGuard)
@Roles('admin')
export class PlansController {
  constructor(@Inject(BillingService) private readonly billing: BillingService) {}

  @Get()
  list() { return this.billing.overview() }

  @Put('plans')
  edit(@CurrentUser() user: StaffUser, @Body() input: unknown) {
    return this.billing.update(user.identity ?? user.name, input)
  }
}
