# Đối chiếu nguồn xem ngày — 01/12/2026

## Quyết định

Giữ `lunar-typescript 1.8.6` làm bảng nên/kiêng của website và giữ bộ lịch
Việt Nam UTC+7 hiện tại. `cnlunar` chỉ là nguồn đối chiếu offline. Chưa có
căn cứ để coi một bộ là chuẩn đúng, thay toàn bộ engine, hoặc bỏ phiếu giữa
hai bộ. Độ khớp truyền thống không phải độ chính xác dự báo may/rủi.

Nguồn tham khảo mới: [OPN48/cnlunar](https://github.com/OPN48/cnlunar),
commit `3f674fe0f458b480c79eaaf5464f43f4bc815a91`.
Mã gốc giữ nguyên trong `scripts/vendor/cnlunar`, kèm MIT LICENSE và SHA-256
của từng file. Không cài Python package, không thêm dependency chạy website,
không gọi API bên ngoài khi người dùng xem ngày.

## Phương pháp có thể chạy lại

Yêu cầu Node theo `package.json`, dependencies đã cài và Python 3.9+.

```sh
npm run audit:almanac:sources
npm run audit:almanac:sources -- 2030-02-01 2030-02-05 outputs/almanac-source-comparison/vietnam-offset
npm run test:almanac:sources
```

Lệnh đầu mặc định quét 01/01/2025–31/12/2027. Mỗi lần tối đa 3.700 ngày,
trong phạm vi đối chiếu 1901–2100. Nhận hai ngày ISO và thư mục đầu ra;
không có thao tác sửa dữ liệu website. Các file chi tiết trong `outputs/`
được gitignore; báo cáo gọn đã lưu tại
`reports/almanac-sources-2026-12-01.json`.

- Đánh giá bảng nguồn tại 12:00 Việt Nam; thời điểm tương ứng bên
  Hồng Kông là 13:00. `cnlunar` nhận giờ địa phương Hồng Kông không kèm tz.
- Chạy cả `godType=8char` (tháng tiết khí) và `godType=cnlunar` (tháng âm)
  riêng biệt. Không trộn hai chế độ.
- Loại khỏi mẫu số nếu reference báo lỗi, khác ngày âm (năm/tháng/ngày/nhuận),
  khác Can Chi ngày, là ngày giao tiết đổi tháng, khác Can Chi tháng, hoặc
  khác chi tháng thực tế dùng để an thần sát. Các lý do được đếm theo thứ tự
  trên, một ngày chỉ nằm trong một nhóm loại trừ.
- So sánh trạng thái bảng nguồn riêng, chưa trộn lưu ý dân gian. Vẫn ghi cả
  kết quả đang hiển thị trên website trong chi tiết để kiểm tra chính sách.
- Chỉ so sánh việc cùng nghĩa. Ghi rõ trường hợp thuật ngữ ghép như
  `立券交易` so với giao dịch/lập khế ước. Không quy `修造` thành động thổ,
  không quy cạo đầu thành cắt tóc. Những việc chưa có đối ứng tin cậy được
  ghi `unavailable`, không đưa vào mẫu số và không tính là đồng thuận.
- Không có mục nên/kỵ không đồng nghĩa nên làm. `诸事不忌` cũng không tự
  trở thành kết luận tốt cho mọi công việc.

## Kết quả

Quét 1.095 ngày. Chế độ tháng tiết khí có 1.059 ngày đủ điều kiện đối chiếu,
36 ngày giao tiết được giữ riêng. Chế độ tháng âm có 808 ngày đủ điều kiện;
36 ngày giao tiết và 251 ngày khác chi tháng dùng cho quy tắc bị loại.

Các số dưới đây so sánh theo tháng tiết khí và các mục tra đúng nghĩa:

| Công việc | Cùng trạng thái | Khác trạng thái | Trong đó thuận/kiêng đối lập |
| --- | ---: | ---: | ---: |
| Khai trương | 563 | 496 | 77 |
| Cưới gả | 493 | 566 | 180 |
| Xuất hành | 550 | 509 | 114 |

Mỗi hàng có mẫu số 1.059. “Khác trạng thái” bao gồm trường hợp một bên
không ghi công việc; không được gọi toàn bộ các trường hợp đó là sai.
Ví dụ cùng bối cảnh: 06/01/2025, bảng hiện tại ghi thuận cưới gả còn
`cnlunar` ghi kiêng. Cần đối chiếu nguyên văn và quy tắc ưu tiên để phán xét;
không thể kết luận chỉ bằng cách xem hai website có giống nhau không.

Các ca giới hạn bổ sung:

- 01–05/02/2030: 4/5 ngày khác ngày âm. Ngày 02/02/2030 là mùng 1
  tháng Giêng theo bộ lịch Việt Nam; không được lấy nguyên lịch Hồng Kông.
- 06–08/12/2026: ngày giao tiết 07/12 bị loại khỏi thống kê trọn ngày,
  bảng hiện tại tiếp tục giữ cả hai khoảng trước/sau 09:52:31 Việt Nam.
- 20/07–25/08/2025: quét 37 ngày qua tháng 6 nhuận, không có lỗi reference;
  một ngày giao tiết được tách riêng.
- 28–31/12/2100: snapshot `cnlunar` báo `IndexError` ở cả bốn ngày. Lỗi
  được ghi trong báo cáo, không làm hỏng trang đang hỗ trợ tới 31/12/2100.

## Thay đổi áp dụng trên website

Phiên bản đánh giá: `yi-ji-6tail-1.8.6-v3-24works`.

1. Mở 24 công việc có dữ liệu ngày thật trong đủ 60 Can Chi tháng ×
   60 Can Chi ngày. Mỗi việc đều có ít nhất một mục nên và một mục kỵ;
   kiểm tra này chỉ xác nhận độ phủ, không đánh giá tính đúng đắn cổ thư.
2. Chia 5 nhóm: cưới hỏi, nhà cửa, kinh doanh, lễ nghi/sinh hoạt và đi lại.
   Tên và mục tra được dùng chung ở trang ngày, lịch tháng và tìm ngày.
3. Tách cưới gả/dạm hỏi/đính ước; giao dịch/lập khế ước; nhập trạch/chuyển
   chỗ ở. Không suy mua xe từ xuất hành hoặc cầu tài từ nạp tài.
4. `求财` có **0/3.600** mục nên và **0/3.600** mục kỵ trong bảng ngày
   1.8.6. Ẩn Cầu tài khỏi danh sách chọn mới, nhưng giữ ID `cauTai` cho URL,
   API và ngày đã lưu cũ. Luôn trả “chưa đủ dữ liệu”, kể cả khi gặp lệnh
   kiêng chung; không thay bằng Nạp tài.
5. Bỏ việc tự coi Tam Nương, Nguyệt Kỵ hoặc Dương Công là điều kiêng cho
   tất cả công việc. Chưa xác minh được phạm vi theo từng việc nên giữ
   chúng thành **lưu ý dân gian riêng**, hiển thị rõ cả trên kết luận nhanh,
   danh sách tìm ngày và so sánh. Bảng nên/kiêng vẫn giữ lệnh hạn chế chung
   vốn có của chính nguồn đó. Không tự đặt phạm vi hoặc trọng số mới.
6. Sửa mô tả phương pháp và tăng phiên bản để phản hồi lỗi phân biệt được
   đánh giá trước/sau thay đổi. Phản hồi lịch sử không bị sửa lại.

Lưu ý: `giaoDich` trước đây gộp cả `立券`; bản này dùng `交易` và thuật ngữ
ghép `立券交易`. `lapKheUoc` dùng `立券`/`立券交易`. Kết quả hiện tại của ngày
đã lưu có thể đổi theo phiên bản; ngày, mã việc và ghi chú riêng được giữ.

## Tài liệu gốc và giới hạn còn lại

- [Hiệp kỷ biện phương thư, quyển 11](https://zh.wikisource.org/wiki/欽定協紀辨方書_(四庫全書本)/卷11):
  danh mục công việc và các điều nên/kỵ theo việc.
- [Phô chú điều lệ](https://www.shidianguji.com/zh/book/SK1619/chapter/1l9llrodhvktk):
  quy tắc ưu tiên và ngoại lệ khi cát/hung gặp nhau. Chưa chuyển nguyên
  hệ quy tắc này sang engine production.
- [Ngọc hạp toản yếu thông dụng, 1926, R.2227](https://lib.nomfoundation.org/collection/1/volume/1047/):
  đã xác minh thư mục và xuất xứ; chưa kiểm định toàn bộ nội dung bản quét.
- [Lịch Việt Nam 1901–2100, Trần Tiến Bình](https://phucvu.thuvientphcm.gov.vn/Item/ItemDetail/746128):
  tài liệu đề xuất để đối chiếu lịch pháp; chưa nhập bảng sách vào bộ test.

Không coi các tài liệu mới tìm được là đã kiểm chứng toàn bộ. Cần đối
chiếu nguyên bản, rà bản dịch và xác nhận điều kiện tái sử dụng trước
khi lấy bản dịch/bản quét mới làm dữ liệu phân phối. Phép tính UTC+7 và
12 fixture ngày sóc NASA hiện có tiếp tục được kiểm tra riêng.
