import { Inject, Injectable } from '@nestjs/common'
import type { TypeOrmModuleOptions, TypeOrmOptionsFactory } from '@nestjs/typeorm'
import { SETTINGS, type Settings } from '../config/settings.js'
import { databaseOptions } from './config/database.config.js'

@Injectable()
export class TypeOrmConfigService implements TypeOrmOptionsFactory {
  constructor(@Inject(SETTINGS) private readonly settings: Settings) {}

  createTypeOrmOptions(): TypeOrmModuleOptions {
    // File-based unit fixtures have no database connection.
    if (!this.settings.databaseUrl) return { type: 'postgres', manualInitialization: true }
    return { ...databaseOptions(this.settings.databaseUrl), retryAttempts: 1 }
  }
}
