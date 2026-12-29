import { Injectable, UnauthorizedException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { LessThanOrEqual, MoreThan, type EntityManager, type Repository } from 'typeorm'
import type { StaffUser } from '../../../../../auth/domain/staff-user.js'
import { StaffAccountEntity } from '../../../../../employees/infrastructure/persistence/relational/entities/staff-account.entity.js'
import { SessionRepository } from '../../session.repository.js'
import { StaffSessionEntity } from '../entities/staff-session.entity.js'
import { StaffSessionMapper } from '../mappers/staff-session.mapper.js'

@Injectable()
export class StaffSessionRepository extends SessionRepository {
  constructor(@InjectRepository(StaffSessionEntity) private readonly rows: Repository<StaffSessionEntity>) { super() }

  async issue(hash: string, user: StaffUser, expires: number, passwordHash?: string) {
    await this.rows.manager.transaction(async tx => {
      if (passwordHash) {
        const account = await tx.findOne(StaffAccountEntity, {
          where: { identity: user.identity, role: user.role, secret: passwordHash, disabled: false },
          lock: { mode: 'pessimistic_read' },
        })
        if (!account) throw new UnauthorizedException('Tài khoản đã thay đổi. Vui lòng đăng nhập lại.')
      }
      await tx.delete(StaffSessionEntity, { expiresAt: LessThanOrEqual(new Date()) })
      await tx.insert(StaffSessionEntity, StaffSessionMapper.toPersistence(hash, user, expires))
    })
  }

  async lookup(hash: string) {
    const row = await this.rows.findOneBy({ hash, expiresAt: MoreThan(new Date()) })
    return row ? StaffSessionMapper.toDomain(row) : undefined
  }

  async logout(hash: string) {
    await this.rows.delete({ hash })
  }

  static async revoke(tx: EntityManager, identity: string) {
    await tx.delete(StaffSessionEntity, { identity })
  }
}
