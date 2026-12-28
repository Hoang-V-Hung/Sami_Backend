import assert from 'node:assert/strict'
import { validate, edges } from '../dist/shared/branches.js'
import { story, bookDocument } from '../dist/shared/story.js'
import { samples } from '../dist/shared/stories/index.js'
import { original } from '../dist/shared/stories/blue-chair.js'
import { valid } from '../dist/shared/schema.js'
import { profiles, roles } from '../dist/shared/catalog.js'

import { test } from 'node:test'

test('every role and choice reaches the final reflection after three chapters', () => {
  for (const [name, scenes] of Object.entries(story.chaptersByRole)) {
    const visit = (id, path) => {
      const scene = scenes.find((s) => s.id === id)
      assert.ok(scene && !path.includes(id), name + ' invalid link ' + id)
      if (scene.type === 'end') {
        assert.equal(id, 20)
        assert.deepEqual(
          path.filter((n) => [3, 10, 15].includes(n)),
          [3, 10, 15],
        )
        return 1
      }
      return edges(scene).reduce((total, next) => total + visit(next, [...path, id]), 0)
    }
    assert.equal(visit(1, []), 27)
  }
})
test('Studio opens older documents and validates reusable cast assignments on import', () => {
  const doc = bookDocument()
  assert.ok(valid(doc))
  assert.deepEqual(validate(doc), [])
  doc.casting = Object.fromEntries(
    roles.map(({ who, label, defaultId }) => [who, { label, profile: defaultId, rate: 1 }]),
  )
  doc.casting[0] = { label: 'Ngọc', profile: 'bacnu', rate: 1.15 }
  assert.ok(valid(JSON.parse(JSON.stringify(doc))))
  doc.casting[0].profile = '../x'
  assert.equal(valid(doc), false)
  doc.casting[0].profile = 'bacnu'
  doc.casting[0].rate = 100
  assert.equal(valid(doc), false)
})
test('every assigned role resolves to a reusable VieNeu voice', () => {
  const voices = new Set(profiles.map((profile) => profile.voice))
  assert.ok(voices.size >= roles.length)
  for (const role of roles) assert.ok(profiles.some((p) => p.id === role.defaultId && p.voice))
  assert.equal(new Set(profiles.map((profile) => profile.id)).size, profiles.length)
})

test('JSON catalog has stable identifiers and valid Studio documents for both roles', () => {
  const items = [original, ...samples]
  assert.equal(new Set(items.map(s => s.id)).size, items.length)
  for (const item of items) {
    assert.match(item.id, /^[a-z0-9-]+$/)
    assert.ok(Number.isSafeInteger(item.revision) && item.revision > 0)
  }
  assert.equal(original.title, story.bookTitle)
  assert.equal(original.chapterCount, story.chapters.length)
  for (const doc of [bookDocument('minh'), bookDocument('an'), ...samples.map(s => s.doc)]) {
    assert.ok(valid(doc))
    assert.deepEqual(validate(doc), [])
  }
})
