# Backend 12 Giây

Ứng dụng NestJS 11 chạy trên Node.js từ 22.18.0. Một máy chủ phục vụ cổng người chơi và cổng quản trị. Mỗi tài khoản quản trị có một vai trò do máy chủ xác định.

## Triển khai bản demo trên Vercel

Dùng repo `be`, thư mục gốc `./` và cấu hình mặc định của [NestJS trên Vercel](https://vercel.com/docs/frameworks/backend/nestjs). Đặt các biến dưới đây trong dự án API, thay hai tên miền bằng địa chỉ gốc của hai giao diện.

```dotenv
FRONTEND_ORIGIN=https://choi.example.com
ADMIN_ORIGIN=https://admin.example.com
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

Các tệp demo được ghi vào thư mục tạm `/tmp/12giay-demo`, bỏ qua `DATA_DIR`. [Vercel không duy trì thư mục tạm giữa các máy chủ](https://vercel.com/docs/functions/runtimes). Tài khoản mẫu, phiên trong bộ nhớ và tệp JSON chỉ phù hợp cho bản demo. Dùng cơ sở dữ liệu, lưu phiên dùng chung và tài khoản riêng trước khi lưu nội dung thật.

## Chạy trên máy cá nhân

Mở PowerShell tại thư mục `be`. Để dùng giọng nói, cài Python 3.13 và bảo đảm lệnh `python` chạy được. Khi cài lần đầu, dùng lệnh sau để cài thư viện và tạo tệp cấu hình nếu chưa có.

```powershell
npm.cmd ci
if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
npm.cmd run voice:setup
npm.cmd run dev
```

Kiểm tra [API câu chuyện](http://127.0.0.1:4000/api/story). Khi API hoạt động, trình duyệt hiển thị nội dung mẫu dưới dạng JSON.

| Ứng dụng | Địa chỉ mặc định | Thư mục |
| --- | --- | --- |
| Người chơi và phụ huynh | [127.0.0.1:3000](http://127.0.0.1:3000) | [fe/user](../fe/user/README.md) |
| Quản trị, biên tập và kiểm duyệt | [127.0.0.1:3001](http://127.0.0.1:3001/signin) | [fe/admin/dashboard](../fe/admin/dashboard/README.md) |
| API | [127.0.0.1:4000/api](http://127.0.0.1:4000/api/story) | `be` |

Hai ứng dụng giao diện chạy riêng. Cả ba tài khoản nhân sự đăng nhập trên cùng cổng 3001.

## Tài khoản gia đình dùng thử

Mở [trang người chơi](http://127.0.0.1:3000/), chọn **Đăng nhập** và nhập một trong hai tài khoản sau. Trên form không có mật khẩu điền sẵn.

| Vai trò | Tên đăng nhập | Mật khẩu |
| --- | --- | --- |
| Phụ huynh · Mẹ Minh | `phuhuynh` | `SamiMe@12` |
| Học sinh · Minh, 12 tuổi | `be.minh` | `SamiMinh@12` |

Hai tài khoản đã liên kết. Đăng nhập phụ huynh, vào **Hồ sơ con** và gửi gợi ý truyện. Sau đó đăng xuất và đăng nhập học sinh để xem **Hành trình**. Học sinh có thể bật **Hồ sơ và riêng tư → Chia sẻ tiến độ với phụ huynh**.

Hoạt động mẫu được dùng chung trong bộ nhớ của một tiến trình NestJS và mất khi máy chủ khởi động lại. Không nhập thông tin thật. Để thêm con, quản lý mật khẩu hoặc lưu hoạt động riêng, chọn **Đăng ký phụ huynh** bằng tên đăng nhập khác.

Bản chạy cục bộ bật sẵn tài khoản mẫu. Có thể tắt bằng `FAMILY_DEMO_ENABLED=false` ở BE. Trên production và Vercel, chỉ bật cho bản thử bằng `FAMILY_DEMO_ENABLED=true` ở BE. Trang chơi phải kết nối API qua `API_ORIGIN`. Các phiên bản máy chủ khác nhau không chia sẻ trạng thái dùng thử.

## Hồ sơ gia đình

Phụ huynh đăng ký ở cổng người chơi, giữ mã khôi phục một lần rồi thêm hồ sơ con. Khi đăng xuất hoặc rút đồng ý, máy chủ thu hồi phiên. Hiệu lực phiên tối đa 8 giờ.

Dữ liệu gia đình và tài khoản nhân sự bổ sung được mã hóa trong `DATA_DIR/families.enc`. Mật khẩu dùng scrypt với muối ngẫu nhiên. Chạy cục bộ lần đầu sẽ tạo `.family-key` khi chưa có khóa. Giữ lại đúng khóa để đọc dữ liệu cũ. Không ghi khóa vào Git, không thay khóa khi chưa chuyển đổi dữ liệu.

Trên production, khai báo `FAMILY_DATA_KEY` gồm 64 ký tự hex ngẫu nhiên, cùng `STAFF_ADMIN_PASSWORD`, `STAFF_EDITOR_PASSWORD`, `STAFF_REVIEWER_PASSWORD` riêng biệt ở môi trường NestJS. Tài khoản gốc thiếu mật khẩu sẽ không đăng nhập được. Dùng HTTPS và kho bí mật khi triển khai. Không dùng dữ liệu trẻ thật với kho tệp của bản thử. Trên Vercel, vùng tạm không bảo đảm lưu bền hoặc nhất quán giữa nhiều phiên bản máy chủ.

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

Mật khẩu chung là `12giay-demo`. Các tài khoản này dùng cho bản minh họa cục bộ. Không nhập thông tin cá nhân thật.

| Tên đăng nhập | Vai trò | Quyền chính |
| --- | --- | --- |
| `bientap` | Biên tập viên | Tạo, sửa, gửi duyệt kịch bản |
| `kiemduyet` | Kiểm duyệt viên | Xem kịch bản đã gửi duyệt, yêu cầu sửa, phê duyệt |
| `quantri` | Quản trị viên | Quản trị tài khoản, hỗ trợ, xuất bản và thu hồi. Kiểm duyệt viên quyết định thẩm định |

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
| `VIENEU_ENABLED` | `true` | Đặt `false` để tắt API giọng nói |
| `VIENEU_MODE` | `local` trên máy cá nhân, `device` trên Vercel | Các chế độ đọc trực tiếp gồm `cloud`, `trial`, `device`, `local`, `server` |
| `VIENEU_API_KEY` | Trống | Chỉ cần cho `cloud`. Không đưa khóa vào Git |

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
| POST | `/family/children` | Phụ huynh đăng ký tài khoản cho học sinh |
| POST | `/family/register`, `/family/recover`, `/family/logout` | Đăng ký phụ huynh, đổi mật khẩu bằng mã riêng, đăng xuất |
| GET, PUT | `/family` | Đọc hồ sơ theo vai trò hoặc gửi một hành động theo `shared/family.ts`. Dùng Bearer token của gia đình |
| GET, PUT | `/staff/operations` | Chỉ quản trị viên. Đọc số liệu tổng hợp, xử lý yêu cầu và phân quyền nhân sự |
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

### Chủ đề trong thư viện

`topic` nhận `friendship`, `emotion` hoặc `communication`. Kịch bản cũ mặc định thuộc nhóm Tình bạn. Chỉ dự án đã xuất bản hiện ở `GET /api/published`. Trường `cover` là mã bối cảnh của cảnh đầu tiên. Danh sách không chứa nội dung bản nháp hay lịch sử biên tập.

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

Máy chủ tạo một dự án mẫu *Chiếc ghế xanh* khi chưa có tệp. Bản nháp gốc của truyện này chỉnh sửa từng góc nhìn riêng. Studio lưu kịch bản nhiều chương qua `StudioDoc.chapters`. Mỗi chương liên kết một cảnh mở chung với hai cảnh lựa chọn theo vai. FE và BE dùng cùng quy tắc trong `shared/chapters.ts` và `shared/progress.ts` để phát lại và khôi phục tiến độ.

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

Dữ liệu nội dung dùng `studio.json` và `staff.json` trong `DATA_DIR`. Hệ thống gia đình dùng tệp riêng trên một tiến trình NestJS. Không nhập lại các cờ trong `family.json` cũ vì không xác định được chủ sở hữu.

Chạy `npm.cmd run voice:setup` một lần có mạng để tạo `.venv`, tải [VieNeu-TTS](https://pypi.org/project/vieneu/) về `.voice-models` và kiểm tra một câu tiếng Việt. Khi khởi động, NestJS mở `voice/worker.py` và chuẩn bị các câu mở đầu trong RAM. Tiến trình Python giữ mô hình trên CPU để đọc các câu tiếp theo. Quá trình đọc hoạt động ngoại tuyến. Không cần khóa API hoặc cổng Python riêng.

Để chạy VieNeu Python trên máy chủ riêng, cài VieNeu trên máy chủ NestJS có thể chạy tiến trình Python lâu dài. Đặt `VIENEU_MODE=server` và cấu hình chính xác hai tên miền giao diện. Máy chủ kiểm tra Origin của yêu cầu từ xa. Cần có cơ chế xác thực và giới hạn lưu lượng phù hợp khi mở dịch vụ ra bên ngoài.

Khi tạo giọng bằng Python, `GET /api/speech` báo giọng đọc đã cài và bật qua `enabled`. `POST /api/speech` trả WAV. Nếu phải chờ quá 8 giây, giao diện gửi lại cùng yêu cầu sau mã 202 để nhận kết quả đang được tạo. Ví dụ lời người kể

```json
{
  "source": "story",
  "profile": "narrator",
  "text": "Nếu là Minh, bạn sẽ làm gì?"
}
```

Với game, gửi `source` là `story` cho lời kể, `dialogue` cho lời nhân vật và `preview` cho câu nghe thử cố định. Câu đọc phải khớp kịch bản. Không gửi câu trả lời riêng của người chơi. Với Studio, bỏ `source` và gửi mã `project` nếu dùng kịch bản quản trị. Máy chủ kiểm tra quyền và đối chiếu văn bản với bản đã lưu trước khi trả âm thanh.

`shared/catalog.ts` quản lý giọng và vai mặc định. Tốc độ phát được chỉnh tại trình duyệt. Các yêu cầu giống nhau dùng chung một lượt tạo. NestJS giữ tối đa 32 câu trong RAM. Chế độ cloud và trial trả dữ liệu âm thanh trực tiếp cho trình duyệt. Trình duyệt có thể giữ tạm tối đa bốn câu và gửi `Prefer: validate-only` trước khi phát câu đã tải của một tài liệu. Máy chủ kiểm tra lại quyền cùng nội dung đã lưu rồi trả 204 mà không tạo giọng lần nữa. Yêu cầu chuẩn bị trước kèm `Prefer: return=minimal` trả 204 khi sẵn sàng. Lúc phát, máy chủ kiểm tra lại quyền trước khi gửi âm thanh. Chế độ `local` giới hạn truy cập từ máy cục bộ. Giới hạn tạo giọng là 320 ký tự mỗi câu, tối đa 4 yêu cầu tạo giọng khác nhau cùng lúc và 60 câu mới mỗi phút.

## Kiểm thử và bản biên dịch

| Lệnh trong `be` | Kết quả |
| --- | --- |
| `npm.cmd run typecheck` | Kiểm tra TypeScript |
| `npm.cmd run lint` | Kiểm tra mã nguồn bằng Oxlint |
| `npm.cmd test` | Biên dịch và chạy bộ kiểm thử Node.js |
| `npm.cmd run build` | Biên dịch vào `dist` |
| `npm.cmd start` | Chạy bản đã biên dịch |

Các kiểm thử dùng thư mục tạm và mô phỏng dịch vụ giọng nói. Lệnh `npm.cmd run voice:setup` kiểm tra trực tiếp mô hình.
