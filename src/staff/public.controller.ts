import { Body, Controller, Get, HttpCode, Inject, Param, Post } from '@nestjs/common'
import { StaffService } from './staff.service.js'

@Controller()
export class PublicController {
  constructor(@Inject(StaffService) private readonly staff: StaffService) {}

  @Get('published')
  published() {
    return this.staff.published()
  }

  @Get('published/:id')
  document(@Param('id') id: string) {
    return this.staff.publishedDocument(id)
  }

  @Post('reports')
  @HttpCode(200)
  report(@Body() input: unknown) {
    return this.staff.report(input)
  }
}
