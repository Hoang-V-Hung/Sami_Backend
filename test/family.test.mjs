import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { apiTest } from './api-fixtures.mjs'

const parent = { identity: 'demo-parent', password: 'testing-parent' }
const child = { identity: 'demo-student', password: 'testing-child' }
const create = { ...child, action: 'child', name: 'Mây', age: 12, guardian: true }
const story = 'demo-listen'
function client(request) {
  return async (path, body, token, status = 200) => {
    const res = await request('/api/' + path, {
      method: !body ? 'GET' : path === 'family' ? 'PUT' : 'POST',
      headers: { 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) },
      body: body ? JSON.stringify(body) : undefined,
    })
    const data = await res.json()
    assert.equal(res.status, status, path + ' ' + (data?.error ?? ''))
    return data
  }
}
const registration = { ...parent, name: 'Mẹ Mây', guardian: true }
apiTest('isolates households, sharing, invitations, consent and bookmarks across restarts', async ({ request, restart, dir }) => {
  const api = client(request)
  const a = (await api('family/register', registration, null, 201)).token
  const b = (await api('family/register', { ...registration, identity: 'second' }, null, 201)).token
  await api('family', { ...create, guardian: false }, a, 422)
  await api('family', { ...create, password: parent.password }, a, 422)
  const id = (await api('family', create, a)).children[0].id
  for (const action of ['access', 'consent','delete','suggest']) {
    await api('family', { action, child: id, allow: false, password: 'new-child-key', story }, b, 403)
  }
  const c = (await api('login', child)).token
  const begin = { action: 'begin', story, revision: 2, assent: true, before: true }
  await api('family', { ...begin, revision: 1 }, c, 409)
  await api('family', begin, a, 403)
  await api('family', { ...begin, assent: false }, c, 422)
  await api('family', create, c, 403)
  await api('family', { action: 'share', enabled: true }, a, 403)
  const attempt = (await api('family', begin, c)).journeys[0].attempt
  const move = { action: 'progress', story, attempt, path: 'nn' }
  await api('family', { ...move, privateAnswer: 'test' }, c, 422)
  await api('family', { ...move, path: 'mmm' }, c, 422)
  await api('family', move, c)
  await restart()
  assert.equal((await api('family', { action:'resume', story, attempt }, c)).journeys[0].path, 'nn')
  const changed = { ...move, path: 'nnnnm2nnan' }
  await api('family', changed, c)
  assert.equal((await api('family', { action:'resume', story, attempt }, c)).journeys[0].path, changed.path)
  const done = { ...move, path: 'nnnnm2nnannnnnn2nnmnnnnnn2nnannn' }
  await api('family', done, c)
  const repeat = await api('family', done, c)
  assert.equal(repeat.journeys[0].completed, 1)
  await api('family', { action: 'quiz', story, attempt, score: 1, total: 2 }, c)
  await api('family', { action: 'invite', story }, c)
  const hidden = (await api('family', null, a)).children[0]
  assert.equal(hidden.history, undefined)
  assert.equal(hidden.invited, story)
  await api('family', { action: 'share', enabled: true }, c)
  const visible = (await api('family', null, a)).children[0]
  assert.equal(visible.history[0].completed, 1)
  assert.doesNotMatch(JSON.stringify(visible), /path|score|before|secret|attempt|recovery/)
  assert.equal((await api('family', null, b)).children.length, 0)
  await api('family', { action: 'consent', child: id, allow: false }, a)
  await api('family', null, c, 401)
  await api('login', child, null, 401)
  await api('family', { action: 'consent', child: id, allow: true }, a)
  assert.equal((await api('family', null, a)).children[0].history, undefined)
  const next = (await api('login', child)).token
  await api('family', { action: 'withdraw' }, next)
  await api('family', null, next, 401)
  const raw = await readFile(join(dir, 'families.enc'))
  for (const value of [parent.password, child.password, a, c, child.identity, 'Mây']) assert.ok(!raw.includes(value))
})

