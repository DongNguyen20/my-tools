# Tools

Các công cụ nhỏ dạng trang tĩnh (HTML/CSS/JS), deploy bằng Vercel. Không có bước build. Mọi xử lý file chạy trên trình duyệt.

## Mục lục

- [Danh sách tool](#danh-sách-tool)
- [Cấu trúc](#cấu-trúc)
- [Thêm tool mới](#thêm-tool-mới)
- [Chạy thử ở máy](#chạy-thử-ở-máy)
- [Deploy](#deploy)
- [Tool cần agent trên máy](#tool-cần-agent-trên-máy)

## Danh sách tool

| Tool | Nhóm | Đường dẫn | Mô tả |
|---|---|---|---|
| Ghép ảnh in giấy | Ảnh & in ấn | `/ghep-anh/` | Xếp nhiều ảnh lên một tờ giấy, xuất PDF hoặc Word |
| Ảnh thẻ in giấy | Ảnh & in ấn | `/anh-the/` | Căn ảnh vào khung 3×4,6 cm (kéo, phóng to, xoay), xếp nhiều bản lên giấy, xuất PDF hoặc JPG |
| Word sang PDF | Chuyển đổi file | `/word-sang-pdf/` | Hiển thị .docx (docx-preview) rồi in ra “Lưu dưới dạng PDF” |
| PDF sang Word | Chuyển đổi file | `/pdf-sang-word/` | Lấy chữ thành đoạn văn sửa được, hoặc mỗi trang một hình |
| Gộp / tách PDF | Chỉnh sửa PDF | `/gop-tach-pdf/` | Gộp nhiều PDF, kéo thả sắp xếp, xoay, xoá trang, tách từng trang hoặc theo khoảng |
| Port Hub | Máy tính | `/port-hub/` | Xem cổng và tiến trình chạy ngầm, tắt/bật app dev. Cần agent chạy trên máy ([port-hub/README.md](port-hub/README.md)) |

## Cấu trúc

```
index.html          trang chủ: ô thả file gợi ý tool, danh mục nhóm, ô tìm kiếm, thẻ tool theo nhóm (vẽ từ site.js)
assets/site.js      nhóm CATS, danh sách TOOLS + thanh điều hướng (về trang chủ, menu Công cụ) dùng chung
assets/tool.css     giao diện chung của các trang tool
assets/kit.js       hàm dùng chung (ES module): chọn/kéo thả file, tải về, kéo thả sắp xếp, pdf.js, ghi .docx
assets/vendor/      thư viện để sẵn, không gọi CDN: pdf.js 6.5 (legacy build), pdf-lib 1.17, docx-preview 0.4, JSZip 3.10
favicon.svg
vercel.json         cleanUrls + trailingSlash; header text/plain cho script cài + agent của Port Hub
.vercelignore       file chỉ để trong repo, không lên web (test, README của port-hub)
port-hub/           Port Hub: trang tool + agent chạy trên máy (agent/) + script cài, xem mục cuối
<ten-tool>/
  index.html        mỗi tool một thư mục, tự chứa
```

## Thêm tool mới

1. Tạo thư mục `<ten-tool>/` (chữ thường, gạch nối) chứa `index.html` và các file đi kèm.
2. Trong `<head>` của tool, thêm `<script src="/assets/site.js" defer></script>` để có thanh điều hướng và favicon.
3. Thêm một mục vào mảng `TOOLS` trong `assets/site.js`: `slug` (trùng tên thư mục), `cat` (nhóm, một `id` trong mảng `CATS`), `name`, `short`, `desc`, `tags`, `color`, `icon` (nội dung SVG 24×24). Trang chủ và menu tự cập nhật. Cần nhóm mới thì thêm vào `CATS`, thứ tự trong `CATS` là thứ tự hiển thị.
4. Nếu tool nhận file, thêm `input` để ô "Thả file" ở trang chủ gợi ý được tool này: `input: { kind: 'pdf', many: true, does: n => 'Việc tool sẽ làm với n file' }`. `kind` là một khoá trong `KINDS` (`pdf`, `docx`, `image`…; loại mới thì thêm vào `KINDS`), `many: true` nếu tool nhận nhiều file một lúc. Trang tool phải nhận file qua `<input type="file" id="file">` (sự kiện `change`). Khi người dùng bấm gợi ý, file được tạm lưu trong IndexedDB rồi tự nạp vào ô đó, file không rời khỏi máy.
5. Thêm một dòng vào bảng [Danh sách tool](#danh-sách-tool).
6. Commit rồi push lên `main`. Vercel tự deploy.

## Chạy thử ở máy

```bash
npx serve .
```

Mở http://localhost:3000.

## Deploy

Repo đã được import vào Vercel (Framework Preset: **Other**, không có build command, output directory để trống). Mỗi lần push lên `main` thì Vercel deploy bản production. Push lên branch khác thì Vercel tạo bản preview có link riêng.

## Tool cần agent trên máy

Một trang web tĩnh không tắt/bật được tiến trình trên máy. Những tool như vậy (nhóm `device`, "Máy tính") gồm hai phần:
- trang tool trên web, như mọi tool khác;
- một agent nhỏ chạy trên máy, cài một lần bằng lệnh copy từ trang, và chỉ nghe ở `127.0.0.1`.

Trang gọi agent qua `fetch`. Agent chỉ trả lời origin của trang Tools (CORS).

| Tool | Agent chạy trên | Cần |
|---|---|---|
| Port Hub | Windows, macOS | Node.js 18+ |

Chi tiết: [port-hub/README.md](port-hub/README.md).
