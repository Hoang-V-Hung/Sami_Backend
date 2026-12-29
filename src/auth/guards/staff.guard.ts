import { InjectDataSource } from '@nestjs/typeorm'
import type { DataSource } from 'typeorm'
import { capability } from '../../roles/permission.js'
import {
  ForbiddenException,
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
  constructor(@InjectDataSource() private readonly db: DataSource, @Inject(AuthService) private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<StaffRequest>()
    const user = await this.auth.lookup(req.headers.authorization)
    if (!user) throw new UnauthorizedException('Vui lòng đăng nhập lại vào Studio.')
    const feature = Reflect.getMetadata(capability,context.getHandler()) as string | undefined
    if (feature && user.role !== 'admin' && this.db.isInitialized) {
      const action = feature === 'transition' ? req.params.action : feature
      const [policy] = await this.db.query('SELECT blocked FROM roles WHERE code=$1',[user.role])
      if (!policy || policy.blocked.includes(action)) throw new ForbiddenException('Quyền này đang tắt. Hãy liên hệ quản trị viên.')
    }
    req.staff = user
    return true
  }
}
