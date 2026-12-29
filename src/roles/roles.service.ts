import { permissions } from '../../shared/services.js'
import { invalid } from '../users/domain/credentials.js'
import { fields } from '../utils/dto/fields.js'
import { AuditEventRepository } from '../audit-logs/infrastructure/persistence/relational/repositories/audit-event.repository.js'
import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import type { Repository } from 'typeorm'
import { RoleEntity } from './infrastructure/persistence/relational/entities/role.entity.js'

@Injectable()
export class RolesService {
  constructor(@InjectRepository(RoleEntity) private readonly rows: Repository<RoleEntity>) {}

  async restrict(actor:string, code:string, input:unknown) {
    fields(input,['blocked'])
    if (code !== 'editor' && code !== 'reviewer') return invalid()
    const { blocked } = input
    if (!Array.isArray(blocked) || blocked.some(k => typeof k !== 'string' || !Object.hasOwn(permissions[code],k))) return invalid()
    await this.rows.manager.transaction(async tx => {
      await tx.update(RoleEntity, {code}, { blocked:[...new Set(blocked)] })
      await AuditEventRepository.record(tx,actor,'role-permissions',code + ':' + blocked.join(','))
    })
    return this.list()
  }

  list() {
    return this.rows.find({ order: { code: 'ASC' } })
  }
}
