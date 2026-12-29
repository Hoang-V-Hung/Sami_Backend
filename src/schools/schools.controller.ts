import { Body, Controller, Get, Headers, Inject, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common'
import { StaffGuard } from '../auth/guards/staff.guard.js'
import { CurrentUser } from '../auth/decorators/current-user.decorator.js'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { Roles, RolesGuard } from '../roles/roles.guard.js'
import { SchoolsService } from './schools.service.js'
import { EnrollmentService } from './enrollment.service.js'

@Controller('staff/schools')
@UseGuards(StaffGuard, RolesGuard)
@Roles('admin')
export class SchoolsController {
  constructor(@Inject(SchoolsService) private readonly schools: SchoolsService) {}

  @Get()
  list() { return this.schools.view() }

  @Post()
  create(@CurrentUser() actor: StaffUser, @Body() body: unknown) {
    return this.schools.register(actor.identity ?? actor.name,body)
  }

  @Put(':id/license')
  license(@CurrentUser() actor: StaffUser, @Param('id',ParseUUIDPipe) id: string, @Body() body: unknown) {
    return this.schools.license(actor.identity ?? actor.name,id,body)
  }

  @Post(':id/classes')
  classroom(@CurrentUser() actor: StaffUser, @Param('id',ParseUUIDPipe) id: string, @Body() body: unknown) {
    return this.schools.createClass(actor.identity ?? actor.name,id,body)
  }

  @Put('classes/:id/assignments')
  assignment(@CurrentUser() actor: StaffUser, @Param('id',ParseUUIDPipe) id: string, @Body() body: unknown) {
    return this.schools.assign(actor.identity ?? actor.name,id,body)
  }
}

@Controller('family/classes')
export class EnrollmentController {
  constructor(@Inject(EnrollmentService) private readonly enrollment: EnrollmentService) {}

  @Get()
  list(@Headers('authorization') token: string) { return this.enrollment.list(token) }

  @Post()
  join(@Headers('authorization') token: string, @Body() body: unknown) { return this.enrollment.join(token,body) }

  @Put(':id/leave')
  leave(@Headers('authorization') token: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.enrollment.leave(token,id)
  }
}
