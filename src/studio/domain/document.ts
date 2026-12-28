import { valid } from '../../../shared/schema.js'

export interface Scene {
  id: number
  title: string
  type: string
  bg: number
  cast: Array<{ who: number; x: number; size: number }>
  lines: Array<{ who: number; text: string }>
  question: string
  to: number
  options: Array<{ text: string; to: number }>
}

export interface StudioDoc {
  title: string
  scenes: Scene[]
  guide: string[]
  casting?: Record<string, { label: string; profile: string; rate: number }>
}

export function validDocument(value: unknown): value is StudioDoc {
  return valid(value)
}
