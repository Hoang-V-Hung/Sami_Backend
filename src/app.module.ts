import { SchoolsModule } from './schools/schools.module.js'
import { SurveysModule } from './surveys/surveys.module.js'
import { BillingModule } from './billing/billing.module.js'
import { SettingsModule } from './settings/settings.module.js'
import { DatabaseModule } from './database/database.module.js'
import { UsersModule } from './users/users.module.js'
import { RolesModule } from './roles/roles.module.js'
import { TopicsModule } from './topics/topics.module.js'
import { Module, type DynamicModule } from '@nestjs/common'
import { RuntimeModule } from './config/runtime.module.js'
import type { Settings } from './config/settings.js'
import { GameModule } from './game/game.module.js'
import { SpeechModule } from './speech/speech.module.js'
import { StaffModule } from './staff/staff.module.js'
import { StudioModule } from './studio/studio.module.js'

@Module({ imports: [DatabaseModule, SettingsModule, SchoolsModule, BillingModule, RolesModule, TopicsModule, UsersModule, GameModule, StudioModule, StaffModule, SpeechModule, SurveysModule] })
export class AppModule {
  static register(options: Partial<Settings>): DynamicModule {
    return { module: AppModule, imports: [RuntimeModule.register(options)] }
  }
}
