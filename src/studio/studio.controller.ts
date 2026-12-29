import { Permission } from '../roles/permission.js'
import { Body, Controller, Get, Inject, Put, UseGuards } from '@nestjs/common'
import { CurrentUser } from '../auth/decorators/current-user.decorator.js'
import type { StaffUser } from '../auth/domain/staff-user.js'
import { StaffGuard } from '../auth/guards/staff.guard.js'
import { MaxBytes } from '../utils/decorators/max-bytes.decorator.js'
import { StudioService } from './studio.service.js'

@Controller('studio')
@UseGuards(StaffGuard)
export class StudioController {
  constructor(@Inject(StudioService) private readonly studio: StudioService) {}

  @Get()
  load(@CurrentUser() user: StaffUser) {
    return this.studio.load(user)
  }

  @Put()
  @MaxBytes(2 * 1024 * 1024)
  @Permission('edit')
  save(@CurrentUser() user: StaffUser, @Body() input: unknown) {
    return this.studio.save(user, input)
  }
}
