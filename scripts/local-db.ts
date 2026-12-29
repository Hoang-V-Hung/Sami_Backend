import { randomBytes } from 'node:crypto'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

const env = existsSync('.env') ? parseEnv(readFileSync('.env', 'utf8')) : {}
const make = () => randomBytes(32).toString('hex')
const port = env.DATABASE_PORT || '55432'
const password = env.SAMI_PASSWORD || make()
const url = 'postgresql://sami_app:' + password + '@127.0.0.1:' + port + '/sami'
if ([env.DATABASE_URL, process.env.DATABASE_URL].some(value => value && value !== url)) {
  throw Error('DATABASE_URL đang trỏ tới cơ sở dữ liệu khác. Giữ nguyên cấu hình hiện tại.')
}
const defaults: Record<string, string> = {
  POSTGRES_PASSWORD: make(), SAMI_PASSWORD: password, GATEWAY_PASSWORD: make(),
  FAMILY_DATA_KEY: make(), DATABASE_PORT: port, DATABASE_URL: url,
}
const missing = Object.entries(defaults).filter(([key]) => !env[key])
if (missing.length) appendFileSync('.env', '\n# Local PostgreSQL\n' + missing.map(pair => pair.join('=')).join('\n') + '\n', { mode: 0o600 })
console.log('SAMI PostgreSQL · 127.0.0.1:' + port)
