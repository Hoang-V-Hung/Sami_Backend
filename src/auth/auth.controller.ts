import { JsonExample } from '../utils/decorators/json-example.decorator.js'
import { Body, Controller, Get, Headers, HttpCode, Inject, Post, Req, Res, UseGuards } from '@nestjs/common'
import type { Request, Response } from 'express'
import { forgetSession, rememberSession } from './staff-session.js'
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
  async loginStaff(@Body() input: unknown, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { user, token, remember } = await this.auth.loginStaff(input)
    if (remember) return { user, sessionId: rememberSession(req, res, token) }
    return { user, token }
  }

  @Get('staff/me')
  @UseGuards(StaffGuard)
  me(@CurrentUser() user: StaffUser) {
    return user
  }

  @Post('staff/logout')
  @UseGuards(StaffGuard)
  @HttpCode(200)
  async logout(@Headers('authorization') header: string, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.logout(header)
    if (res.locals.rememberedStaff) forgetSession(res)
    return result
  }
}
