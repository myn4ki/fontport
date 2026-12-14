# Fontport

Gõ chữ tiếng Việt, chọn kiểu NeoPop rồi tải về SVG hoặc PNG nền trong suốt để dùng trong Canva (hay bất kỳ công cụ nào) mà không cần cài font.

## Kiểu chữ
- **Tiêu đề 3D**: font NeoPop Display VN Black, khối nổi nhiều lớp.
- **Huy hiệu**: chữ trắng trên viên thuốc gradient.
- **Candy viền**: font NeoPop Candy VN, viền tím than, khối pastel, viền sticker trắng.
- **Chữ trơn**: một màu, viền và bóng đổ tuỳ chọn.

## Tiện ích
- **Hoàn tác / làm lại**: nút ↶ ↷ hoặc Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y (⌘ trên Mac).
- **Tự đổi sang CHỮ HOA**: chỉ đổi khi dựng chữ, nội dung đã gõ giữ nguyên.
- **Tên file**: để trống thì dùng tên tự động; ký tự không hợp lệ bị bỏ, giữ tiếng Việt có dấu.
- **Sao chép**: chép PNG (theo độ phân giải đang chọn) vào bộ nhớ tạm để dán thẳng vào Canva bằng Ctrl+V.
- Mỗi kiểu nhớ riêng bộ màu, màu và phần "Tuỳ chỉnh kiểu", đổi kiểu rồi quay lại không mất.

## Cách hoạt động
`glyphs.js` chứa nét vector của cả 4 font. Trang ghép nét thành path SVG ngay trong trình duyệt nên file xuất ra không phụ thuộc font. PNG được vẽ từ chính SVG đó.

## Font của bạn
Bấm **+ Tải font lên** (hoặc kéo thả file vào trang) để dùng font riêng: .ttf, .otf, .woff. Font chỉ được đọc ngay trong trình duyệt, không gửi lên đâu. Ký tự nào font không có sẽ được báo và thay bằng dấu ?.

Đọc font bằng [opentype.js](https://github.com/opentypejs/opentype.js) (MIT, xem `vendor/opentype.LICENSE`).

## Font NeoPop
Thư mục `fonts/` có các file TTF: NeoPop Display VN Black, NeoPop Display VN, NeoPop Text VN, NeoPop Candy VN.
