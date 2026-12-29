# SAMI · Cơ sở dữ liệu và cấu trúc BE

## Mở cơ sở dữ liệu trên máy cá nhân

Chạy lệnh từ `be`. Dùng Docker Desktop với Linux containers, Node.js từ 22.18 và npm.

```powershell
npm.cmd ci
npm.cmd run db:local
npm.cmd run migration:show
npm.cmd run db:seed
npm.cmd run dev
```

- `db:local` dùng project Docker Compose `sami`, tạo các mật khẩu còn thiếu trong `be/.env` và khởi động PostgreSQL 17. Sau khi DB sẵn sàng, lệnh chạy migration và khởi động PostgREST.
- `db:seed` là bước tùy chọn. Hàm tạo ba bản nháp cho nhóm nội dung nằm ở `src/database/seeds/relational/project/project.seed.ts`. Chạy lại sẽ bỏ qua mã hoặc tên đã có. Dữ liệu mới ở trạng thái nháp nên danh mục công khai vẫn trống.
- Để thử giao diện với cả ba truyện, xem [cách tạo dữ liệu minh họa](local.md). Không chạy lệnh mô phỏng duyệt với nội dung dùng cho trẻ thật.
- Mở [Swagger](http://127.0.0.1:3000/api/docs) để thử API. Nếu hai giao diện đang trỏ tới Vercel, đặt `API_ORIGIN=http://127.0.0.1:3000` trong `fe/user/.env.local` và `fe/admin/dashboard/.env.local`, rồi khởi động lại từng ứng dụng Next.js.
- Trong DBeaver hoặc pgAdmin, chọn PostgreSQL, máy chủ `127.0.0.1`, cổng `55432`, database `sami`, người dùng `sami_app`, mật khẩu là giá trị `SAMI_PASSWORD` trong `be/.env`. Mở **Schemas → public → Tables** và bấm Refresh. Không dùng tài khoản của PostgREST để quản lý bảng.
- `sami_migrations` lưu lịch sử thay đổi cấu trúc. Cơ sở dữ liệu tạo mới có 23 bảng nghiệp vụ và 1 bảng lịch sử. DB đã chạy bản Core đầu tiên vẫn giữ bản ghi lịch sử ban đầu. Các migration tách bảng nhận diện những bảng cũ và giữ dữ liệu hiện tại.
- Kiểm tra nhanh bằng các lệnh sau.

```powershell
docker compose ps
docker compose exec -T postgres psql -U postgres -d sami -c "\dt public.*"
docker compose exec -T postgres psql -U postgres -d sami -c "SELECT id, status, revision FROM projects"
Invoke-RestMethod http://127.0.0.1:53001/published
```

Dùng `docker compose stop` để dừng. Khởi động lại bằng `docker compose start`. Không xóa volume `sami_sami_data` hoặc đổi mật khẩu trong file sau khi khởi tạo rồi kỳ vọng DB tự cập nhật. Các mật khẩu khởi tạo chỉ được dùng khi tạo volume mới.

## Bảng và module

| Bảng | Module phụ trách | Dữ liệu và phạm vi |
| --- | --- | --- |
| `roles` | roles | Năm mã vai trò và cổng đăng nhập. Guard và quy tắc nghiệp vụ kiểm tra quyền ở máy chủ |
| `reader_accounts` | users | Một dòng mỗi người, liên kết con qua parent_id, khóa tìm kiếm tên đăng nhập, hồ sơ mã hóa. Danh sách quản trị chỉ đọc ID, vai trò, trạng thái và thời gian |
| `reader_sessions` | session | Mã băm token của phụ huynh hoặc học sinh, chủ sở hữu và thời hạn |
| `staff_accounts` | employees | Nhân sự do quản trị viên tạo. Ba tài khoản gốc dùng cấu hình môi trường |
| `staff_sessions` | session | Phiên của tài khoản gốc và nhân sự bổ sung. Thay đổi quyền thu hồi phiên của người bị thay đổi |
| `topics` | topics | Danh mục chủ đề, khóa ngoại cho dự án |
| `projects` | projects | Mã, phiên bản hiện tại, trạng thái, metadata, thời điểm xóa mềm. Danh sách không tải toàn bộ cảnh |
| `project_versions` | projects | Một bản chụp JSONB cho từng cặp project_id và revision, gồm cảnh, lời thoại và phân vai. Ghi trong cùng giao dịch với dự án |
| `studio_drafts` | studio | Bản nháp thử chung của Studio, tách khỏi kịch bản đang thẩm định |
| `content_reports` | content-reports | Báo cáo về nội dung. Kiểm duyệt viên chỉ đọc nhóm an toàn |
| `family_tickets` | support | Phiếu phản hồi và hỗ trợ gia đình, nội dung mã hóa |
| `learning_attempts` | game | Lượt học theo trẻ và kịch bản, trạng thái hoàn thành, dữ liệu đường đi mã hóa |
| `family_activities` | companion | Ghi nhận hoạt động đồng hành theo gia đình, nội dung mã hóa |
| `voice_clips` | speech | Âm thanh tạo theo lời thoại và cấu hình giọng, chỉ cấp sau khi kiểm tra quyền |
| `service_plans` | billing | Gói, giá và thời hạn sử dụng |
| `subscriptions` | billing | Quyền sử dụng của gia đình và lựa chọn gia hạn |
| `payments` | billing | Lịch sử giao dịch, nhận diện yêu cầu lặp và giao dịch mô phỏng |
| `runtime_settings` | settings | Thông báo và các tính năng được bật trên hệ thống |
| `organizations` | schools | Đơn vị và hiệu lực giấy phép |
| `classrooms` | schools | Lớp thuộc đơn vị và mã tham gia |
| `enrollments` | schools | Liên kết trẻ với lớp sau khi phụ huynh đồng ý |
| `assignments` | schools | Kịch bản giao cho lớp và học liệu chia sẻ |
| `audit_events` | audit-logs | Người thao tác, hành động, mã đối tượng và thời gian |

Trong mỗi module, controller tiếp nhận yêu cầu, DTO kiểm tra dữ liệu, service xử lý nghiệp vụ. Phần PostgreSQL đặt dưới `infrastructure/persistence/relational`. Mỗi bảng có tệp `entities/*.entity.ts` riêng. Khi có sự khác nhau giữa mô hình dữ liệu và nghiệp vụ, dùng `mappers` để chuyển đổi. Những truy vấn liên bảng sử dụng cùng EntityManager trong giao dịch. Các API tổng quan cũ ở `staff` vẫn kết hợp dữ liệu để tương thích với dashboard.

Mỗi tệp tạo bảng nằm trong `src/database/migrations`. Các thay đổi liên kết hoặc bổ sung cột có migration riêng. Mỗi migration mới cần thêm vào `src/database/migrations/index.ts`, entity mới cần đăng ký tại `src/database/entities.ts` và module của nghiệp vụ. Cấu hình chung nằm tại `src/database/config/database.config.ts`. Tắt tự đồng bộ schema và không chạy migration trong mỗi request.

### Phạm vi lưu trữ hiện tại

- Tài khoản đăng ký, phiên, kịch bản, lịch sử và phiếu hỗ trợ lưu bền trong PostgreSQL. Hai tài khoản dùng thử gia đình sử dụng bộ nhớ riêng. Các bài kiểm thử tương thích cũ có kho tệp cô lập.
- Tùy chọn nằm trong hồ sơ mã hóa. Lượt học và hoạt động gia đình có bảng riêng. Dữ liệu trong hồ sơ phiên bản cũ được đọc tương thích và chuyển khi ghi. Giữ nguyên `FAMILY_DATA_KEY` khi khôi phục.
- Mã và cấu hình giọng nằm trong phiên bản kịch bản. `voice_clips` lưu bộ đệm có giới hạn trong PostgreSQL. Không cần đưa tệp MP3 vào giao diện.
- PostgREST dùng [vai trò truy cập riêng](https://docs.postgrest.org/en/stable/references/auth.html) với quyền SELECT trên view `sami_api.published`. View không cấp quyền vào bảng nghiệp vụ. Hai giao diện gọi NestJS tại cổng 3000.

## Kiểm thử và triển khai

### Chuyển ba truyện mẫu từ Docker sang Neon cho bản demo

Giữ nguyên `be/.env` với kết nối Docker. Trong PowerShell ở thư mục `be`, chạy `.\scripts\connect-neon.ps1` rồi copy URL trực tiếp từ Neon khi được nhắc. Kiểm tra đúng máy chủ và database `neondb`. Chạy `npm.cmd run migration:show` và hoàn tất các migration còn thiếu bằng `npm.cmd run migration:run`. Nếu đã kết nối và chạy migration trong cùng terminal, tiếp tục ngay với lệnh sau.

```powershell
npm.cmd run db:transfer
```

Kiểm tra máy chủ đích, tên và số lượng truyện. Enter để dừng, hoặc nhập `CHUYEN` để ghi. Lệnh giữ trạng thái đã xuất bản trong bản demo, lịch sử từng phiên bản và bộ đệm âm thanh khớp các câu trong truyện hoặc câu nghe thử chuẩn. Việc duyệt mẫu local là mô phỏng. Chỉ dùng cho DB demo. Chế độ `VIENEU_MODE=device` vẫn dùng giọng của trình duyệt.

Không chạy `db:seed` trên đích trước khi chuyển. Lệnh bỏ qua bản trùng khớp, dừng nếu truyện đích khác với nguồn và không chuyển tài khoản, phiên hoặc dữ liệu gia đình. Một giao dịch ghi toàn bộ danh mục. Nếu mất kết nối, kiểm tra lại `SELECT id, title, revision FROM sami_api.published;` trên Neon trước khi thử lại. Đóng terminal sau khi xong để tránh dùng nhầm URL online khi phát triển local.

### Kiểm thử database

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run test:db
```

`test:db` chỉ chạy với Docker cục bộ. Bộ kiểm thử tự tạo một DB có tên ngẫu nhiên, kiểm tra đăng nhập, quyền, phiên sau khởi động lại, CRUD, xung đột phiên bản, duyệt, xuất bản, thu hồi, rollback và tạo lại lược đồ. DB thử được xóa ở cuối. Không dùng lệnh này cho DB dùng chung.

Trước khi deploy, sao lưu DB và giữ riêng `FAMILY_DATA_KEY`. Cấp quyền cho người chạy migration tạo bảng và schema `sami_api`. Cấu hình `DATABASE_URL` của database đích trong môi trường chạy lệnh, chạy `npm run migration:run` một lần rồi kiểm tra `npm run migration:show`. Dùng cùng cơ sở dữ liệu cho các phiên bản NestJS. Không chạy `db:local` trên Vercel. Đặt biến `API_ORIGIN` của hai giao diện về NestJS.

`npm run migration:revert` hoàn tác migration cuối, có thể xóa dữ liệu của bảng. Chỉ dùng sau khi kiểm tra bản sao lưu và phạm vi ảnh hưởng. Không sửa migration đã phát hành. Nếu đã có nội dung trên dịch vụ cũ, cần xuất và chuyển dữ liệu riêng. Không có cơ chế tự sao chép từ Vercel hay kho tệp cũ.
