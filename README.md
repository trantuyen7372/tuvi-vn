# Tử Vi – lập lá số và luận giải AI (tiếng Việt)

Next.js 16. Cần **Node >= 22.15** (dùng zstd có sẵn trong Node).

SEO: xem [hướng dẫn triển khai, xác minh Search Console và gửi sitemap](deploy/SEO.md).
Kiểm tra metadata, sitemap, liên kết nội dung và noindex bằng `npm run test:seo` khi server đang chạy.

Đo mobile bằng `PERF_BASE_URL=http://localhost:3106 npm run benchmark:mobile`
với bản production đang chạy. Công cụ dùng Chromium riêng, viewport 375px,
CPU chậm 4 lần, mạng mô phỏng 1,6 Mbps/150 ms, cache trình duyệt lạnh, mặc định
3 lượt mỗi trang (trang chủ, xem ngày, cưới hỏi). Kết quả nằm trong
`outputs/performance/mobile.json`; đổi đường dẫn bằng `PERF_OUTPUT`, số lượt
bằng `PERF_RUNS`. Báo cáo gồm HTML/JS/CSS, TTFB, FCP, LCP, CLS và thời gian đổi
bộ lọc có tính cả tự động hóa Playwright. Đây là phép đo local mô phỏng, không
phải Core Web Vitals thực địa hay INP. Dùng bản production trên cùng máy, cùng
số lượt và cấu hình khi so sánh. Công cụ gửi DNT/GPC để bỏ qua đo hành trình.

Thời tiết: khối chọn địa điểm trong trang Xem ngày dùng MET Norway, không cần
API key. Mặc định Hà Nội; nếu đã chọn nơi khác thì giữ lựa chọn trên thiết bị.
Hiển thị nhiệt độ, lượng mưa theo khoảng giờ và gió tại 12 địa điểm;
ngày ngoài phạm vi có thông báo riêng. Không dùng thời tiết để thay đổi đánh
giá tốt/xấu theo lịch. Xem [nguồn, quy ước và API](docs/weather-api.md).
Kiểm tra bằng `npm run test:weather` và `npm run test:weather:ui` (sau build).

Sim hợp tuổi: `/sim-hop-tuoi` đối chiếu chữ số theo Hà Đồ với nạp âm năm âm,
để số 0 trung tính và giữ riêng chiều sinh–khắc. Nhập năm âm hoặc đổi từ ngày
sinh dương lịch ngay trên trình duyệt (UTC+7). Số điện thoại/ngày sinh không
gửi trong request, không đưa lên URL và không lưu vào storage; biểu mẫu vô hiệu
khi chưa có JavaScript. Điểm tham khảo trên thang 100 chấm 9 chữ số sau số 0 mở đầu, gồm ngũ hành 90 và cân
bằng chẵn/lẻ 10, có công thức và điểm từng nhóm; không dùng số nút để cộng điểm,
không dự đoán may rủi, định giá SIM hay lập Bát Tự.
Đầu số được kiểm tra bằng `libphonenumber-js/mobile`; điểm được ghi rõ là theo
phương pháp của website, với nguồn và phạm vi áp dụng cho từng phần.
Chạy `npm run test:sim` (gồm bộ mẫu đối chiếu tính tay),
`npm run test:sim:reference`, `npm run test:sim:ui` (sau build). Bảng 60 nạp âm dùng
chung với lịch được giữ tại `lib/nap-am.ts`.

Xem ngày: `/xem-ngay` hiển thị hôm nay theo UTC+7; `/xem-ngay/YYYY-MM-DD` lưu và chia sẻ một ngày trong khoảng 1900–2100. Tháng âm được tính riêng cho Việt Nam bằng thiên văn ShouXing của lunar-typescript (MIT); trang ghi rõ quy ước tháng âm/tháng tiết khí và nguồn bảng tra. Chạy `npm run test:almanac` để đối chiếu lịch và quy tắc, `npm run test:almanac:ui` để kiểm tra giao diện khi server đang chạy. Sitemap chỉ liệt kê cửa sổ 15 ngày quanh hôm nay; các ngày hợp lệ khác vẫn có canonical riêng.

