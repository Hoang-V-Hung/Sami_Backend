import { Injectable, ForbiddenException } from '@nestjs/common'
import { InjectDataSource } from '@nestjs/typeorm'
import type { DataSource, EntityManager } from 'typeorm'
import { defaults, switches, type Features } from '../../shared/services.js'
import { invalid } from '../users/domain/credentials.js'
import { fields } from '../utils/dto/fields.js'
import { AuditEventRepository } from '../audit-logs/infrastructure/persistence/relational/repositories/audit-event.repository.js'

@Injectable()
export class SettingsService {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  async read(tx: EntityManager = this.db.manager): Promise<Features> {
    if (!this.db.isInitialized) return defaults
    const [row] = await tx.query("SELECT value FROM runtime_settings WHERE id='general'")
    return { ...defaults, ...row?.value }
  }

  async require(key: keyof typeof switches, tx?: EntityManager) {
    if (!(await this.read(tx))[key]) throw new ForbiddenException('Chức năng đang tạm đóng.')
  }

  update(input: unknown, actor: string) {
    fields(input, Object.keys(defaults))
    if (typeof input.banner !== 'string' || input.banner.length > 120 ||
      Object.keys(switches).some(k => typeof input[k] !== 'boolean')) return invalid()
    return this.db.transaction(async tx => {
      await tx.query("UPDATE runtime_settings SET value=$1,updated_at=now() WHERE id='general'", [input])
      await AuditEventRepository.record(tx, actor, 'settings', 'general')
      return this.read(tx)
    })
  }
}
