import type { BookScene, Role, SceneKind } from '../model.ts'

type Lines = [number, string, boolean?][]
export function sceneBuilder(p: Role) {
  const m = p === 'minh',
    n = -1,
    M = 0,
    A = 1,
    C = 2,
    pair = [M, A],
    mc = [M, C],
    ac = [A, C],
    arr: BookScene[] = []
  const put = (
    id: number,
    title: string,
    bg: number,
    people: number[],
    lines: Lines,
    to: number,
    type: SceneKind = 'talk',
  ) => {
    const s: BookScene = {
      id,
      title,
      type,
      bg,
      cast: people.map((who, i) => ({
        who,
        x: people.length === 1 ? 50 : i ? 77 : 23,
        size: who === 2 ? 95 : 88,
      })),
      lines: lines.map(([who, text, inner = false]) => ({ who, text, inner })),
      question: '',
      to,
      options: [],
    }
    arr.push(s)
    return s
  }
  const question = (id: number, title: string, bg: number, q: string, answers: string[]) => {
    const s = put(
      id,
      title,
      bg,
      pair,
      [
        [
          m ? M : A,
          id === 3
            ? m
              ? 'Ủa… mình còn chưa kịp nói mình định vẽ gì.'
              : 'Lần trước nhóm nộp muộn. Nhưng sao mình lại nói là không cần Minh?'
            : id === 10
              ? m
                ? 'Mình có thể góp một phần mà vẫn giữ được bí mật chứ?'
                : 'Ai cũng đang đợi. Mình chỉ cần nói một câu thôi.'
              : m
                ? 'Có cách nào để bạn mới biết mình được chào đón nhỉ?'
                : 'Còn năm phút. Ai cũng có thể góp một điều gì đó.',
          true,
        ],
      ],
      0,
      'choice',
    )
    s.question = q
    s.options = answers.map((text, i) => ({ text, to: id + i + 1 }))
  }
  const branch = (id: number, title: string, bg: number, people: number[], lines: Lines, to: number) =>
    put(id, title, bg, people, lines, to, 'effect')
  return { m, n, M, A, C, pair, mc, ac, arr, put, question, branch }
}
export type Builder = ReturnType<typeof sceneBuilder>