apiTest('rotates recovery codes, resets child access, rate limits login and revokes sessions', async ({ request }) => {
  const api = client(request)
  const { token, recovery } = await api('family/register', registration, null, 201)
  const { children } = await api('family', create, token)
  const c = (await api('login', child)).token
  await api('family', { action: 'access', child: children[0].id, password: 'new-child-password' }, token)
  await api('family', null, c, 401)
  await api('login', child, null, 401)
  const reset = { identity: parent.identity, recovery, password: 'new-parent-password' }
  const access = await api('family/recover', reset, null, 201)
  assert.notEqual(access.recovery, recovery)
  await api('family/recover', reset, null, 401)
  await api('family', null, token, 401)
  await api('family/logout', {}, access.token, 201)
  await api('family', null, access.token, 401)
  for (let i = 0; i < 8; i++) await api('login', { identity: 'unknown', password: 'wrong' }, null, 401)
  await api('login', { identity: 'unknown', password: 'wrong' }, null, 429)
})

apiTest('keeps study feedback, trial consent and personal requests separate', async ({ request }) => {
  const api = client(request)
  const { token } = await api('family/register', registration, null, 201)
  const trial = { action: 'trial', date: new Date(Date.now()+86400000).toISOString(), repeat: false, agree: false }
  await api('family', trial, token, 422)
  await api('family', { ...trial, agree: true }, token)
  await api('family', { action: 'activity', data: { story, discussed: true, notes: 'private' } }, token, 422)
  await api('family', { action: 'activity', data: { story, discussed: true, useful: 'yes' } }, token)
  await Promise.all([1,2,3].map(() => api('family', { action: 'support', reason: 'Cần hỗ trợ tài khoản' }, token)))
  const view = await api('family', null, token)
  assert.equal(view.tickets.length, 3)
  assert.equal(view.activities.length, 1)
  assert.equal(view.trial.status, 'pending')
  assert.equal(view.trial.repeat, false)
})

apiTest('demo credentials link a temporary family without exposing or modifying real accounts', async ({ request, dir, restart }) => {
  await restart({ familyDemo: true })
  const api = client(request)
  const adult = { identity: 'phuhuynh', password: 'SamiMe@12' }
  const student = { identity: 'be.minh', password: 'SamiMinh@12' }
  await api('login', { ...adult, password: student.password }, null, 401)
  const a = await api('login', adult)
  const c = await api('login', student)
  assert.equal(a.profile.role, 'parent')
  assert.equal(c.profile.role, 'child')
  assert.ok(a.profile.demo && c.profile.demo)
  assert.equal(a.profile.children[0].id, c.profile.id)
  assert.equal(a.profile.children[0].history, undefined)
  assert.ok(!a.recovery && !a.profile.secret && !c.profile.secret)
  await api('family', { action: 'suggest', child: c.profile.id, story: 'blue-chair' }, a.token)
  assert.equal((await api('family', null, c.token)).suggestion, 'blue-chair')
  await api('family', { action: 'share', enabled: true }, c.token)
  assert.deepEqual((await api('family', null, a.token)).children[0].history, [])
  await api('family', { action: 'access', child: c.profile.id, password: 'other-password' }, a.token, 403)
  await api('family', { action: 'withdraw' }, c.token, 403)
  await api('family', { action: 'delete' }, a.token, 403)
  await api('family', create, a.token, 403)
  await api('family/recover', { ...adult, recovery: '' }, null, 401)
  await api('family/logout', {}, c.token, 201)
  await api('family', null, c.token, 401)
  await assert.rejects(readFile(join(dir, 'families.enc')), { code: 'ENOENT' })
  await api('family/register', { ...registration, identity: 'PHUHUYNH' }, null, 409)
  const real = await api('family/register', registration, null, 201)
  assert.ok(!real.profile.demo && real.profile.children.length === 0)
  await api('family', { action: 'suggest', child: c.profile.id, story: 'blue-chair' }, real.token, 403)
  await restart({ familyDemo: false })
  await api('family', null, a.token, 401)
  await api('login', adult, null, 401)
  await api('login', student, null, 401)
  assert.equal((await api('family', null, real.token)).identity, parent.identity)
})

apiTest('POST family/children requires a parent, consent and a unique login', async ({ request }) => {
  const api = client(request)
  const { token } = await api('family/register', registration, null, 201)
  const data = { ...child, name: 'Mây', age: 12, guardian: true }
  await api('family/children', data, null, 401)
  await api('family/children', { ...data, guardian: false }, token, 422)
  await api('family/children', { ...data, action: 'delete' }, token, 422)
  const family = await api('family/children', data, token, 201)
  assert.equal(family.children[0].identity, child.identity)
  const login = await api('login', child)
  assert.equal(login.profile.id, family.children[0].id)
  await api('family/children', data, token, 409)
  await api('family/children', data, login.token, 403)
  await api('family/children', { ...data, identity: 'be.minh' }, token, 409)
})
