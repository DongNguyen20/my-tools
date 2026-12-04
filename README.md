# Tools

Các công cụ nhỏ dạng trang tĩnh (HTML/CSS/JS), deploy bằng Vercel. Không có bước build.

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

## Cấu trúc

```
index.html          trang chủ, liệt kê các tool
vercel.json         cleanUrls + trailingSlash
<ten-tool>/
  index.html        mỗi tool một thư mục, tự chứa
```

## Thêm tool mới

1. Tạo thư mục `<ten-tool>/` (chữ thường, gạch nối) chứa `index.html` và các file đi kèm.
2. Thêm một `<li>` vào danh sách trong `index.html` ở thư mục gốc.
3. Thêm một dòng vào bảng [Danh sách tool](#danh-sách-tool).
4. Commit rồi push lên `main`. Vercel tự deploy.

## Chạy thử ở máy

```bash
npx serve .
```

Mở http://localhost:3000.

## Deploy

Repo đã được import vào Vercel (Framework Preset: **Other**, không có build command, output directory để trống). Mỗi lần push lên `main` thì Vercel deploy bản production. Push lên branch khác thì Vercel tạo bản preview có link riêng.
