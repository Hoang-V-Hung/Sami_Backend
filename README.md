# Backend 12 Giây

Ứng dụng NestJS 11 chạy trên Node.js từ 22.18.0. Một máy chủ phục vụ cổng người chơi và cổng quản trị. Mỗi tài khoản quản trị có một vai trò do máy chủ xác định.

## Chạy trên máy cá nhân

Mở PowerShell tại thư mục `be`. Để dùng giọng nói, cài Python 3.13 và bảo đảm lệnh `python` chạy được. Khi cài lần đầu, dùng lệnh sau để cài thư viện và tạo tệp cấu hình nếu chưa có.

```powershell
npm.cmd ci
if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
npm.cmd run voice:setup
npm.cmd run voice:prepare
npm.cmd run dev
```

Kiểm tra [API câu chuyện](http://127.0.0.1:4000/api/story). Khi API hoạt động, trình duyệt hiển thị nội dung mẫu dưới dạng JSON.

| Ứng dụng | Địa chỉ mặc định | Thư mục |
| --- | --- | --- |
| Người chơi và phụ huynh | [127.0.0.1:3000](http://127.0.0.1:3000) | [fe/user](../fe/user/README.md) |
| Quản trị, biên tập và kiểm duyệt | [127.0.0.1:3001](http://127.0.0.1:3001/signin) | [fe/admin/dashboard](../fe/admin/dashboard/README.md) |
| API | [127.0.0.1:4000/api](http://127.0.0.1:4000/api/story) | `be` |

Hai ứng dụng giao diện chạy riêng. Cả ba tài khoản nhân sự đăng nhập trên cùng cổng 3001.

## Tài khoản mẫu

Mật khẩu chung là `12giay-demo`. Các tài khoản này dùng cho bản minh họa cục bộ. Không nhập thông tin cá nhân thật.

| Tên đăng nhập | Vai trò | Quyền chính |
| --- | --- | --- |
| `be.minh` | Trẻ em | Chơi và chia sẻ tiến độ |
| `phuhuynh` | Phụ huynh | Đồng ý tham gia và xem hướng dẫn |
| `bientap` | Biên tập viên | Tạo, sửa, gửi duyệt kịch bản |
| `kiemduyet` | Kiểm duyệt viên | Xem kịch bản đã gửi duyệt, yêu cầu sửa, phê duyệt |
| `quantri` | Quản trị viên | Toàn bộ thao tác trên, xuất bản, gỡ bài và xử lý báo cáo |

Đăng nhập quản trị chỉ nhận hai trường `identity` và `password`. Máy chủ từ chối yêu cầu có thêm trường `role`. Mỗi phiên có một token riêng trong bộ nhớ. Đăng xuất hoặc khởi động lại máy chủ sẽ kết thúc phiên tương ứng.

Máy chủ chặn đăng nhập nhân sự từ trang người chơi qua `StaffLoginGuard`. Yêu cầu có `Origin` trùng với `FRONTEND_ORIGIN`, `http://localhost:3000` hoặc `http://127.0.0.1:3000` nhận HTTP 403. Có thể đăng nhập từ cổng quản trị hoặc gọi API trực tiếp như ví dụ bên dưới.

Để thử đăng nhập và xem các kịch bản được phép truy cập, chạy trong cửa sổ PowerShell thứ hai.

```powershell
$api = 'http://127.0.0.1:4000/api'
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
| `PORT` | `4000` | Cổng API, từ 1 đến 65535 |
| `FRONTEND_ORIGIN` | `http://localhost:3000` | Địa chỉ ứng dụng người chơi |
| `ADMIN_ORIGIN` | `http://localhost:3001` | Địa chỉ ứng dụng nhân sự |
| `DATA_DIR` | `.demo-data` | Thư mục chứa JSON, đường dẫn tương đối tính từ `be` |
| `VIENEU_ENABLED` | `true` | Đặt `false` để tắt giọng nói cục bộ |

Hai địa chỉ giao diện chỉ gồm giao thức HTTP hoặc HTTPS, tên máy và cổng. Máy chủ cũng chấp nhận `127.0.0.1` trên cổng 3000 và 3001. Không đưa tệp `.env` lên Git.

## Cấu trúc mã nguồn

Các module tách theo nghiệp vụ, theo cách tổ chức của backend TriceHSK. `RuntimeModule.register` nhận cấu hình dùng khi chạy ứng dụng và kiểm thử theo cơ chế [module động của NestJS](https://docs.nestjs.com/fundamentals/dynamic-modules).

| Đường dẫn | Trách nhiệm |
| --- | --- |
| `src/main.ts`, `src/app.ts`, `src/app.module.ts` | Khởi tạo Nest, tiền tố API, CORS và các module |
| `src/config` | Đọc, kiểm tra và chuẩn hóa cấu hình |
| `src/auth` | Xác thực tài khoản, quản lý phiên, kiểm tra quyền truy cập bằng guard và lấy người dùng bằng decorator |
| `src/database` | Đọc, ghi tệp JSON và tạo dữ liệu mẫu trong `seeds/document` |
| `src/game` | Câu chuyện mẫu và trạng thái gia đình |
| `src/studio` | Bản nháp thử nghiệm độc lập và cấu trúc tài liệu |
| `src/staff/domain` | Kịch bản, lịch sử và quy tắc chuyển trạng thái |
| `src/staff/dto` | Kiểm tra dữ liệu tạo, sửa, duyệt và báo cáo |
| `src/staff/infrastructure/persistence` | Đọc dữ liệu nhân sự và tuần tự hóa thao tác ghi |
| `src/speech` | Phân vai, kiểm tra lời thoại và tạo âm thanh WAV |
| `src/utils` | Bộ lọc lỗi, giới hạn dung lượng và kiểm tra dữ liệu chung |
| `shared` | Dữ liệu câu chuyện, kiểm tra liên kết cảnh và danh mục giọng dùng chung với giao diện |
| `test` | Kiểm thử HTTP, cấu hình, nhánh truyện và âm thanh |

## API

Các đường dẫn dưới đây dùng tiền tố `/api`. Khi gửi nội dung JSON, đặt `Content-Type: application/json`. Mọi yêu cầu tới `/staff` ngoại trừ đăng nhập cần tiêu đề `Authorization: Bearer <token>`.

| Phương thức | Đường dẫn | Chức năng |
| --- | --- | --- |
| POST | `/login` | Đăng nhập trẻ em hoặc phụ huynh |
| GET | `/story` | Lấy câu chuyện mẫu |
| GET, PUT | `/family` | Đọc hoặc thay thế các cờ hoạt động và phản hồi gia đình |
| GET, PUT | `/studio` | Đọc hoặc lưu bản nháp thử nghiệm riêng, cần token biên tập viên hoặc quản trị viên |
| POST | `/staff/login`, `/staff/logout` | Bắt đầu và kết thúc phiên nhân sự |
| GET | `/staff` | Người dùng, danh sách kịch bản và báo cáo theo quyền |
| POST | `/staff/projects` | Tạo kịch bản từ `title` và `summary` |
| GET, PUT | `/staff/projects/:id` | Đọc hoặc sửa kịch bản theo `revision` |
| POST | `/staff/projects/:id/:action` | Chuyển trạng thái kịch bản |
| GET | `/published`, `/published/:id` | Danh sách và nội dung đã xuất bản |
| POST | `/reports` | Gửi một lý do có sẵn trong trường `reason` |
| POST | `/staff/reports/:id/resolve` | Quản trị viên đánh dấu đã xử lý |
| GET, POST | `/speech` | Kiểm tra trạng thái, đọc lời kể có sẵn hoặc tạo giọng cho lời thoại Studio |

### Vòng đời kịch bản

Mỗi lần lưu hoặc chuyển trạng thái phải gửi `revision` hiện tại. Máy chủ tăng giá trị này và trả lại toàn bộ kịch bản. Nếu nhận HTTP 409, tải lại phiên bản mới và kiểm tra trạng thái trước khi tiếp tục.

| Thao tác | Chuyển trạng thái | Điều kiện |
| --- | --- | --- |
| `submit` | `draft` hoặc `changes` → `review` | Các cảnh hợp lệ và liên kết đầy đủ |
| `changes` | `review` → `changes` | Có nhận xét trong `note` |
| `approve` | `review` → `approved` | Mảng `checks` gồm đúng sáu giá trị `true` |
| `publish` | `approved` → `published` | Quyền quản trị |
| `unpublish` | `published` → `approved` | Quyền quản trị |
| `revise` | `approved` → `draft` | Quyền quản trị |

Kiểm duyệt viên không xem được bản nháp, kể cả khi kịch bản vừa được mở lại để sửa. Quy tắc này cũng áp dụng khi phát giọng đã lưu trong bộ nhớ đệm.

`StaffGuard` bảo vệ cả hai thao tác trên `/studio`. Bản nháp độc lập và yêu cầu `POST /speech` không kèm `source` hoặc `project` chỉ dành cho biên tập viên và quản trị viên. Nếu phiên đăng nhập thiếu hoặc hết hạn, máy chủ trả HTTP 401. Kiểm duyệt viên nhận HTTP 403. Người chơi vẫn nghe được lời thoại đã lưu trong kịch bản công khai khi gửi mã `project` đã xuất bản, không cần token nhân sự.

### Dữ liệu và giọng nói

Máy chủ tạo một dự án mẫu *Chiếc ghế xanh* khi chưa có tệp. Hai góc nhìn Minh và An dùng chung ba chương tại `shared/blue-chair`. Studio chỉnh sửa một góc nhìn trong mỗi bản nháp. Tạo dự án mới sẽ mở một cảnh trống. Thay đổi được lưu vào `family.json`, `studio.json` và `staff.json` trong `DATA_DIR`. Bản minh họa dùng chung một hồ sơ gia đình và một kho kịch bản trên một tiến trình máy chủ. Câu trả lời riêng của trẻ không thuộc dữ liệu lưu qua `/family`.

Chạy `npm.cmd run voice:setup` một lần có mạng để tạo `.venv`, tải [VieNeu-TTS](https://pypi.org/project/vieneu/) về `.voice-models` và kiểm tra một câu tiếng Việt. Khi khởi động, NestJS mở `voice/worker.py` và chuẩn bị các câu mở đầu trong RAM. Tiến trình Python giữ mô hình trên CPU để đọc các câu tiếp theo. Quá trình đọc hoạt động ngoại tuyến. Không cần khóa API hoặc cổng Python riêng.

Chạy `npm.cmd run voice:prepare` sau khi cài hoặc đổi nội dung *Chiếc ghế xanh* để chuẩn bị WAV theo giọng mặc định. Lần đầu mất vài phút trên CPU. Lệnh đọc kịch bản từ `shared/story.ts`, chỉ tạo các câu còn thiếu và lưu vào `.voice-models/stories` ngoài Git. Tên tệp phụ thuộc vào phiên bản mô hình, giọng và nguyên văn câu đọc. Có thể chạy lại nếu bị gián đoạn. Khi thiếu tệp, máy chủ vẫn tự đọc bằng VieNeu.

`GET /api/speech` báo giọng đọc đã cài và bật qua `enabled`. `POST /api/speech` trả WAV. Nếu phải chờ quá 8 giây, giao diện gửi lại cùng yêu cầu sau mã 202 để nhận kết quả đang được tạo. Ví dụ lời người kể

```json
{
  "source": "story",
  "profile": "narrator",
  "text": "Nếu là Minh, bạn sẽ làm gì?"
}
```

Với game, gửi `source` là `story` cho lời kể, `dialogue` cho lời nhân vật và `preview` cho câu nghe thử cố định. Câu đọc phải khớp kịch bản. Không gửi câu trả lời riêng của người chơi. Với Studio, bỏ `source` và gửi mã `project` nếu dùng kịch bản quản trị. Máy chủ kiểm tra quyền và đối chiếu văn bản với bản đã lưu trước khi trả âm thanh.

`shared/catalog.ts` quản lý giọng và vai mặc định. Tốc độ phát được chỉnh tại trình duyệt. Các yêu cầu giống nhau dùng chung một lượt tạo. NestJS giữ tối đa 32 câu trong RAM. Lời của dự án và bản nháp Studio chỉ lưu trong RAM. Yêu cầu chuẩn bị trước kèm `Prefer: return=minimal` trả 204 khi sẵn sàng. Lúc phát, máy chủ kiểm tra lại quyền trước khi gửi âm thanh. API giới hạn truy cập từ máy cục bộ, 320 ký tự mỗi câu, tối đa 4 yêu cầu tạo giọng khác nhau cùng lúc và 60 câu mới mỗi phút.

## Kiểm thử và bản biên dịch

| Lệnh trong `be` | Kết quả |
| --- | --- |
| `npm.cmd run typecheck` | Kiểm tra TypeScript |
| `npm.cmd run lint` | Kiểm tra mã nguồn bằng Oxlint |
| `npm.cmd test` | Biên dịch và chạy bộ kiểm thử Node.js |
| `npm.cmd run build` | Biên dịch vào `dist` |
| `npm.cmd start` | Chạy bản đã biên dịch |

Các kiểm thử dùng thư mục tạm và mô phỏng dịch vụ giọng nói. Lệnh `npm.cmd run voice:setup` kiểm tra trực tiếp mô hình.
