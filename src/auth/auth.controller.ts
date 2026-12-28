import { Body, Controller, Headers, HttpCode, Inject, Post, UseGuards } from '@nestjs/common'
import { AuthService } from './auth.service.js'
import { StaffLoginGuard } from './guards/staff-login.guard.js'
import { StaffGuard } from './guards/staff.guard.js'

@Controller()
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Post('login')
  @HttpCode(200)
  login(@Body() input: unknown) {
    return this.auth.login(input)
  }

  @Post('staff/login')
  @UseGuards(StaffLoginGuard)
  @HttpCode(200)
  loginStaff(@Body() input: unknown) {
    return this.auth.loginStaff(input)
  }

  @Post('staff/logout')
  @UseGuards(StaffGuard)
  @HttpCode(200)
  logout(@Headers('authorization') header: string) {
    return this.auth.logout(header)
  }
}
