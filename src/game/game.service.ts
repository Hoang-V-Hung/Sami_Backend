import { Inject, Injectable, UnprocessableEntityException } from '@nestjs/common'
import { story } from '../../shared/story.js'
import { family, validFamily } from './dto/family.dto.js'
import { JsonStore } from '../database/json-store.service.js'

@Injectable()
export class GameService {
  constructor(@Inject(JsonStore) private readonly store: JsonStore) {}

  story() {
    return story
  }

  load() {
    return this.store.read('family', () => family, validFamily)
  }

  save(input: unknown) {
    if (!validFamily(input)) throw new UnprocessableEntityException('Dữ liệu gia đình không hợp lệ.')
    return this.store.save('family', input)
  }
}
