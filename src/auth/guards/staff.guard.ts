import {
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common'
import type { Request } from 'express'
import { AuthService } from '../auth.service.js'
import type { StaffUser } from '../domain/staff-user.js'

export type StaffRequest = Request & { staff: StaffUser }

@Injectable()
export class StaffGuard implements CanActivate {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<StaffRequest>()
    const user = this.auth.lookup(req.headers.authorization)
    if (!user) throw new UnauthorizedException('Vui lòng đăng nhập lại vào Studio.')
    req.staff = user
    return true
  }
}
