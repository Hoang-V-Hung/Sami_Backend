import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import type { Repository } from 'typeorm'
import type { StudioDoc } from '../../../../../../shared/model.js'
import { StudioDraftEntity } from '../entities/studio-draft.entity.js'

@Injectable()
export class StudioDraftRepository {
  constructor(@InjectRepository(StudioDraftEntity) private readonly drafts: Repository<StudioDraftEntity>) {}

  async load() {
    return (await this.drafts.findOneBy({ id: 'studio' }))?.document
  }

  async save(document: StudioDoc) {
    await this.drafts.upsert({ id: 'studio', document }, ['id'])
    return document
  }
}
