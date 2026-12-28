import type { Book, Role } from './model.ts'
import { sceneBuilder } from './blue-chair/builder.ts'
import { chapter1 } from './blue-chair/chapter-1.ts'
import { chapter2 } from './blue-chair/chapter-2.ts'
import { chapter3 } from './blue-chair/chapter-3.ts'
import { afterthought, handoffs } from './blue-chair/transitions.ts'

const bookTitle = 'Chiếc ghế xanh'
const bookSummary =
  'Cả lớp vẽ bản đồ đón học sinh mới. Minh có một bức vẽ rất hợp với tấm bản đồ. An đang nhìn đồng hồ. Rồi một câu nói làm cả bàn im bặt.'
const bookGuide = [
  'Bố mẹ cứ nhớ mãi chiếc ghế dưới gốc phượng. Con có muốn nói về một đoạn trong truyện không? Để lúc khác cũng được.',
  'Khi Minh gấp sổ lại, con đoán Minh muốn điều gì? Nếu nhìn từ phía An, con có thấy thêm điều gì không?',
  'Nếu một bạn muốn được giúp, con nghĩ ai có thể ngồi lại với bạn ấy? Lúc con cần, bố mẹ có thể lắng nghe hoặc cùng con tìm người hỗ trợ.',
]
const bookNames = { minh: 'Minh', an: 'An' }
const chapters = ['Chiếc ghế trống', 'Trang sổ gấp lại', 'Chỗ của mỗi người']
const bio = {
  minh: [
    'Mình thích vẽ. Khi khó nói, mình hay vẽ điều muốn kể vào sổ.',
    'Mình cần một chút thời gian. Mình muốn tự quyết xem ai được xem trang này.',
    'Mình muốn góp phần theo cách mình thấy dễ chịu. Liệu mình có phải đứng trước lớp không?',
  ],
  an: [
    'Mình thích sắp xếp công việc. Cứ gần giờ nộp là mình hay nói trước khi kịp nghĩ.',
    'Mình muốn sửa chuyện lúc nãy. Làm sao để Minh biết bạn ấy có thể từ chối?',
    'Mình muốn kịp giờ, nhưng lần này mình sẽ đợi nghe mọi người nói xong.',
  ],
}

function bookScenes(role: Role) {
  const builder = sceneBuilder(role)
  chapter1(builder)
  chapter2(builder)
  chapter3(builder)
  return builder.arr
}

const chaptersByRole = { minh: bookScenes('minh'), an: bookScenes('an') }
export const story: Book = {
  bookTitle,
  bookSummary,
  bookGuide,
  bookNames,
  chapters,
  bio,
  chaptersByRole,
  afterthought,
  handoffs,
}
