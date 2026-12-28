import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { bookDocument } from '../dist/shared/blue-chair/document.js'
import { apiTest } from './api-fixtures.mjs'

const checks = Array(6).fill(true)
const projects = '/api/staff/projects'
const identities = { editor: 'bientap', reviewer: 'kiemduyet', admin: 'quantri' }
const credentials = (role) => ({ identity: identities[role], password: '12giay-demo' })

function client(request, token) {
  return async (path, method = 'GET', body, status = 200) => {
    const response = await request(path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: JSON.stringify(body),
    })
    assert.equal(response.status, status, method + ' ' + path)
    if (response.headers.get('content-type') === 'audio/wav') return response.text()
    const data = await response.json()
    if (status >= 400) assert.ok(data.error)
    return data
  }
}

async function login(request, role) {
  const result = await client(request)('/api/staff/login', 'POST', credentials(role))
  assert.equal(result.user.role, role)
  assert.ok(result.user.name && result.token)
  return client(request, result.token)
}

apiTest('staff identity determines the role and credentials never cross portals', async ({ request }) => {
  const guest = client(request)
  const path = '/api/staff/login'
  for (const role of ['editor', 'reviewer', 'admin']) {
    const account = credentials(role)
    const result = await guest(path, 'POST', account)
    assert.equal(result.user.role, role)
    assert.ok(result.token)
    assert.equal(JSON.stringify(result).includes(account.password), false)
    await guest('/api/login', 'POST', account, 401)
    await guest(path, 'POST', { role }, 422)
    await guest(path, 'POST', { ...account, role: 'admin' }, 422)
    await guest(path, 'POST', { ...account, password: 'wrong' }, 401)
    await guest(path, 'POST', { identity: account.identity }, 401)
  }
  for (const identity of ['be.minh', 'phuhuynh', 'admin', 'constructor', '__proto__']) {
    await guest(path, 'POST', { identity, password: '12giay-demo' }, 401)
  }
})

apiTest('staff sessions are separate from family access, expire on logout and reset on restart', async ({
  request, restart,
}) => {
  const guest = client(request)
  await guest('/api/staff', 'GET', undefined, 401)
  await guest('/api/staff/login', 'POST', { role: 'child' }, 422)
  await guest('/api/staff/login', 'POST', { role: 'constructor' }, 422)
  const editor = await login(request, 'editor')
  const reviewer = await login(request, 'reviewer')
  assert.equal((await reviewer('/api/staff')).user.name, 'Kiểm duyệt viên')
  const { projects: list, reports } = await editor('/api/staff')
  assert.equal(list[0].title, 'Chiếc ghế xanh')
  assert.deepEqual(list.map((project) => project.status), ['draft'])
  assert.ok(list.every((p) => !p.doc && !p.history && p.sceneCount > 0 && Date.parse(p.updatedAt)))
  assert.deepEqual(reports, [])
  assert.deepEqual(await guest('/api/published'), [])
  assert.deepEqual(await editor('/api/staff/logout', 'POST'), { ok: true })
  await editor('/api/staff', 'GET', undefined, 401)
  assert.equal((await reviewer('/api/staff')).user.role, 'reviewer')
  await restart()
  await reviewer('/api/staff', 'GET', undefined, 401)
})

