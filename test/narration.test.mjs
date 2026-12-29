import assert from 'node:assert/strict'
import { test } from 'node:test'
import { profiles, voicePreview } from '../dist/shared/catalog.js'
import { story } from '../dist/shared/story.js'
import { bookQuestion, narrationLines } from '../dist/shared/narration.js'
import { apiTest } from './api-fixtures.mjs'

const path = '/api/speech'
const opening = story.chaptersByRole.minh[0].lines[0].text
const request = (text) => ({ source: 'story', profile: 'narrator', text })
const allScenes = Object.values(story.chaptersByRole).flat()
const choices = allScenes.filter((scene) => scene.type === 'choice')

test('both perspectives allow narrator lines only, including full choice prompts', () => {
  const allowed = narrationLines(story)
  for (const role of ['minh', 'an']) {
    for (const chapter of story.handoffs) {
      for (const text of chapter[role]) assert.ok(allowed.has(text))
    }
    for (const text of Object.values(story.afterthought[role]).flat()) assert.ok(!allowed.has(text))
  }
  for (const scene of allScenes) {
    for (const line of scene.lines) {
      assert.equal(allowed.has(line.text), line.who === -1 && !line.inner)
    }
  }
  for (const scene of choices) {
    const prompt = scene.question + ' ' +
      scene.options.map((o, i) => 'Phương án ' + (i + 1) + '. ' + o.text).join(' ')
    assert.equal(bookQuestion(scene), prompt)
    assert.ok(allowed.has(prompt))
    assert.ok(!allowed.has(scene.question))
    for (const option of scene.options) assert.ok(!allowed.has(option.text))
  }
  assert.ok([...allowed].every((line) => typeof line === 'string' && line.length > 0 && line.length <= 320))
})

apiTest('narration stays disabled when VieNeu is disabled', async ({ save }) => {
  assert.equal((await save(path, request(opening))).status, 503)
})

apiTest(
  'guest narration accepts scripted prompts, rejects personal input and shares local rate limits',
  async ({ save }) => {
    const header = { origin: 'http://localhost:30002' }
    const valid = [...narrationLines(story)].slice(0, 10)
    for (const text of valid) {
      const response = await save(path, request(text), header)
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('content-type'), 'audio/wav')
      assert.equal(await response.text(), profiles.find((p) => p.id === 'narrator').voice + '/' + text)
    }
    for (const text of [
      story.chaptersByRole.minh[0].lines[1].text, story.chaptersByRole.minh[0].lines[2].text, story.afterthought.minh[4][0],
      story.bookGuide[0], choices[0].question, choices[0].options[0].text,
      'Câu do người chơi nhập', opening + ' ', opening + ' Thêm câu khác.', 'x'.repeat(321),
    ]) {
      assert.equal((await save(path, request(text))).status, 422)
    }
    for (const extra of [
      { profile: 'constructor' }, { source: 'other' }, { project: 'chiec-ghe-xanh' }, { token: 'x' }, { who: -1 },
    ]) {
      assert.equal((await save(path, { ...request(opening), ...extra })).status, 422)
    }
    // A cached public clip must not bypass Studio access or proxy restrictions.
    assert.equal((await save(path, { profile: 'narrator', text: opening })).status, 401)
    assert.equal((await save(path, request(opening), { 'x-forwarded-for': '192.0.2.1' })).status, 503)
    const alt = { ...request(opening), profile: 'teacher' }
    assert.equal(await (await save(path, alt)).text(), profiles.find((p) => p.id === 'teacher').voice + '/' + opening)
    assert.equal((await save(path, request(bookQuestion(choices[0])))).status, 200)
    assert.equal((await save(path, request(bookQuestion(choices.at(-1))))).status, 200)
    assert.equal((await save(path, request(opening))).status, 200)
    for (const text of [...narrationLines(story)].filter((line) => !valid.includes(line)).slice(0, 47)) {
      assert.equal((await save(path, { ...request(text), profile: 'bacnu' })).status, 200)
    }
    assert.equal((await save(path, { ...request(opening), profile: 'bacnu' })).status, 429)
  },
  async ({ voice, text }) => Buffer.from(voice + '/' + text),
)

let prepared = 0
apiTest('prepares only valid lines, without sending WAV bytes before playback', async ({ save }) => {
  const headers = { prefer: 'return=minimal' }
  assert.equal((await save(path, request('Tự nhập nội dung'), headers)).status, 422)
  const result = await save(path, request(opening), headers)
  assert.equal(result.status, 204)
  assert.equal(await result.text(), '')
  assert.equal((await save(path, { text: opening, profile: 'narrator' }, headers)).status, 401)
  assert.equal(await (await save(path, request(opening))).text(), 'prepared')
  assert.equal(prepared, 1)
}, async () => {
  prepared++
  return Buffer.from('prepared')
})

let generated = 0
apiTest('accepts only scripted dialogue and a fixed preview, coalescing concurrent requests', async ({ save }) => {
  const line = { source: 'dialogue', text: story.chaptersByRole.minh[0].lines[1].text, profile: 'bacnam' }
  const responses = await Promise.all([save(path, line), save(path, line)])
  for (const response of responses) assert.equal(response.status, 200)
  assert.equal(generated, 1)
  assert.equal((await save(path, { ...line, source: 'preview' })).status, 422)
  assert.equal((await save(path, { ...line, source: 'preview', text: voicePreview })).status, 200)
  assert.equal((await save(path, { ...line, text: 'Tự nhập nội dung' })).status, 422)
  assert.equal((await save(path, { ...line, text: opening })).status, 422)
  assert.equal(generated, 2)
}, async () => {
  generated++
  await new Promise((resolve) => setTimeout(resolve, 40))
  return Buffer.from('dialogue')
})

const gameOrigin = 'https://game.example'
apiTest('server mode accepts a remote frontend only for the configured origin', async ({ save }) => {
  const remote = { 'x-forwarded-for': '203.0.113.1' }
  const line = request(opening)
  assert.equal((await save(path, line, remote)).status, 503)
  assert.equal((await save(path, line, { ...remote, origin: 'https://other.example' })).status, 403)
  const response = await save(path, line, { ...remote, origin: gameOrigin })
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /audio\/wav/)
}, async () => Buffer.from('wav'), gameOrigin, 'server')
