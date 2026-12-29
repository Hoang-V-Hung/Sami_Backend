# SAMI · Hướng dẫn chạy thử trên máy cá nhân

Ngày kiểm tra 29/12/2026. Thư mục làm việc `E:\12giay`. Dùng Node.js 22.18 trở lên và Docker Desktop với Linux containers.

| Cổng | Mở nhanh | Khi cần chạy lại |
| --- | --- | --- |
| 3000 | [Kiểm tra NestJS và PostgreSQL](http://127.0.0.1:3000/api/health) · [Swagger](http://127.0.0.1:3000/api/docs) | Trong `be` chạy `npm.cmd run db:local` rồi `npm.cmd run dev` |
| 3001 | [Đăng nhập nhân sự](http://127.0.0.1:3001/signin) | Trong `fe/admin/dashboard` chạy `npm.cmd run dev` |
| 30002 | [Dấu Chân](http://127.0.0.1:30002/) | Trong `fe/user` chạy `npm.cmd run dev` |

Mỗi dịch vụ chạy trong một cửa sổ PowerShell riêng. Chỉ khởi động dịch vụ đã dừng. Khi cài lần đầu, chạy `npm.cmd ci` ở từng thư mục. Cả hai file `.env.local` dùng `API_ORIGIN=http://127.0.0.1:3000`. Cổng gia đình chuyển tiếp các API công khai và gia đình. Cổng nhân sự chuyển tiếp các API `staff`, `studio` và `speech`. Khởi động lại Next.js khi đổi biến.

Xem [cấu trúc 23 bảng nghiệp vụ](database.md) và [biến môi trường](../README.md). PostgreSQL dùng 55432. [PostgREST](http://127.0.0.1:53001/published) dùng 53001 và chỉ đọc danh mục. Giữ an toàn khóa mã hóa trong `be/.env`. Không dùng dữ liệu nhận diện thật để thử.

## Mở truyện

Dùng **Chơi ngay** hoặc **Thư viện**. Cả hai lấy dữ liệu từ [cùng danh mục](http://127.0.0.1:3000/api/published). Trên máy hiện có *Chiếc ghế xanh*, *Gọi tên cảm xúc* và *Lắng nghe để hiểu*. Mỗi truyện có ba chương và có thể đổi giữa Minh và An. Lời kể và hội thoại dùng khung dưới màn hình. VieNeu chạy local, tạo tiếng từ văn bản khi cần. Lần đầu có thể chờ mô hình. Có thể tắt loa hoặc chọn **Nghe lại**.

Trên DB mới có hai cách chuẩn bị dữ liệu.

- Chạy `npm.cmd run db:seed` trong `be` để tạo các bản nháp rồi thực hiện quy trình ba vai trò.
- Chỉ để trình diễn trên Docker SAMI local, `npm.cmd run db:demo` tạo mẫu còn thiếu và mô phỏng gửi, duyệt, xuất bản các bản nháp mẫu nguyên bản ở phiên bản 1. Các bước có tên người thực hiện bắt đầu bằng “Demo”. Truyện cũ *Chiếc ghế xanh* ở đúng bản mẫu một vai được chuyển thành hai vai trước khi gửi. Không ghi đè bản đã biên tập. Chuyên gia vẫn cần thẩm định trước khi sử dụng với trẻ thật.

## Kiểm tra năm vai trò

| Vai trò | Tài khoản local | Hành trình gợi ý |
| --- | --- | --- |
| Học sinh | `be.minh` / `SamiMinh@12` | Mở một truyện, chọn vai, xem hệ quả, thử góc nhìn khác, luyện tập. Mở Hành trình và Thành tích |
| Phụ huynh | `phuhuynh` / `SamiMe@12` | Chọn chủ đề, mở học liệu, xem câu hỏi gợi ý, cùng chơi và ghi nhận hoạt động |
| Biên tập viên | `bientap` | Tạo hoặc nhân bản, sửa nội dung và giáo dục, thử giọng, xem trước, gửi duyệt |
| Kiểm duyệt viên | `kiemduyet` | Đối chiếu bản gửi với sáu tiêu chí, yêu cầu sửa hoặc phê duyệt. Rà soát báo cáo an toàn |
| Quản trị viên | `quantri` | Xuất bản bản đã duyệt, kiểm tra trang người chơi, thu hồi. Vào [Vận hành](http://127.0.0.1:3001/admin?page=operations) quản lý nhân sự, quyền, hồ sơ, hỗ trợ, lớp, gói, thống kê, cấu hình và nhật ký |

Mật khẩu ba tài khoản nhân sự lấy lần lượt từ `STAFF_EDITOR_PASSWORD`, `STAFF_REVIEWER_PASSWORD`, `STAFF_ADMIN_PASSWORD` trong `be/.env`. Nếu không đặt, mặc định local là `12giay-demo`. Dùng các thẻ riêng để thử vai trò khác nhau.

Hai tài khoản gia đình mẫu dùng chung bộ nhớ và chỉ mở một phần chức năng. Để thử đầy đủ, chọn **Đăng ký phụ huynh**, lưu mã khôi phục, thêm con bằng mật khẩu riêng rồi đăng nhập vào tài khoản con. Thử chia sẻ hoặc giữ riêng tiến độ, dừng đồng ý, đăng ký buổi thử, tham gia lớp bằng mã và yêu cầu xóa. Thu hồi đồng ý sẽ ngắt quyền của con. Dùng tài khoản thử mới cho các thao tác xóa.

## Đối chiếu danh sách chức năng

Tra cứu từng mã, ưu tiên và giai đoạn trong **Danh sách chức năng** của quản trị. Các nhóm dưới đây là phạm vi chạy thử, chưa phải biên bản nghiệm thu toàn bộ 161 mục.

| Mã BR | Nơi kiểm tra |
| --- | --- |
| 001–020 | Đăng ký, đăng nhập, khôi phục, hồ sơ, đồng ý, thư viện, tìm kiếm và bộ lọc |
| 021–050 | Nhập vai, nhánh lựa chọn, tạm dừng, luyện tập, lịch sử, gợi ý tiếp theo |
| 051–077 | Đồng hành, hướng dẫn theo chủ đề, hoạt động 5 phút, thành tích, thông báo và nhắc lịch trong ứng dụng |
| 078–092 | Gói gia đình, mã `SAMI20`, giao dịch mô phỏng, phản hồi, báo cáo và hỗ trợ |
| 093–118 | Chủ đề, Studio, phân vai, cảnh và nhánh, câu hỏi, hướng dẫn, kiểm duyệt và phát hành |
| 119–138 | Tài khoản, quyền, cấu hình, nhật ký, xử lý yêu cầu, chỉ số và CSV tổng hợp |
| 139–147 | Quản trị tạo tổ chức, cấp phép, tạo lớp và giao truyện. Phụ huynh xác nhận tham gia. Ẩn kết quả tổng hợp của nhóm dưới năm trẻ |
| 148–154 | Khôi phục tài khoản trẻ, rút đồng ý, chia sẻ, cảnh báo, trợ giúp và xử lý sự cố nội dung |
| 155–161 | Nhu cầu gia đình, buổi thử, phản hồi tự nguyện, câu hỏi trước và sau, sử dụng lại và ý định chi trả |

## Giới hạn khi chạy thử

- Giao dịch là mô phỏng, không thu tiền. Doanh thu thực tách riêng. Chưa kết nối cổng thanh toán hoặc xử lý kỳ thu tự động.
- Nhóm trường học ở mức thử với quản trị viên vận hành. Chưa cấp cổng riêng cho giáo viên hay người quản lý trường. Học liệu dùng nội dung mẫu trong ứng dụng, chưa có thư viện video riêng.
- Mục **Cấu hình → Tình trạng máy chủ** tổng hợp lỗi HTTP 5xx theo nhóm dịch vụ từ lần khởi động API gần nhất. Quản trị viên chủ động kiểm tra. Chưa có cảnh báo ngoài ứng dụng hay giám sát tập trung.
- Chỉ dùng HTTP trên loopback. Trước phát hành cần cấu hình môi trường bảo mật, lịch sao lưu và khôi phục kèm khóa. Cần kiểm thử Safari, thiết bị thật, khả năng tiếp cận, thẩm định chuyên môn và thử với gia đình có đồng ý. Chưa có bằng chứng về hiệu quả học tập hoặc thay đổi hành vi.

## Kiểm tra kỹ thuật đã chạy

- Cả ba ứng dụng qua lint, kiểm thử và biên dịch. Chạy `npm.cmd run lint`, `npm.cmd test` và `npm.cmd run build` trong từng thư mục. Kết quả có 49 kiểm thử BE, 32 người chơi và 12 quản trị. `npm.cmd run test:db` trong `be` chạy thêm 10 nhóm với PostgreSQL riêng rồi xóa DB thử. Khi sửa mã dùng chung, chạy `npm.cmd run shared:sync` từ `fe/user`.
- Chrome đã chạy cả hai vai ở ba truyện đến phần luyện tập, đăng ký gia đình, thêm con, mô phỏng mua gói, hủy gia hạn và yêu cầu xóa. Đã thử chuỗi nhân bản, chỉnh sửa, gửi duyệt, phê duyệt, xuất bản, thu hồi và xóa mềm bản QA. Đã mô phỏng mất mạng khi ghi tiến độ và khi lưu kết quả luyện tập, thử ghi lại thành công và mở lại ba lựa chọn từ Hành trình. Edge đã chạy ba truyện ở ba chiều rộng 360, 768 và 1280 px.
- Chrome trên máy phát triển, bản build Next.js, cửa sổ 360 × 760, CPU giảm tốc 3 lần, mạng mô phỏng 10 Mbps tải xuống và 4 Mbps tải lên, độ trễ 70 ms. Từ điều hướng tới nút Chơi ngay hiển thị có p95 610 ms qua 20 lượt xóa cache. Từ xác nhận lựa chọn đến hiển thị bước kế tiếp ở truyện đã tải có p95 54 ms qua 30 lượt. Không đo thời gian chờ tạo giọng mới trong chỉ số này.
- 50 phiên phụ huynh độc lập cùng ghi hồ sơ trong DB thử. Sau khi khởi động lại API, 50 lượt đọc đồng thời trả về đúng hồ sơ, p95 268 ms ở lần kiểm tra cuối. Đây là phép thử API local, chưa mô phỏng 50 trình duyệt cùng tạo giọng.
- Đã chạy `pg_dump` và `pg_restore` với DB tạm, đối chiếu số bảng, số kịch bản, phiên bản, tài khoản, đoạn tiếng và danh mục công khai. Phiên phục hồi mẫu mất khoảng 4 giây. DB và tệp tạm đã được xóa. Đây là diễn tập với dữ liệu nhỏ, chưa xác nhận RPO hay RTO cho hệ thống thật.