apiTest('author, return for changes, approve, publish and retract with a permanent history', async ({
  request, restart,
}) => {
  const guest = client(request)
  const editor = await login(request, 'editor')
  const reviewer = await login(request, 'reviewer')
  const admin = await login(request, 'admin')
  const input = { title: '  Sau giờ học  ', summary: 'Câu chuyện mới' }
  await reviewer(projects, 'POST', input, 403)
  const created = await editor(projects, 'POST', input)
  const path = projects + '/' + created.id
  const publicPath = '/api/published/' + created.id
  assert.equal(created.doc.title, 'Sau giờ học')
  assert.equal(created.revision, 1)
  assert.equal(created.status, 'draft')
  await guest(path, 'GET', undefined, 401)
  await guest(publicPath, 'GET', undefined, 404)
  await reviewer(path, 'PUT', { revision: 1, title: 'Không được phép' }, 403)
  await admin(path + '/publish', 'POST', { revision: 1 }, 409)
  await reviewer(path + '/submit', 'POST', { revision: 1 }, 403)
  assert.equal(created.doc.scenes.length, 1)
  await editor(path + '/submit', 'POST', { revision: 1 }, 422)
  await editor(path, 'PUT', { revision: 1, doc: { ...bookDocument(), title: created.title } })
  const review = await editor(path + '/submit', 'POST', { revision: 2 })
  assert.equal(review.status, 'review')
  await editor(path, 'PUT', { revision: 3, title: 'Đang duyệt' }, 409)
  await editor(path + '/approve', 'POST', { revision: 3, checks }, 403)
  for (const invalid of [undefined, checks.slice(1), checks.with(1, false), checks.with(2, 1)]) {
    await reviewer(path + '/approve', 'POST', { revision: 3, checks: invalid }, 422)
  }
  await reviewer(path + '/changes', 'POST', { revision: 3, note: '  ' }, 422)
  const note = 'Đặt câu hỏi mở ở cảnh cuối.'
  const edits = await reviewer(path + '/changes', 'POST', { revision: 3, note })
  assert.equal(edits.status, 'changes')
  assert.equal(edits.history[0].note, note)
  edits.doc.scenes.at(-1).lines[0].text = 'Bạn muốn nói gì với Minh?'
  const saved = await editor(path, 'PUT', { revision: 4, doc: edits.doc, title: 'Lắng nghe bạn' })
  assert.equal(saved.doc.title, saved.title)
  assert.equal(saved.title, 'Lắng nghe bạn')
  await editor(path + '/submit', 'POST', { revision: 5 })
  const approved = await reviewer(path + '/approve', 'POST', { revision: 6, checks })
  assert.equal(approved.status, 'approved')
  await reviewer(path + '/publish', 'POST', { revision: 7 }, 403)
  await guest(publicPath, 'GET', undefined, 404)
  const live = await admin(path + '/publish', 'POST', { revision: 7, note: 'Nội bộ' })
  assert.equal(live.status, 'published')
  assert.equal(live.history.length, 8)
  assert.equal(live.history[0].at, live.updatedAt)
  assert.equal(live.history[0].actor, (await admin('/api/staff')).user.name)
  await restart()
  assert.deepEqual(await guest(publicPath), saved.doc)
  const [publicProject] = await guest('/api/published')
  assert.equal(publicProject.id, live.id)
  assert.ok(!publicProject.note && !publicProject.history && !publicProject.doc)
  const owner = await login(request, 'admin')
  assert.deepEqual(await owner('/api/studio'), bookDocument())
  assert.deepEqual(await owner(path), live)
  await owner(path, 'PUT', { revision: 8, summary: 'Đã khoá' }, 409)
  assert.equal((await owner(path + '/unpublish', 'POST', { revision: 8 })).status, 'approved')
  await guest(publicPath, 'GET', undefined, 404)
  assert.equal((await owner(path + '/revise', 'POST', { revision: 9 })).status, 'draft')
})

apiTest('rejects stale revisions and blocks invalid documents from entering review', async ({ request }) => {
  const editor = await login(request, 'editor')
  await editor(projects, 'POST', { title: '  ', summary: 'Mô tả' }, 422)
  await editor(projects, 'POST', { title: 'Bản thử', summary: '  ' }, 422)
  const project = (await editor('/api/staff')).projects.find((p) => p.status === 'draft')
  const path = projects + '/' + project.id
  const { revision } = project
  await editor(path, 'PUT', { revision, doc: null }, 422)
  await editor(path, 'PUT', { revision, status: 'published' }, 422)
  await editor(path, 'PUT', { title: 'Thiếu phiên bản' }, 422)
  const { doc } = await editor(path)
  doc.title = 'Chương một'
  doc.scenes[0].to = 0
  const draft = await editor(path, 'PUT', { revision, doc })
  assert.equal(draft.title, doc.title)
  await editor(path + '/submit', 'POST', { revision: draft.revision }, 422)
  await editor(path, 'PUT', { revision, title: 'Phiên bản cũ' }, 409)
  const { token } = await client(request)('/api/staff/login', 'POST', credentials('editor'))
  const race = await Promise.all(['A', 'B'].map((title) => request(path, {
    method: 'PUT',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ revision: draft.revision, title }),
  })))
  assert.deepEqual(race.map((r) => r.status).sort(), [200, 409])
  const current = await editor(path)
  assert.equal(current.revision, draft.revision + 1)
  assert.equal(current.doc.title, (await race.find((r) => r.ok).json()).title)
})

