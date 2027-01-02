# RunnyScript — Teleprompter

Ứng dụng web tĩnh, chạy ngay trên thiết bị. Không cần cài thư viện hay gửi video lên máy chủ.

Dùng thử: https://carpupvn.github.io/khung-noi-teleprompter/

## Mở ứng dụng

1. Cài Python nếu máy chưa có.
2. Nhấp đúp start.bat.
3. Trang sẽ mở tại http://127.0.0.1:8000. Cho phép trình duyệt dùng camera và micro.

Có thể mở index.html trực tiếp để xem giao diện, nhưng trình duyệt thường chặn camera trên trang file://.

## Dùng để quay

- Dán lời thoại, chọn khung dọc/ngang, chỉnh cỡ chữ, vùng chữ, tốc độ, màu, độ trong và độ mờ nền.
- Chọn vị trí lời thoại phía trên, giữa hoặc phía dưới video. Độ trong nền chữ dùng ở vị trí giữa; mặc định chữ nằm phía trên để không che mặt.
- Mức phóng to 0% chỉ crop vừa tỉ lệ khung hình; tăng mức này để phóng to thêm. Nút camera ở góc trên đổi camera trước/sau.
- Chọn theme Xanh dịu, Ban đêm hoặc Đào ấm. Giao diện và thiết lập được lưu trên thiết bị.
- Đặt con trỏ trong lời thoại ở đoạn muốn đọc, rồi bấm Từ con trỏ. Tốc độ chỉ điều khiển chữ trôi.
- Bấm Chạy chữ để thử đọc hoặc chạy chữ khi đang quay. Bấm Ghi hình để quay riêng; thao tác này không tự chạy chữ.
- Kéo timeline đến vị trí muốn quay lại. Bóng mờ (khung hình cũ mờ) hiện lên camera trực tiếp để căn lại vị trí, góc máy và tư thế khớp hình trước.
- Bấm Ghi hình để quay tiếp từ điểm đã chọn. Video sau điểm đã chọn được thay bằng lượt quay mới.
- Bấm Lưu video để ghép các lượt còn lại cùng âm thanh.

### Bóng mờ căn hình (khớp hình khi quay lại)

- Thẻ **Bóng mờ căn tư thế** nằm ngay dưới khung quay (luôn hiện kể cả khi đang quay). Công tắc trên thẻ, nút **Bóng mờ** trên khung hình hoặc phím **G** dùng để bật/tắt nhanh.
- **Lấy khung từ video đã quay**: phủ đúng khung hình tại điểm đang chọn trên timeline lên camera, giữ nguyên tỉ lệ, mức zoom và vị trí crop của lượt quay đó.
- **Chọn ảnh mẫu từ máy**: tải ảnh bất kỳ (ảnh chụp màn hình lần quay trước…) làm bóng mờ, kể cả khi chưa quay lượt nào. Có thêm tùy chọn **Lật ngang ảnh mẫu**.
- **Độ đậm bóng mờ** và **Độ nhòe bóng (blur)**: chỉnh bóng mờ nhạt/rõ và mờ viền để dễ nhìn cả camera thật lẫn hình mẫu. Độ nhòe không làm lệch khung vì bóng được giữ đúng khung hình xuất ra.
- Nút **con mắt** trên khung hình: nhấn giữ để ẩn tạm bóng mờ và xem camera thật, thả ra là bóng mờ hiện lại.
- **Giữ bóng mờ trên màn hình khi đang quay** (mặc định bật): bóng mờ vẫn hiện để bạn căn theo trong lúc diễn. Bỏ chọn nếu muốn bóng mờ tự ẩn khi bấm Ghi hình và hiện lại sau khi dừng.
- **Bóng mờ chỉ là lớp phủ trên màn hình** (vẽ bằng HTML lên khung ngắm), không đi vào luồng camera `MediaRecorder` cũng không đi vào khung hình canvas khi xuất — video quay và video tải về luôn sạch bóng mờ.

Video được ghi/ghép trong trình duyệt. MP4 sẽ được lưu nếu trình duyệt hỗ trợ ghi MP4; nếu không, ứng dụng xuất WebM. HEIC là định dạng ảnh tĩnh, không phải định dạng video. Các lượt quay đang làm nằm trong bộ nhớ của trang và sẽ mất khi tải lại trang; hãy lưu video trước khi đóng.

## Tệp

- index.html — giao diện
- styles.css — giao diện thích ứng cho điện thoại và máy tính
- app.js — camera, teleprompter, quay, nối đoạn và xuất video
- start.bat — mở local server để trình duyệt cấp quyền camera
