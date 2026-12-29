import type { Client } from 'pg'
import type { Project } from '../../shared/project.js'
import { migrations } from '../../src/database/migrations/index.js'
import { matchingClips, copyClips } from './clips.js'

const ids = ['chiec-ghe-xanh','sami-demo-feelings','sami-demo-listen']
type Story = { id:string; revision:number; status:string; metadata:Record<string,unknown>; topic:string; updated_at:string }
type Version = { project_id:string; revision:number; snapshot:Project; created_at:string }
type Confirm = (info:{ titles:unknown[]; revisions:number; clips:number; existing:number }) => Promise<boolean>

export class TransferError extends Error {}

async function readCatalog(source: Client) {
  const {rows: stories} = await source.query<Story>(`
    SELECT id,revision,status,metadata,topic,updated_at::text FROM projects
    WHERE id=ANY($1) AND id IN (SELECT id FROM sami_api.published) ORDER BY id`, [ids])
  if (stories.length !== ids.length) throw new TransferError('Docker cần có đủ ba truyện mẫu đang xuất bản.')
  const {rows: versions} = await source.query<Version>(`
    SELECT project_id,revision,snapshot,created_at::text FROM project_versions
    WHERE project_id=ANY($1) ORDER BY project_id,revision`, [ids])
  for (const story of stories) {
    const history = versions.filter(v => v.project_id === story.id)
    if (history.length !== story.revision || history.at(-1)?.snapshot.status !== 'published') {
      throw new TransferError('Lịch sử phiên bản local không đầy đủ.')
    }
  }
  const clips = await matchingClips(source, versions.map(v => v.snapshot.doc))
  return { stories, versions, clips }
}

async function checkTarget(target: Client, stories: Story[], versions: Version[]) {
  const { rows } = await target.query('SELECT name FROM sami_migrations')
  const installed = new Set(rows.map(r => r.name))
  if (migrations.some(m => !installed.has(m.name))) throw new TransferError('Neon chưa chạy đủ migration.')
  const { rows: topics } = await target.query('SELECT code FROM topics WHERE visible')
  if (stories.some(s => !topics.some(t => t.code === s.topic))) {
    throw new TransferError('Chủ đề cần thiết trên Neon đang bị ẩn hoặc chưa tồn tại.')
  }
  const existing = await target.query(`
    SELECT p.id, p.archived_at IS NULL AND p.revision=s.revision AND p.status=s.status
      AND p.metadata=s.metadata AND p.topic=s.topic AND p.id=s.id AS identical
    FROM projects p JOIN jsonb_to_recordset($1::jsonb)
      AS s(id text, revision integer, status text, metadata jsonb, topic text)
      ON p.id=s.id OR lower(p.metadata->>'title')=lower(s.metadata->>'title')`, [JSON.stringify(stories)])
  if (existing.rows.some(r => !r.identical)) {
    throw new TransferError('Neon đã có truyện trùng mã hoặc tên nhưng khác nội dung. Không ghi đè.')
  }
  if (existing.rowCount) {
    const history = await target.query(`
      SELECT 1 FROM project_versions v JOIN jsonb_to_recordset($1::jsonb)
        AS s(project_id text, revision integer, snapshot jsonb) USING (project_id,revision)
      WHERE v.snapshot=s.snapshot`, [JSON.stringify(versions)])
    const count = versions.filter(v => existing.rows.some(r => r.id === v.project_id)).length
    if (history.rowCount !== count) throw new TransferError('Lịch sử trên Neon khác local. Không ghi đè.')
  }
  return existing.rows.length
}

export async function copyCatalog(source: Client, target: Client, confirm: Confirm) {
  await source.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
  try {
    const {stories,versions,clips} = await readCatalog(source)
    const existing = await checkTarget(target,stories,versions)
    if (!await confirm({titles:stories.map(s=>s.metadata.title),revisions:versions.length,clips:clips.length,existing})) {
      return false
    }
    await target.query('BEGIN')
    try {
      await target.query("SET LOCAL lock_timeout = '5s'")
      await target.query('LOCK TABLE projects, project_versions IN SHARE ROW EXCLUSIVE MODE')
      await checkTarget(target,stories,versions)
      // The project -> current revision foreign key is deferred until COMMIT.
      await target.query(`INSERT INTO projects(id,revision,status,metadata,updated_at)
        SELECT id,revision,status,metadata,updated_at FROM jsonb_to_recordset($1::jsonb)
        AS p(id text,revision int,status text,metadata jsonb,updated_at timestamptz)
        ON CONFLICT (id) DO NOTHING`, [JSON.stringify(stories)])
      await target.query(`INSERT INTO project_versions(project_id,revision,snapshot,created_at)
        SELECT project_id,revision,snapshot,created_at FROM jsonb_to_recordset($1::jsonb)
        AS v(project_id text,revision int,snapshot jsonb,created_at timestamptz)
        ON CONFLICT (project_id,revision) DO NOTHING`, [JSON.stringify(versions)])
      await copyClips(source,target,clips)
      const published = await target.query('SELECT id FROM sami_api.published WHERE id=ANY($1)',[ids])
      if (published.rowCount !== ids.length || await checkTarget(target,stories,versions) !== ids.length) {
        throw new TransferError('Danh mục chưa khớp. Đã hủy giao dịch.')
      }
      await target.query('COMMIT')
      return true
    } catch (error) {
      await target.query('ROLLBACK')
      throw error
    }
  } finally {
    await source.query('ROLLBACK')
  }
}
