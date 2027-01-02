import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { bookDocument } from '../dist/shared/story.js'
import { bookQuestion } from '../dist/shared/narration.js'
import { apiTest } from './api-fixtures.mjs'

import { approveBoth, checks } from './assessment.mjs'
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

apiTest('a remembered staff session needs its cookie and matching public ID until logout', async ({ request }) => {
  const credentialsForAdmin = credentials('admin')
  const signIn = (remember) => request('/api/staff/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', origin: 'http://localhost:3001' },
    body: JSON.stringify({ ...credentialsForAdmin, remember }),
  })
  const ordinary = await signIn(false)
  assert.equal(ordinary.headers.has('set-cookie'), false)
  assert.ok((await ordinary.json()).token)
  const login = await signIn(true)
  assert.equal(login.status, 200)
  const session = await login.json()
  assert.ok(session.sessionId)
  assert.equal(session.token, undefined)
  const setCookie = login.headers.get('set-cookie')
  assert.match(setCookie, /HttpOnly/i)
  assert.match(setCookie, /SameSite=Strict/i)
  assert.match(setCookie, /Max-Age=28800/i)
  const cookie = setCookie.split(';')[0]
  const authorization = 'Session ' + session.sessionId
  const headers = { cookie, authorization }
  const me = async (headers) => (await request('/api/staff/me', { headers })).status
  assert.equal(await me(headers), 200)
  assert.equal(await me({ cookie }), 401)
  assert.equal(await me({ authorization }), 401)
  assert.equal(await me({ cookie, authorization: 'Session unrelated' }), 401)
  assert.equal(await me({ ...headers, origin: 'http://localhost:30002' }), 401)
  const logout = await request('/api/staff/logout', { method: 'POST', headers })
  assert.equal(logout.status, 200)
  assert.match(logout.headers.get('set-cookie'), /Expires=Thu, 01 Jan 1970/i)
  assert.equal(await me(headers), 401)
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
  await editor(projects, 'POST', { ...input, topic: 'unknown' }, 422)
  const created = await editor(projects, 'POST', { ...input, topic: 'emotion' })
  assert.equal(created.topic, 'emotion')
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
  await editor(path, 'PUT', { revision: 1, topic: '__proto__' }, 422)
  await editor(path, 'PUT', { revision: 1, topic: 'communication', doc: { ...bookDocument(), title: created.title } })
  const review = await editor(path + '/submit', 'POST', { revision: 2 })
  assert.equal(review.status, 'review')
  await editor(path, 'PUT', { revision: 3, title: 'Đang duyệt' }, 409)
  await editor(path + '/approve', 'POST', { revision: 3, checks }, 403)
  for (const invalid of [undefined, checks.slice(1), checks.with(1, false), checks.with(2, 1)]) {
    await reviewer(path + '/approve', 'POST', { revision: 3, scope: 'legal', note: 'Cảnh 2', checks: invalid }, 422)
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
  const decision = { revision: 6, scope: 'legal', note: 'Đã kiểm tra cảnh 2', checks }
  await reviewer(path + '/approve', 'POST', { revision: 6, checks: Array(6).fill(true) }, 422)
  await reviewer(path + '/approve', 'POST', { ...decision, scope: 'other' }, 422)
  await reviewer(path + '/approve', 'POST', { ...decision, note: ' ' }, 422)
  const legal = await reviewer(path + '/approve', 'POST', decision)
  assert.equal(legal.status, 'review')
  assert.equal(legal.assessment.revision, 6)
  await admin(path + '/publish', 'POST', { revision: 7 }, 409)
  await reviewer(path + '/approve', 'POST', { ...decision, revision: 7 }, 409)
  await reviewer(path + '/approve', 'POST', { ...decision, scope: 'psychology' }, 409)
  const approved = await reviewer(path + '/approve', 'POST', { ...decision, scope: 'psychology', revision: 7 })
  assert.deepEqual(approved.assessment.legal, legal.assessment.legal)
  assert.ok(approved.assessment.psychology.actor)
  assert.equal(approved.status, 'approved')
  await reviewer(path + '/publish', 'POST', { revision: 8 }, 403)
  await guest(publicPath, 'GET', undefined, 404)
  const live = await admin(path + '/publish', 'POST', { revision: 8, note: 'Nội bộ' })
  assert.equal(live.status, 'published')
  assert.equal(live.history.length, 9)
  assert.equal(live.history[0].at, live.updatedAt)
  assert.equal(live.history[0].actor, (await admin('/api/staff')).user.name)
  await restart()
  assert.deepEqual(await guest(publicPath), saved.doc)
  const [publicProject] = await guest('/api/published')
  assert.equal(publicProject.id, live.id)
  assert.equal(publicProject.topic, 'communication')
  assert.equal(publicProject.cover, saved.doc.scenes[0].bg)
  assert.ok(!publicProject.note && !publicProject.history && !publicProject.doc && !publicProject.assessment && !publicProject.reviewed)
  const owner = await login(request, 'admin')
  assert.deepEqual(await owner('/api/studio'), bookDocument())
  assert.deepEqual(await owner(path), live)
  await owner(path, 'PUT', { revision: 9, summary: 'Đã khoá' }, 409)
  assert.equal((await owner(path + '/unpublish', 'POST', { revision: 9 })).status, 'approved')
  await guest(publicPath, 'GET', undefined, 404)
  await owner(path + '/publish', 'POST', { revision: 10 }, 409)
  assert.equal((await owner(path + '/revise', 'POST', { revision: 10 })).status, 'draft')
  const again = await owner(path + '/submit', 'POST', { revision: 11 })
  assert.deepEqual(again.assessment, { revision: 12 })
  const reconnected = await login(request, 'reviewer')
  await reconnected(path + '/approve', 'POST', { ...decision, revision: 12 })
  const changes = await reconnected(path + '/changes', 'POST', { revision: 13, note: 'Sửa cảnh 2' })
  assert.equal(changes.assessment, undefined)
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
  const approved = await approveBoth(reviewer, path, review.revision)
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
  await admin(path + '/approve', 'POST', { revision, checks }, 403)
  const reviewer = await login(request, 'reviewer')
  const approved = await approveBoth(reviewer, path, revision)
  const live = await admin(path + '/publish', 'POST', { revision: approved.revision })
  assert.equal(await guest('/api/speech', 'POST', input), 'sample-voice')
  await admin(path + '/unpublish', 'POST', { revision: live.revision })
  await guest('/api/speech', 'POST', input, 404)
}, async () => Buffer.from('sample-voice'))

