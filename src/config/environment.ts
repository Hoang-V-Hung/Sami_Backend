import { isIP } from 'node:net'
import { resolve } from 'node:path'

type Environment = Partial<Record<'HOST' | 'PORT' | 'DATA_DIR' | 'FRONTEND_ORIGIN' | 'ADMIN_ORIGIN', string>>

function validateHost(host: string) {
  if (isIP(host)) return host
  const labels = host.split('.')
  if (
    host.length > 253 ||
    /^[\d.]+$/.test(host) ||
    labels.some((label) => !/^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(label))
  ) {
    throw new Error('HOST phải là địa chỉ IP hoặc tên máy chủ, không kèm giao thức hay cổng.')
  }
  return host
}

function validateOrigin(key: 'FRONTEND_ORIGIN' | 'ADMIN_ORIGIN', origin: string) {
  if (!/^https?:\/\/[^\s/?#@\\]+\/?$/i.test(origin) || !URL.canParse(origin)) {
    throw new Error(key + ' phải là địa chỉ HTTP hoặc HTTPS không kèm đường dẫn.')
  }
  return new URL(origin).origin
}

// Error messages identify the setting only. Environment values may include credentials.
export function parseEnvironment(env: Environment, root: string) {
  const host = validateHost((env.HOST ?? '127.0.0.1').trim())
  const port = (env.PORT ?? '3000').trim()
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
    throw new Error('PORT phải là số nguyên từ 1 đến 65535.')
  }
  const dir = (env.DATA_DIR ?? '.demo-data').trim()
  if (!dir || /[\0\r\n]/.test(dir) || /^https?:\/\//i.test(dir)) {
    throw new Error('DATA_DIR phải là đường dẫn thư mục hợp lệ.')
  }
  const frontendOrigin = validateOrigin(
    'FRONTEND_ORIGIN',
    (env.FRONTEND_ORIGIN ?? 'http://localhost:30002').trim(),
  )
  const adminOrigin = validateOrigin('ADMIN_ORIGIN', (env.ADMIN_ORIGIN ?? 'http://localhost:3001').trim())
  return { host, port: Number(port), dataDir: resolve(root, dir), frontendOrigin, adminOrigin }
}
