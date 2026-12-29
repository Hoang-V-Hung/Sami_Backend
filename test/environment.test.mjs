import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { familyDemoEnabled, voiceMode } from '../dist/src/config/settings.js'
import { parseEnvironment } from '../dist/src/config/environment.js'
import { createApplication } from '../dist/src/app.js'

test('resolves defaults relative to the backend and trims custom environment values', () => {
  const root = resolve('sample')
  assert.deepEqual(parseEnvironment({}, root), {
    host: '127.0.0.1', port: 3000, dataDir: resolve(root, '.demo-data'), frontendOrigin: 'http://localhost:30002',
    adminOrigin: 'http://localhost:3001',
  })
  const custom = {
    HOST: ' ::1 ', PORT: ' 65535 ', DATA_DIR: ' docs and data ', FRONTEND_ORIGIN: ' https://EXAMPLE.com/ ',
    ADMIN_ORIGIN: ' https://ADMIN.example.com/ ',
  }
  assert.deepEqual(parseEnvironment(custom, root), {
    host: '::1', port: 65535, dataDir: resolve(root, 'docs and data'), frontendOrigin: 'https://example.com',
    adminOrigin: 'https://admin.example.com',
  })
})

test('rejects invalid configuration, identifying the field without displaying sensitive values', () => {
  const invalid = {
    HOST: ['   ', 'http://localhost', '127.0.0.1:80', 'invalid host', '256.0.0.0'],
    PORT: ['  ', '0', '-1', '65536', '2e3', '30.1', '3000a'],
    DATA_DIR: ['  ', 'https://private.example/test', 'a\0b'],
    ADMIN_ORIGIN: ['', 'admin:3001', 'https://admin.example.org/path', 'https://user:sensitive@example.org'],
    FRONTEND_ORIGIN: [
      ' ', 'localhost:30002', 'ftp://invalid.example', 'https://invalid.example/nested',
      'http://bad:99999', 'http://user:sensitive@localhost', 'http://localhost/?q=sensitive',
    ],
  }
  for (const [key, values] of Object.entries(invalid)) {
    for (const value of values) {
      assert.throws(() => parseEnvironment({ [key]: value }, '.'), (error) => {
        assert.match(error.message, new RegExp(key))
        assert.doesNotMatch(error.message, /sensitive|private\.example/)
        return true
      })
    }
  }
})

test('refuses to start a Nest app with a malformed frontend origin', async () => {
  await assert.rejects(createApplication({
    frontendOrigin: 'https://localhost:30002/private',
  }, true), /FRONTEND_ORIGIN/)
  await assert.rejects(createApplication({
    adminOrigin: 'https://localhost:3001/private',
  }, true), /ADMIN_ORIGIN/)
})

test('speech defaults to the device on Vercel and to the Python engine on a local machine', () => {
  assert.equal(voiceMode(undefined, '1'), 'device')
  assert.equal(voiceMode(), 'local')
  for (const mode of ['cloud', 'trial', 'server', 'device', 'local']) {
    assert.equal(voiceMode(mode, '1'), mode)
  }
  assert.throws(() => voiceMode('unknown'), /VIENEU_MODE/)
})

test('family demo defaults to local only and accepts an explicit opt-in', () => {
  assert.equal(familyDemoEnabled(), true)
  assert.equal(familyDemoEnabled('false', 'development'), false)
  assert.equal(familyDemoEnabled(undefined, 'production'), false)
  assert.equal(familyDemoEnabled('', 'development', '1'), false)
  assert.equal(familyDemoEnabled('true', 'production', '1'), true)
  assert.throws(() => familyDemoEnabled('on'), /FAMILY_DEMO_ENABLED/)
})
