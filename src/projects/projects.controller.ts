import { Permission } from '../roles/permission.js'
import { JsonExample } from '../utils/decorators/json-example.decorator.js'
import { Body, Controller, Delete, Get, Query, ParseIntPipe, HttpCode, Inject, Param, Post, Put, UseGuards } from '@nestjs/common'
import { MaxBytes } from '../utils/decorators/max-bytes.decorator.js'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { CurrentUser } from '../auth/decorators/current-user.decorator.js'
import { StaffGuard } from '../auth/guards/staff.guard.js'
import { ProjectsService } from './projects.service.js'

@Controller('staff')
@UseGuards(StaffGuard)
export class ProjectsController {
  constructor(@Inject(ProjectsService) private readonly projects: ProjectsService) {}

  @Get('projects')
  list(@CurrentUser() user: StaffUser) {
    return this.projects.list(user)
  }

  @Delete('projects/:id')
  @HttpCode(204)
  @Permission('archive')
  archive(@CurrentUser() user: StaffUser, @Param('id') id: string,
    @Query('revision', ParseIntPipe) revision: number) {
    return this.projects.archive(user, id, revision)
  }

  @Get('projects/:id')
  project(@CurrentUser() user: StaffUser, @Param('id') id: string) {
    return this.projects.project(user, id)
  }

  @Post('projects')
  @JsonExample({ title: 'Truyện mới', summary: 'Một ngày ở trường', topic: 'friendship' })
  @HttpCode(200)
  @MaxBytes(2 * 1024 * 1024)
  @Permission('create')
  create(@CurrentUser() user: StaffUser, @Body() input: unknown) {
    return this.projects.create(user, input)
  }

  @Put('projects/:id')
  @JsonExample({ revision: 1, title: 'Truyện đã sửa' })
  @MaxBytes(2 * 1024 * 1024)
  @Permission('edit')
  edit(@CurrentUser() user: StaffUser, @Param('id') id: string, @Body() input: unknown) {
    return this.projects.edit(user, id, input)
  }

  @Post('projects/:id/versions/:revision/copies')
  @Permission('create')
  duplicate(@CurrentUser() user: StaffUser, @Param('id') id: string, @Param('revision', ParseIntPipe) revision: number) {
    return this.projects.duplicate(user,id,revision)
  }

  @Post('projects/:id/:action')
  @JsonExample({ revision: 1, note: '' })
  @HttpCode(200)
  @MaxBytes(16384)
  @Permission('transition')
  transition(
    @CurrentUser() user: StaffUser,
    @Param('id') id: string,
    @Param('action') action: string,
    @Body() input: unknown,
  ) {
    return this.projects.transition(user, id, action, input)
  }
}