apiTest('requires valid age, lesson and assessment for staff overrides', async ({ request }) => {
  const { lessonFor } = await import('../dist/shared/lessons.js')
  const editor = await login(request,'editor')
  const reviewer = await login(request,'reviewer')
  const admin = await login(request,'admin')
  const [draft] = (await editor('/api/staff')).projects
  const path = projects + '/' + draft.id
  const education = { ...lessonFor('friendship', 12), minimumAge: 14, notice: 'Chi tiết riêng tư' }
  const update = { revision: draft.revision, education }
  await editor(path, 'PUT', { ...update, education: { ...education, minimumAge: 9 } }, 422)
  await editor(path, 'PUT', { ...update, education: { ...education, after: [] } }, 422)
  const saved = await editor(path, 'PUT', update)
  const review = await editor(path + '/submit', 'POST', { revision: saved.revision })
  const approved = await approveBoth(reviewer, path, review.revision)
  const live = await admin(path + '/publish', 'POST', { revision: approved.revision })
  assert.deepEqual((await client(request)('/api/published'))[0].education, education)
  const guest = client(request)
  const { token } = await guest('/api/family/register', 'POST', { name:'Parent', identity:'the-parent', password:'parent123', guardian:true }, 201)
  const student = { identity:'the-student', password:'student123' }
  await client(request,token)('/api/family','PUT',{ action:'child', name:'Child', age:10, guardian:true, ...student })
  const account = await guest('/api/login','POST',student)
  await client(request,account.token)('/api/family','PUT',{ action:'begin', story:draft.id, revision:live.revision, assent:true },403)
})

