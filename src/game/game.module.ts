import { Module } from '@nestjs/common'
import { StaffModule } from '../staff/staff.module.js'
import { GameController } from './game.controller.js'
import { FamilyController } from './family/family.controller.js'
import { FamilyService } from './family/family.service.js'
import { Accounts } from './family/accounts.service.js'
import { DatabaseModule } from '../database/database.module.js'

@Module({
  imports: [StaffModule, DatabaseModule],
  controllers: [GameController, FamilyController],
  providers: [FamilyService, Accounts],
})
export class GameModule {}
