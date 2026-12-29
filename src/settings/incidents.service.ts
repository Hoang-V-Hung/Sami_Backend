import { Injectable, Logger } from '@nestjs/common'

const areas = {
  speech: 'Giọng đọc', published: 'Thư viện', family: 'Gia đình', staff: 'Quản trị',
  login: 'Đăng nhập', studio: 'Biên soạn', health: 'Cơ sở dữ liệu',
} as const

type Incident = { area: string; status: number; count: number; last: string }

@Injectable()
export class Incidents {
  private readonly logger = new Logger(Incidents.name)
  private readonly since = new Date().toISOString()
  private readonly totals = new Map<string, Incident>()

  record(status: number, path?: string) {
    if (!Number.isInteger(status) || status < 500 || status > 599) return
    // Only predefined area names leave the request boundary, never a URL, body or stack trace.
    const segment = path?.split('/', 3)[2] ?? ''
    const area = Object.hasOwn(areas,segment) ? areas[segment as keyof typeof areas] : 'API'
    const key = area + ' ' + status
    const count = (this.totals.get(key)?.count ?? 0) + 1
    this.totals.set(key, { area,status,count,last:new Date().toISOString() })
    if (count === 1 || count % 10 === 0) this.logger.error(key + ' × ' + count)
  }

  summary() {
    return {since:this.since, errors:[...this.totals.values()].sort((a,b) => b.last.localeCompare(a.last))}
  }
}
