import { Global, Module, type DynamicModule } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { tmpdir } from 'node:os'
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
      imports: [ConfigModule.forRoot({ isGlobal: true, envFilePath: join(backend, '.env') })],
      providers: [
        {
          provide: SETTINGS,
          inject: [ConfigService],
          useFactory(config: ConfigService): Settings {
            const vercel = config.get<string>('VERCEL')
            // A relative DATA_DIR copied from .env.example must also use writable storage on Vercel.
            const dataDir = vercel === '1' ? join(tmpdir(), '12giay-demo') : config.get<string>('DATA_DIR')
            const environment = parseEnvironment(
              {
                HOST: overrides.host ?? config.get('HOST'),
                PORT: overrides.port?.toString() ?? config.get('PORT'),
                DATA_DIR: overrides.dataDir ?? dataDir,
                ADMIN_ORIGIN: overrides.adminOrigin ?? config.get('ADMIN_ORIGIN'),
                FRONTEND_ORIGIN: overrides.frontendOrigin ?? config.get('FRONTEND_ORIGIN'),
              },
              backend,
            )
            const mode = overrides.voiceMode ?? voiceMode(config.get<string>('VIENEU_MODE'), vercel)
            const voiceApiKey = mode === 'cloud'
              ? (overrides.voiceApiKey ?? config.get<string>('VIENEU_API_KEY'))?.trim()
              : undefined
            if (mode === 'cloud' && !voiceApiKey) throw new Error('VIENEU_MODE=cloud cần VIENEU_API_KEY.')
            return {
              ...environment,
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
