import { All, Controller, Get, MethodNotAllowedException } from '@nestjs/common'
import { story } from '../../shared/story.js'

@Controller()
export class GameController {
  @Get('story')
  story() {
    return story
  }

  @All('story')
  readonlyStory() {
    throw new MethodNotAllowedException('Câu chuyện mẫu chỉ dành để đọc.')
  }
}
