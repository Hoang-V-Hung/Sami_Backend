import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { createInterface } from 'node:readline/promises'
import { Client } from 'pg'
import { copyCatalog, TransferError } from './transfer/catalog.js'

// Never let the terminal's Neon URL override the local source in be/.env.
function connections() {
  const env = parseEnv(readFileSync(new URL('../.env', import.meta.url), 'utf8'))
  if (!env.DATABASE_URL) throw new TransferError('Thiếu cấu hình Docker trong be/.env.')
  const local = new URL(env.DATABASE_URL)
  if (local.hostname !== '127.0.0.1' || local.port !== (env.DATABASE_PORT || '55432') ||
      local.username !== 'sami_app' || local.pathname !== '/sami' || local.search) {
    throw new TransferError('Cần giữ DATABASE_URL trong be/.env trỏ tới Docker SAMI local.')
  }
  const url = process.env.DATABASE_URL ?? ''
  const remote = URL.canParse(url) ? new URL(url) : undefined
  if (!remote || !['postgres:', 'postgresql:'].includes(remote.protocol) ||
      !remote.hostname.endsWith('.neon.tech') || remote.hostname.includes('-pooler.') ||
      remote.pathname !== '/neondb' || remote.username !== 'neondb_owner' || !remote.password ||
      !['require','verify-full','verify-ca'].includes(remote.searchParams.get('sslmode') ?? '') ||
      [...remote.searchParams.keys()].some(key => !['sslmode','channel_binding'].includes(key))) {
    throw new TransferError('Cần URL trực tiếp của Neon. Chạy .\\scripts\\connect-neon.ps1 trong terminal này.')
  }
  remote.searchParams.set('sslmode','verify-full')
  console.log('Nguồn: Docker SAMI (chỉ đọc). Đích:', remote.hostname, remote.pathname)
  return [local, remote].map(url => new Client({ connectionString:url.href, connectionTimeoutMillis:15000 }))
}

async function main() {
  const [source, target] = connections()
  try {
    await source.connect()
    await target.connect()
    const copied = await copyCatalog(source, target, async summary => {
      console.log('Dữ liệu demo:', summary)
      console.log('Giữ trạng thái xuất bản mô phỏng. Không chép hồ sơ, tài khoản hoặc phiên đăng nhập.')
      if (!process.stdin.isTTY) return false
      const terminal = createInterface({ input:process.stdin, output:process.stdout })
      try {
        return (await terminal.question('Nhập CHUYEN để ghi vào Neon, hoặc Enter để dừng: ')).trim() === 'CHUYEN'
      } finally { terminal.close() }
    })
    console.log(copied ? 'Đã ghi và kiểm tra danh mục trên Neon.' : 'Đã dừng trước khi ghi.')
  } finally {
    await Promise.allSettled([source.end(),target.end()])
  }
}

main().catch(error => {
  // Do not print connection strings or database payloads on errors.
  console.error(error instanceof TransferError ? error.message :
    'Chưa xác nhận được kết quả. Kiểm tra Docker, URL Neon và migration. Mã lỗi: ' + (error.code ?? 'DB'))
  process.exitCode = 1
})
