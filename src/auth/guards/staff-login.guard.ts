import { ForbiddenException, Inject, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common'
import type { Request } from 'express'
import { SETTINGS, type Settings } from '../../config/settings.js'

@Injectable()
export class StaffLoginGuard implements CanActivate {
  constructor(@Inject(SETTINGS) private readonly settings: Settings) {}

  canActivate(context: ExecutionContext) {
    const { origin } = context.switchToHttp().getRequest<Request>().headers
    if (origin === this.settings.frontendOrigin || origin === 'http://localhost:30002' ||
        origin === 'http://127.0.0.1:30002') {
      throw new ForbiddenException('Hãy đăng nhập nhân sự từ cổng quản trị.')
    }
    return true
  }
}
