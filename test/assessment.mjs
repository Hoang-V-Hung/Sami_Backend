import assert from 'node:assert/strict'

export const checks = Array(4).fill(true)

export async function approveBoth(reviewer, path, revision) {
  const route = path + '/approve'
  const first = await reviewer(route, 'POST', { revision, checks, scope: 'psychology', note: 'Cảnh 1 · Lựa chọn phù hợp.' })
  assert.equal(first.status, 'review')
  assert.equal(first.assessment.revision, revision)
  const approved = await reviewer(route, 'POST', {
    revision: first.revision, checks, scope: 'legal', note: 'Đã xem quyền sử dụng tài nguyên.'
  })
  assert.equal(approved.status, 'approved')
  assert.equal(approved.assessment.revision, revision)
  assert.ok(approved.assessment.psychology.actor && approved.assessment.legal.at)
  return approved
}
