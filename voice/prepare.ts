// Generate only the built-in story. Never read a user document or a Studio draft.
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { profiles, roles } from '../shared/catalog.ts'
import { story } from '../shared/story.ts'
import { narrationLines } from '../shared/narration.ts'
import { clipPath, directory, preparedClip } from '../src/speech/prepared.ts'
import { VieNeu } from '../src/speech/vieneu.ts'

const engine = new VieNeu()
if (!engine.installed()) throw new Error('Hãy chạy npm run voice:setup trước.')
const voices = new Map(
  roles.map(({ who, defaultId }) => [who, profiles.find((p) => p.id === defaultId)!.voice]),
)
const clips = new Map<string, { voice: string; text: string }>()
function add(text: string, who = -1) {
  const voice = voices.get(who)
  if (!voice || !text) throw new Error('Thiếu giọng hoặc lời thoại.')
  clips.set(clipPath(voice, text), { voice, text })
}

for (const scenes of Object.values(story.chaptersByRole)) {
  for (const scene of scenes) {
    for (const line of scene.lines) add(line.text, line.who)
  }
}
for (const text of narrationLines(story)) add(text)
for (const role of Object.values(story.afterthought)) {
  for (const pair of Object.values(role)) pair.forEach((text, who) => add(text, who))
}

await mkdir(directory, { recursive: true })
let count = 0
try {
  for (const [path, { voice, text }] of clips) {
    if (!(await preparedClip(voice, text))) {
      const wav = await engine.speak(text, voice)
      const temporary = path + '.' + process.pid + '.tmp'
      await writeFile(temporary, wav)
      await rename(temporary, path)
    }
    count++
    if (count % 10 === 0 || count === clips.size) console.log(count + '/' + clips.size)
  }
} finally {
  engine.onModuleDestroy()
}
