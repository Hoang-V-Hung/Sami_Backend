import { JsonExample } from '../utils/decorators/json-example.decorator.js'
import { Body, Controller, Get, Headers, HttpCode, Inject, Post, UseGuards } from '@nestjs/common'
import { CurrentUser } from './decorators/current-user.decorator.js'
import type { StaffUser } from './domain/staff-user.js'
import { AuthService } from './auth.service.js'
import { StaffLoginGuard } from './guards/staff-login.guard.js'
import { StaffGuard } from './guards/staff.guard.js'

@Controller()
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Post('staff/login')
  @JsonExample({ identity: 'bientap', password: '' })
  @UseGuards(StaffLoginGuard)
  @HttpCode(200)
  loginStaff(@Body() input: unknown) {
    return this.auth.loginStaff(input)
  }

  @Get('staff/me')
  @UseGuards(StaffGuard)
  me(@CurrentUser() user: StaffUser) {
    return user
  }

  @Post('staff/logout')
  @UseGuards(StaffGuard)
  @HttpCode(200)
  logout(@Headers('authorization') header: string) {
    return this.auth.logout(header)
  }
}
