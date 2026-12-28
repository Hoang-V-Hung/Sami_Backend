import data from './blue-chair.json' with { type: 'json' }
import { originalBook } from './compile.ts'
import { isTopic } from '../topics.ts'

if (!isTopic(data.topic)) throw Error('Sai chủ đề · ' + data.title)
export const story = originalBook(data)
export const original = {
  id: data.id, title: data.title, topic: data.topic, summary: data.description,
  revision: data.revision, minutes: data.minutes, chapterCount: data.chapters.length,
  roleNames: Object.values(story.bookNames), cover: 1,
}
