# Messenger Voice Downloader

Tải tin nhắn thoại đã mở được trong phiên Messenger Web của bạn bằng Chrome hoặc Microsoft Edge.

[English](README.md) · [Tải bản ZIP](https://github.com/thanhduykx/messenger-voice-downloader/releases/latest) · [Báo lỗi](https://github.com/thanhduykx/messenger-voice-downloader/issues/new)

## Cài đặt

1. Tải ZIP trong Releases, giải nén vào thư mục bạn sẽ giữ trên máy. Bạn cũng có thể clone repo.
2. Mở `chrome://extensions` với Chrome hoặc `edge://extensions` với Edge.
3. Bật **Chế độ dành cho nhà phát triển**, chọn **Tải tiện ích đã giải nén** rồi chọn thư mục chứa `manifest.json`.
4. Tải lại các tab Messenger/Facebook đã mở trước khi cài.
5. Mở hội thoại, phát đoạn ghi âm rồi bấm nút tải cạnh trình phát được nhận diện. Hoặc mở popup tiện ích, chọn **Tải về**.

File thường được lưu vào thư mục tải xuống của trình duyệt. Không cần tài khoản riêng hoặc API key. Đây là bản tiện ích cài từ thư mục, chưa phải bản phát hành trên Chrome Web Store.

## Chức năng và giới hạn

- Thêm nút tải cạnh trình phát được nhận diện; popup giữ tối đa 50 URL âm thanh mỗi tab.
- Hỗ trợ URL âm thanh trực tiếp và blob âm thanh còn khả dụng trong trang.
- Nút **Xóa** chỉ xóa danh sách trong popup, không xóa file đã tải.
- Danh sách chỉ nằm trong bộ nhớ. Đóng tab, điều hướng, tải lại trang hoặc trình duyệt tạm dừng background worker có thể làm danh sách mất đi.
- Nếu chưa thấy ghi âm, hãy tải lại trang sau khi cài, phát lại đoạn ghi âm rồi mở popup.
- Link tải hoặc blob có thể hết hạn. Nếu tải lỗi, phát lại để tiện ích nhận URL mới.
- File được lưu nguyên bản, không chuyển định dạng. Đuôi file được phỏng đoán từ URL/MIME và không bảo đảm codec bên trong.

Việc nhận diện dùng cấu trúc trang và dấu hiệu trong URL/MIME nên có thể bỏ sót trình phát hoặc nhận nhầm video. Chưa xác minh đầy đủ trên mọi giao diện Messenger hiện tại, loại hội thoại và ghi âm. Tiện ích không khôi phục tin đã xóa và không mở được nội dung mà phiên đăng nhập của bạn chưa truy cập được.

## Dữ liệu và quyền truy cập

Mã nguồn không có backend riêng, dịch vụ analytics hay API key bên ngoài. URL âm thanh được giữ tạm trong bộ nhớ; file tải xuống được lưu trên máy bằng chức năng tải của trình duyệt, không có kho lưu chat lâu dài.

- `downloads`: lưu file được chọn.
- `activeTab`: làm việc với tab đang mở.
- Quyền truy cập Messenger/Facebook và CDN media: để nhận diện âm thanh trong trang. Manifest hiện bao gồm cả trang Facebook ngoài hộp thư Messenger.

Khi báo lỗi, ghi phiên bản trình duyệt và các bước tái hiện. Không gửi ảnh chat riêng tư, file ghi âm, cookie hoặc URL media có chữ ký lên issue công khai.

## Phát triển

Không cần cài package hoặc build. `interceptor.js` quan sát media trong trang; `content.js` nhận diện trình phát và thêm nút; `background.js` giữ danh sách theo tab và tải file; `popup.*` hiển thị danh sách.

Có thể kiểm tra cú pháp từng file JavaScript bằng `node --check`. Kiểm tra cú pháp không thay thế thử nghiệm trên Messenger thật.
