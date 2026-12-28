import { All, Body, Controller, Get, Inject, MethodNotAllowedException, Put } from '@nestjs/common'
import { GameService } from './game.service.js'

@Controller()
export class GameController {
  constructor(@Inject(GameService) private readonly game: GameService) {}

  @Get('story')
  story() {
    return this.game.story()
  }

  @All('story')
  readonlyStory() {
    throw new MethodNotAllowedException('Câu chuyện mẫu chỉ dành để đọc.')
  }

  @Get('family')
  load() {
    return this.game.load()
  }

  @Put('family')
  save(@Body() input: unknown) {
    return this.game.save(input)
  }
}
