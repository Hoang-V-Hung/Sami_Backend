import type { Builder } from './builder.ts'

export function chapter3({ m, n, M, A, C, pair, mc, ac, put, question, branch }: Builder) {
  put(
    14,
    'Trước giờ trưng bày',
    2,
    pair,
    [
      [
        n,
        'Cuối buổi, các nhóm mang bản đồ đến thư viện. Cô Lan đã ghé bàn Minh và hỏi từng bạn muốn góp phần nào.',
      ],
      [
        n,
        'Còn năm phút. Tấm bản đồ vẫn thiếu một dòng chào mừng. Trên bàn có hai cây bút và một xấp thẻ trắng.',
      ],
      m
        ? [M, 'Hồi mới đến, mình chỉ ước có ai chỉ chỗ ngồi. Mình có cần đứng lên đọc không nhỉ?', true]
        : [A, 'Nếu cứ tự chia việc, có khi mình lại nói thay người khác. Mình có thể làm gì khác?', true],
    ],
    15,
  )
  question(
    15,
    'Dòng chào mừng',
    2,
    m ? 'Minh muốn góp lời chào theo cách nào?' : 'An sẽ chia việc cuối cùng thế nào?',
    m
      ? [
          'Mời An cùng viết, mỗi người một nửa câu.',
          'Viết một thẻ riêng, nhờ cô đọc giúp.',
          'Ngồi cạnh cô và chỉ chỗ gắn thẻ, chưa viết lời nào.',
        ]
      : [
          'Hỏi Minh có muốn cùng viết lời chào không.',
          'Mời mỗi bạn tự chọn một việc, kể cả làm ở bàn riêng.',
          'Nhờ cô giúp dành thêm thời gian cho người chưa sẵn sàng.',
        ],
  )
  if (m) {
    branch(
      16,
      'Hai nét chữ',
      2,
      pair,
      [
        [M, 'An này, tớ viết nửa đầu. Cậu viết nửa sau được không?'],
        [A, 'Được. Cậu định mở đầu thế nào?'],
        [M, 'Nếu bạn chưa biết ngồi đâu…'],
        [A, '…thì ghế dưới gốc phượng vẫn còn chỗ.'],
        [n, 'Hai nét chữ nghiêng về hai phía. Minh không tẩy đi như mọi lần.'],
      ],
      19,
    )
    branch(
      17,
      'Một giọng đọc giúp',
      2,
      mc,
      [
        [M, 'Cô đọc hộ con nhé. Đừng đọc tên con ạ.'],
        [C, 'Ừ. Cô chỉ đọc dòng này khi con gật đầu nhé.'],
        [n, 'Minh gật đầu. Cô cầm thẻ lên.'],
        [C, 'Nếu bạn thích ngồi yên, dưới gốc phượng có một chỗ rất mát.'],
        [n, 'Minh nghe câu của mình vang lên mà vẫn được ngồi ở chỗ đã chọn.'],
      ],
      19,
    )
    branch(
      18,
      'Vị trí vừa tầm',
      2,
      mc,
      [
        [M, 'Con chưa muốn viết. Con chỉ chỗ dán được không ạ?'],
        [C, 'Được. Theo con chỗ nào dễ nhìn nhất?'],
        [M, 'Thấp hơn một tí ạ. Bạn nào thấp như con cũng đọc được.'],
        [n, 'Cô hạ tấm thẻ xuống. Một bạn khác viết lời chào. Minh lùi lại xem thử từ cửa.'],
      ],
      19,
    )
  } else {
    branch(
      16,
      'Một lời mời để ngỏ',
      2,
      pair,
      [
        [A, 'Minh ơi, lúc sáng tớ đã nói lời khó nghe. Tớ xin lỗi. Cậu có muốn viết cùng không?'],
        [M, 'Tớ viết một nửa thôi nhé. Tớ vẫn còn hơi buồn.'],
        [A, 'Ừ. Cậu muốn bắt đầu thế nào?'],
        [M, 'Nếu bạn chưa biết ngồi đâu…'],
        [A, '…thì ghế dưới gốc phượng vẫn còn chỗ.'],
        [n, 'Hai nét chữ đứng cạnh nhau. Câu chuyện buổi sáng vẫn có thể được nói tiếp vào lúc khác.'],
      ],
      19,
    )
    branch(
      17,
      'Mỗi người một việc',
      2,
      pair,
      [
        [A, 'Ai muốn viết, ai thích xếp thẻ? Mình có thể làm ở bàn riêng nữa.'],
        [M, 'Tớ xếp thẻ nhé. Hôm nay tớ muốn ngồi bên cửa sổ.'],
        [A, 'Được. Tớ sẽ để cả xấp ở đó.'],
        [n, 'An chờ Minh xếp xong mới dán. Hai người không cần ngồi cạnh nhau để cùng góp sức.'],
      ],
      19,
    )
    branch(
      18,
      'Thêm chút thời gian',
      2,
      ac,
      [
        [A, 'Cô ơi, còn bạn chưa muốn viết ngay. Mình có thể chừa chỗ không ạ?'],
        [C, 'Được. Mai ai muốn thì thêm thẻ. Hôm nay mình treo bản đồ với những gì đã có.'],
        [n, 'An buộc một phong bì đựng thẻ trắng dưới tấm bản đồ. Lần này, An để mọi người tự lấy thẻ.'],
      ],
      19,
    )
  }
  put(
    19,
    'Sáng hôm sau',
    1,
    mc,
    [
      [
        n,
        'Sáng hôm sau, một bạn mới dừng lại xem bản đồ, rồi đi ra gốc phượng. Bạn đặt cặp xuống đất, chừa nửa ghế bên cạnh.',
      ],
      [n, 'Ở một góc sân, cô Lan gặp riêng Minh để hỏi thăm.'],
      [C, 'Hôm nay con thấy thế nào? Có điều gì con muốn cô cùng giải quyết thêm không?'],
      [M, 'Con vẫn hơi ngại lúc chia nhóm. Lần tới cô cho tụi con chọn việc trước được không ạ?'],
      [
        C,
        'Cô sẽ chuẩn bị thẻ công việc để từng bạn chọn. Nếu con thấy không an toàn, cứ tìm cô hoặc một người lớn con tin nhé.',
      ],
      [n, 'Trước giờ vào lớp, cô cũng gặp riêng An. Hai cô trò thử lại cách mời một bạn vào nhóm.'],
      [n, 'Minh bước đến ghế xanh.'],
      [M, 'Mình ngồi đây nhé?'],
      [n, 'Bạn mới gật đầu. Hai chiếc cặp nằm cạnh nhau dưới đất.'],
    ],
    20,
  )
  put(
    20,
    'Điều còn đọng lại',
    1,
    [m ? M : A],
    [
      [
        n,
        m
          ? 'Nếu là Minh, lúc nào bạn thấy mình được lắng nghe nhất?'
          : 'Nếu là An, bạn muốn nói lại câu nào theo cách khác?',
      ],
    ],
    0,
    'end',
  )
}
