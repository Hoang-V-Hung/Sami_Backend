# SAMI · Kế hoạch ban đầu và tiêu chí nghiệm thu

Xem [bản đang chạy và các giới hạn của môi trường thử](local.md) để biết tiến độ mới nhất. Các đợt dưới đây giữ lại mục tiêu thiết kế ban đầu.

Đối chiếu 161 chức năng BR, 24 quy tắc nghiệp vụ, 20 yêu cầu phi chức năng, ma trận quyền và backlog MVP. Các mốc dưới đây là đề xuất triển khai. Một mục có API cũ vẫn cần kiểm tra trên giao diện và nghiệm thu trước khi đánh dấu hoàn thành.

## Đợt 1 · Tài khoản và vòng đời kịch bản

**Đã triển khai trong BE** gồm PostgreSQL, xác thực, hồ sơ gia đình, nhân sự, CRUD dự án và quy trình duyệt. Xem [hợp đồng API](../README.md#api). Các màn hình đã có tiếp tục dùng được đường dẫn cũ. Bảng này là danh sách việc cần làm khi ghép và kiểm thử giao diện.

| Luồng | Học sinh và phụ huynh | Biên tập viên | Kiểm duyệt viên | Quản trị viên | Tiêu chí nghiệm thu |
| --- | --- | --- | --- | --- | --- |
| Tài khoản và hồ sơ · BR-001–010, 148–150 | Đăng ký phụ huynh, lưu mã khôi phục, tạo hồ sơ con, sửa biệt danh, thu hồi đồng ý, dừng phiên | Đăng nhập tại cổng nhân sự | Cùng cổng, chỉ hiện chức năng thẩm định | Tạo, đổi vai và khóa nhân sự. Xử lý yêu cầu xóa | Đăng xuất vô hiệu hóa token. Đổi quyền kết thúc phiên cũ. Gia đình A không mở được hồ sơ B |
| Kịch bản · BR-093–105, 107–110, 154 | Chọn truyện theo tuổi và xem đúng phiên bản công khai | Tạo từ mẫu, sửa bản nháp, xử lý lỗi 409, xóa nháp, gửi duyệt | Mở đúng phiên bản được gửi | Xuất bản hoặc thu hồi | Không lặp thẻ, không tự đưa mẫu vào thư viện. Khi hai người cùng lưu, người thứ hai phải tải lại |
| Thẩm định · BR-111–118, 153 | Báo cáo nội dung theo nhóm lý do | Đọc góp ý và gửi lại | Kiểm tra đủ sáu tiêu chí, trả chỉnh sửa có lý do hoặc phê duyệt | Xử lý sự cố và gỡ nội dung | Duyệt và xuất bản tách quyền. Bản thu hồi phải được thẩm định lại |
| Vận hành · BR-119–121, 126, 128 | Xem trạng thái, đặt lại quyền truy cập | Không xem danh sách tài khoản | Không xem dữ liệu riêng | Danh sách phân trang, khóa hoặc mở tài khoản, xóa theo yêu cầu | Mỗi hành động nhạy cảm kiểm tra quyền ở BE, không dùng việc ẩn nút thay cho kiểm tra quyền |

Khi nghiệm thu, thử cả chủ đề do quản trị viên tạo, lịch sử phiên bản, bản sao độc lập, cảnh báo nhạy cảm, nhật ký và trường hợp bị thu hồi quyền.

## Các đợt tiếp theo

| Đợt và phạm vi | BE và dữ liệu | User | Admin theo vai | Điều kiện chốt |
| --- | --- | --- | --- | --- |
| 2 · Thư viện, nhập vai và an toàn. BR-011–034, 151–154 | Dùng API công khai hiện có, thêm tìm kiếm và phân trang, xác nhận độ tuổi theo hồ sơ. Tách lượt chơi, mốc lưu và phiên bản kịch bản khỏi hồ sơ. Chuẩn hóa Chiếc ghế xanh hai vai cho Studio | Hướng dẫn, tìm kiếm, yêu thích, đổi vai, bỏ qua, tạm dừng, chơi tiếp và trợ giúp | Biên tập viên kiểm tra nhánh. Kiểm duyệt viên rà soát hệ quả và cảnh báo. Quản trị viên quản lý phát hành và báo cáo | Thử hai vai, mất mạng, truyện đã gỡ và đổi phiên bản. Lượt đang dở không được tự chuyển sang nhánh mới |
| 3 · Media và lời thoại. BR-095–097, 106–108, 117 | Tách câu thoại, giọng nhân vật, tệp âm thanh, xử lý nền và kiểm soát chi phí theo thiết kế bên dưới | Phát cùng phụ đề, nghe lại, đổi tốc độ, báo khi chưa có giọng | Biên tập viên gán giọng và nghe thử. Kiểm duyệt viên kiểm tra bản đọc theo phiên bản. Quản trị viên xem lỗi và hạn mức | Hai yêu cầu cùng một câu chỉ tạo một lần. Thu hồi truyện ngăn truy cập mới |
| 4 · Phản tư, bài tập và tiến độ. BR-035–050, 160 | Tách lịch sử lượt, kết quả luyện tập, so sánh trước và sau, đề xuất củng cố theo chủ đề | Phản tư tự nguyện, giải thích đáp án, luyện lại, xem hành trình của mình | Biên tập viên soạn mục tiêu. Kiểm duyệt viên kiểm tra câu hỏi. Quản trị viên chỉ xem tổng hợp | Không mặc định lưu lời tâm sự. Điểm bài tập không được dùng để chẩn đoán hoặc xếp hạng trẻ |
| 5 · Đồng hành và thử nghiệm. BR-051–066, 073–077, 087–092, 124–125, 155–159, 161 | Tách hoạt động gia đình, học liệu, nhắc lịch, phiên thử và phiếu hỗ trợ. Tôn trọng cấu hình thông báo | Mời người thân, hướng dẫn 5 phút, gợi ý, phản hồi và lịch hẹn | Biên tập viên viết học liệu. Kiểm duyệt viên rà soát an toàn. Quản trị viên phân công và theo dõi xử lý | Phụ huynh chỉ thấy phạm vi trẻ đồng ý. Khi rút đồng ý, phiên và chia sẻ phải dừng |
| 6 · Báo cáo và vận hành. BR-119–121, 124–138 | Tách báo cáo khỏi API danh sách. Tổng hợp lượt bắt đầu, hoàn thành, quay lại, kênh, hoạt động gia đình, nhật ký và cấu hình | Xem lựa chọn riêng tư và lịch sử yêu cầu | Biên tập viên xem trạng thái nội dung. Kiểm duyệt viên xem báo cáo thuộc phạm vi. Quản trị viên xuất số liệu tổng hợp | Không xuất tên trẻ, câu trả lời riêng hoặc token. Phân biệt ý định trả phí và giao dịch đã đối soát |
| 7 · Thành tích. BR-067–072 | Sổ điểm theo sự kiện hoàn thành, chống cộng lặp, nhiệm vụ, huy hiệu và cấp độ | Avatar, bộ sưu tập và nhiệm vụ | Biên tập viên đề xuất nhiệm vụ. Kiểm duyệt viên rà soát động cơ. Quản trị viên cấu hình | Không tính điểm theo cảm xúc, không phạt khi bỏ qua |
| 8 · Gói và thanh toán. BR-078–086, 122–123, 135–137 | Gói, quyền nội dung, mã ưu đãi, giao dịch, nâng cấp, hủy gia hạn. Chọn nhà cung cấp và kiểm thử webhook trong môi trường thử | Chỉ phụ huynh mua và xem hóa đơn | Quản trị viên quản lý gói và đối soát. Hai vai nội dung không xử lý thanh toán | Chặn trẻ mua gói, không ghi có hai lần khi nhận lại webhook, kiểm tra hoàn tiền trước phát hành |
| 9 · Trường học. BR-139–147 | Bổ sung tổ chức, lớp, giáo viên, quản lý trường, sự đồng ý, giao bài và giấy phép | Trẻ xem bài của mình. Gia đình chủ động cho phép tham gia | Cổng trường và lớp có quyền độc lập. Quản trị viên phê duyệt tổ chức | Kiểm tra chéo tổ chức, lớp và gia đình. Báo cáo lớp ưu tiên tổng hợp |

## Thiết kế dự kiến cho giọng AI

1. Phiên bản kịch bản gắn với các câu thoại theo mã cảnh, thứ tự câu và nhân vật. Bảng phân vai lưu nhà cung cấp, mã giọng, phiên bản mô hình và cấu hình đọc.
2. Tạo khóa dùng lại từ nội dung câu đã chuẩn hóa, ngôn ngữ, giọng, phiên bản mô hình và thông số ảnh hưởng đến kết quả. Đặt ràng buộc duy nhất cho khóa. Khi biên tập một câu, chỉ tạo lại phần thay đổi.
3. PostgreSQL lưu quan hệ câu với bản âm thanh, trạng thái, thời lượng và mã đối tượng. Kho đối tượng riêng lưu dữ liệu âm thanh. Hàng đợi có số lần thử lại giới hạn và khóa chống chạy đồng thời. Không đưa MP3 vào Git.
4. Luồng dự kiến gồm `GET /staff/projects/:id/lines`, `PUT /staff/projects/:id/casting`, `POST /staff/projects/:id/renders` và `GET /staff/renders/:id`. Mọi thao tác ghi kiểm tra phiên bản. Mỗi lần phát kiểm tra lại quyền truy cập kể cả khi đã có âm thanh.
5. Khi chơi, tải trước câu kế tiếp và hiển thị chữ theo sự kiện bắt đầu phát. Nếu dịch vụ lỗi, vẫn cho phép đọc và tiếp tục. Bản nháp hoặc nội dung AI tạo không tự xuất bản.

## Cách làm song song

- Chốt đường dẫn, quyền, mẫu JSON và mã lỗi trước mỗi đợt. User và Admin dùng cùng hợp đồng OpenAPI để xây màn hình trong khi BE làm migration, service và kiểm thử.
- Mỗi màn hình cần trạng thái chờ, dữ liệu trống, lỗi quyền, hết phiên và thử lại. Với thao tác ghi có phiên bản, kiểm tra xung đột và giữ phần người dùng đang sửa.
- Trước khi ghép nhánh, chạy kiểm thử API trên DB riêng, kiểm tra cả tài khoản được phép và bị từ chối, sau đó kiểm tra trên trình duyệt với dữ liệu giả.
- Các mục tiêu cần đo theo NFR gồm tải trang p95 tối đa 3 giây với 4G mô phỏng, phản hồi chuyển cảnh đã tải tối đa 1 giây, 50 phiên đồng thời, API đọc p95 tối đa 2 giây, màn hình 360/768/1280 px, phụ đề, bàn phím, khả năng tự hoàn thành luồng, sao lưu và diễn tập phục hồi. Đây là tiêu chí nghiệm thu dự kiến.
