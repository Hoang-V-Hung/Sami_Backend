import { Body, Controller, Get, Put, Inject, UseGuards } from '@nestjs/common'
import { StaffGuard } from '../auth/guards/staff.guard.js'
import { CurrentUser } from '../auth/decorators/current-user.decorator.js'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { Roles, RolesGuard } from '../roles/roles.guard.js'
import { Incidents } from './incidents.service.js'
import { SettingsService } from './settings.service.js'

@Controller()
export class SettingsController {
  constructor(
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(Incidents) private readonly incidents: Incidents,
  ) {}

  @Get('staff/incidents')
  @UseGuards(StaffGuard, RolesGuard)
  @Roles('admin')
  incidentsSummary() { return this.incidents.summary() }

  @Get('settings')
  read() { return this.settings.read() }

  @Get('staff/settings')
  @UseGuards(StaffGuard, RolesGuard)
  @Roles('admin')
  admin() { return this.settings.read() }

  @Put('staff/settings')
  @UseGuards(StaffGuard, RolesGuard)
  @Roles('admin')
  update(@Body() input: unknown, @CurrentUser() user: StaffUser) {
    return this.settings.update(input, user.identity ?? user.name)
  }
}
