import { ApiExcludeController } from '@nestjs/swagger'
import { SETTINGS, type Settings } from '../config/settings.js'
import { All, Controller, Get, Inject, MethodNotAllowedException, NotFoundException } from '@nestjs/common'
import { story } from '../../shared/story.js'

@ApiExcludeController()
@Controller()
export class GameController {
  constructor(@Inject(SETTINGS) private readonly settings: Settings) {}

  @Get('story')
  story() {
    if (this.settings.databaseUrl) throw new NotFoundException('Hãy chọn truyện đã xuất bản.')
    return story
  }

  @All('story')
  readonlyStory() {
    throw new MethodNotAllowedException('Câu chuyện mẫu chỉ dành để đọc.')
  }
}