Bộ xem ngày v3 tra trực tiếp bảng nên/kiêng theo Can Chi ngày và tháng tiết khí của lunar-typescript 1.8.6, không suy diễn công việc từ tên trực. Ngày đổi tháng tiết khí được tách trước/sau thời điểm giao tiết tại UTC+7. Bốn trạng thái: thuận, kiêng, có ý kiến khác nhau, chưa đủ dữ liệu; 24 công việc chia 5 nhóm có dữ liệu tra thực tế. Ngày kỵ dân gian được trình bày thành lưu ý riêng, không tự thay đổi kết luận theo mọi công việc khi chưa xác minh phạm vi. Mục Cầu tài cũ chưa có dữ liệu ngày riêng nên giữ “chưa đủ dữ liệu”. Các bài kiểm tra có 12 ngày sóc độc lập từ bảng NASA và đối chiếu 720 khung giờ trong chu kỳ Can Chi. Đây là kiểm chứng lịch và tính nhất quán của bảng nguồn, chưa xác minh khả năng dự báo may rủi hay một bản cổ thư Việt Nam độc lập.

Đối chiếu nguồn: xem [báo cáo cnlunar, quy ước so sánh và quyết định giữ nguồn hiện tại](docs/almanac-source-audit.md). Chạy `npm run audit:almanac:sources` hoặc `npm run test:almanac:sources` với Python 3.9+; Python chỉ dùng cho công cụ offline, website không cần Python.

Bảo mật: xem [quyền xem bài và cấu hình bảo mật nâng cao](deploy/SECURITY.md).
MFA và khóa backup hiện là tùy chọn, ẩn khi chưa cấu hình. Chạy `npm run test:security` để kiểm tra hồi quy trong DB thử.

Doanh thu: xem [bảng giá, thống kê hành trình và cách phân biệt nguồn truy cập](deploy/REVENUE.md).
Chạy `npm run test:funnel` để kiểm tra số liệu thanh toán và quyền riêng tư của sự kiện.

## Chạy local
```bash
npm install
cp .env.example .env.local   # chỉ khi chưa có .env.local; cấu hình theo file mẫu
npm run build && npm start   # http://localhost:3100
```

## Thanh toán

Xem [THANH-TOAN-README.md](THANH-TOAN-README.md) để chạy bản thử, cấu hình PayOS, quản trị, email và các kiểm tra. Mã kích hoạt TUVI_CODES đã được thay bằng đơn hàng và mã giảm giá.

## Email xác minh và hỗ trợ

Gửi qua Gmail `xemtuvionlinevn@gmail.com`, dùng `MAIL_PROVIDER=gmail`, `SMTP_USER`, `SMTP_PASSWORD` (Mật khẩu ứng dụng Google), `MAIL_FROM` và `SUPPORT_EMAIL` trong `.env.local`. Xem [hướng dẫn cấu hình và kiểm thử](deploy/EMAIL.md). Tài khoản mới nhận 1 lượt sau khi xác minh email; chưa cấu hình mật khẩu ứng dụng thì chưa gửi thư thật. Các trường mật khẩu trong file mẫu để trống.

## Luận AI và thời gian chờ

Đặt `READING_ENGINE=anthropic`, `ANTHROPIC_API_KEY` và `TUVI_MODEL` trong `.env.local`. Mặc định gọi API Anthropic chính thức; chỉ dùng `TUVI_ANTHROPIC_BASE_URL` khi chủ động đổi endpoint. Biến `ANTHROPIC_BASE_URL` kế thừa từ terminal không đổi endpoint của ứng dụng.

