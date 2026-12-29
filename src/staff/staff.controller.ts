import { Controller, Get, Inject, UseGuards } from '@nestjs/common'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { CurrentUser } from '../auth/decorators/current-user.decorator.js'
import { StaffGuard } from '../auth/guards/staff.guard.js'
import { ProjectsService } from '../projects/projects.service.js'
import { ContentReportsService } from '../content-reports/content-reports.service.js'

@Controller('staff')
@UseGuards(StaffGuard)
export class StaffController {
  constructor(@Inject(ProjectsService) private readonly projects: ProjectsService,
    @Inject(ContentReportsService) private readonly reports: ContentReportsService) {}

  @Get()
  async dashboard(@CurrentUser() user: StaffUser) {
    const [projects, reports] = await Promise.all([this.projects.list(user), this.reports.list(user)])
    return { user, projects, reports }
  }
}