apiTest('limits operations to admins, isolates private data and honors verified deletion requests', async ({ request }) => {
  const guest = client(request)
  const admin = await login(request, 'admin')
  const route = '/api/staff/operations'
  await guest(route, 'GET', undefined, 401)
  for (const role of ['editor','reviewer']) {
    const user = await login(request, role)
    await user(route, 'GET', undefined, 403)
    await user(route, 'PUT', { action: 'erase', id: 'x' }, 403)
  }
  const { token, profile } = await guest('/api/family/register', 'POST', { name: 'Private Name', identity: 'pilot123', password:'privatekey',guardian:true }, 201)
  const parent = client(request,token)
  const id = profile.id
  const date = new Date(Date.now()+600000).toISOString()
  await parent('/api/family', 'PUT', { action:'trial', date, repeat: true, agree: true })
  await parent('/api/family','PUT',{ action:'support',reason:'Cần hướng dẫn sử dụng' })
  const snapshot = await admin(route)
  assert.doesNotMatch(JSON.stringify(snapshot), /Private Name|privatekey|pilot123|journeys|path|secret|recovery/)
  await admin(route,'PUT',{ action:'complete',id,date },409)
  await admin(route,'PUT',{ action:'confirm',id,date })
  await admin(route,'PUT',{ action:'complete',id,date })
  await admin(route,'PUT',{ action:'resolve',id:snapshot.tickets[0].id })
  const result = await parent('/api/family')
  assert.equal(result.trial.status,'done')
  assert.equal(result.tickets[0].resolved,true)
  await admin(route,'PUT',{ action:'erase',id },403)
  await parent('/api/family','PUT',{ action:'delete' })
  const after = await admin(route,'PUT',{ action:'erase',id })
  assert.equal(after.users.length,0)
  assert.equal(after.tickets.length,0)
  assert.equal(after.log[0].action,'erase')
  await parent('/api/family','GET',undefined,401)
})

apiTest('changing a staff role revokes existing sessions and blocks disabled accounts', async ({ request }) => {
  const admin = await login(request, 'admin')
  const route = '/api/staff/operations'
  const guest = client(request)
  const input = { action: 'employee', id: 'new-staff', role:'editor', password:'sample-staff' }
  const credentials = { identity: input.id, password:input.password }
  const users = await admin(route,'PUT',input)
  assert.ok(!JSON.stringify(users).includes(input.password))
  const signed = await guest('/api/staff/login','POST',credentials)
  assert.equal(signed.user.role,'editor')
  await admin(route,'PUT',{ ...input, role:'reviewer', password:'' })
  await client(request,signed.token)('/api/staff','GET',undefined,401)
  assert.equal((await guest('/api/staff/login','POST',credentials)).user.role,'reviewer')
  await admin(route,'PUT',{ action:'lock', id:input.id })
  await guest('/api/staff/login','POST',credentials,401)
})

apiTest('creates both demo stories only as drafts and never exposes them before review', async ({ request }) => {
  const editor = await login(request, 'editor')
  for (const template of ['demo-feelings','demo-listen']) {
    const draft = await editor(projects, 'POST', { title: 'Mẫu thử', summary: 'Mẫu thử', template })
    assert.equal(draft.status, 'draft')
    assert.equal(draft.doc.chapters.length, 3)
    assert.equal(draft.doc.scenes.filter(scene => scene.type === 'choice').length, 6)
    assert.equal(draft.doc.scenes.filter(scene => scene.type === 'end').length, 3)
    await editor(projects + '/' + draft.id + '/submit', 'POST', { revision: draft.revision })
  }
  assert.deepEqual(await client(request)('/api/published'), [])
})

