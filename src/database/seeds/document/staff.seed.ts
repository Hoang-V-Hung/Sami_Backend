import { example, scene } from '../../../../shared/example.js'
import { names, type StaffUser } from '../../../auth/domain/staff-user.js'
import type { Scene, StudioDoc } from '../../../studio/domain/document.js'
import type { StaffState } from '../../../staff/domain/project.js'
import { createProject, transition } from '../../../staff/domain/workflow.js'
import { reasons } from '../../../staff/dto/report.dto.js'

function notebook(): StudioDoc {
  const pair = [
    [0, 22],
    [1, 78],
  ]
  const scenes: Scene[] = [
    scene(
      1,
      'Bức vẽ còn dang dở',
      'talk',
      2,
      pair,
      [
        [-1, 'Ở thư viện, Minh mở cuốn sổ bên cửa sổ. An nhìn thấy một bức vẽ sân trường.'],
        [1, 'Đẹp quá! Tớ chụp lại gửi cho cả lớp xem nhé?'],
      ],
      2,
    ),
    scene(2, 'Lời đề nghị của An', 'choice', 2, pair, [[0, 'Tớ chưa muốn cho ai xem đâu.']]),
    scene(
      3,
      'Cất điện thoại',
      'effect',
      2,
      pair,
      [
        [1, 'Ừ, tớ sẽ không chụp. Khi nào muốn chia sẻ thì cậu kể cho tớ nhé.'],
        [0, 'Cảm ơn cậu đã hỏi tớ trước.'],
      ],
      6,
    ),
    scene(
      4,
      'Một bức vẽ chung',
      'effect',
      1,
      pair,
      [
        [1, 'Vậy mình ra sân vẽ một bức khác cùng nhau nhé?'],
        [0, 'Được đấy! Tớ vẽ cây, cậu vẽ ghế đá nha.'],
      ],
      6,
    ),
    scene(
      5,
      'Lời xin lỗi',
      'effect',
      2,
      pair,
      [
        [1, 'Chỉ gửi cho một bạn thôi cũng không được à?'],
        [0, 'Tớ muốn giữ riêng bức này.'],
        [1, 'Tớ xin lỗi vì đã hỏi mãi. Tớ sẽ không gửi.'],
      ],
      6,
    ),
    scene(6, 'Quyền được giữ riêng', 'end', 2, pair, [
      [-1, 'Điều gì giúp Minh cảm thấy an tâm khi vẽ cạnh bạn?'],
    ]),
  ]
  scenes[1].question = 'Nếu là An, bạn sẽ làm gì?'
  scenes[1].options = [
    { text: 'Cất điện thoại và tôn trọng lời từ chối.', to: 3 },
    { text: 'Rủ Minh vẽ một bức tranh khác cùng nhau.', to: 4 },
    { text: 'Nài nỉ Minh cho gửi riêng một người bạn.', to: 5 },
  ]
  return {
    title: 'Cuốn sổ bên cửa sổ',
    scenes,
    guide: [
      'Con có muốn trò chuyện về bức vẽ của Minh không?',
      'Theo con, vì sao Minh thích vẽ nhưng vẫn muốn giữ bức tranh cho riêng mình?',
      'Nếu muốn chia sẻ một bức ảnh có bạn khác, mình có thể hỏi bạn ấy thế nào?',
    ],
  }
}

export function seedStaff(now: number): StaffState {
  const ago = (hours: number) => new Date(now - hours * 3_600_000).toISOString()
  const editor: StaffUser = { role: 'editor', name: names.get('editor')! }
  const draft = createProject(
    'mot-cho-ngoi',
    example(),
    'Cùng Minh tìm cách lên tiếng khi bị từ chối tham gia nhóm.',
    editor.name,
    ago(2),
  )
  const review = createProject(
    'cuon-so',
    notebook(),
    'An muốn chia sẻ bức vẽ của Minh. Làm sao để tôn trọng điều bạn muốn giữ riêng?',
    editor.name,
    ago(30),
  )
  transition(review, editor, 'submit', { revision: 1, note: '' }, ago(5))
  return {
    projects: [draft, review],
    reports: [{ id: 'demo', reason: reasons[1], createdAt: ago(3), resolved: false }],
  }
}
