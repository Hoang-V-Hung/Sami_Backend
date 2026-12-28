import { Module } from '@nestjs/common'
import { DatabaseModule } from '../database/database.module.js'
import { GameController } from './game.controller.js'
import { GameService } from './game.service.js'

@Module({
  imports: [DatabaseModule],
  controllers: [GameController],
  providers: [GameService],
})
export class GameModule {}