apiTest('publishes both roles and authorizes only the reviewed speech for the project', async ({ request }) => {
  const editor = await login(request, 'editor')
  const reviewer = await login(request, 'reviewer')
  const admin = await login(request, 'admin')
  const guest = client(request)
  const draft = await editor(projects,'POST',{title:'Đổi vai', summary:'Thử hai vai',template:'demo-feelings'})
  const path = projects + '/' + draft.id
  const broken = structuredClone(draft.doc)
  broken.chapters[1].an = 500
  await editor(path,'PUT',{ revision:1,doc:broken })
  await editor(path+'/submit','POST',{ revision:2 },422)
  await editor(path,'PUT',{ revision:2,doc:draft.doc })
  await editor(path+'/submit','POST',{revision:3})
  await approveBoth(reviewer, path, 4)
  await admin(path+'/publish','POST',{revision:6})
  const [card] = await guest('/api/published')
  assert.equal(card.chapterCount,3)
  assert.deepEqual(card.roleNames,['Minh','An'])
  const doc = await guest('/api/published/' + draft.id)
  for (const chapter of doc.chapters) {
    for (const role of ['minh','an']) {
      const choice = doc.scenes.find(s => s.id === chapter[role])
      const input = {profile:'narrator',project:draft.id,text:bookQuestion(choice)}
      assert.equal(await guest('/api/speech','POST',input),'voice')
      await guest('/api/speech','POST',{...input,text:input.text+'!'},422)
    }
  }
}, async () => Buffer.from('voice'))

apiTest('private Studio artwork and an extra speaker follow the reviewed version', async ({ request }) => {
  const editor = await login(request, 'editor')
  const reviewer = await login(request, 'reviewer')
  const admin = await login(request, 'admin')
  const guest = client(request)
  const draft = await editor(projects, 'POST', { title: 'Vườn trường', summary: 'Trồng cây', template: 'demo-feelings' })
  const path = projects + '/' + draft.id
  const { doc } = draft
  const pixel = 'data:image/webp;base64,UklGRkAAAABXRUJQVlA4WAoAAAAQAAAAAAAAAAAAQUxQSAIAAAAAAFZQOCAYAAAAMAEAnQEqAQABAAFAJiWkAANwAP79NmgA'
  doc.art = { backgrounds: [{ label: 'Vườn', image: pixel, preview: pixel }], characters: [0, 1, 2, pixel] }
  doc.casting = Object.fromEntries(['Minh', 'An', 'Cô Lan', 'Hạ', 'Người kể'].map((label, i) =>
    [i === 4 ? -1 : i, { label, profile: 'bacnu', rate: 1 }]))
  doc.scenes[0].bg = 3
  doc.scenes[0].cast.push({ who: 3, x: 50, y: 20, size: 70, flip: true })
  doc.scenes[0].lines[0] = { who: 3, text: 'Cùng trồng cây nhé.' }
  const saved = await editor(path, 'PUT', { revision: draft.revision, doc })
  const broken = structuredClone(doc)
  broken.art.characters[3] = 'https://example.org/avatar'
  await editor(path, 'PUT', { revision: saved.revision, doc: broken }, 422)
  const submitted = await editor(path + '/submit', 'POST', { revision: saved.revision })
  assert.deepEqual((await reviewer(path)).doc, doc)
  assert.deepEqual(await guest('/api/published'), [])
  const approved = await approveBoth(reviewer, path, submitted.revision)
  assert.deepEqual(await guest('/api/published'), [])
  await admin(path + '/publish', 'POST', { revision: approved.revision })
  assert.equal((await guest('/api/published'))[0].coverImage, pixel)
  assert.deepEqual(await guest('/api/published/' + draft.id), doc)
})
