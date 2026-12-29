import { Permission } from '../roles/permission.js'
import { Body, Controller, Get, Inject, Param, Post, Put, UseGuards } from '@nestjs/common'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { CurrentUser } from '../auth/decorators/current-user.decorator.js'
import { StaffGuard } from '../auth/guards/staff.guard.js'
import { Roles, RolesGuard } from '../roles/roles.guard.js'
import { TopicsService } from './topics.service.js'

@Controller()
export class TopicsController {
  constructor(@Inject(TopicsService) private readonly service: TopicsService) {}

  @Get('topics')
  list() { return this.service.list() }

  @Get('staff/topics')
  @UseGuards(StaffGuard)
  all() { return this.service.list(true) }

  @Post('staff/topics')
  @UseGuards(StaffGuard,RolesGuard)
  @Roles('admin','editor')
  @Permission('topics')
  create(@CurrentUser() actor: StaffUser,@Body() body: unknown) {
    return this.service.save(actor.identity ?? actor.name,body)
  }

  @Put('staff/topics/:code')
  @UseGuards(StaffGuard,RolesGuard)
  @Roles('admin','editor')
  @Permission('topics')
  update(@CurrentUser() actor: StaffUser,@Param('code') code: string,@Body() body: unknown) {
    return this.service.save(actor.identity ?? actor.name,body,code)
  }
}
