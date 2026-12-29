import { ForbiddenException, Inject, Injectable, SetMetadata, type CanActivate, type ExecutionContext } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import type { StaffUser } from '../auth/domain/staff-user.js'
import type { StaffRequest } from '../auth/guards/staff.guard.js'

const key = Symbol('staff.roles')
export const Roles = (...roles: StaffUser['role'][]) => SetMetadata(key, roles)

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const roles = this.reflector.getAllAndOverride<StaffUser['role'][]>(key, [context.getHandler(), context.getClass()])
    const { staff } = context.switchToHttp().getRequest<StaffRequest>()
    if (!staff || !roles?.includes(staff.role)) throw new ForbiddenException('Tài khoản không có quyền thực hiện.')
    return true
  }
}
