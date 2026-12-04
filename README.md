# Tools

Các công cụ nhỏ dạng trang tĩnh (HTML/CSS/JS), deploy bằng Vercel. Không có bước build. Mọi xử lý file chạy trên trình duyệt.

## Mục lục

- [Danh sách tool](#danh-sách-tool)
- [Cấu trúc](#cấu-trúc)
- [Thêm tool mới](#thêm-tool-mới)
- [Chạy thử ở máy](#chạy-thử-ở-máy)
- [Deploy](#deploy)

## Danh sách tool

| Tool | Đường dẫn | Mô tả |
|---|---|---|
| Ghép ảnh in giấy | `/ghep-anh/` | Xếp nhiều ảnh lên một tờ giấy, xuất PDF hoặc Word |
| Word sang PDF | `/word-sang-pdf/` | Hiển thị .docx (docx-preview) rồi in ra “Lưu dưới dạng PDF” |
| PDF sang Word | `/pdf-sang-word/` | Lấy chữ thành đoạn văn sửa được, hoặc mỗi trang một hình |
| Ảnh ↔ PDF | `/anh-pdf/` | Nhiều ảnh → 1 PDF; PDF → ảnh JPG/PNG (lẻ hoặc .zip). `#pdf-anh` mở tab thứ hai |
| Gộp / tách PDF | `/gop-tach-pdf/` | Gộp nhiều PDF, kéo thả sắp xếp, xoay, xoá trang, tách từng trang hoặc theo khoảng |

## Cấu trúc

```
index.html          trang chủ: hero, ô tìm kiếm, thẻ tool (vẽ từ danh sách trong site.js)
assets/site.js      danh sách TOOLS + thanh điều hướng (về trang chủ, menu Công cụ) dùng chung
assets/tool.css     giao diện chung của các trang tool
assets/kit.js       hàm dùng chung (ES module): chọn/kéo thả file, tải về, kéo thả sắp xếp, pdf.js, ghi .docx
assets/vendor/      thư viện để sẵn, không gọi CDN: pdf.js 6.5 (legacy build), pdf-lib 1.17, docx-preview 0.4, JSZip 3.10
favicon.svg
vercel.json         cleanUrls + trailingSlash
<ten-tool>/
  index.html        mỗi tool một thư mục, tự chứa
```

## Thêm tool mới

1. Tạo thư mục `<ten-tool>/` (chữ thường, gạch nối) chứa `index.html` và các file đi kèm.
2. Trong `<head>` của tool, thêm `<script src="/assets/site.js" defer></script>` để có thanh điều hướng và favicon.
3. Thêm một mục vào mảng `TOOLS` trong `assets/site.js`: `slug` (trùng tên thư mục), `name`, `short`, `desc`, `tags`, `color`, `icon` (nội dung SVG 24×24). Trang chủ và menu tự cập nhật.
4. Thêm một dòng vào bảng [Danh sách tool](#danh-sách-tool).
5. Commit rồi push lên `main`. Vercel tự deploy.

## Chạy thử ở máy

```bash
npx serve .
```

Mở http://localhost:3000.

## Deploy

Repo đã được import vào Vercel (Framework Preset: **Other**, không có build command, output directory để trống). Mỗi lần push lên `main` thì Vercel deploy bản production. Push lên branch khác thì Vercel tạo bản preview có link riêng.
