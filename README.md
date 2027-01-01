# Khung nói — Teleprompter

Ứng dụng web tĩnh, chạy ngay trên thiết bị. Không cần cài thư viện hay gửi video lên máy chủ.

Dùng thử: https://carpupvn.github.io/khung-noi-teleprompter/

## Mở ứng dụng

1. Cài Python nếu máy chưa có.
2. Nhấp đúp start.bat.
3. Trang sẽ mở tại http://127.0.0.1:8000. Cho phép trình duyệt dùng camera và micro.

Có thể mở index.html trực tiếp để xem giao diện, nhưng trình duyệt thường chặn camera trên trang file://.

## Dùng để quay

- Dán lời thoại, chọn khung dọc/ngang, chỉnh cỡ chữ, vùng chữ, tốc độ, màu, độ trong và độ mờ nền.
- Dùng Thu phóng khung hình để thay đổi cách lấy khung. Nút camera ở góc trên đổi camera trước/sau.
- Đặt con trỏ trong lời thoại ở đoạn muốn đọc, rồi bấm Từ con trỏ. Tốc độ chỉ điều khiển chữ trôi.
- Bấm Chạy chữ để thử đọc hoặc chạy chữ khi đang quay. Bấm Ghi hình để quay riêng; thao tác này không tự chạy chữ.
- Kéo timeline đến vị trí muốn quay lại. Khung hình mờ hiện trên màn hình để căn tư thế.
- Bấm Ghi hình để quay tiếp từ điểm đã chọn. Video sau điểm đã chọn được thay bằng lượt quay mới.
- Bấm Lưu video để ghép các lượt còn lại cùng âm thanh.

Video được ghi/ghép trong trình duyệt. MP4 sẽ được lưu nếu trình duyệt hỗ trợ ghi MP4; nếu không, ứng dụng xuất WebM. HEIC là định dạng ảnh tĩnh, không phải định dạng video. Các lượt quay đang làm nằm trong bộ nhớ của trang và sẽ mất khi tải lại trang; hãy lưu video trước khi đóng.

## Tệp

- index.html — giao diện
- styles.css — giao diện thích ứng cho điện thoại và máy tính
- app.js — camera, teleprompter, quay, nối đoạn và xuất video
- start.bat — mở local server để trình duyệt cấp quyền camera
