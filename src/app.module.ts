import { Module, type DynamicModule } from '@nestjs/common'
import { RuntimeModule } from './config/runtime.module.js'
import type { Settings } from './config/settings.js'
import { GameModule } from './game/game.module.js'
import { SpeechModule } from './speech/speech.module.js'
import { StaffModule } from './staff/staff.module.js'
import { StudioModule } from './studio/studio.module.js'

@Module({ imports: [GameModule, StudioModule, StaffModule, SpeechModule] })
export class AppModule {
  static register(options: Partial<Settings>): DynamicModule {
    return { module: AppModule, imports: [RuntimeModule.register(options)] }
  }
}
