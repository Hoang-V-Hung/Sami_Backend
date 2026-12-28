import { profiles } from '../dist/shared/catalog.js'
import assert from 'node:assert/strict'
import { readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { bookDocument } from '../dist/shared/blue-chair/document.js'
import { apiTest } from './api-fixtures.mjs'

apiTest('serves uncached story data only under the Nest API prefix', async ({ request, save }) => {
  assert.equal((await request('/studio.html')).status, 404)
  const response = await request('/api/story?v=1')
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.ok(Object.keys(await response.json()).length)
  assert.equal((await save('/api/story', {})).status, 405)
  assert.equal((await request('/api/unknown')).status, 404)
})

apiTest('allows only the two demo accounts and stores no credentials', async ({ dir, save }) => {
  const login = (identity, password = '12giay-demo') => save('/api/login', { identity, password })
  assert.deepEqual(await (await login(' BE.MINH ')).json(), { name: 'Minh', role: 'child' })
  assert.deepEqual(await (await login('phuhuynh')).json(), { name: 'Phụ huynh Minh', role: 'parent' })
  assert.equal((await login('admin')).status, 401)
  assert.equal((await login('be.minh', 'wrong')).status, 401)
  assert.deepEqual(await readdir(dir), [])
})

apiTest('persists only family flags and preset feedback', async ({ request, save, restart }) => {
  const path = '/api/family'
  const initial = await (await request(path)).json()
  assert.deepEqual(initial, {
    consent: false,
    shared: false,
    invited: false,
    done: false,
    notifications: false,
    familyDone: false,
    feedback: '',
  })
  const updated = { ...initial, consent: true, feedback: 'Hữu ích' }
  assert.deepEqual(await (await save(path, updated)).json(), updated)
  for (const extra of [{ choice: 1 }, { quiz: 2 }, { feedback: 'free text' }, { done: 'yes' }]) {
    assert.equal((await save(path, { ...initial, ...extra })).status, 422)
  }
  await restart()
  assert.deepEqual(await (await request(path)).json(), updated)
})

apiTest(
  'round trips incomplete Studio drafts and preserves the last valid save',
  async ({ asEditor, restart }) => {
    const { request, save } = await asEditor()
    const path = '/api/studio'
    const draft = await (await request(path)).json()
    assert.deepEqual(draft, bookDocument())
    draft.title = 'Chương mới'
    draft.scenes[0].lines[0].text = ''
    draft.scenes[0].to = 0
    assert.deepEqual(await (await save(path, draft)).json(), draft)
    const scene = draft.scenes[0]
    for (const scenes of [
      [],
      [null],
      [scene, scene],
      [{ ...scene, type: 'constructor' }],
      [{ ...scene, cast: [{ who: 1, x: '1" onclick="', size: 80 }] }],
      [{ ...scene, lines: [{ who: 0, text: '', html: true }] }],
    ]) {
      assert.equal((await save(path, { ...draft, scenes })).status, 422)
    }
    await restart()
    assert.equal((await request(path)).status, 401)
    const current = await asEditor()
    assert.deepEqual(await (await current.request(path)).json(), draft)
  },
)

apiTest('rejects malformed, oversized and cross-origin requests', async ({ request, save }) => {
  const path = '/api/family'
  assert.equal((await save(path, {}, { origin: 'https://example.invalid' })).status, 403)
  assert.equal((await save(path, {}, { 'Content-Type': 'text/plain' })).status, 415)
  assert.equal((await save(path, 'x'.repeat(8192))).status, 413)
  const bad = await request(path, {
    method: 'PUT',
    body: '{',
    headers: { 'Content-Type': 'application/json' },
  })
  assert.equal(bad.status, 400)
  assert.ok((await bad.json()).error)
})

apiTest('reports corrupt data instead of silently replacing a saved draft', async ({ dir, asEditor }) => {
  const { request } = await asEditor()
  await writeFile(join(dir, 'studio.json'), '{}')
  const response = await request('/api/studio')
  assert.equal(response.status, 500)
  assert.equal((await response.text()).includes(dir), false)
})

apiTest('keeps speech offline until configured', async ({ request, asEditor }) => {
  const { save } = await asEditor()
  assert.deepEqual(await (await request('/api/speech')).json(), { enabled: false })
  assert.equal((await save('/api/speech', { profile: 'teacher', text: 'Lời thoại' })).status, 503)
})

let renders = 0
apiTest(
  'casts, caches and limits speech to saved Studio dialogue',
  async ({ asEditor }) => {
    const { request, save } = await asEditor()
    const path = '/api/speech'
    const draft = bookDocument()
    const profile = 'teacher'
    const text = 'Hôm nay lớp mình cùng vẽ một con đường nhé.'
    const sample = draft.scenes[0].lines[0]
    assert.deepEqual(await (await request(path)).json(), { enabled: true })
    assert.equal((await save(path, { profile, text: sample.text })).status, 200)
    assert.equal((await save(path, { profile, text })).status, 422)
    sample.text = text
    await save('/api/studio', draft)
    assert.equal((await save(path, { profile: 'constructor', text })).status, 422)
    for (let i = 0; i < 2; i++) {
      const result = await save(path, { profile, text })
      assert.equal(result.headers.get('content-type'), 'audio/wav')
      assert.equal(await result.text(), 'test-audio')
    }
    assert.equal(renders, 2)
  },
  async ({ voice }) => {
    renders++
    assert.equal(voice, profiles.find((p) => p.id === 'teacher').voice)
    return Buffer.from('test-audio')
  },
)


apiTest('allows configured Next frontend origins and CORS preflight', async ({ request, save }) => {
  for (const origin of ['http://localhost:3000', 'http://127.0.0.1:3000',
                        'http://localhost:3001', 'http://127.0.0.1:3001']) {
    const headers = { origin, 'access-control-request-method': 'POST' }
    const preflight = await request('/api/staff/login', { method: 'OPTIONS', headers })
    assert.equal(preflight.status, 204)
    assert.equal(preflight.headers.get('access-control-allow-origin'), origin)
    const response = origin.endsWith(':3001')
      ? await save('/api/staff/login', { identity: 'bientap', password: '12giay-demo' }, { origin })
      : await save('/api/login', { identity: 'be.minh', password: '12giay-demo' }, { origin })
    assert.equal(response.status, 200)
  }
  const denied = await save('/api/staff/login', { identity: 'quantri', password: '12giay-demo' },
    { origin: 'http://localhost:3002' })
  assert.equal(denied.status, 403)
})

apiTest('rejects staff sign-ins from local player pages', async ({ save }) => {
  const input = { identity: 'bientap', password: '12giay-demo' }
  for (const origin of ['http://localhost:3000', 'http://127.0.0.1:3000']) {
    const result = await save('/api/staff/login', input, { origin })
    assert.equal(result.status, 403)
    assert.ok(!(await result.json()).token)
  }
  assert.equal((await save('/api/staff/login', input)).status, 200)
})

apiTest('rejects staff sign-ins from a custom player origin', async ({ save }) => {
  const origin = 'https://player.example'
  const staff = { identity: 'quantri', password: '12giay-demo' }
  const child = { identity: 'be.minh', password: '12giay-demo' }
  assert.equal((await save('/api/login', child, { origin })).status, 200)
  assert.equal((await save('/api/staff/login', staff, { origin })).status, 403)
  assert.equal((await save('/api/staff/login', staff, { origin: 'http://localhost:3001' })).status, 200)
}, undefined, 'https://player.example')

apiTest('limits speech to loopback callers through Next, including cache hits', async ({ asEditor }) => {
  const { request, save } = await asEditor()
  const path = '/api/speech'
  const forwarded = { 'x-forwarded-for': '127.0.0.1, ::1', 'x-forwarded-host': 'localhost:3000' }
  assert.deepEqual(await (await request(path, { headers: forwarded })).json(), { enabled: true })
  const draft = bookDocument()
  const text = 'Lớp mình sẵn sàng rồi.'
  draft.scenes[0].lines[0].text = text
  await save('/api/studio', draft)
  const input = { profile: 'teacher', text }
  assert.equal((await save(path, input, forwarded)).status, 200)
  for (const headers of [
    { 'x-forwarded-for': '192.0.2.2, 127.0.0.1' },
    { 'x-real-ip': '192.0.2.4' },
    { 'x-forwarded-host': 'example.invalid' },
    { forwarded: 'for=192.0.2.10' },
  ]) {
    assert.deepEqual(await (await request(path, { headers })).json(), { enabled: false })
    assert.equal((await save(path, input, headers)).status, 503)
  }
}, async () => Buffer.from('mock-audio'))
