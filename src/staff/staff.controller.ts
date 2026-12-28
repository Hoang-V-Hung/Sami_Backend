import { Body, Controller, Get, HttpCode, Inject, Param, Post, Put, UseGuards } from '@nestjs/common'
import { MaxBytes } from '../utils/decorators/max-bytes.decorator.js'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { CurrentUser } from '../auth/decorators/current-user.decorator.js'
import { StaffGuard } from '../auth/guards/staff.guard.js'
import { StaffService } from './staff.service.js'

@Controller('staff')
@UseGuards(StaffGuard)
export class StaffController {
  constructor(@Inject(StaffService) private readonly staff: StaffService) {}

  @Get()
  dashboard(@CurrentUser() user: StaffUser) {
    return this.staff.dashboard(user)
  }

  @Get('projects/:id')
  project(@CurrentUser() user: StaffUser, @Param('id') id: string) {
    return this.staff.project(user, id)
  }

  @Post('projects')
  @HttpCode(200)
  @MaxBytes(8192)
  create(@CurrentUser() user: StaffUser, @Body() input: unknown) {
    return this.staff.create(user, input)
  }

  @Put('projects/:id')
  @MaxBytes(2 * 1024 * 1024)
  edit(@CurrentUser() user: StaffUser, @Param('id') id: string, @Body() input: unknown) {
    return this.staff.edit(user, id, input)
  }

  @Post('projects/:id/:action')
  @HttpCode(200)
  @MaxBytes(16384)
  transition(
    @CurrentUser() user: StaffUser,
    @Param('id') id: string,
    @Param('action') action: string,
    @Body() input: unknown,
  ) {
    return this.staff.transition(user, id, action, input)
  }

  @Post('reports/:id/resolve')
  @HttpCode(200)
  resolve(@CurrentUser() user: StaffUser, @Param('id') id: string) {
    return this.staff.resolve(user, id)
  }
}
