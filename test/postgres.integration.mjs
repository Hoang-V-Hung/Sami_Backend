import { approveBoth } from './assessment.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID, randomBytes } from 'node:crypto'
import { test } from 'node:test'
import { lessonFor } from '../dist/shared/lessons.js'
import { Incidents } from '../dist/src/settings/incidents.service.js'
import { createApplication } from '../dist/src/app.js'
import { databaseSource } from '../dist/src/database/data-source.js'

process.loadEnvFile('.env')
const url = new URL(process.env.DATABASE_URL)
assert.equal(url.hostname, '127.0.0.1')
assert.equal(url.username, 'sami_app')
assert.equal(url.port, process.env.DATABASE_PORT || '55432')
const database = 'sami_test_' + randomBytes(6).toString('hex')
url.pathname = '/' + database
const invoke = (...args) => execFileSync('docker', ['compose', 'exec', '-T', 'postgres', ...args], { stdio: 'inherit' })
const staffPassword = randomBytes(16).toString('hex')
for (const role of ['ADMIN', 'REVIEWER', 'EDITOR']) process.env['STAFF_' + role + '_PASSWORD'] = staffPassword
process.env.FAMILY_DATA_KEY = randomBytes(32).toString('hex')
process.env.SWAGGER_ENABLED = 'true'

