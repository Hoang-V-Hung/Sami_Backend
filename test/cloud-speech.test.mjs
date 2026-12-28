import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bookDocument } from '../dist/shared/story.js'
import { profiles } from '../dist/shared/catalog.js'
import { VieNeuCloud, cloudVoices } from '../dist/src/speech/cloud.js'
import { apiTest } from './api-fixtures.mjs'

const text = 'Ngày mai chúng mình sẽ trồng cây ở sân trường.'
const speech = '/api/speech'
const origin = 'https://game.example'
const remote = { origin, 'x-forwarded-for': '203.0.113.45' }

test('maps all local profiles to cloud ids and sends only the single line', async () => {
  for (const profile of profiles) assert.ok(cloudVoices.get(profile.id)?.id)
  const mp3 = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(256)])
  const client = new VieNeuCloud('fake-test-key', async (url, init) => {
    assert.equal(url, 'https://api.vieneu.io/api/v1/audio/speech')
    assert.equal(init.headers.Authorization, 'Bearer fake-test-key')
    assert.equal(init.redirect, 'error')
    assert.deepEqual(JSON.parse(init.body), { input: text, voice: 'bich-ngoc', response_format: 'mp3' })
    return new Response(mp3, { headers: { 'Content-Type': 'audio/mpeg' } })
  })
  assert.deepEqual(await client.speak(text, 'bich-ngoc'), mp3)
})

test('the trial does not include a secret and respects the quota reset', async () => {
  let calls = 0
  const client = new VieNeuCloud(undefined, async (url, init) => {
    calls++
    assert.equal(url, 'https://api.vieneu.io/api/v1/free/audio/speech')
    assert.equal(init.headers.Authorization, undefined)
    return Response.json({ reset_at: new Date(Date.now() + 60000).toISOString() }, { status: 429 })
  })
  for (let i = 0; i < 2; i++) await assert.rejects(client.speak(text, 'bich-ngoc'), { status: 429 })
  assert.equal(calls, 1)
})

test('invalid upstream responses are never accepted as voice audio', async () => {
  const client = new VieNeuCloud('fake-test-key', async () =>
    new Response('<html>not audio</html>', { headers: { 'Content-Type': 'audio/mpeg' } }))
  await assert.rejects(client.speak(text, 'bich-ngoc'), { status: 502 })
})

let count = 0
apiTest('a new saved script is read using its cast, validates the draft again and reuses one render',
  async ({ request, save, asEditor }) => {
    const status = await (await request(speech, { headers: remote })).json()
    assert.equal(status.mode, 'trial')
    assert.equal(status.voices.teacher, 'Huyền Trang')
    const editor = await asEditor()
    const line = { text, profile: 'teacher' }
    const check = { ...remote, Prefer: 'validate-only' }
    assert.equal((await save(speech, line, check)).status, 401)
    assert.equal((await editor.save(speech, line, remote)).status, 422)
    const draft = bookDocument()
    draft.scenes[0].lines[0] = { who: 2, text }
    assert.equal((await editor.save('/api/studio', draft)).status, 200)
    assert.equal((await editor.save(speech, line, check)).status, 204)
    assert.equal(count, 0)
    for (let i = 0; i < 2; i++) {
      const response = await editor.save(speech, line, remote)
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('content-type'), 'audio/mpeg')
    }
    assert.equal(count, 1)
    draft.scenes[0].lines[0].text = 'Nội dung đã thay đổi.'
    await editor.save('/api/studio', draft)
    assert.equal((await editor.save(speech, line, check)).status, 422)
    assert.equal((await editor.save(speech, line, remote)).status, 422)
  }, async input => {
    assert.deepEqual(input, { voice: 'huyen-trang', text })
    count++
    return Buffer.from('mock mp3')
  }, origin, 'trial')

apiTest('device speech is allowed only for current script text after authentication', async ({ asEditor, save }) => {
  const line = { text: bookDocument().scenes[0].lines[0].text, profile: 'narrator' }
  const editor = await asEditor()
  assert.equal((await save(speech, line)).status, 401)
  assert.deepEqual(await (await editor.save(speech, line)).json(), { device: true })
  assert.equal((await editor.save(speech, { ...line, text })).status, 422)
}, undefined, origin, 'device')
