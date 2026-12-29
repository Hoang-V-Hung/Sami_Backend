import { Controller, Get, Headers, Inject, Param } from '@nestjs/common'
import { ProjectsService } from './projects.service.js'

@Controller()
export class PublicController {
  constructor(@Inject(ProjectsService) private readonly projects: ProjectsService) {}

  @Get('published')
  published() {
    return this.projects.published()
  }

  @Get('published/:id')
  document(@Param('id') id: string, @Headers('authorization') header?: string) {
    return this.projects.publishedDocument(id, header)
  }
}