test('NestJS + PostgreSQL, isolated Docker database', async t => {
  let app, origin
  const db = databaseSource(url.href)
  async function restart() {
    await app?.close()
    app = await createApplication({ databaseUrl: url.href, familyDemo: false, voiceEnabled: false }, true)
    await app.listen(0, '127.0.0.1')
    origin = await app.getUrl()
  }
  function client(token) {
    return async (path, method = 'GET', input, expected = 200) => {
      const res = await fetch(origin + '/api/' + path, { method, headers: {
        ...(token && { authorization: 'Bearer ' + token }),
        ...(input && { 'content-type': 'application/json' }),
      }, body: JSON.stringify(input) })
      const body = res.status === 204 ? null : await res.json()
      if (expected) assert.equal(res.status, expected, method + ' ' + path + ' ' + res.status + ' ' + (body?.error ?? ''))
      return expected ? body : res.status
    }
  }
  const guest = client()
  const login = async (identity, password = staffPassword) => client((await guest('staff/login', 'POST', {identity,password})).token)
  invoke('createdb', '-U', 'postgres', '-O', 'sami_app', database)
  try {
    await db.initialize()
    await db.runMigrations()
    assert.deepEqual(await db.runMigrations(), [])
    await restart()
    const spec = await guest('openapi.json')
    assert.ok(spec.paths['/api/family/children/{id}'].patch.security)
    assert.ok(spec.paths['/api/staff/employees'].post.requestBody)
    const admin = await login('quantri')
    const editor = await login('bientap')
    const reviewer = await login('kiemduyet')

    await t.test('public view, role catalog, Studio and separate report scopes', async () => {
      assert.equal((await admin('staff/roles')).length, 5)
      await editor('staff/roles', 'GET', undefined, 403)
      assert.equal((await guest('topics')).length, 3)
      await guest('story','GET',undefined,404)
      const [grants] = await db.query(`SELECT has_table_privilege('sami_reader','sami_api.published','SELECT') AS catalog,
        has_table_privilege('sami_reader','reader_accounts','SELECT') AS profiles,
        has_table_privilege('sami_reader','projects','SELECT') AS drafts`)
      assert.deepEqual(grants, { catalog: true, profiles: false, drafts: false })
      const doc = await editor('studio')
      await editor('studio','PUT',{ ...doc, title: 'Studio PG' })
      await reviewer('studio','GET',undefined,403)
      await guest('reports','POST',{reason:'Nội dung chưa phù hợp'})
      await guest('reports','POST',{reason:'Lỗi khi chơi'})
      await restart()
      assert.equal((await editor('studio')).title,'Studio PG')
      assert.equal((await editor('staff')).reports.length,0)
      assert.equal((await reviewer('staff')).reports.length,1)
      const reports = (await admin('staff')).reports
      assert.equal(reports.length,2)
      const path = 'staff/reports/' + reports[0].id + '/resolve'
      await reviewer(path,'POST',undefined,403)
      await admin(path,'POST')
      assert.equal((await admin('staff')).reports[0].resolved,true)
    })

    await t.test('roles, personnel CRUD and session revocation', async () => {
      await guest('staff/me', 'GET', undefined, 401)
      await editor('staff/users', 'GET', undefined, 403)
      await reviewer('staff/employees', 'GET', undefined, 403)
      const input = { identity: 'staff.test', role: 'editor', password: 'test-employee' }
      const created = await admin('staff/employees', 'POST', input, 201)
      assert.deepEqual(created, {identity:input.identity,role:'editor',disabled:false})
      await admin('staff/employees', 'POST', input, 409)
      const employee = await login(input.identity,input.password)
      const path = 'staff/employees/' + input.identity
      assert.equal((await admin(path)).role,'editor')
      await admin(path, 'PATCH', {role:'reviewer'})
      await employee('staff/me','GET',undefined,401)
      const updated = await login(input.identity,input.password)
      assert.equal((await updated('staff/me')).role,'reviewer')
      await admin(path,'PATCH',{disabled:true})
      await updated('staff/me','GET',undefined,401)
      await admin(path,'DELETE',undefined,204)
      await admin(path,'GET',undefined,404)
      await admin('staff/employees/quantri','DELETE',undefined,422)
    })

    await t.test('registration, private child profile, consent, login and logout persist across restarts', async () => {
      const data = { identity:'parent1',name:'P1',password:'test-parent1',guardian:true }
      const account = await guest('family/register','POST',data,201)
      const parent = client(account.token)
      await guest('family/register','POST',data,409)
      const other = client((await guest('family/register','POST',{...data,identity:'parent2'},201)).token)
      const support = { action: 'support', reason: 'Cần hỗ trợ tài khoản' }
      const [first] = (await parent('family', 'PUT', support)).tickets
      const [secondTicket] = (await other('family', 'PUT', support)).tickets
      const resolve = { action: 'resolve', id: first.id }
      await editor('staff/operations', 'PUT', resolve, 403)
      await admin('staff/operations', 'PUT', { ...resolve, id: 'bad-id' }, 404)
      const dashboard = await admin('staff/operations', 'PUT', resolve)
      assert.equal(dashboard.tickets.find(t => t.id === secondTicket.id).resolved, false)
      assert.equal((await parent('family')).tickets[0].resolved, true)
      assert.equal((await other('family')).tickets[0].resolved, false)
      const child = { name:'Student', identity:'child1', age:11, password:'test-child1',guardian:true }
      const {children} = await parent('family/children','POST',child,201)
      const id = children[0].id
      const path = 'family/children/' + id
      await other(path,'GET',undefined,404)
      await other(path,'PATCH',{age:15},404)
      await other(path,'DELETE',undefined,403)
      assert.equal((await parent(path,'PATCH',{age:12})).age,12)
      await parent(path,'PATCH',{shared:true},422)
      await parent('family/profile','PATCH',{name:'Updated'})
      const signIn = () => guest('login','POST',{identity:child.identity,password:child.password})
      const kid = client((await signIn()).token)
      await kid('family/children','GET',undefined,403)
      await kid('staff/me','GET',undefined,401)
      await restart()
      assert.equal((await parent('family')).name,'Updated')
      assert.equal((await kid('family')).age,12)
      assert.equal((await admin('staff/me')).role,'admin')
      assert.equal((await admin('staff/users/' + id)).name,undefined)
      await admin('staff/users?limit=101','GET',undefined,422)
      assert.equal((await admin('staff/users?limit=1')).length,1)
      await parent(path+'/consent','PUT',{allow:false})
      await kid('family','GET',undefined,401)
      await parent(path+'/consent','PUT',{allow:true})
      const blocked = client((await signIn()).token)
      assert.equal((await admin('staff/users/'+id, 'PATCH', {disabled:true})).disabled, true)
      await blocked('family','GET',undefined,401)
      await admin('staff/users/'+id, 'PATCH', {disabled:false})
      const signedIn = client((await signIn()).token)
      await signedIn('family/logout','POST',undefined,201)
      await signedIn('family','GET',undefined,401)
      const adminPath = 'staff/users/' + id
      await admin(adminPath,'DELETE',undefined,403)
      await parent(path,'DELETE',undefined,202)
      await admin(adminPath,'DELETE',undefined,204)
      assert.deepEqual(await parent('family/children'),[])
      await parent('family/logout','POST',undefined,201)
      await parent('family','GET',undefined,401)
      const login = {identity:data.identity,password:data.password}
      const second = client((await guest('login','POST',login)).token)
      await second('family/profile','DELETE',undefined,202)
      await second('family','GET',undefined,401)
      await guest('login','POST',login,401)
      await admin('staff/users/'+account.profile.id,'DELETE',undefined,204)
      await second('family','GET',undefined,401)
    })

    await t.test('Dynamic topics, restricted staff capabilities, triage, rejected revision', async topicTests => {
      const topics = 'staff/topics'
      const caps = 'staff/roles/editor/permissions'
      const sample = {title:'Chủ đề mới',visible:true}
      await reviewer(topics,'POST',sample,403)
      await admin(caps,'PUT',{blocked:['topics','submit']})
      await editor(topics,'POST',sample,403)
      await editor(caps,'PUT',{blocked:[]},403)
      await admin(caps,'PUT',{blocked:['publish']},422)
      await admin(caps,'PUT',{blocked:[]})
      const topic = (await editor(topics,'POST',sample,201)).find(t => t.title===sample.title)
      const project = await editor('staff/projects','POST',{title:'Topic',summary:'Test',template:'demo-feelings',topic:topic.code})
      const path = 'staff/projects/'+project.id
      await editor(path+'/submit','POST',{revision:1})
      await reviewer(path+'/reject','POST',{revision:2,note:''},422)
      await reviewer(path+'/reject','POST',{revision:2,note:'Rà lại hướng dẫn'})
      await reviewer(path,'GET',undefined,403)
      await editor(path+'/submit','POST',{revision:3})
      await approveBoth(reviewer, path, 4)
      await admin(path+'/publish','POST',{revision:6})
      assert.ok((await guest('published')).some(p=>p.id===project.id && p.topicTitle===sample.title))
      await topicTests.test('One count per play, optional survey and private parent follow-up', async () => {
        const summary = 'staff/operations?view=completions'
        const run = { story: project.id, revision: 7 }
        const id = randomUUID()
        const endpoint = 'completions/' + id
        const listing = 'staff/surveys'
        const entry = listing + '/' + id
        const contact = { channel: 'email', value: 'guardian@example.org', consent: true }
        const comment = 'Mình thích bức vẽ.\nMong có thêm chương mới!'
        const survey = { rating: 3, highlight: 'art', comment, contact }
        const send = (input = run) => guest(endpoint, 'PUT', input)
        await guest(endpoint, 'PUT', { ...run, revision: 6 }, 409)
        await Promise.all([send(), send(), send({ ...run, survey })])
        await send({ ...run, survey: { rating: 1 } })
        const counts = await admin(summary)
        assert.equal(counts.total, 1)
        assert.equal(counts.today, 1)
        assert.equal(counts.stories[0].title, project.title)
        await guest(listing, 'GET', undefined, 401)
        for (const role of [editor, reviewer]) {
          await role(summary, 'GET', undefined, 403)
          await role(listing, 'GET', undefined, 403)
          await role(entry + '/contact', 'GET', undefined, 403)
          await role(entry, 'DELETE', undefined, 403)
        }
        const pending = await admin(listing + '?filter=pending')
        assert.equal(pending.items.length, 1)
        assert.equal(pending.items[0].rating, 3)
        assert.equal(pending.items[0].comment, comment)
        assert.ok(!('comment_body' in pending.items[0]))
        assert.ok(!JSON.stringify(pending).includes(contact.value))
        const [row] = await db.query('SELECT contact, consented_at, comment_body FROM story_surveys WHERE id=$1', [id])
        assert.ok(row.comment_body && !row.comment_body.includes('Mình thích'))
        assert.ok(row.consented_at && !row.contact.includes(contact.value))
        assert.equal((await admin(entry + '/contact')).value, contact.value)
        await admin(entry + '/handled', 'PATCH')
        await admin(entry + '/contact', 'GET', undefined, 404)
        assert.equal((await admin(listing + '?filter=pending')).items.length, 0)
        assert.equal((await admin(listing)).items[0].comment, comment)
        await admin(entry, 'DELETE', undefined, 204)
        assert.equal((await admin(listing)).items.length, 0)
        const next = 'completions/' + randomUUID()
        for (const invalid of [{rating: 4}, { comment: '   ' }, { rating: 2, comment: 1 }, { comment: 'a'.repeat(501) },
          { rating: 0, comment }, {...survey,contact:{...contact,consent:false}},
          {...survey,contact:{...contact,value:'not-an-email'}}, {rating:2,name:'child'},
          {...survey, contact:{channel:'phone',value:'090 000 0000',consent:true}}]) {
          await guest(next,'PUT',{...run,survey:invalid},422)
        }
        const parent = client((await guest('family/register','POST',{
          identity:'surveyparent',name:'Parent',password:'survey-test-123',guardian:true,
        },201)).token)
        const child = { identity:'surveykid',password:'survey-test-234' }
        await parent('family/children','POST',{...child,guardian:true,name:'Student',age:12},201)
        const kid = client((await guest('login','POST',child)).token)
        await kid(next, 'PUT', { ...run, survey }, 403)
        await parent(next, 'PUT', { ...run, survey })
        const anonymous = randomUUID()
        await kid('completions/' + anonymous, 'PUT', { ...run, survey: { rating: 2, comment } })
        const [privateRow] = await db.query('SELECT owner_id, contact, consented_at FROM story_surveys WHERE id=$1', [anonymous])
        assert.deepEqual(privateRow, { owner_id: null, contact: null, consented_at: null })
        await admin(listing + '/' + anonymous + '/contact', 'GET', undefined, 404)
        await guest('completions/' + randomUUID(), 'PUT', run)
        assert.equal((await admin(summary)).total, 4)
        const chartUrl = summary + '&charts=1'
        await reviewer(chartUrl, 'GET', undefined, 403)
        const chart = await admin(chartUrl)
        assert.equal(chart.daily.length, 30)
        assert.equal(chart.daily.at(-1).total, chart.today)
        assert.equal(chart.daily[0].total, 0)
        assert.equal(chart.feedback.reduce((n, r) => n + r.total, 0), 2)
        assert.ok(chart.feedback.some(r => r.rating === 3 && r.highlight === 'art' && r.total === 1))
        assert.ok(!JSON.stringify(chart).includes(contact.value))
        assert.ok(!JSON.stringify(chart).includes('Mình thích'))
        await db.query("UPDATE story_completions SET completed_at = now() - interval '1 day' WHERE id=$1", [anonymous])
        const shifted = await admin(chartUrl)
        assert.equal(shifted.daily.at(-2).total, 1)
        assert.equal(shifted.daily.at(-1).total, 3)
        assert.equal(shifted.total, 4)
        assert.equal((await admin(listing)).items.length, 2)
        assert.equal((await admin(listing + '?filter=pending')).items.length, 1)
        const textOnly = randomUUID()
        await guest('completions/' + textOnly, 'PUT', { ...run, survey: { comment: '  ' + comment + '  ' } })
        const result = (await admin(listing)).items.find(item => item.id === textOnly)
        assert.equal(result.comment, comment)
        assert.equal(result.rating, null)
        assert.equal(result.pending, false)
        assert.equal((await admin(chartUrl)).feedback.filter(r => r.rating).reduce((n, r) => n + r.total, 0), 2)
        await admin(listing + '/' + textOnly, 'DELETE', undefined, 204)
      })
      await guest('reports','POST',{reason:'Nội dung chưa phù hợp',story:project.id})
      const report = (await reviewer('staff')).reports.find(r=>r.story===project.id)
      await reviewer('staff/reports/'+report.id+'/triage','PUT',{decision:'urgent'})
      assert.equal((await admin('staff')).reports.find(r=>r.id===report.id).decision,'urgent')
      await editor(topics+'/'+topic.code,'PUT',{...sample,visible:false})
      assert.deepEqual(await guest('published'),[])
      assert.deepEqual(await db.query('SELECT * FROM sami_api.published'),[])
      await guest('published/'+project.id,'GET',undefined,404)
      await admin(path+'/unpublish','POST',{revision:7})
      const reopened = await admin(path+'/revise','POST',{revision:8})
      await editor(path+'?revision='+reopened.revision,'DELETE',undefined,204)
    })

    await t.test('Plans, coupons, family-only simulation and opt-out',async () => {
      const {token} = await guest('family/register','POST',{identity:'planfamily',name:'Family',password:'family-test-2',guardian:true,channel:'Nhà trường'},201)
      const p = client(token)
      await editor('staff/incidents','GET',undefined,403)
      await reviewer('staff/incidents','GET',undefined,403)
      const incidents = app.get(Incidents)
      incidents.record(403,'/api/family/private')
      incidents.record(502,'/api/speech/private?name=do-not-log')
      const report = await admin('staff/incidents')
      assert.deepEqual(report.errors.map(i=>[i.area,i.status,i.count]),[['Giọng đọc',502,1]])
      assert.doesNotMatch(JSON.stringify(report),/private|do-not-log/)
      const settings = await admin('staff/settings')
      await editor('staff/settings','PUT',settings,403)
      const member = {identity:'kidplan',password:'test-pass-kid'}
      await p('family/children','POST',{...member,age:12,name:'Kid',guardian:true},201)
      const child = client((await guest('login','POST',member)).token)
      await child('staff/incidents','GET',undefined,401)
      const path = 'family/membership'
      const body = {id:randomUUID(),plan:'month',amount:39200,coupon:'SAMI20',confirm:true}
      await guest(path,'GET',undefined,401)
      await child(path,'GET',undefined,403)
      await child(path+'/simulations','POST',body,403)
      await p(path+'/simulations','POST',{...body,amount:0},400)
      await admin('staff/settings','PUT',{...settings,billing:false})
      await p(path+'/simulations','POST',body,403)
      await admin('staff/settings','PUT',settings)
      assert.equal((await p(path+'/simulations','POST',body,201)).current.renew,true)
      assert.equal((await p(path+'/simulations','POST',body,201)).history.length,1)
      assert.equal((await p(path+'/cancel','PUT',{})).current.renew,false)
      const billing = await admin('staff/billing')
      assert.equal(billing.stats.revenue,0)
      assert.equal(billing.stats.simulations,1)
      await reviewer('staff/billing','GET',undefined,403)
      await admin('staff/billing/plans','PUT',{...billing.plans[0],price:-1},422)
      await admin('staff/billing/plans','PUT',{...billing.plans[0],name:'Thử nghiệm'})
    })

    await t.test('Published stories check the family subscription, age and completed prerequisites', async () => {
      const login = async (identity, password) => client((await guest('login','POST',{identity,password})).token)
      const parent = await login('planfamily','family-test-2')
      const other = await login('parent2','test-parent1')
      const child = await login('kidplan','test-pass-kid')
      for (const [title, gate] of Object.entries({ Premium:{premium:true}, Older:{minimumAge:14}, Next:{unlockAfter:1} })) {
        const project = await editor('staff/projects','POST',{title,summary:'Access',template:'demo-feelings'})
        const path = 'staff/projects/'+project.id
        const read = 'published/'+project.id
        const education = { ...lessonFor('emotion'), ...gate }
        await editor(path,'PUT',{revision:1,education})
        await editor(path+'/submit','POST',{revision:2})
        await approveBoth(reviewer, path, 3)
        await admin(path+'/publish','POST',{revision:5})
        if (gate.premium || gate.unlockAfter) await guest(read,'GET',undefined,403)
        if (gate.premium) await other(read,'GET',undefined,403)
        await child(read,'GET',undefined,gate.premium ? 200 : 403)
        assert.equal((await parent(read)).chapters.length,3)
        await admin(path+'/unpublish','POST',{revision:6})
        await parent(read,'GET',undefined,404)
        const reopened = await admin(path+'/revise','POST',{revision:7})
        await editor(path+'?revision='+reopened.revision,'DELETE',undefined,204)
      }
    })

    await t.test('Class access, separate families, license, encrypted learning + activities', async () => {
      const schools = 'staff/schools'
      const classes = 'family/classes'
      const p = client((await guest('login','POST',{identity:'planfamily',password:'family-test-2'})).token)
      const other = client((await guest('login','POST',{identity:'parent2',password:'test-parent1'})).token)
      const child = client((await guest('login','POST',{identity:'kidplan',password:'test-pass-kid'})).token)
      const id = (await child('family')).id
      await editor(schools,'GET',undefined,403)
      const school = (await admin(schools,'POST',{name:'School'},201)).schools[0].id
      await admin(schools+'/'+school+'/classes','POST',{name:'C'},409)
      const license = schools+'/'+school+'/license'
      await admin(license,'PUT',{status:'active',days:60})
      const row = (await admin(schools+'/'+school+'/classes','POST',{name:'Class'},201)).classes[0]
      const join = {code:row.code,agree:true,child:id}
      await other(classes,'POST',join,403)
      await child(classes,'POST',join,403)
      await p(classes,'POST',{...join,agree:false},422)
      const [joined] = await p(classes,'POST',join,201)
      await other(classes+'/'+joined.id+'/leave','PUT',{},403)
      assert.deepEqual(await other(classes),[])
      const project = await editor('staff/projects','POST',{title:'Trial',summary:'Class',template:'demo-listen'})
      const path = 'staff/projects/'+project.id
      await editor(path+'/submit','POST',{revision:1})
      await approveBoth(reviewer, path, 2)
      await admin(path+'/publish','POST',{revision:4})
      const story = project.id
      await admin(schools+'/classes/'+row.id+'/assignments','PUT',{project:story,guide:true,remove:false})
      assert.equal((await child(classes))[0].lessons[0].id,story)
      assert.equal((await admin(schools)).classes[0].completed,null)
      const started = await child('family','PUT',{action:'begin',story,revision:5,assent:true})
      const attempt = started.journeys[0].attempt
      await child('family','PUT',{action:'progress',story,attempt,path:'n'})
      await p('family','PUT',{action:'activity',data:{story,discussed:true,useful:'yes'}})
      await restart()
      assert.equal((await p('family')).activities.length,1)
      assert.equal((await child('family')).journeys[0].path,'n')
      assert.equal((await p('family')).children[0].history,undefined)
      const [counts] = await db.query('SELECT (SELECT count(*) FROM learning_attempts)::int AS turns,(SELECT count(*) FROM family_activities)::int AS activities')
      assert.deepEqual(counts,{turns:1,activities:1})
      await admin(license,'PUT',{status:'paused',days:60})
      assert.deepEqual((await child(classes))[0].lessons,[])
      await p('family/children/'+id+'/consent','PUT',{allow:false})
      assert.deepEqual(await p(classes),[])
      await child(classes,'GET',undefined,401)
      await admin(path+'/unpublish','POST',{revision:5})
      const reopened = await admin(path+'/revise','POST',{revision:6})
      await editor(path+'?revision='+reopened.revision,'DELETE',undefined,204)
    })

    await t.test('Studio saves the edited document as a new draft in one request', async () => {
      const collection = 'staff/projects'
      const original = await editor(collection, 'POST', { title: 'Gốc', summary: 'Lớp học', template: 'demo-listen' })
      const doc = structuredClone(original.doc)
      doc.scenes[0].lines[0].text = 'Một lời thoại từ Studio.'
      const input = { title: 'Bản thử', summary: 'Một câu chuyện', doc }
      await reviewer(collection, 'POST', input, 403)
      await editor(collection, 'POST', { ...input, doc: {} }, 422)
      await editor(collection, 'POST', { ...input, template: 'demo-listen' }, 422)
      const draft = await editor(collection, 'POST', input)
      const saved = await editor(collection + '/' + draft.id)
      assert.equal(saved.status, 'draft')
      assert.equal(saved.revision, 1)
      assert.deepEqual(saved.doc, { ...doc, title: input.title })
      assert.deepEqual((await editor(collection + '/' + original.id)).doc, original.doc)
      for (const { id } of [draft, original]) await editor(collection + '/' + id + '?revision=1', 'DELETE', undefined, 204)
    })

    await t.test('version conflicts, review, publication, retraction and draft removal', async () => {
      const collection = 'staff/projects'
      const input = { title:'Ba chương',summary:'Chuyện ở lớp',template:'demo-listen' }
      await reviewer(collection,'POST',input,403)
      const project = await editor(collection,'POST',input)
      const path = collection + '/' + project.id
      await reviewer(path,'GET',undefined,403)
      await admin(path+'/publish','POST',{revision:1},409)
      const results = await Promise.all(['A','B'].map(title=>editor(path,'PUT',{revision:1,title},0)))
      assert.deepEqual(results.sort(),[200,409])
      await editor(path+'/submit','POST',{revision:2})
      await editor(path+'/approve','POST',{revision:3,scope:'legal',note:'Cảnh 1',checks:Array(4).fill(true)},403)
      await admin(path+'/approve','POST',{revision:3,scope:'legal',note:'Cảnh 1',checks:Array(4).fill(true)},403)
      await approveBoth(reviewer, path, 3)
      await admin(path+'/publish','POST',{revision:5})
      await restart()
      assert.deepEqual((await guest('published')).map(p=>p.id),[project.id])
      assert.equal((await guest('published/'+project.id)).chapters.length,3)
      assert.equal((await db.query('SELECT * FROM sami_api.published')).length,1)
      assert.equal((await db.query('SELECT * FROM project_versions WHERE project_id=$1',[project.id])).length,6)
      const duplicate = path + '/versions/1/copies'
      await reviewer(duplicate,'POST',undefined,403)
      const copy = await editor(duplicate,'POST',undefined,201)
      assert.equal(copy.status,'draft')
      assert.equal(copy.title,'Bản sao · Ba chương')
      await editor(collection+'/'+copy.id+'?revision=1','DELETE',undefined,204)
      await admin(path+'?revision=6','DELETE',undefined,409)
      await admin(path+'/unpublish','POST',{revision:6})
      assert.deepEqual(await guest('published'),[])
      await guest('published/'+project.id,'GET',undefined,404)
      await admin(path+'/revise','POST',{revision:7})
      await editor(path+'?revision=7','DELETE',undefined,409)
      await editor(path+'?revision=8','DELETE',undefined,204)
      await editor(path,'GET',undefined,404)
      assert.deepEqual(await admin(collection),[])
      await admin('staff/logout','POST')
      await admin('staff/me','GET',undefined,401)
    })

    await t.test('50 independent sessions can write and reload their own profiles', async t => {
      const families = []
      // Each cohort signs up on a new app instance to keep each below the per-IP limit.
      for (let cohort=0; cohort<2; cohort++) {
        await restart()
        for (let i=0; i<25; i++) {
          const identity = 'profile'+families.length
          const body = {identity,name:'Family',password:randomUUID(),guardian:true}
          const {token} = await guest('family/register','POST',body,201)
          families.push({request:client(token),name:'Demo '+identity})
        }
      }
      await Promise.all(families.map(({request,name}) => request('family/profile','PATCH',{name})))
      await restart()
      const latencies = await Promise.all(families.map(async ({request,name}) => {
        const start = performance.now()
        const profile = await request('family')
        assert.equal(profile.name,name)
        return performance.now()-start
      }))
      const p95 = latencies.sort((a,b)=>a-b)[Math.ceil(latencies.length*0.95)-1]
      t.diagnostic('50 concurrent family GETs, p95 = '+Math.round(p95)+' ms')
    })

    await t.test('migration rollback and clean installation on the temporary database', async () => {
      await app.close()
      app = undefined
      const count = db.migrations.length
      for (let i=0; i<count; i++) await db.undoLastMigration()
      assert.equal((await db.runMigrations()).length,count)
    })
  } finally {
    await app?.close()
    if (db.isInitialized) await db.destroy()
    invoke('dropdb', '-U', 'postgres', database)
  }
})
