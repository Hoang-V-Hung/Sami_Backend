import type { Builder } from './builder.ts'

export function chapter1({ m, n, M, A, C, pair, mc, ac, put, question, branch }: Builder) {
  put(
    1,
    'Bản đồ đón bạn mới',
    0,
    mc,
    [
      [n, 'Sáng thứ Năm. Trên bảng lớp 6B có một tờ giấy to bằng cả ô cửa sổ.'],
      [C, 'Ngày mai các bạn mới sẽ đến thăm trường. Mỗi nhóm vẽ một góc trường mình yêu thích nhé!'],
      [C, 'Cuối buổi, cô trò mình sẽ ghép các góc lại thành một tấm bản đồ.'],
      [
        n,
        'Minh mở sổ. Dưới tán phượng là chiếc ghế xanh, nơi Minh từng ngồi ăn bánh một mình ngày mới đến trường.',
      ],
    ],
    2,
  )
  put(
    2,
    'Một lời từ chối',
    0,
    pair,
    [
      [n, 'Ở bàn của An còn một chiếc ghế trống. An nhìn đồng hồ. Chỉ còn mười phút để chọn ý tưởng.'],
      [M, 'Mình tham gia cùng được không?'],
      [A, 'Nhóm này không cần bạn đâu.'],
      [n, 'Tiếng kéo cắt giấy chợt ngừng. Minh khép cuốn sổ lại.'],
    ],
    3,
  )
  question(
    3,
    'Sau câu nói ấy',
    0,
    m ? 'Minh muốn làm gì lúc này?' : 'An sẽ làm gì sau khi thấy Minh khép sổ?',
    m
      ? [
          'Nói với An rằng câu vừa rồi làm mình buồn.',
          'Xin cô Lan nói chuyện riêng.',
          'Ôm sổ về bàn, đợi mình bình tĩnh hơn.',
        ]
      : [
          'Dừng lại và xin lỗi Minh ngay tại bàn.',
          'Cúi xuống làm tiếp cho kịp giờ.',
          'Nhờ cô Lan giúp mình sửa cách chia việc.',
        ],
  )
  if (m) {
    branch(
      4,
      'Một câu nói thật',
      0,
      pair,
      [
        [M, 'Nghe cậu nói không cần mình, mình buồn đấy.'],
        [A, 'Tớ cứ nghĩ đến giờ nộp… Tớ đã nói quá lời. Tớ xin lỗi.'],
        [M, 'Cho tớ ngồi yên một lát đã.'],
        [n, 'An gật đầu và lùi ghế. Minh vẫn chưa muốn mở sổ.'],
      ],
      7,
    )
    branch(
      5,
      'Cuộc hẹn bên cửa',
      0,
      mc,
      [
        [M, 'Cô ơi, con nói riêng với cô được không ạ?'],
        [C, 'Được chứ. Con muốn ra chỗ cửa sổ hay đợi giờ ra chơi?'],
        [M, 'Ra chơi ạ. Con ngại các bạn nghe thấy.'],
        [n, 'Cô gật đầu, hẹn Minh ở ghế xanh. Minh thả lỏng tay đang nắm chặt gáy sổ.'],
      ],
      7,
    )
    branch(
      6,
      'Chờ một nhịp',
      0,
      [M],
      [
        [n, 'Minh quay về bàn, kê cuốn sổ dưới cằm. Cậu nghe tiếng đồng hồ rõ hơn cả tiếng các bạn.'],
        [M, 'Giờ mà nói, chắc mình sẽ khóc mất.', true],
        [
          n,
          'Cô Lan nhận ra Minh đang ngồi một mình. Cô đến gần và khẽ hỏi Minh có muốn ra sân cùng cô không.',
        ],
        [M, 'Cô đi với con một lát nhé.'],
      ],
      7,
    )
  } else {
    branch(
      4,
      'Nói lại cho rõ',
      0,
      pair,
      [
        [A, 'Minh ơi, câu vừa rồi của tớ làm cậu khó xử. Tớ xin lỗi.'],
        [M, 'Tớ nghe rồi. Giờ tớ muốn yên một chút.'],
        [A, 'Ừ. Tớ sẽ không hỏi thêm.'],
        [n, 'An kéo túi của mình khỏi chiếc ghế trống. Minh vẫn chọn về bàn.'],
      ],
      7,
    )
    branch(
      5,
      'Tiếng kéo lại vang lên',
      0,
      pair,
      [
        [n, 'An cúi xuống cắt nốt mũi tên. Minh trở về bàn.'],
        [A, 'Xong sớm hơn hai phút… sao mình vẫn thấy vướng thế nhỉ?', true],
        [n, 'Mũi tên vừa cắt chỉ thẳng vào khoảng trống. Cô Lan thấy Minh chưa có nhóm và đến hỏi thăm.'],
      ],
      7,
    )
    branch(
      6,
      'Nhờ cô cùng nghĩ',
      0,
      ac,
      [
        [A, 'Cô ơi, con lỡ nói nhóm không cần Minh. Con chia hết việc rồi ạ.'],
        [C, 'Cảm ơn con đã nói. Cô sẽ hỏi riêng Minh xem bạn cần gì.'],
        [C, 'Con thử xem có việc nào hai người cùng làm được nhé.'],
        [n, 'An nhìn danh sách. Một mình An đang giữ cả việc viết tên lẫn vẽ đường đi.'],
      ],
      7,
    )
  }
}
