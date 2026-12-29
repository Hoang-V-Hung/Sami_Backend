import {
  ForbiddenException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
  type CanActivate,
  type ExecutionContext,
  type RawBodyRequest,
} from '@nestjs/common'
import type { Request } from 'express'
import { BODY_LIMIT } from '../decorators/max-bytes.decorator.js'

export class RequestGuard implements CanActivate {
  constructor(private readonly origins: string[]) {}

  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<RawBodyRequest<Request>>()
    const { origin, host } = req.headers
    const ownOrigin = req.protocol + '://' + host
    const site = req.headers['sec-fetch-site']
    if (
      (origin && origin !== ownOrigin && !this.origins.includes(origin)) ||
      (!origin && site === 'cross-site')
    ) {
      throw new ForbiddenException('Yêu cầu phải xuất phát từ ứng dụng.')
    }

    if (['PUT', 'POST', 'PATCH', 'DELETE'].includes(req.method)) {
      if (req.headers['transfer-encoding'] || Number(req.headers['content-length']) > 0) {
        if (!req.is('application/json')) {
          throw new UnsupportedMediaTypeException('Vui lòng gửi dữ liệu JSON.')
        }
      }
      const limit = Reflect.getMetadata(BODY_LIMIT, context.getHandler()) ?? 4096
      if ((req.rawBody?.length ?? 0) > limit) {
        throw new PayloadTooLargeException('Dữ liệu vượt quá dung lượng cho phép.')
      }
    }
    return true
  }
}