apiTest('accepts only preset report reasons and restricts resolution to administrators', async ({
  request, restart, dir,
}) => {
  const guest = client(request)
  const admin = await login(request, 'admin')
  const editor = await login(request, 'editor')
  const reason = 'Nội dung chưa phù hợp'
  await guest('/api/reports', 'POST', { reason, phone: 'private-contact' }, 422)
  await guest('/api/reports', 'POST', { reason: 'free text' }, 422)
  assert.deepEqual(await guest('/api/reports', 'POST', { reason }), { ok: true })
  assert.deepEqual((await editor('/api/staff')).reports, [])
  const { reports } = await admin('/api/staff')
  assert.equal(reports.length, 2)
  assert.equal(reports[0].reason, reason)
  assert.equal(reports[0].resolved, false)
  const path = '/api/staff/reports/' + reports[0].id + '/resolve'
  await editor(path, 'POST', undefined, 403)
  assert.deepEqual(await admin(path, 'POST'), { ok: true })
  await restart()
  const restored = await login(request, 'admin')
  assert.equal((await restored('/api/staff')).reports[0].resolved, true)
  assert.doesNotMatch(await readFile(join(dir, 'staff.json'), 'utf8'), /private-contact|token|free text/)
})

apiTest('hides drafts from reviewers, including cached speech after reopening a project', async ({ request }) => {
  const editor = await login(request, 'editor')
  const reviewer = await login(request, 'reviewer')
  const admin = await login(request, 'admin')
  const { id, revision } = (await editor('/api/staff')).projects.find((p) => p.status === 'draft')
  const path = projects + '/' + id
  const { doc } = await admin(path)
  const input = { project: id, profile: 'narrator', text: 'Một hôm, cả nhóm cùng lên thư viện.' }
  doc.scenes[0].lines[0].text = input.text
  const saved = await editor(path, 'PUT', { revision, doc })
  assert.equal(await editor('/api/speech', 'POST', input), 'draft-voice')

  async function privateDraft() {
    assert.ok((await admin('/api/staff')).projects.some((p) => p.id === id))
    assert.equal((await editor(path)).status, 'draft')
    assert.ok(!(await reviewer('/api/staff')).projects.some((p) => p.id === id))
    await reviewer(path, 'GET', undefined, 403)
    await reviewer('/api/speech', 'POST', input, 403)
  }
  await privateDraft()
  const review = await editor(path + '/submit', 'POST', { revision: saved.revision })
  assert.ok((await reviewer('/api/staff')).projects.some((p) => p.id === id))
  assert.deepEqual((await reviewer(path)).doc, doc)
  assert.equal(await reviewer('/api/speech', 'POST', input), 'draft-voice')
  const approved = await reviewer(path + '/approve', 'POST', { revision: review.revision, checks })
  await admin(path + '/revise', 'POST', { revision: approved.revision })
  await privateDraft()
}, async () => Buffer.from('draft-voice'))

apiTest('only editors and administrators can read, save and voice the standalone Studio draft', async ({ request }) => {
  const guest = client(request)
  const reviewer = await login(request, 'reviewer')
  const editor = await login(request, 'editor')
  const admin = await login(request, 'admin')
  const path = '/api/studio'
  const input = { profile: 'teacher', text: 'Hôm nay các em sẽ đi tham quan thư viện.' }
  const draft = await editor(path)
  draft.scenes[0].lines[0].text = input.text
  assert.deepEqual(await admin(path, 'PUT', draft), draft)
  assert.equal(await editor('/api/speech', 'POST', input), 'studio-voice')
  for (const [user, status] of [[guest, 401], [reviewer, 403], [client(request, 'expired'), 401]]) {
    await user(path, 'GET', undefined, status)
    await user(path, 'PUT', bookDocument(), status)
    await user('/api/speech', 'POST', input, status)
  }
  assert.deepEqual(await admin(path), draft)
  assert.equal(await admin('/api/speech', 'POST', input), 'studio-voice')
}, async () => Buffer.from('studio-voice'))

apiTest('checks project visibility before rendering or serving cached voice lines', async ({ request }) => {
  const admin = await login(request, 'admin')
  const guest = client(request)
  const [draft] = (await admin('/api/staff')).projects
  const path = projects + '/' + draft.id
  const { id, revision } = await admin(path + '/submit', 'POST', { revision: draft.revision })
  const { doc } = await admin(path)
  const input = { project: id, profile: 'narrator', text: doc.scenes[0].lines[0].text }
  await guest('/api/speech', 'POST', input, 404)
  await admin('/api/speech', 'POST', { ...input, text: 'Câu khác' }, 422)
  assert.equal(await admin('/api/speech', 'POST', input), 'sample-voice')
  const approved = await admin(path + '/approve', 'POST', { revision, checks })
  const live = await admin(path + '/publish', 'POST', { revision: approved.revision })
  assert.equal(await guest('/api/speech', 'POST', input), 'sample-voice')
  await admin(path + '/unpublish', 'POST', { revision: live.revision })
  await guest('/api/speech', 'POST', input, 404)
}, async () => Buffer.from('sample-voice'))
