import { Global, Module, type DynamicModule } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { join } from 'node:path'
import { backend } from './paths.js'
import { parseEnvironment } from './environment.js'
import { SETTINGS, type Settings } from './settings.js'

@Global()
@Module({})
export class RuntimeModule {
  static register(overrides: Partial<Settings>): DynamicModule {
    return {
      module: RuntimeModule,
      imports: [ConfigModule.forRoot({ isGlobal: true, envFilePath: join(backend, '.env') })],
      providers: [
        {
          provide: SETTINGS,
          inject: [ConfigService],
          useFactory(config: ConfigService): Settings {
            const environment = parseEnvironment(
              {
                HOST: overrides.host ?? config.get('HOST'),
                PORT: overrides.port?.toString() ?? config.get('PORT'),
                DATA_DIR: overrides.dataDir ?? config.get('DATA_DIR'),
                ADMIN_ORIGIN: overrides.adminOrigin ?? config.get('ADMIN_ORIGIN'),
                FRONTEND_ORIGIN: overrides.frontendOrigin ?? config.get('FRONTEND_ORIGIN'),
              },
              backend,
            )
            return {
              ...environment,
              voiceEnabled: overrides.voiceEnabled ?? (config.get<string>('VIENEU_ENABLED') ?? 'true').trim() === 'true',
              render: overrides.render,
            }
          },
        },
      ],
      exports: [SETTINGS],
    }
  }
}
