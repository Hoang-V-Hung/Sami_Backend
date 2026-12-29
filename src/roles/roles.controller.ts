import type { StaffUser } from '../auth/domain/staff-user.js'
import { CurrentUser } from '../auth/decorators/current-user.decorator.js'
import { Body, Param, Put, Controller, Get, Inject, UseGuards } from '@nestjs/common'
import { StaffGuard } from '../auth/guards/staff.guard.js'
import { Roles, RolesGuard } from './roles.guard.js'
import { RolesService } from './roles.service.js'

@Controller('staff/roles')
@UseGuards(StaffGuard, RolesGuard)
@Roles('admin')
export class RolesController {
  constructor(@Inject(RolesService) private readonly service: RolesService) {}

  @Put(':code/permissions')
  restrict(@CurrentUser() user: StaffUser, @Param('code') code:string, @Body() body:unknown) {
    return this.service.restrict(user.identity ?? user.name,code,body)
  }

  @Get()
  list() { return this.service.list() }
}
