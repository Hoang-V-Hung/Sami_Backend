import type { EntityManager } from 'typeorm'
import { Inject, Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common'
import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { SETTINGS, type Settings } from '../../../config/settings.js'
import { HouseholdRepository, type HouseholdScope } from './relational/repositories/household.repository.js'
import { seedDemoFamily } from '../../../database/seeds/document/family.seed.js'
import type { Records } from '../../domain/records.js'

type Options = HouseholdScope & { demo?: boolean }

// A demo token selects the temporary store. Its full hash must still match a live session.
export const demoPrefix = 'demo.'
@Injectable()
export class FamilyStore {
  private tail = Promise.resolve()
  private key?: Buffer
  private demo?: Records
  constructor(@Inject(SETTINGS) private readonly settings: Settings,
    @Inject(HouseholdRepository) private readonly repository: HouseholdRepository) {}

  private async encryptionKey() {
    if (this.key) return this.key
    const config = process.env.FAMILY_DATA_KEY?.trim()
    if (config && /^[\da-f]{64}$/i.test(config)) return this.key = Buffer.from(config, 'hex')
    if (config || process.env.NODE_ENV === 'production' || process.env.VERCEL === '1') {
      throw new ServiceUnavailableException('Máy chủ cần cấu hình khóa lưu hồ sơ gia đình.')
    }
    const file = join(this.settings.dataDir, '.family-key')
    try {
      await writeFile(file, randomBytes(32), { mode: 0o600, flag: 'wx' })
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
    }
    return this.key = await readFile(file)
  }

  transact<T>(fn: (data: Records, tx?: EntityManager) => T | Promise<T>, options: Options = {}): Promise<T> {
    const demo = options.demo || options.header?.replace(/^Bearer /i, '').startsWith(demoPrefix)
    if (this.settings.databaseUrl && !demo) return this.repository.transact(fn, options)
    const job = this.tail.then(async () => {
      const run = (data: Records) => {
        data.sessions = data.sessions.filter(s => s.expires > Date.now())
        return fn(data)
      }
      if (demo) {
        if (!this.settings.familyDemo) throw new UnauthorizedException('Thông tin đăng nhập không đúng hoặc quyền truy cập đã dừng.')
        this.demo ??= await seedDemoFamily()
        const snapshot = structuredClone(this.demo)
        const result = await run(snapshot)
        if (!options.readOnly) this.demo = snapshot
        return result
      }
      const dir = this.settings.dataDir
      await mkdir(dir, { recursive: true })
      const key = await this.encryptionKey()
      const file = join(dir, 'families.enc')
      let data: Records = { parents: [], sessions: [], tickets: [], log: [] }
      try {
        const bytes = await readFile(file)
        const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12))
        decipher.setAuthTag(bytes.subarray(12, 28))
        data = JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString())
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err
      }
      const result = await run(data)
      if (!options.readOnly) {
        const iv = randomBytes(12)
        const cipher = createCipheriv('aes-256-gcm', key, iv)
        const payload = Buffer.concat([cipher.update(JSON.stringify(data)), cipher.final()])
        const temp = file + '.' + randomUUID()
        try {
          await writeFile(temp, Buffer.concat([iv, cipher.getAuthTag(), payload]), { flag: 'wx', mode: 0o600 })
          await rename(temp, file)
        } finally { await unlink(temp).catch(() => {}) }
      }
      return result
    })
    this.tail = job.then(() => {}, () => {})
    return job
  }
}
