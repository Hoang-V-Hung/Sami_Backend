import { channels } from '../../../shared/services.js'
import type { Records } from '../../users/domain/records.js'

export function overview({ parents, log, tickets, employees, paying = [], income = 0 }: Records) {
  const children = parents.flatMap(p => p.children)
  const records = children.flatMap(c => c.journeys)
  const quizzes = records.filter(j => j.total)
  const paired = quizzes.filter(j => j.before !== undefined)
  const activities = parents.flatMap(p => p.activities)
  const started = log.filter(e => e.action === 'assent').length
  const finished = log.filter(e => e.action === 'finish').length
  const total = quizzes.reduce((n,j) => n + (j.total ?? 0),0)
  const correct = quizzes.reduce((n,j) => n + (j.score ?? 0),0)
  const paid = new Set(paying)
  const percent = (x:number, n:number) => n ? Math.round(100*x/n) + '%' : '—'
  const month = new Date(Date.now()-28*86400000).toISOString().slice(0,10)
  const returned = parents.filter(p => p.visits.length>1).length
  const stats = {
    'Gia đình': parents.length,
    ...Object.fromEntries(channels.map(c => ['Kênh · ' + c, parents.filter(p => p.channel === c).length])),
    'Hồ sơ học sinh': children.length,
    'Gia đình đăng nhập nhiều ngày': returned,
    'Lượt bắt đầu': started,
    'Lượt hoàn thành': finished,
    'Lượt chưa hoàn thành': started - finished,
    'Tỷ lệ hoàn thành': started ? Math.round(finished * 100 / started) + '%' : '—',
    'Lượt mở hướng dẫn': parents.reduce((n,p) => n + p.guides.length,0),
    'Đã trò chuyện': activities.filter(a => a.discussed).length,
    'Chưa trò chuyện': activities.filter(a => !a.discussed).length,
    'Dễ mở lời': activities.filter(a => a.easy === 'yes').length,
    'Hướng dẫn hữu ích': activities.filter(a => a.useful === 'yes').length,
    'Muốn dùng lại': activities.filter(a => a.again === 'yes').length,
    'Gia đình đồng ý nhiều buổi': parents.filter(p => p.trial?.repeat && p.trial.status !== 'cancelled').length,
    'Buổi thử đã hoàn tất': parents.filter(p => p.trial?.status === 'done').length,
    'Cân nhắc trả phí': parents.filter(p => p.intention === 'yes').length,
    'Gia đình hoạt động trong 28 ngày': parents.filter(p => p.visits.some(day => day >= month)).length,
    'Tỷ lệ gia đình quay lại': percent(returned,parents.length),
    'Gia đình từng trả tiền thật': paid.size,
    'Chuyển đổi thực': percent(paid.size,parents.length),
    'Doanh thu thực (đồng)': income,
    ...Object.fromEntries(channels.map(c => {
      const subset = parents.filter(p => p.channel === c)
      return ['Chuyển đổi · ' + c,subset.length < 5 ? 'Chưa đủ mẫu' : percent(subset.filter(p => paid.has(p.id)).length,subset.length)]
    })),
    'Lượt có bài luyện tập': quizzes.length,
    'Tỷ lệ câu đúng': quizzes.length >= 5 ? Math.round(100 * correct / total) + '%' : 'Chưa đủ mẫu',
    'Cặp trước và sau': paired.length,
    'Đúng trước truyện': paired.length >= 5 ? Math.round(paired.filter(j => j.before).length * 100 / paired.length) + '%' : 'Chưa đủ mẫu',
    'Đúng sau truyện': paired.length >= 5 ? Math.round(paired.reduce((n,j) => n + j.score! / j.total!,0) * 100 / paired.length) + '%' : 'Chưa đủ mẫu',
  }
  return {
    stats,
    users: [...parents,...children].map(({ id, role, disabled, created, deletion }) => ({ id, role, disabled, created, deletion })),
    trials: parents.flatMap(p => p.trial ? [{ id: p.id, ...p.trial }] : []),
    tickets: tickets.map(({ id, reason, at, resolved }) => ({ id, reason, at, resolved })),
    employees: (employees ?? []).map(({ identity, role, disabled }) => ({ identity, role, disabled })),
    log: log.filter(entry => !['assent','finish'].includes(entry.action)).slice(0,200),
  }
}
