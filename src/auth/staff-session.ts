import { randomUUID } from 'node:crypto'
import type { Request, Response } from 'express'

export const staffSessionMs = 8 * 60 * 60 * 1000
const name = 'sami_staff'
const attributes = { httpOnly: true, sameSite: 'strict', path: '/api' } as const

export function rememberSession(req: Request, res: Response, token: string) {
  const id = randomUUID()
  const secure = req.secure || req.headers.origin?.startsWith('https://') || process.env.VERCEL === '1'
  res.cookie(name, id + '.' + token, { ...attributes, secure, maxAge: staffSessionMs })
  return id
}

export function forgetSession(res: Response) {
  res.clearCookie(name, attributes)
}

// A cookie alone never authorizes requests from the game or a different site.
// Bind the browser's public session ID to the secret in its HttpOnly cookie.
export function applyStaffSession(req: Request, adminOrigin: string) {
  const header = req.headers.authorization
  if (!header?.startsWith('Session ') || !req.headers.cookie) return
  if (!/^\/api\/(staff(?:\/|$)|studio$|speech$)/.test(req.path)) return
  const origin = req.headers.origin
  if (origin && origin !== adminOrigin && origin !== 'http://127.0.0.1:3001') return
  const prefix = name + '=' + header.slice(8) + '.'
  const cookie = req.headers.cookie.split(';').map(c => c.trim()).find(c => c.startsWith(prefix))
  if (!cookie) return
  req.headers.authorization = 'Bearer ' + cookie.slice(prefix.length)
  return true
}
