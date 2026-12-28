import type { Builder } from './builder.ts'

export function chapter2({ m, n, M, A, C, pair, mc, ac, put, question, branch }: Builder) {
  put(
    7,
    'Bên ghế xanh',
    1,
    mc,
    [
      [n, 'Giờ ra chơi, ở góc sân yên tĩnh, cô Lan ngồi xuống cạnh Minh.'],
      [C, 'Lúc này con thấy an toàn ở đây chứ? Có chuyện giống hôm nay xảy ra trước đó chưa?'],
      [M, 'Ở đây thì ổn ạ. Lần đầu An nói với con như thế. Con không muốn bị hỏi trước lớp.'],
      [C, 'Cô nghe rồi. Con không có lỗi vì bị gạt ra. Cô sẽ không bắt con kể trước lớp.'],
      [M, 'Con vẫn muốn làm bản đồ. Cho con vẽ ở bàn gần cửa sổ được không ạ?'],
      [C, 'Được. Cô sẽ để giấy ở đó và lát nữa quay lại với con.'],
    ],
    8,
  )
  put(
    8,
    'Năm phút sau',
    1,
    ac,
    [
      [n, 'Khi Minh đã về lớp, cô Lan gặp riêng An ở hành lang.'],
      [C, 'Cô muốn nghe chuyện ở bàn nhóm mình. Khi Minh bước đến, con đã nghĩ gì?'],
      [A, 'Con sợ phải làm lại hết. Nhưng con đã nói như thể bạn ấy chẳng có ích gì.'],
      [C, 'Mình có thể lo trễ giờ. Lời ấy vẫn làm bạn đau. Lần tới con muốn nói thế nào?'],
      [A, 'Để tớ xem phần nào chưa xong nhé. Con có thể hỏi cả nhóm nữa ạ.'],
      [C, 'Ừ. Phần chia việc là trách nhiệm của cô nữa. Cô sẽ cùng các nhóm xem lại.'],
    ],
    9,
  )
  put(
    9,
    'Bức vẽ trong sổ',
    0,
    pair,
    [
      [
        n,
        'Gió lật tung trang sổ ở bàn cửa sổ. Dưới bức vẽ chiếc ghế là mấy dòng Minh viết trong ngày đầu đi học.',
      ],
      [n, 'Một bạn trong nhóm chỉ vào trang giấy, đề nghị chụp cả trang dán vào bản đồ cho nhanh.'],
      m
        ? [M, 'Mình thích bức vẽ. Nhưng mấy dòng bên dưới chỉ để mình đọc thôi.', true]
        : [A, 'Bức vẽ hợp quá! Khoan, hình như phía dưới có chữ riêng của Minh.', true],
    ],
    10,
  )
  question(
    10,
    'Chuyện của trang sổ',
    0,
    m ? 'Minh muốn chia sẻ đến đâu?' : 'An sẽ trả lời đề nghị của bạn thế nào?',
    m
      ? [
          'Gấp sổ, vẽ lại riêng chiếc ghế trên giấy mới.',
          'Giữ trang sổ cho mình và chỉ vẽ đường đi.',
          'Nhờ cô cho mình góp tranh sau, khi mình sẵn sàng.',
        ]
      : [
          'Đề nghị dừng lại và hỏi riêng Minh có muốn góp hình không.',
          'Đề nghị nhóm tự ra sân quan sát rồi vẽ.',
          'Gọi cả nhóm tới xem vì thấy bức vẽ rất đẹp.',
        ],
  )
  if (m) {
    branch(
      11,
      'Một tờ giấy mới',
      0,
      pair,
      [
        [M, 'Đừng chụp nhé. Để tớ vẽ lại cái ghế. Chữ ở dưới là chuyện riêng của tớ.'],
        [A, 'Ừ. Tớ lấy giấy trắng cho cậu nhé?'],
        [M, 'Cảm ơn cậu. Cho tớ cả bút xanh nữa.'],
        [n, 'Cuốn sổ nằm gọn trong cặp. Trên tờ giấy mới, chiếc ghế có thêm một chiếc lá nhỏ.'],
      ],
      14,
    )
    branch(
      12,
      'Con đường nét đứt',
      0,
      pair,
      [
        [M, 'Tớ muốn giữ bức này. Nhưng tớ biết lối tắt từ cổng trường tới gốc phượng.'],
        [A, 'Thế cậu chỉ đường bằng nét đứt được không?'],
        [M, 'Được. Đoạn qua vòi nước hay trơn, để tớ vẽ lối khác.'],
        [n, 'Đường vòng dài hơn một chút nhưng đi qua cả thư viện. Cuốn sổ vẫn ở trong cặp.'],
      ],
      14,
    )
    branch(
      13,
      'Ô trống được giữ lại',
      0,
      mc,
      [
        [M, 'Con chưa muốn đưa hình. Con có thể gửi cô sau không ạ?'],
        [C, 'Được. Cô để một ô gắn bằng kẹp giấy. Con cũng có thể chọn không gửi.'],
        [
          n,
          'Cô nhắc cả lớp chỉ dùng những gì từng bạn đồng ý góp. Một chiếc kẹp vàng giữ ô giấy ở góc bản đồ.',
        ],
      ],
      14,
    )
  } else {
    branch(
      11,
      'Lời hỏi nhỏ',
      0,
      pair,
      [
        [A, 'Khoan chụp đã. Minh ơi, cậu muốn góp hình nào không? Không cũng được.'],
        [M, 'Trang này tớ muốn giữ riêng. Tớ vẽ cái ghế ra tờ khác nhé.'],
        [A, 'Ừ. Tớ sẽ chờ cậu đưa tờ mới.'],
        [n, 'Minh cất sổ. Trên tờ mới chỉ có chiếc ghế xanh và một chiếc lá.'],
      ],
      14,
    )
    branch(
      12,
      'Ra sân nhìn tận mắt',
      1,
      [A],
      [
        [A, 'Để sổ của Minh yên nhé. Mình ra sân ngắm cái ghế thật đi.'],
        [
          n,
          'Nhìn từ sân, nhóm mới thấy có hai lối tới gốc phượng. Một lối qua thư viện, lối kia qua vòi nước.',
        ],
        [A, 'Vẽ lối qua thư viện nhé, chỗ vòi nước hơi trơn.'],
        [n, 'Trên bản đồ xuất hiện một con đường nét đứt. Không ai chụp trang sổ.'],
      ],
      14,
    )
    branch(
      13,
      'Kịp dừng lại',
      0,
      pair,
      [
        [A, 'Các cậu lại đây xem này! Minh vẽ đẹp lắm!'],
        [M, 'Khoan! Tớ không muốn mọi người đọc trang này.'],
        [n, 'Minh khép sổ. An lùi lại, ra hiệu cho các bạn dừng. Chưa có ai chụp hình.'],
        [A, 'Tớ xin lỗi vì gọi mọi người khi chưa hỏi cậu. Mình để ô này trống nhé.'],
        [n, 'Cả nhóm gắn một tờ trắng bằng chiếc kẹp vàng. Minh chọn cất sổ.'],
      ],
      14,
    )
  }
}
