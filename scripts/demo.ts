import { isDeepStrictEqual } from 'node:util'
import { db } from './connection.js'
import { samples } from '../shared/stories/index.js'
import { bookDocument } from '../shared/story.js'
import { blueChair } from '../src/database/seeds/relational/project/blue-chair.js'
import { seedProjects } from '../src/database/seeds/relational/project/project.seed.js'
import { editProject, transition } from '../src/projects/domain/workflow.js'
import { storeVersion } from '../src/projects/infrastructure/persistence/relational/repositories/project.repository.js'
import { ProjectVersionRepository } from '../src/projects/infrastructure/persistence/relational/repositories/project-version.repository.js'

const url = new URL(process.env.DATABASE_URL!)
if (url.hostname !== '127.0.0.1' || url.username !== 'sami_app' || url.pathname !== '/sami' ||
  url.port !== (process.env.DATABASE_PORT || '55432') || process.env.VERCEL || process.env.NODE_ENV === 'production') {
  throw Error('Chỉ chạy trên Docker SAMI local.')
}
const editor = { role:'editor', name:'Demo · Biên tập' } as const
const reviewer = { role:'reviewer', name:'Demo · Kiểm thử' } as const
const admin = { role:'admin', name:'Demo · Quản trị' } as const
await db.initialize()
try {
  await db.transaction(async tx => {
    await seedProjects(tx)
    const catalog = [{id:'chiec-ghe-xanh',doc:blueChair()},...samples.map(s => ({id:'sami-'+s.id, doc:s.doc}))]
    for (const {id,doc} of catalog) {
      const [row] = await tx.query("SELECT id FROM projects WHERE id=$1 AND revision=1 AND status='draft' AND archived_at IS NULL FOR UPDATE",[id])
      if (!row) continue
      const p = await ProjectVersionRepository.current(tx,id)
      if (id==='chiec-ghe-xanh' && isDeepStrictEqual(p.doc, bookDocument())) {
        editProject(p,editor,{revision:p.revision,doc})
        await storeVersion(tx,p)
      }
      if (!isDeepStrictEqual(p.doc,doc)) continue
      const note = 'Dữ liệu minh họa local. Chưa được chuyên gia thẩm định để dùng với trẻ thật.'
      transition(p,editor,'submit',{revision:p.revision,note})
      await storeVersion(tx,p)
      transition(p,reviewer,'approve',{revision:p.revision,note,checks:Array(6).fill(true)})
      await storeVersion(tx,p)
      transition(p,admin,'publish',{revision:p.revision,note})
      await storeVersion(tx,p)
      console.log(p.title, p.doc.chapters?.length, 'chương · demo local')
    }
  })
} finally { await db.destroy() }
