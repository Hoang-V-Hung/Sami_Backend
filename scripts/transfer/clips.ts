import { createHash } from 'node:crypto'
import type { Client } from 'pg'
import { profiles, voicePreview } from '../../shared/catalog.js'
import type { StudioDoc } from '../../shared/model.js'
import { bookQuestion } from '../../shared/narration.js'

// Only carry audio traceable to the selected stories or the public voice sample.
export async function matchingClips(source: Client, docs: StudioDoc[]) {
  const lines = new Set<string>([voicePreview])
  for (const doc of docs) {
    for (const scene of doc.scenes) {
      for (const line of scene.lines) lines.add(line.text)
      if (doc.chapters && scene.type === 'choice') lines.add(bookQuestion(scene))
    }
  }
  const ids = new Set<string>()
  for (const {voice} of profiles) {
    for (const text of lines) {
      ids.add(createHash('sha256').update(JSON.stringify(['local',voice,text])).digest('hex'))
    }
  }
  const {rows} = await source.query('SELECT id FROM voice_clips WHERE id=ANY($1) ORDER BY id',[[...ids]])
  return rows.map((r):string => r.id)
}

export async function copyClips(source: Client, target: Client, ids: string[]) {
  const existing = await target.query('SELECT id FROM voice_clips WHERE id=ANY($1)',[ids])
  const saved = new Set(existing.rows.map(r => r.id))
  const missing = ids.filter(id => !saved.has(id))
  for (let start=0; start<missing.length; start+=6) {
    const {rows} = await source.query(
      'SELECT id,voice,audio,created_at::text FROM voice_clips WHERE id=ANY($1)',[missing.slice(start,start+6)])
    const values = rows.map((_,i) => `($${i*4+1},$${i*4+2},$${i*4+3},$${i*4+4})`)
    await target.query(`INSERT INTO voice_clips(id,voice,audio,created_at) VALUES ${values.join(',')}
      ON CONFLICT (id) DO NOTHING`, rows.flatMap(r => [r.id,r.voice,r.audio,r.created_at]))
  }
  const result = await target.query('SELECT id FROM voice_clips WHERE id=ANY($1)',[ids])
  if (result.rowCount !== ids.length) throw Error('Missing audio clips')
}
