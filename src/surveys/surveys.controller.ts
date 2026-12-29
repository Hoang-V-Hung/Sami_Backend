import { Body, Controller, Delete, Get, Headers, HttpCode, Inject, Ip, Param, ParseUUIDPipe, Patch, Put, Query, UseGuards } from '@nestjs/common'
import { CurrentUser } from '../auth/decorators/current-user.decorator.js'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { StaffGuard } from '../auth/guards/staff.guard.js'
import { Roles, RolesGuard } from '../roles/roles.guard.js'
import { JsonExample } from '../utils/decorators/json-example.decorator.js'
import { SurveysService } from './surveys.service.js'

const uuid = new ParseUUIDPipe({ version: '4' })

@Controller('completions')
export class CompletionsController {
  constructor(@Inject(SurveysService) private readonly service: SurveysService) {}

  @Put(':id')
  @JsonExample({ story: 'story-id', revision: 1, survey: { rating: 3, highlight: 'story', comment: 'Mình thích đoạn kết.' } })
  record(@Param('id', uuid) id: string, @Body() input: unknown, @Ip() ip: string, @Headers('authorization') header?: string) {
    return this.service.record(id.toLowerCase(), input, ip, header)
  }
}

@Controller('staff/surveys')
@UseGuards(StaffGuard, RolesGuard)
@Roles('admin')
export class SurveysController {
  constructor(@Inject(SurveysService) private readonly service: SurveysService) {}

  @Get()
  list(@Query('page') page = '1', @Query('filter') filter?: string) {
    return this.service.list(page, filter)
  }

  @Get(':id/contact')
  contact(@Param('id', uuid) id: string, @CurrentUser() user: StaffUser) {
    return this.service.contact(id.toLowerCase(), user.identity ?? user.name)
  }

  @Patch(':id/handled')
  handled(@Param('id', uuid) id: string, @CurrentUser() user: StaffUser) {
    return this.service.finish(id, user.identity ?? user.name, false)
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', uuid) id: string, @CurrentUser() user: StaffUser) {
    return this.service.finish(id, user.identity ?? user.name, true)
  }
}
