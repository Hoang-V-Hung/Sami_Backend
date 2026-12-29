import { Permission } from '../roles/permission.js'
import { CurrentUser } from '../auth/decorators/current-user.decorator.js'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { JsonExample } from '../utils/decorators/json-example.decorator.js'
import { Body, Controller, HttpCode, Inject, Param, Post, Put, UseGuards } from '@nestjs/common'
import { StaffGuard } from '../auth/guards/staff.guard.js'
import { Roles, RolesGuard } from '../roles/roles.guard.js'
import { ContentReportsService } from './content-reports.service.js'

@Controller()
export class ContentReportsController {
  constructor(@Inject(ContentReportsService) private readonly reports: ContentReportsService) {}

  @Post('reports')
  @JsonExample({ reason: 'Nội dung chưa phù hợp' })
  @HttpCode(200)
  report(@Body() input: unknown) {
    return this.reports.create(input)
  }

  @Put('staff/reports/:id/triage')
  @UseGuards(StaffGuard,RolesGuard)
  @Permission('triage')
  @Roles('reviewer','admin')
  triage(@CurrentUser() actor: StaffUser, @Param('id') id:string, @Body() body:unknown) {
    return this.reports.triage(actor,id,body)
  }

  @Post('staff/reports/:id/resolve')
  @UseGuards(StaffGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(200)
  resolve(@CurrentUser() actor: StaffUser, @Param('id') id: string) {
    return this.reports.resolve(id, actor.identity ?? actor.name)
  }
}
