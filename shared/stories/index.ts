import feelings from './demo-feelings.json' with { type: 'json' }
import listen from './demo-listen.json' with { type: 'json' }
import { playable } from '../chapters.ts'
import { template } from './compile.ts'

export const samples = [template(feelings), template(listen)]
const previews = new Map<string, typeof samples[number] & { script: ReturnType<typeof playable> }>()

export function previewSample(id: string) {
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL === '1') return
  const cached = previews.get(id)
  if (cached) return cached
  const sample = samples.find(item => item.id === id)
  if (!sample) return
  const preview = { ...sample, script: playable(sample.doc, sample.summary, false, id) }
  previews.set(id, preview)
  return preview
}
