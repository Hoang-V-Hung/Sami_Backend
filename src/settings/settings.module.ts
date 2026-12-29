import { Module } from '@nestjs/common'
import { AuthModule } from '../auth/auth.module.js'
import { SettingsController } from './settings.controller.js'
import { Incidents } from './incidents.service.js'
import { SettingsService } from './settings.service.js'

@Module({ imports: [AuthModule], controllers: [SettingsController], providers: [SettingsService, Incidents], exports: [SettingsService] })
export class SettingsModule {}
