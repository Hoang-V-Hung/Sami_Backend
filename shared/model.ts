export interface Scene {
  id: number
  title: string
  type: SceneKind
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
  casting?: Casting
}

export type SceneKind = 'talk' | 'choice' | 'effect' | 'end'
export type Casting = Record<string, { label: string; profile: string; rate: number }>
export type Role = 'minh' | 'an'
export interface BookScene extends Scene {
  lines: { who: number; text: string; inner: boolean }[]
}
export interface Book {
  bookTitle: string
  bookSummary: string
  bookGuide: string[]
  bookNames: Record<Role, string>
  chapters: string[]
  bio: Record<Role, string[]>
  chaptersByRole: Record<Role, BookScene[]>
  afterthought: Record<Role, Record<number, string[]>>
  handoffs: Record<Role, string[]>[]
}
