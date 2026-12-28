import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module.js'
import { StaffModule } from '../staff/staff.module.js'
import { StudioModule } from '../studio/studio.module.js'
import { SpeechController } from './speech.controller.js'
import { SpeechService } from './speech.service.js'
import { VieNeu } from './vieneu.js'

@Module({
  imports: [AuthModule, StaffModule, StudioModule],
  controllers: [SpeechController],
  providers: [SpeechService, VieNeu],
})
export class SpeechModule {}
