import { db } from './connection.js'
import { seedProjects } from '../src/database/seeds/relational/project/project.seed.js'

if (process.env.NODE_ENV === 'production' || process.env.VERCEL === '1') throw Error('Chỉ tạo mẫu ở môi trường phát triển.')
await db.initialize()
try {
  const count = await db.transaction(seedProjects)
  console.log(count + ' bản nháp mới. Thực hiện kiểm duyệt trên cổng quản trị.')
} finally {
  await db.destroy()
}
