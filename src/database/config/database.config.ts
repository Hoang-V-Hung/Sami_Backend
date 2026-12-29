import type { DataSourceOptions } from 'typeorm'
import { migrations } from '../migrations/index.js'
import { entities } from '../entities.js'

export function databaseOptions(url: string): DataSourceOptions {
  if (!URL.canParse(url) || !['postgres:', 'postgresql:'].includes(new URL(url).protocol)) {
    throw new Error('Cần cấu hình DATABASE_URL trỏ đến PostgreSQL.')
  }
  return {
    type: 'postgres', url, entities, migrations,
    synchronize: false, logging: false, dropSchema: false,
    migrationsTableName: 'sami_migrations',
    poolSize: process.env.VERCEL === '1' ? 3 : 10,
    extra: { connectionTimeoutMillis: 7000, idleTimeoutMillis: 10000, allowExitOnIdle: true },
  }
}
