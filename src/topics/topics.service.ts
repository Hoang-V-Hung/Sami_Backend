import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { randomBytes } from 'node:crypto'
import { InjectRepository } from '@nestjs/typeorm'
import { QueryFailedError, type Repository } from 'typeorm'
import { fields } from '../utils/dto/fields.js'
import { invalid } from '../users/domain/credentials.js'
import { AuditEventRepository } from '../audit-logs/infrastructure/persistence/relational/repositories/audit-event.repository.js'
import { TopicEntity } from './infrastructure/persistence/relational/entities/topic.entity.js'

@Injectable()
export class TopicsService {
  constructor(@InjectRepository(TopicEntity) private readonly rows: Repository<TopicEntity>) {}

  list(all = false) {
    return this.rows.find({where: all ? {} : { visible:true },order: {code:'ASC'}})
  }

  async save(actor: string,input: unknown,code?: string) {
    fields(input,['title','visible'])
    const {title,visible} = input
    if (typeof title !== 'string' || !title.trim() || title.length > 48 || typeof visible !== 'boolean') return invalid()
    const id = code ?? 'topic-' + randomBytes(8).toString('hex')
    try {
      await this.rows.manager.transaction(async tx => {
        const data = {title:title.trim(),visible}
        if (!code) await tx.insert(TopicEntity,{code:id,...data})
        else {
          const result = await tx.update(TopicEntity,{code},data)
          if (!result.affected) throw new NotFoundException()
        }
        await AuditEventRepository.record(tx,actor,visible?'topic-save':'topic-hide',id)
      })
    } catch (e) {
      if (e instanceof QueryFailedError && e.driverError.code === '23505') throw new ConflictException('Chủ đề này đã tồn tại.')
      throw e
    }
    return this.list(true)
  }
}
