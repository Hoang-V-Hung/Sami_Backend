import { Module } from '@nestjs/common'
import { GameController } from './game.controller.js'

@Module({ controllers: [GameController] })
export class GameModule {}
