import type { Scene, SceneKind, StudioDoc } from './model.ts'

export function scene(
  id: number,
  title: string,
  type: SceneKind,
  bg: number,
  cast: number[][],
  words: [number, string][],
  to = 0,
): Scene {
  return {
    id,
    title,
    type,
    bg,
    cast: cast.map(([who, x, size = 85]) => ({ who, x, size })),
    lines: words.map(([who, text]) => ({ who, text })),
    to,
    question: '',
    options: [],
  }
}

export function newDocument(title: string): StudioDoc {
  return {
    title,
    scenes: [scene(1, 'Mở đầu', 'talk', 0, [], [[-1, '']])],
    guide: ['', '', ''],
  }
}
