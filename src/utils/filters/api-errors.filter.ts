import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common'
import type { Incidents } from '../../settings/incidents.service.js'
import type { Request, Response } from 'express'

@Catch()
export class ApiErrors implements ExceptionFilter {
  constructor(private readonly incidents: Incidents) {}

  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>()
    if (res.headersSent || res.destroyed) return
    let status = 500
    let message = 'Không thể đọc hoặc lưu dữ liệu mẫu.'
    if (error instanceof HttpException) {
      status = error.getStatus()
      message = error.message
      if (status === 400) message = 'Dữ liệu JSON không hợp lệ.'
      if (status === 413) message = 'Dữ liệu vượt quá dung lượng cho phép.'
      if (status === 404 && message.startsWith('Cannot ')) message = 'Không tìm thấy dữ liệu.'
    }
    if (status >= 500) this.incidents.record(status, host.switchToHttp().getRequest<Request>().path)
    res.status(status).json({ error: message })
  }
}
