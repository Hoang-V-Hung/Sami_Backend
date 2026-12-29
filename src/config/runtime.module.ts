import { Global, Module, type DynamicModule } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { join } from 'node:path'
import { backend } from './paths.js'
import { parseEnvironment } from './environment.js'
import { familyDemoEnabled, SETTINGS, type Settings, voiceMode } from './settings.js'

@Global()
@Module({})
export class RuntimeModule {
  static register(overrides: Partial<Settings>): DynamicModule {
    return {
      module: RuntimeModule,
      imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: overrides.databaseUrl === null, envFilePath: join(backend, '.env') })],
      providers: [
        {
          provide: SETTINGS,
          inject: [ConfigService],
          useFactory(config: ConfigService): Settings {
            const vercel = config.get<string>('VERCEL')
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
            const databaseUrl = overrides.databaseUrl === undefined
              ? config.get<string>('DATABASE_URL')?.trim() : overrides.databaseUrl
            if (databaseUrl !== null && !databaseUrl) {
              throw Error('Thiếu DATABASE_URL. Chạy npm run db:local hoặc cấu hình PostgreSQL.')
            }
            if (databaseUrl && !/^[a-f0-9]{64}$/i.test(config.get<string>('FAMILY_DATA_KEY')?.trim() ?? '')) {
              throw Error('Cần đặt FAMILY_DATA_KEY gồm 64 ký tự hex để mã hóa hồ sơ.')
            }
            const mode = overrides.voiceMode ?? voiceMode(config.get<string>('VIENEU_MODE'), vercel)
            const voiceApiKey = mode === 'cloud'
              ? (overrides.voiceApiKey ?? config.get<string>('VIENEU_API_KEY'))?.trim()
              : undefined
            if (mode === 'cloud' && !voiceApiKey) throw new Error('VIENEU_MODE=cloud cần VIENEU_API_KEY.')
            return {
              ...environment, databaseUrl,
              familyDemo: overrides.familyDemo ?? familyDemoEnabled(config.get('FAMILY_DEMO_ENABLED'), config.get('NODE_ENV'), vercel),
              voiceEnabled: overrides.voiceEnabled ?? (config.get<string>('VIENEU_ENABLED') ?? 'true').trim() === 'true',
              voiceMode: mode,
              voiceApiKey,
              render: overrides.render,
            }
          },
        },
      ],
      exports: [SETTINGS],
    }
  }
}