Sonnet 5.5 dùng `thinking: between_tools`, effort `medium` cho tác vụ viết bài không dùng tools. Tài liệu giải sẵn được giới hạn tổng cộng 8.000 ký tự, ưu tiên chủ đề khách chọn; dữ liệu an sao, độ sáng, các lớp tứ hóa và các năm đã tính vẫn giữ nguyên. Bài vẫn yêu cầu đủ các mục; chủ đề chính được viết kỹ hơn để tránh lặp ở các phần phụ.

Trong khi gọi API, nội dung được lưu từng đợt tối đa một lần/giây và trang đọc cập nhật mỗi hai giây. Phần đang viết được ghi rõ là bản chưa hoàn tất. Khi có lỗi hoặc chạm trần token, giữ phần đã nhận để đọc, không đánh dấu hoàn thành hoặc gửi email. Thử lại sẽ viết một bản mới; xem lại bài hoàn tất không gọi AI thêm. Không cần thay schema SQLite.

Nhật ký `ai_generation` trong `audit_log` ghi thời gian có chữ đầu tiên, thời gian hoàn tất, token và lý do dừng, không ghi prompt hoặc khóa API. Tốc độ thực tế vẫn phụ thuộc model, độ dài bài và tải nhà cung cấp.

Kiểm tra không tốn phí AI: `node scripts/test-ai-streaming.cjs` chạy generator và SDK thật với máy chủ HTTP SSE cục bộ; `node scripts/test-ai-streaming-ui.mjs` chạy bản production với phản hồi API giả lập trong trình duyệt. Cần `npm run build` trước kiểm tra giao diện. Các phép kiểm tra này xác nhận trạng thái, chống gọi trùng và hiển thị dần, không thay thế phép đo độ trễ hoặc đánh giá chất lượng với API thật.

## Dữ liệu giải sẵn v4.0 (tuỳ chọn, giúp AI luận sâu hơn)
Bộ "Ziwei Doushu Open Interpretation Dataset v4.0" (CC BY 4.0) của dự án ziwei-doushu, 674.976 lá số 1950–2026.
```bash
mkdir -p raw && cd raw
for y in $(seq 1950 2026); do curl -sSfLO https://github.com/Renhuai123/ziwei-doushu/releases/download/v4.0-13d/year-$y.jsonl.zst; done
cd .. && node scripts/build-dataset.mjs raw data/v4   # ~1 giờ, ra khoảng 250 MB
```
Script chỉ giữ các mục cần cho luận giải, bỏ toàn bộ câu trích Nghê Hải Hạ (giấy phép phi thương mại), chia theo tháng để tra nhanh (~0,2 giây/lá số).
Không có thư mục này web vẫn chạy, AI chỉ luận từ dữ liệu lá số.

## Nguồn và giấy phép
- An sao: iztro (MIT).
- Nhận diện cách cục (lib/patterns/engine.ts), dữ liệu sao, trích cổ thư: chuyển từ ziwei-doushu (MIT), đã Việt hoá, bỏ phần Nghê Hải Hạ.
- Dữ liệu tham khảo: Ziwei Doushu Open Interpretation Dataset v4.0 (674,976 charts × 13 dimensions), CC BY 4.0.

## Kho indexed và bundle nhẹ

Đọc `deploy/INDEXED-DATASET.md`. Dùng `scripts/pack-indexed-dataset.mjs` rồi `scripts/verify-indexed-dataset.mjs` để tạo thư mục mới, đối chiếu đủ 924 tháng trước khi trỏ `TUVI_DATASET_DIR` vào đó. Giữ kho tháng cũ để rollback. Bản ghi được đọc theo offset/length; `hasReference` không giải nén. Nén độc lập tốn thêm đĩa: kho mới khoảng 10,7 GB, không coi là cách giảm dung lượng.

Form dùng `lib/birth-input.ts`; engine và cách cục chỉ chạy server. Trang lá số dựng chart trên server, tương tác chọn cung vẫn ở client. `scripts/measure-home-bundle.cjs` lưu kích thước trước/sau theo production manifests. Xem báo cáo `reports/DATASET-BUNDLE-OPTIMIZATION.md` để biết phạm vi phép đo.
