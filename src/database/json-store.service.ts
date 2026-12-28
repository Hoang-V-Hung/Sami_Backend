import { Inject, Injectable } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { SETTINGS, type Settings } from '../config/settings.js'

type Collection = 'studio' | 'staff' | 'family'

@Injectable()
export class JsonStore {
  constructor(@Inject(SETTINGS) private readonly settings: Settings) {}

  async read<T>(name: Collection, seed: () => T, valid: (value: unknown) => value is T): Promise<T> {
    const path = join(this.settings.dataDir, name + '.json')
    try {
      const value: unknown = JSON.parse(await readFile(path, 'utf8'))
      if (!valid(value)) throw new Error('Invalid stored document')
      return value
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return seed()
      throw error
    }
  }

  async save<T>(name: Collection, value: T): Promise<T> {
    const { dataDir } = this.settings
    await mkdir(dataDir, { recursive: true })
    const path = join(dataDir, name + '.json')
    const temp = path + '.' + randomUUID() + '.tmp'
    try {
      // Readers always see the last complete revision, even during an autosave.
      await writeFile(temp, JSON.stringify(value), { flag: 'wx', mode: 0o600 })
      await rename(temp, path)
      return value
    } catch (error) {
      await unlink(temp).catch(() => {})
      throw error
    }
  }
}
