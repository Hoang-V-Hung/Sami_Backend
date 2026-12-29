import { VoiceClipRepository } from './infrastructure/persistence/relational/repositories/voice-clip.repository.js'
import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module.js'
import { ProjectsModule } from '../projects/projects.module.js'
import { StudioModule } from '../studio/studio.module.js'
import { SpeechController } from './speech.controller.js'
import { SpeechService } from './speech.service.js'
import { VieNeu } from './vieneu.js'

@Module({
  imports: [AuthModule, ProjectsModule, StudioModule],
  controllers: [SpeechController],
  providers: [SpeechService, VieNeu, VoiceClipRepository],
})
export class SpeechModule {}
