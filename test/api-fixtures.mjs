import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

// The suite uses only temporary file stores and its own accounts, regardless of local .env.
for (const role of ['EDITOR','REVIEWER','ADMIN']) process.env['STAFF_' + role + '_PASSWORD'] = '12giay-demo'

const { createApplication } = process.execArgv.includes('tsx')
  ? await import('../src/app.ts')
  : await import('../dist/src/app.js')

export function apiTest(name, run, render, frontendOrigin = 'http://localhost:30002', voiceMode = 'local') {
  test(name, async () => {
    const prefix = join(tmpdir(), '12giay-test-')
    const dir = await mkdtemp(prefix)
    let app, origin
    async function restart({ familyDemo } = {}) {
      await app?.close()
      app = await createApplication({
        dataDir: dir, databaseUrl: null,
        familyDemo,
        voiceMode,
        voiceEnabled: Boolean(render) || ['trial', 'device'].includes(voiceMode),
        render,
        frontendOrigin,
        adminOrigin: 'http://localhost:3001',
      }, true)
      await app.listen(0, '127.0.0.1')
      origin = await app.getUrl()
    }
    try {
      await restart()
      const request = (path, options) => fetch(origin + path, options)
      const save = (path, data, headers) =>
        request(path, {
          method: ['/api/login', '/api/staff/login', '/api/speech'].includes(path) ? 'POST' : 'PUT',
          headers: { origin, 'Content-Type': 'application/json; charset=utf-8', ...headers },
          body: JSON.stringify(data),
        })
      async function asEditor() {
        const response = await save('/api/staff/login', { identity: 'bientap', password: '12giay-demo' })
        const { token } = await response.json()
        if (!response.ok || !token) throw new Error('Editor test login failed')
        const authorization = 'Bearer ' + token
        return {
          request: (path, options) =>
            request(path, { ...options, headers: { ...options?.headers, authorization } }),
          save: (path, data, headers) => save(path, data, { ...headers, authorization }),
        }
      }
      await run({ dir, request, save, restart, asEditor })
    } finally {
      await app?.close()
      if (dir.startsWith(prefix)) await rm(dir, { recursive: true, force: true })
    }
  })
}
