import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { backend } from '../config/paths.js'

export const directory = join(backend, '.voice-models', 'stories')

export function clipPath(voice: string, text: string) {
  const key = JSON.stringify(['vieneu-3.9.2-turbo-v1', voice, text])
  return join(directory, createHash('sha256').update(key).digest('hex') + '.wav')
}

export async function preparedClip(voice: string, text: string) {
  const data = await readFile(clipPath(voice, text)).catch(() => null)
  if (!data || data.length <= 44 || data.readUInt32LE(4) + 8 !== data.length ||
    data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 8, 12) !== 'WAVE') return null
  return data
}
