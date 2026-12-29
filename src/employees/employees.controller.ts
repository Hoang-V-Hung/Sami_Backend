import { JsonExample } from '../utils/decorators/json-example.decorator.js'
import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Patch, Post, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { StaffGuard } from '../auth/guards/staff.guard.js'
import { CurrentUser } from '../auth/decorators/current-user.decorator.js'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { fields } from '../utils/dto/fields.js'
import { EmployeesService } from './employees.service.js'
import { Roles, RolesGuard } from '../roles/roles.guard.js'

@ApiTags('Administration')
@ApiBearerAuth()
@Controller('staff')
@UseGuards(StaffGuard, RolesGuard)
@Roles('admin')
export class EmployeesController {
  constructor(@Inject(EmployeesService) private readonly service: EmployeesService) {}

  @Get('employees')
  employees() {
    return this.service.list()
  }

  @Get('employees/:identity')
  employee(@Param('identity') identity: string) {
    return this.service.find(identity)
  }

  @Post('employees')
  @JsonExample({ identity: 'editor01', role: 'editor', password: '' })
  create(@CurrentUser() user: StaffUser, @Body() body: unknown) {
    fields(body, ['identity','password','role'])
    return this.service.change(user, 'create', body.identity, body)
  }

  @Patch('employees/:identity')
  @JsonExample({ disabled: true })
  update(@CurrentUser() user: StaffUser, @Param('identity') identity: string, @Body() body: unknown) {
    fields(body, ['role','disabled','password'])
    return this.service.change(user, 'edit', identity, body)
  }

  @Delete('employees/:identity')
  @HttpCode(204)
  async remove(@CurrentUser() user: StaffUser, @Param('identity') identity: string) {
    await this.service.change(user, 'remove', identity, {})
  }
}
