# Backend 12 Giây

Ứng dụng NestJS 11 chạy trên Node.js từ 22.18.0. Một máy chủ phục vụ cổng người chơi và cổng quản trị. Mỗi tài khoản quản trị có một vai trò do máy chủ xác định.

[Chạy thử năm vai trò, xem phạm vi và kết quả kiểm thử local](docs/local.md)

## PostgreSQL và REST API

[Kiến trúc và quản lý cơ sở dữ liệu](docs/database.md) · [Kế hoạch BE, User và Admin theo 161 chức năng](docs/roadmap.md)

Máy phát triển dùng Docker Compose cho PostgreSQL và PostgREST. NestJS xử lý đăng nhập, phân quyền và các thao tác ghi. Cổng PostgREST cục bộ chỉ cho đọc danh mục đã phát hành.

## Triển khai bản demo trên Vercel

Dùng repo `be`, thư mục gốc `./` và cấu hình mặc định của [NestJS trên Vercel](https://vercel.com/docs/frameworks/backend/nestjs). Đặt các biến dưới đây trong dự án API, thay hai tên miền bằng địa chỉ gốc của hai giao diện.

```dotenv
FRONTEND_ORIGIN=https://choi.example.com
ADMIN_ORIGIN=https://admin.example.com
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
FAMILY_DATA_KEY=
STAFF_EDITOR_PASSWORD=
STAFF_REVIEWER_PASSWORD=
STAFF_ADMIN_PASSWORD=
FAMILY_DEMO_ENABLED=false
VIENEU_ENABLED=true
VIENEU_MODE=trial
```

Trên cả hai dự án Next.js đặt `API_ORIGIN` bằng URL máy chủ NestJS, không thêm `/api`. Triển khai lại khi thay đổi biến môi trường. Mở `/api/speech` để kiểm tra `enabled`, `mode` và danh mục giọng hiện tại.

### Đọc kịch bản mới trên Vercel

Biên tập viên chọn giọng, lưu nội dung trong Studio và nghe thử. Sau khi được duyệt và xuất bản, người chơi có thể nghe kịch bản ngay. Không cần chạy Python, xuất MP3, thay đổi Git hay triển khai lại cho từng truyện.

- `VIENEU_MODE=trial` dùng [API miễn phí của VieNeu](https://docs.vieneu.io/docs/cloud-api/free-no-account). Hạn mức thấp và dùng chung theo mạng. Khi gặp giới hạn, backend yêu cầu trình duyệt dùng giọng tiếng Việt cài trên thiết bị nếu có.
- `VIENEU_MODE=cloud` cần `VIENEU_API_KEY` từ [VieNeu Developer](https://www.vieneu.io/#/developer). Chỉ đặt khóa ở backend. Dịch vụ tính phí theo gói tài khoản. Không dùng tiền tố `NEXT_PUBLIC_` cho khóa này.
- Ở cả hai chế độ, từng câu đã kiểm tra và mã giọng được gửi đến VieNeu Cloud, gồm cả bản nháp được nghe thử. Chỉ sử dụng khi có quyền gửi nội dung. Máy chủ không gửi mã phiên hay toàn bộ tài liệu. Bảng phân vai v4 ở `src/speech/cloud.ts`.
- `VIENEU_MODE=device` chỉ kiểm tra văn bản và quyền. Trình duyệt đọc bằng giọng tiếng Việt cài cục bộ nếu có. Chế độ này không dùng VieNeu.
- Khi không đặt `VIENEU_MODE`, backend trên Vercel mặc định dùng `device`. Chọn `trial` hoặc `cloud` để đọc bằng VieNeu Cloud.

Dùng PostgreSQL mà Vercel truy cập được và cấu hình TLS theo nhà cung cấp. Dùng URL kết nối trực tiếp tới DB đích khi chạy `npm run migration:run` trước khi deploy. Khai báo `DATABASE_URL` trong môi trường BE. Không sao chép địa chỉ Docker trên máy cá nhân lên Vercel. Đặt cùng `FAMILY_DATA_KEY` cho mọi instance kết nối cùng DB. Không chạy seed mẫu trên production. Dữ liệu từ thư mục tạm cũ hoặc DB local không tự chuyển lên môi trường này.

## Chạy trên máy cá nhân

Mở Docker Desktop rồi chạy trong PowerShell tại thư mục `be`. Lệnh `db:local` bổ sung các biến local còn thiếu trong `.env` và chạy migration. Nếu cần ba bản nháp mẫu, chạy thêm `db:seed`. Python chỉ cần khi dùng VieNeu cục bộ.

```powershell
npm.cmd ci
if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
npm.cmd run db:local
npm.cmd run db:seed
npm.cmd run dev
```

Mở [Swagger](http://127.0.0.1:3000/api/docs), [OpenAPI JSON](http://127.0.0.1:3000/api/openapi.json) hoặc [danh mục xuất bản](http://127.0.0.1:3000/api/published). Danh mục mới sẽ trống tới khi quản trị viên xuất bản truyện. Cài VieNeu local bằng `npm.cmd run voice:setup` nếu cần.

| Ứng dụng | Địa chỉ mặc định | Thư mục |
| --- | --- | --- |
| Người chơi và phụ huynh | [127.0.0.1:30002](http://127.0.0.1:30002) | [fe/user](../fe/user/README.md) |
| Quản trị, biên tập và kiểm duyệt | [127.0.0.1:3001](http://127.0.0.1:3001/signin) | [fe/admin/dashboard](../fe/admin/dashboard/README.md) |
| API | [127.0.0.1:3000/api/docs](http://127.0.0.1:3000/api/docs) | `be` |

Hai ứng dụng giao diện chạy riêng. Cả ba tài khoản nhân sự đăng nhập trên cùng cổng 3001.

## Tài khoản gia đình dùng thử

Mở [trang người chơi](http://127.0.0.1:30002/), chọn **Đăng nhập** và nhập một trong hai tài khoản sau. Trên form không có mật khẩu điền sẵn.

| Vai trò | Tên đăng nhập | Mật khẩu |
| --- | --- | --- |
| Phụ huynh · Mẹ Minh | `phuhuynh` | `SamiMe@12` |
| Học sinh · Minh, 12 tuổi | `be.minh` | `SamiMinh@12` |

Hai tài khoản đã liên kết. Đăng nhập phụ huynh, vào **Hồ sơ con** và gửi gợi ý truyện. Sau đó đăng xuất và đăng nhập học sinh để xem **Hành trình**. Học sinh có thể bật **Hồ sơ và riêng tư → Chia sẻ tiến độ với phụ huynh**.

Hoạt động mẫu được dùng chung trong bộ nhớ của một tiến trình NestJS và mất khi máy chủ khởi động lại. Không nhập thông tin thật. Để thêm con, quản lý mật khẩu hoặc lưu hoạt động riêng, chọn **Đăng ký phụ huynh** bằng tên đăng nhập khác.

Bản chạy cục bộ bật sẵn tài khoản mẫu. Có thể tắt bằng `FAMILY_DEMO_ENABLED=false` ở BE. Trên production và Vercel, chỉ bật cho bản thử bằng `FAMILY_DEMO_ENABLED=true` ở BE. Trang chơi phải kết nối API qua `API_ORIGIN`. Các phiên bản máy chủ khác nhau không chia sẻ trạng thái dùng thử.

## Hồ sơ gia đình

Phụ huynh đăng ký ở cổng người chơi, giữ mã khôi phục một lần rồi thêm hồ sơ con. Khi đăng xuất hoặc rút đồng ý, máy chủ thu hồi phiên. Hiệu lực phiên tối đa 8 giờ.

Mỗi hồ sơ gia đình được mã hóa riêng. Mật khẩu đăng ký dùng scrypt với muối ngẫu nhiên. DB lưu giá trị băm của token. Cần giữ đúng khóa `FAMILY_DATA_KEY` khi chuyển máy hoặc phục hồi.

Trên production, khai báo `FAMILY_DATA_KEY` gồm 64 ký tự hex ngẫu nhiên, cùng `STAFF_ADMIN_PASSWORD`, `STAFF_EDITOR_PASSWORD`, `STAFF_REVIEWER_PASSWORD` riêng biệt ở môi trường NestJS. Tài khoản gốc thiếu mật khẩu sẽ không đăng nhập được. Dùng HTTPS và kho bí mật khi triển khai. Chỉ dùng hồ sơ giả để thử nghiệm.

### Đăng ký và đăng nhập qua API

Gửi JSON với `Content-Type: application/json`. Máy chủ xác định vai trò theo tài khoản. Các yêu cầu có phiên dùng `Authorization: Bearer <token>`.

| Yêu cầu | Nội dung JSON | Kết quả |
| --- | --- | --- |
| `POST /api/family/register` | `{"identity":"me.may","password":"ViDuMeMay@12","name":"Mẹ Mây","guardian":true}` | HTTP 201, trả về `token`, `profile` và mã `recovery` chỉ hiển thị một lần |
| `POST /api/family/children` | `{"identity":"be.may","password":"ViDuBeMay@12","name":"Mây","age":12,"guardian":true}` | Cần phiên phụ huynh riêng. HTTP 201, trả về hồ sơ phụ huynh đã có con |
| `POST /api/login` | `{"identity":"be.may","password":"ViDuBeMay@12"}` | HTTP 200, trả về `token` và `profile` của phụ huynh hoặc học sinh |
| `GET /api/family` | Không cần thân yêu cầu | Trả về hồ sơ theo phiên |
| `POST /api/family/logout` | `{}` | Thu hồi phiên hiện tại |

Tên đăng nhập dài 4–32 ký tự, bắt đầu bằng chữ không dấu hoặc số. Mật khẩu dài 8–128 ký tự. Học sinh từ 10 đến 15 tuổi dùng mật khẩu riêng khác phụ huynh. Luồng cũ `PUT /api/family` với `action: "child"` vẫn dùng cùng quy tắc tạo hồ sơ.

## Tài khoản nhân sự mẫu

Khi chạy local và chưa đặt biến mật khẩu tương ứng, mật khẩu mặc định là `12giay-demo`. Giá trị `STAFF_*_PASSWORD` đã cấu hình được ưu tiên. Các tài khoản này dùng cho bản minh họa cục bộ. Không nhập thông tin cá nhân thật.

| Tên đăng nhập | Vai trò | Quyền chính |
| --- | --- | --- |
| `bientap` | Biên tập viên | Tạo, sửa, gửi duyệt kịch bản |
| `kiemduyet` | Kiểm duyệt viên | Xem kịch bản đã gửi duyệt, yêu cầu sửa, phê duyệt |
| `quantri` | Quản trị viên | Quản trị tài khoản, hỗ trợ, xuất bản và thu hồi. Kiểm duyệt viên quyết định thẩm định |

Đăng nhập quản trị nhận `identity`, `password` và tùy chọn `remember` kiểu boolean. Khi bật, trình duyệt nhận cookie HttpOnly và mã công khai `sessionId` để gửi trong tiêu đề `Authorization` dạng `Session <sessionId>` qua cổng quản trị. Khi tắt, API giữ định dạng token Bearer hiện có. Máy chủ từ chối yêu cầu có thêm trường `role`. Phiên nhân sự được lưu trong PostgreSQL, có hiệu lực tối đa 8 giờ. Đăng xuất, khóa nhân sự hoặc đổi vai trò của tài khoản bổ sung sẽ thu hồi phiên tương ứng.

Máy chủ chặn đăng nhập nhân sự từ trang người chơi qua `StaffLoginGuard`. Yêu cầu có `Origin` trùng với `FRONTEND_ORIGIN`, `http://localhost:30002` hoặc `http://127.0.0.1:30002` nhận HTTP 403. Có thể đăng nhập từ cổng quản trị hoặc gọi API trực tiếp như ví dụ bên dưới.

Để thử đăng nhập và xem các kịch bản được phép truy cập, chạy trong cửa sổ PowerShell thứ hai.

```powershell
$api = 'http://127.0.0.1:3000/api'
$body = @{ identity = 'bientap'; password = '12giay-demo' } | ConvertTo-Json
$session = Invoke-RestMethod -Method Post -Uri "$api/staff/login" -Body $body -ContentType 'application/json'
$headers = @{ Authorization = "Bearer $($session.token)" }
(Invoke-RestMethod -Uri "$api/staff" -Headers $headers).projects
Invoke-RestMethod -Method Post -Uri "$api/staff/logout" -Headers $headers
```

## Biến môi trường

Máy chủ đọc `be/.env` khi khởi động. Sau khi thay đổi, khởi động lại máy chủ.

| Biến | Giá trị mặc định | Ý nghĩa |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Tên máy hoặc IP lắng nghe |
| `PORT` | `3000` | Cổng API, từ 1 đến 65535 |
| `FRONTEND_ORIGIN` | `http://localhost:30002` | Địa chỉ ứng dụng người chơi |
| `ADMIN_ORIGIN` | `http://localhost:3001` | Địa chỉ ứng dụng nhân sự |
| `DATABASE_URL` | Bắt buộc | Chuỗi kết nối PostgreSQL, chỉ cấu hình ở BE |
| `FAMILY_DATA_KEY` | Bắt buộc | 64 ký tự hex để mã hóa và tra cứu hồ sơ |
| `DATABASE_PORT` | 55432 | Cổng PostgreSQL cục bộ do Docker mở |
| `POSTGREST_PORT` | 53001 | Cổng danh mục chỉ đọc trên máy cá nhân |
| `SWAGGER_ENABLED` | Bật ở local | Đặt `false` để tắt. Tắt trên production và Vercel |
| `VIENEU_ENABLED` | `true` | Đặt `false` để tắt API giọng nói |
| `VIENEU_MODE` | `local` trên máy cá nhân, `device` trên Vercel | Các chế độ đọc trực tiếp gồm `cloud`, `trial`, `device`, `local`, `server` |
| `VIENEU_API_KEY` | Trống | Chỉ cần cho `cloud`. Không đưa khóa vào Git |

Hai địa chỉ giao diện chỉ gồm giao thức HTTP hoặc HTTPS, tên máy và cổng. Máy chủ cũng chấp nhận `127.0.0.1` trên cổng 30002 và 3001. Không đưa tệp `.env` lên Git.

## Cấu trúc mã nguồn

Các module tách theo nghiệp vụ, theo cách tổ chức của backend TriceHSK. `RuntimeModule.register` nhận cấu hình dùng khi chạy ứng dụng và kiểm thử theo cơ chế [module động của NestJS](https://docs.nestjs.com/fundamentals/dynamic-modules).

| Đường dẫn | Trách nhiệm |
| --- | --- |
| `src/main.ts`, `src/app.ts`, `src/app.module.ts` | Khởi tạo Nest, tiền tố API, CORS và các module |
| `src/config` | Đọc, kiểm tra và chuẩn hóa cấu hình |
| `src/auth` | Xác thực tài khoản, quản lý phiên, kiểm tra quyền truy cập bằng guard và lấy người dùng bằng decorator |
| `src/database` | Cấu hình TypeORM, khai báo entity, migration và seed |
| `src/users`, `src/session`, `src/employees`, `src/roles` | Hồ sơ, phiên, nhân sự và phân quyền |
| `src/game` | Câu chuyện mẫu và trạng thái gia đình |
| `src/studio` | Bản nháp thử nghiệm độc lập và cấu trúc tài liệu |
| `src/projects`, `src/topics` | Nội dung, phiên bản, chủ đề và quy trình kiểm duyệt |
| `src/staff`, `src/content-reports`, `src/support`, `src/audit-logs` | Tổng quan, báo cáo, hỗ trợ và nhật ký |
| `src/speech` | Phân vai, kiểm tra lời thoại và tạo âm thanh WAV |
| `src/utils` | Bộ lọc lỗi, giới hạn dung lượng và kiểm tra dữ liệu chung |
| `shared` | Dữ liệu câu chuyện, kiểm tra liên kết cảnh và danh mục giọng dùng chung với giao diện |
| `test` | Kiểm thử HTTP, cấu hình, nhánh truyện và âm thanh |

## API

Các đường dẫn dưới đây dùng tiền tố `/api`. Khi gửi nội dung JSON, đặt `Content-Type: application/json`. Mọi yêu cầu tới `/staff` ngoại trừ đăng nhập cần tiêu đề `Authorization: Bearer <token>`.

| Phương thức | Đường dẫn | Chức năng |
| --- | --- | --- |
| POST | `/login` | Đăng nhập trẻ em hoặc phụ huynh |
| GET | `/topics` | Ba chủ đề dùng chung |
| PATCH, DELETE | `/family/profile` | Sửa biệt danh hoặc avatar của mình, gửi yêu cầu xóa |
| GET | `/family/children` | Phụ huynh xem danh sách con trong gia đình |
| GET, PATCH, DELETE | `/family/children/:id` | Xem, sửa hồ sơ hoặc yêu cầu xóa con. DELETE trả 202 |
| PUT | `/family/children/:id/consent`, `/family/children/:id/password` | Cho phép, thu hồi quyền hoặc đặt lại mật khẩu |
| GET | `/staff/me`, `/staff/roles` | Phiên hiện tại, danh sách vai trò chỉ dành cho quản trị |
| GET, POST | `/staff/employees` | Quản trị danh sách nhân sự bổ sung, tạo tài khoản |
| GET, PATCH, DELETE | `/staff/employees/:identity` | Xem, đổi mật khẩu, vai trò, khóa hoặc xóa nhân sự bổ sung. Ba tài khoản gốc quản lý qua biến môi trường |
| GET | `/staff/users?page=1&limit=30` | Danh sách tài khoản gia đình, giới hạn 100 mỗi trang |
| GET, PATCH, DELETE | `/staff/users/:id` | Xem trạng thái, khóa hoặc mở, hoàn tất yêu cầu xóa đã xác thực |
| GET | `/staff/projects` | Liệt kê kịch bản theo quyền |
| DELETE | `/staff/projects/:id?revision=1` | Xóa mềm bản nháp đúng phiên bản. Lịch sử được giữ lại |
| POST | `/family/children` | Phụ huynh đăng ký tài khoản cho học sinh |
| POST | `/family/register`, `/family/recover`, `/family/logout` | Đăng ký phụ huynh, đổi mật khẩu bằng mã riêng, đăng xuất |
| GET, PUT | `/family` | Đọc hồ sơ theo vai trò hoặc gửi một hành động theo `shared/family.ts`. Dùng Bearer token của gia đình |
| GET, PUT | `/staff/operations` | Chỉ quản trị viên. Đọc số liệu tổng hợp, xử lý yêu cầu và phân quyền nhân sự |
| PUT | `/completions/:id` | Ghi nhận một lượt hết truyện với `story` và `revision`. Gửi lại cùng UUID v4 để bổ sung `survey` tùy chọn |
| GET | `/staff/operations?view=completions` | Tổng lượt hoàn thành toàn web và trong ngày theo giờ Việt Nam, chia theo kịch bản. Thêm `&charts=1` để lấy lượt từng ngày trong 30 ngày và số phản hồi theo cảm nhận, mục yêu thích |
| GET | `/staff/surveys?page=1` | Danh sách khảo sát dành cho quản trị viên. Thêm `&filter=pending` để lọc yêu cầu liên hệ |
| GET | `/staff/surveys/:id/contact` | Quản trị viên xem liên hệ đã được phụ huynh đồng ý, có ghi nhật ký |
| PATCH | `/staff/surveys/:id/handled` | Xác nhận đã liên hệ, xóa liên hệ và giữ đánh giá |
| DELETE | `/staff/surveys/:id` | Xóa phản hồi và liên hệ, giữ số lượt hoàn thành |
| GET, PUT | `/studio` | Đọc hoặc lưu bản nháp thử nghiệm riêng, cần token biên tập viên hoặc quản trị viên |
| POST | `/staff/login`, `/staff/logout` | Bắt đầu và kết thúc phiên nhân sự |
| GET | `/staff` | Người dùng, danh sách kịch bản và báo cáo theo quyền |
| POST | `/staff/projects` | Tạo kịch bản từ `title`, `summary` và `topic` tùy chọn |
| GET, PUT | `/staff/projects/:id` | Đọc hoặc sửa kịch bản theo `revision` |
| POST | `/staff/projects/:id/:action` | Chuyển trạng thái kịch bản |
| GET | `/published`, `/published/:id` | Danh sách và nội dung đã xuất bản |
| POST | `/reports` | Gửi một lý do có sẵn trong trường `reason` |
| POST | `/staff/reports/:id/resolve` | Quản trị viên đánh dấu đã xử lý |
| GET, POST | `/speech` | Kiểm tra trạng thái, đọc lời kể có sẵn hoặc tạo giọng cho lời thoại Studio |

### Khảo sát sau truyện

Áp dụng các migration từ `1029` đến `1031` bằng `npm run migration:run` trước khi cập nhật backend. Giữ nguyên `FAMILY_DATA_KEY` để đọc được dữ liệu đã mã hóa.

Người chơi có thể chọn cảm nhận, viết nhận xét hoặc gửi cả hai. Ví dụ `{"comment":"Mình muốn có thêm chương mới."}` gửi riêng nhận xét, tối đa 500 ký tự. Chỉ phản hồi có `rating` mới được tính vào tỷ lệ cảm nhận. Nhận xét và email được mã hóa riêng. Khi đánh dấu đã liên hệ, hệ thống xóa email và giữ nhận xét.

Mỗi lượt chơi đến màn Hết truyện có một mã ngẫu nhiên. Bộ đếm toàn web tính từ lúc bật tính năng, gồm cả khách và lượt chơi lại, loại trừ bản xem thử Studio. Một người có thể hoàn thành nhiều lượt. Đây là thống kê dựa trên sự kiện trình duyệt, độc lập với tiến độ học sinh trong hồ sơ.

Ví dụ nội dung `survey` là `{"rating":3,"highlight":"characters"}`. Phần `contact` chỉ được gửi với `channel: "email"` khi phụ huynh nhập email và xác nhận `consent: true`. Để trống email hoặc chọn **Đánh giá ẩn danh** để gửi phản hồi không kèm thông tin liên hệ hay mã tài khoản. Tài khoản học sinh luôn gửi ẩn danh. Khách tự xác nhận vai trò phụ huynh. Chỉ quản trị viên truy cập mục **Gia đình và vận hành → Khảo sát và liên hệ**.

### Chủ đề trong thư viện

`topic` nhận `friendship`, `emotion` hoặc `communication`. Kịch bản cũ mặc định thuộc nhóm Tình bạn. Chỉ dự án đã xuất bản hiện ở `GET /api/published`. Trường `cover` là mã bối cảnh của cảnh đầu tiên. Danh sách không chứa nội dung bản nháp hay lịch sử biên tập.

### Vòng đời kịch bản

Mỗi lần lưu hoặc chuyển trạng thái phải gửi `revision` hiện tại. Máy chủ tăng giá trị này và trả lại toàn bộ kịch bản. Nếu nhận HTTP 409, tải lại phiên bản mới và kiểm tra trạng thái trước khi tiếp tục.

| Thao tác | Chuyển trạng thái | Điều kiện |
| --- | --- | --- |
| `submit` | `draft` hoặc `changes` → `review` | Các cảnh hợp lệ và liên kết đầy đủ |
| `changes` | `review` → `changes` | Có nhận xét trong `note` |
| `approve` | `review` → `review` → `approved` | Mỗi lần gửi một `scope` (`psychology` hoặc `legal`), `note` bắt buộc và 4 tiêu chí `checks` đều là `true` |
| `publish` | `approved` → `published` | Quản trị viên, đủ hai phiếu của cùng bản gửi |
| `unpublish` | `published` → `approved` | Quyền quản trị |
| `revise` | `approved` → `draft` | Quyền quản trị |

Mỗi thao tác dùng `revision` mới nhất từ API. Hai phiếu cùng tham chiếu `assessment.revision` của lần gửi. Nội dung phiếu nằm trong snapshot JSONB của `project_versions`. Khi yêu cầu sửa, từ chối, thu hồi hoặc mở lại, phải gửi thẩm định lại. Bản đã phát hành trước đây vẫn hiển thị, quản trị viên cần rà soát các bản chưa xác minh. Lệnh `npm run db:demo` trên Docker local đưa mẫu mới vào hàng đợi để kiểm duyệt viên quyết định.

Kiểm duyệt viên không xem được bản nháp, kể cả khi kịch bản vừa được mở lại để sửa. Quy tắc này cũng áp dụng khi phát giọng đã lưu trong bộ nhớ đệm.

`StaffGuard` bảo vệ cả hai thao tác trên `/studio`. Bản nháp độc lập và yêu cầu `POST /speech` không kèm `source` hoặc `project` chỉ dành cho biên tập viên và quản trị viên. Nếu phiên đăng nhập thiếu hoặc hết hạn, máy chủ trả HTTP 401. Kiểm duyệt viên nhận HTTP 403. Người chơi vẫn nghe được lời thoại đã lưu trong kịch bản công khai khi gửi mã `project` đã xuất bản, không cần token nhân sự.

### Dữ liệu và giọng nói

Seed local tạo ba bản nháp nếu chưa có. `npm.cmd run db:demo` chỉ dùng để trình diễn trên Docker local. Lệnh gửi ba mẫu nguyên bản vào hàng đợi, không tự duyệt hay xuất bản. *Chiếc ghế xanh*, *Gọi tên cảm xúc* và *Lắng nghe để hiểu* đều có ba chương và hai vai. Studio lưu kịch bản nhiều chương qua `StudioDoc.chapters`. Mỗi chương liên kết một cảnh mở chung với hai cảnh lựa chọn theo vai. FE và BE dùng cùng quy tắc trong `shared/chapters.ts` và `shared/progress.ts` để phát lại và khôi phục tiến độ.

### Sửa truyện tích hợp

- `shared/stories/blue-chair.json` lưu ba chương và hai góc nhìn của *Chiếc ghế xanh*. Mỗi chương có thể có nhiều cảnh mở.
- `shared/stories/demo-feelings.json` và `shared/stories/demo-listen.json` là mẫu cho Studio. Mỗi chương có một cảnh mở, ba nhánh cho mỗi vai, lời đáp, suy nghĩ của hai người và câu chuyển cảnh. Để thêm mẫu, tạo một tệp JSON cùng cấu trúc với `id` riêng và đăng ký với `template` trong `shared/stories/index.ts`.
- `shared/stories/compile.ts` dựng cảnh và liên kết từ JSON. Giữ nguyên `id` khi sửa lời thoại. Tăng `revision` nếu đổi thứ tự cảnh, lời thoại hoặc nhánh làm đường đi cũ không còn đúng.
- Sau khi sửa dữ liệu tích hợp hoặc mã chung, chạy từ thư mục chứa cả `fe` và `be`.

```powershell
npm.cmd --prefix be test
npm.cmd --prefix fe/user run shared:sync
npm.cmd --prefix fe/user run shared:check
npm.cmd --prefix fe/user test
```

Kịch bản soạn trực tiếp trong Studio đi theo quy trình lưu, duyệt và xuất bản của máy chủ. Thay đổi mẫu không ghi đè các dự án đã tạo.

Các dự án, bản nháp thử và hồ sơ thật nằm trong PostgreSQL. Các tệp từ bản demo cũ không được tự động nhập vào cơ sở dữ liệu.

Chạy `npm.cmd run voice:setup` một lần có mạng để tạo `.venv`, tải [VieNeu-TTS](https://pypi.org/project/vieneu/) về `.voice-models` và kiểm tra một câu tiếng Việt. Khi khởi động, NestJS mở `voice/worker.py` và chuẩn bị câu nghe thử trong RAM. Tiến trình Python giữ mô hình trên CPU để đọc các câu tiếp theo. Quá trình đọc hoạt động ngoại tuyến. Không cần khóa API hoặc cổng Python riêng.

Để chạy VieNeu Python trên máy chủ riêng, cài VieNeu trên máy chủ NestJS có thể chạy tiến trình Python lâu dài. Đặt `VIENEU_MODE=server` và cấu hình chính xác hai tên miền giao diện. Máy chủ kiểm tra Origin của yêu cầu từ xa. Cần có cơ chế xác thực và giới hạn lưu lượng phù hợp khi mở dịch vụ ra bên ngoài.

Khi tạo giọng bằng Python, `GET /api/speech` báo giọng đọc đã cài và bật qua `enabled`. `POST /api/speech` trả WAV. Nếu phải chờ quá 8 giây, giao diện gửi lại cùng yêu cầu sau mã 202 để nhận kết quả đang được tạo. Ví dụ lời người kể

```json
{
  "project": "chiec-ghe-xanh",
  "profile": "narrator",
  "text": "Nếu là Minh, bạn sẽ làm gì?"
}
```

Đổi `project` và `text` thành mã thật và nguyên văn câu trong kịch bản đã lưu. Game dùng bản đã xuất bản. Studio gửi token nhân sự để nghe bản nháp, bỏ `project` khi dùng bản thử độc lập. Dùng `source` bằng `preview` cho câu nghe thử cố định. Không gửi câu trả lời riêng của người chơi.

`shared/catalog.ts` quản lý giọng và vai mặc định. Tốc độ phát được chỉnh tại trình duyệt. Các yêu cầu giống nhau dùng chung một lượt tạo. NestJS giữ tối đa 32 câu trong RAM. Chế độ cloud và trial trả dữ liệu âm thanh trực tiếp cho trình duyệt. Trình duyệt có thể giữ tạm tối đa bốn câu và gửi `Prefer: validate-only` trước khi phát câu đã tải của một tài liệu. Máy chủ kiểm tra lại quyền cùng nội dung đã lưu rồi trả 204 mà không tạo giọng lần nữa. Yêu cầu chuẩn bị trước kèm `Prefer: return=minimal` trả 204 khi sẵn sàng. Lúc phát, máy chủ kiểm tra lại quyền trước khi gửi âm thanh. Chế độ `local` giới hạn truy cập từ máy cục bộ. Giới hạn tạo giọng là 320 ký tự mỗi câu, tối đa 4 yêu cầu tạo giọng khác nhau cùng lúc và 60 câu mới mỗi phút.

## Kiểm thử và bản biên dịch

| Lệnh trong `be` | Kết quả |
| --- | --- |
| `npm.cmd run typecheck` | Kiểm tra TypeScript |
| `npm.cmd run lint` | Kiểm tra mã nguồn bằng Oxlint |
| `npm.cmd test` | Biên dịch và chạy bộ kiểm thử Node.js |
| `npm.cmd run test:db` | Chạy thêm kiểm thử tích hợp trên PostgreSQL trong Docker |
| `npm.cmd run build` | Biên dịch vào `dist` |
| `npm.cmd start` | Chạy bản đã biên dịch |

Các kiểm thử dùng thư mục tạm và mô phỏng dịch vụ giọng nói. Lệnh `npm.cmd run voice:setup` kiểm tra trực tiếp mô hình.
