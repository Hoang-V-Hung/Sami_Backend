import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import type { Repository } from 'typeorm'
import { ReaderAccountEntity } from '../entities/reader-account.entity.js'

@Injectable()
export class ReaderAccountRepository {
  constructor(@InjectRepository(ReaderAccountEntity) private readonly rows: Repository<ReaderAccountEntity>) {}

  async list(id?: string, page = 1, limit = 30) {
    const records = await this.rows.find({
      select: { id: true, role: true, disabled: true, createdAt: true, deletion: true },
      where: id ? {id} : {},
      order: { createdAt: 'DESC', id: 'ASC' }, skip: (page - 1) * limit, take: limit,
    })
    return records.map(({ id, role, disabled, createdAt, deletion }) =>
      ({ id, role, disabled, created: createdAt.toISOString(), deletion: deletion?.toISOString() }))
  }
}
