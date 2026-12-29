import { JsonExample } from '../utils/decorators/json-example.decorator.js'
import { Body, Controller, DefaultValuePipe, Delete, Get, HttpCode, Inject, Param, ParseIntPipe,
  ParseUUIDPipe, Patch, Query, UseGuards } from '@nestjs/common'
import { StaffGuard } from '../auth/guards/staff.guard.js'
import { CurrentUser } from '../auth/decorators/current-user.decorator.js'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { fields } from '../utils/dto/fields.js'
import { invalid } from './domain/credentials.js'
import { Roles, RolesGuard } from '../roles/roles.guard.js'
import { AdminUsersService } from './admin-users.service.js'

@Controller('staff/users')
@UseGuards(StaffGuard, RolesGuard)
@Roles('admin')
export class AdminUsersController {
  constructor(@Inject(AdminUsersService) private readonly users: AdminUsersService) {}

  @Get()
  list(@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(30), ParseIntPipe) limit: number) {
    if (page < 1 || page > 100000 || limit < 1 || limit > 100) return invalid()
    return this.users.list(page, limit)
  }

  @Get(':id')
  account(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.find(id)
  }

  @Patch(':id')
  @JsonExample({ disabled: true })
  async access(@CurrentUser() user: StaffUser, @Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    fields(body, ['disabled'])
    if (typeof body.disabled !== 'boolean') return invalid()
    await this.users.change(user, id, body.disabled ? 'disable' : 'enable')
    return this.users.find(id)
  }

  @Delete(':id')
  @HttpCode(204)
  erase(@CurrentUser() user: StaffUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.users.change(user, id, 'erase')
  }
}
