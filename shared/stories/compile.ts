import { scene, sceneFrame } from '../document.ts'
import { isTopic } from '../topics.ts'
import { actorNames, bookNames, perspectives } from '../model.ts'
import type { Book, BookScene, Role, SceneKind, StudioDoc } from '../model.ts'
import { valid } from '../schema.ts'
import { validate } from '../branches.ts'

type Line = { who: number; text: string; inner?: boolean }
type Both<T> = Record<Role, T>
type Setting = { title: string; bg: number; cast: number[]; lines: Line[]; perspective?: Both<Line> }
type Choice<T> = { thought: string; question: string; branches: T[] }
type Branch = { answer: string; title: string; thoughts: Both<string>; transition: string }
type Outline<T> = { title: string; opening: T[] }
type TemplateChapter = Outline<{ bg: number; lines: Line[] }> & Both<Choice<Branch & { reply: Line }>>
type BookChapter = Outline<Setting> & { choiceTitle: string } & Both<Choice<Branch & Setting> & { bio: string }>
type StoryData<C, E> = {
  id: string; title: string; summary: string; topic: string; revision: number
  chapters: C[]; endings: E[]; guide: string[]
}

function checkChapter(part: Outline<unknown> & Both<Choice<Branch>>) {
  if (!part.title || !part.opening.length || perspectives.some(role => part[role].branches.length !== 3)) {
    throw Error('Chương cần phần mở đầu và ba lựa chọn mỗi vai · ' + part.title)
  }
}

// Studio stores both decisions and their consequences as editable scenes.
export function template(data: StoryData<TemplateChapter, { title: string; question: string }>) {
  const { id, title, summary, topic, revision, chapters, endings, guide } = data
  if (!isTopic(topic) || !chapters.length || endings.length !== 3) throw Error('Sai chủ đề, số chương hoặc số kết thúc · ' + title)
  const scenes: StudioDoc['scenes'] = []
  const parts = chapters.map((_, i) => ({ start: i * 10 + 1, minh: i * 10 + 2, an: i * 10 + 6 }))
  const endId = chapters.length * 10 + 1
  const pair = [[0, 25, 94], [1, 75, 94]]
  for (const [i, chapter] of chapters.entries()) {
    checkChapter(chapter)
    if (chapter.opening.length !== 1) throw Error('Mỗi chương Studio có một cảnh mở · ' + chapter.title)
    const { start, minh } = parts[i]
    const { bg, lines } = chapter.opening[0]
    scenes.push(scene(start, chapter.title, 'talk', bg, pair, lines.map(l => [l.who, l.text]), minh))
    for (const [who, role] of perspectives.entries()) {
      const key = parts[i][role]
      const { question, thought, branches } = chapter[role]
      const choice = scene(key, actorNames[who] + ' · ' + chapter.title, 'choice', bg, pair, [[who, thought]])
      choice.question = question
      scenes.push(choice)
      for (const [index, branch] of branches.entries()) {
        const { answer, title, reply, thoughts, transition } = branch
        const target = key + index + 1
        choice.options.push({ text: answer, to: target })
        scenes.push(scene(target, title, 'effect', bg, pair, [
          [who, answer], [reply.who, reply.text], [0, thoughts.minh], [1, thoughts.an], [-1, transition],
        ], parts[i + 1]?.start ?? endId + index))
      }
    }
  }
  for (const [index, end] of endings.entries()) {
    scenes.push(scene(endId + index, end.title, 'end', chapters.at(-1)!.opening[0].bg, pair, [[-1, end.question]]))
  }
  const doc: StudioDoc = { title, guide, scenes, chapters: parts }
  if (!valid(doc) || validate(doc).length) throw Error('Mẫu không hợp lệ · ' + title)
  return { id, topic, summary, revision, doc }
}

// The original book has multiple opening scenes, private lines and a shared epilogue.
// Stable scene order preserves existing bookmarks and the single-role Studio export.
export function originalBook(data: StoryData<BookChapter, Both<string> & { title: string }> & {
  closing: Setting; conclusion: Book['conclusion']
}): Book {
  const { title, summary, guide, conclusion, chapters, closing, endings } = data
  if (!chapters.length || endings.length !== 1) throw Error('Cần ít nhất một chương và một kết thúc · ' + title)
  const book: Book = {
    bookTitle: title, bookSummary: summary, bookGuide: guide, conclusion, bookNames: bookNames(),
    chapters: chapters.map(c => c.title), bio: { minh: [], an: [] }, chaptersByRole: { minh: [], an: [] },
    afterthought: { minh: {}, an: {} }, handoffs: chapters.map(() => ({ minh: [], an: [] })),
  }
  chapters.forEach(checkChapter)
  for (const [who, role] of perspectives.entries()) {
    const track = book.chaptersByRole[role]
    function add(s: Setting, type: SceneKind = 'talk', to = track.length + 2) {
      const cast = s.cast.map((id, i) => [id, s.cast.length === 1 ? 50 : i ? 77 : 23, id === 2 ? 95 : 88])
      const lines = s.perspective ? [...s.lines, s.perspective[role]] : s.lines
      const frame: BookScene = {
        ...sceneFrame(track.length + 1, s.title, type, s.bg, cast, to),
        lines: lines.map(({ who, text, inner = false }) => ({ who, text, inner })),
      }
      track.push(frame)
      return frame
    }
    for (const [i, part] of chapters.entries()) {
      for (const opening of part.opening) add(opening)
      const { bio, thought, question, branches } = part[role]
      book.bio[role].push(bio)
      const choice = add({ title: part.choiceTitle, bg: part.opening.at(-1)!.bg, cast: [0, 1],
        lines: [{ who, text: thought, inner: true }] }, 'choice', 0)
      choice.question = question
      for (const branch of branches) {
        const effect = add(branch, 'effect', choice.id + branches.length + 1)
        choice.options.push({ text: branch.answer, to: effect.id })
        book.afterthought[role][effect.id] = [branch.thoughts.minh, branch.thoughts.an]
        book.handoffs[i][role].push(branch.transition)
      }
    }
    add(closing)
    const end = endings[0]
    add({ title: end.title, bg: closing.bg, cast: [who], lines: [{ who: -1, text: end[role] }] }, 'end', 0)
  }
  return book
}
