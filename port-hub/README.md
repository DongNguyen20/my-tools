# Port Hub

Tool `/port-hub/` trên trang Tools: xem cổng nào đang mở, tiến trình dev nào đang chạy ngầm trên máy, tắt/bật bằng một nút. Trang web làm giao diện. Việc thật (đọc tiến trình, tắt, bật app) do một **agent** nhỏ chạy trên máy làm, chỉ nghe ở `127.0.0.1:7777`.

- [Cách hoạt động](#cách-hoạt-động)
- [Cài trên máy mới](#cài-trên-máy-mới)
- [Dùng hằng ngày](#dùng-hằng-ngày)
- [App đã lưu](#app-đã-lưu)
- [An toàn](#an-toàn)
- [File và test](#file-và-test)

## Cách hoạt động

```
trình duyệt: https://…/port-hub/  ──fetch──▶  agent trên máy: http://127.0.0.1:7777/api/…
nút “Bật hub” = link porthub://start  ──▶  hệ điều hành mở agent (đã đăng ký lúc cài)
```

- Agent không tự chạy khi mở máy. Bấm "Bật hub" khi cần. Agent tự tắt sau 30 phút không ai mở trang (`HUB_IDLE_MIN`, `0` = không bao giờ tắt). Trang cũng có nút "Tắt hub".
- Trên trang, bấm nút là bật/tắt, khỏi phải mở thư mục nào.
- Trình duyệt chỉ tự dò agent khi trang được mở lại, và chỉ ở trình duyệt đã từng kết nối được. Người khác mở trang thì thấy hướng dẫn cài, không bị trình duyệt hỏi quyền vô cớ.

## Cài trên máy mới

Cần **Node.js 18 trở lên**. Lệnh cài cũng có trên trang (nút "Chép"):

| | Lệnh (chạy một lần) | Cài vào |
| --- | --- | --- |
| Windows (PowerShell) | `irm https://my-tools-omega-sand.vercel.app/port-hub/install.ps1 \| iex` | `%LOCALAPPDATA%\PortHub` + khoá `HKCU\Software\Classes\porthub` |
| macOS (Terminal) | `curl -fsSL https://my-tools-omega-sand.vercel.app/port-hub/install.sh \| bash` | `~/Library/Application Support/PortHub` + `~/Applications/Port Hub.app` |

- Lệnh cài tải các file trong `agent/` từ chính trang web, đăng ký link `porthub://`, bật agent rồi mở trang.
- Cập nhật agent:
  - Từ agent v3 trở đi, trang hiện nút **"Cập nhật agent"** khi có bản mới (`LATEST_AGENT` trong `index.html`). Agent tự tải file mới từ trang (`/api/update`) rồi tự khởi động lại.
  - Agent cũ hơn thì chạy lại lệnh cài.
  - Danh sách app đã lưu không mất.
- Gỡ: chạy lệnh tương tự với `uninstall.ps1` / `uninstall.sh`. Lệnh gỡ xoá cả danh sách app đã lưu.
- Thử bản trên máy (site chạy bằng `npx serve .` ở cổng 3000): trang tự hiện lệnh có `PORTHUB_SITE=…` để cài từ bản đó.

**Trình duyệt**
- Chrome / Edge: lần đầu có thể hỏi quyền "truy cập ứng dụng và dịch vụ trên thiết bị này" (Local Network Access). Chọn Cho phép.
- Lần đầu bấm "Bật hub", trình duyệt hỏi có mở ứng dụng không. Trên Windows nó tên là "Microsoft Windows Based Script Host", trên macOS là "Port Hub". Chọn Mở.
- Safari có thể chặn trang https gọi vào `http://127.0.0.1`. Nên dùng Chrome hoặc Edge.

## Dùng hằng ngày

- **App đã lưu:** các lệnh hay dùng (ví dụ `npm run dev` của một repo). Có nút ▶ Bật / ■ Tắt, Mở link, Log, Thư mục, Sửa, Xoá.
- **Cổng đang mở:** mặc định chỉ hiện cổng của tiến trình dev. Tích "Hiện cả cổng của hệ thống / app khác" để xem hết. Nhãn `LAN` nghĩa là máy khác trong mạng cũng vào được.
- **Tiến trình chạy ngầm:** tiến trình dev không mở cổng, kể cả trình duyệt headless do công cụ tự động hoá bỏ lại. Mỗi nhóm cha–con gộp thành một dòng.
- **CPU / RAM:** tính cho cả nhóm tiến trình mà nút Tắt sẽ tắt. Dòng được bảo vệ thì chỉ tính tiến trình đó.
  - CPU là % của cả máy (100% = mọi nhân đều bận, giống Task Manager), đo bằng chênh lệch thời gian CPU giữa hai lần quét. Lần quét đầu hiện "…".
  - RAM ghi MB và % RAM của máy. CPU ≥ 25% tô đỏ.
- **Tóm tắt** (4 ô trên cùng): CPU và RAM của mọi app dev (không tính hệ thống) so với cả máy, kèm thanh đo; app nặng nhất; số cổng dev; số app đã lưu đang chạy.
- **Xếp theo:** Số cổng · Tốn RAM nhất · Tốn CPU nhất · Mới bật · Tên A–Z. Áp dụng cho cả hai bảng. Bấm lại cùng nút (hoặc tiêu đề cột) để đảo chiều. Lựa chọn được nhớ trong trình duyệt.
- Thanh trong ô CPU/RAM so với dòng nặng nhất đang hiện (sàn 5% CPU / 5% RAM máy), để nhìn là thấy cái nào ngốn nhất.

Nút ■ Tắt tắt cả cây tiến trình. Nó leo lên các tiến trình khởi chạy `npm` / `npx` / `cmd /c` / `sh -c` để không còn tiến trình mồ côi. Số trong ngoặc, ví dụ "Tắt (3)", là số tiến trình sẽ bị tắt.
- Windows: `taskkill /T /F`.
- macOS: gửi SIGTERM, từ con lên cha. Sau 1,5 giây tiến trình nào còn sống thì SIGKILL.

## App đã lưu

Lưu trong `apps.json` ở thư mục cài, riêng từng máy. Thêm, sửa ngay trên trang. Mẫu ở `agent/apps.example.json`.

```json
{ "id": "web-dev", "name": "Web (dev)", "cwd": "~/code/my-web", "cmd": "npm run dev", "port": 5173, "url": null }
```

- `port`: agent nhìn cổng này để biết app đang bật hay tắt, và để tìm tiến trình cần tắt, kể cả khi app được bật từ terminal khác.
- macOS: lệnh chạy qua login shell (`$SHELL -lc`), nên PATH có Homebrew / nvm. Thư mục viết `~/…` được.
- Log mỗi lần bật nằm ở `logs/<id>.log` trong thư mục cài.

## An toàn

- Agent chỉ nghe ở `127.0.0.1`, và chặn Host lạ (chống DNS rebinding).
- Request từ trang web (có header `Origin`) chỉ được nhận khi đến từ trang Tools, hoặc từ `localhost:3000` khi thử trên máy. Thêm origin bằng `HUB_ORIGINS`. Trang web khác bị trả 403, và CORS không trả lời cho nó.
- Mọi POST phải có header `x-hub: 1`, nên trình duyệt buộc phải hỏi preflight trước. Origin lạ không qua được bước này.
- Link `porthub://` chỉ bật agent, không truyền nội dung URL đi đâu cả.
- Không cho tắt (hiện mờ, không có nút Tắt):
  - tiến trình hệ thống;
  - chính agent;
  - Claude Code / VS Code;
  - runtime của công cụ AI khác (Codex);
  - trên macOS: tiến trình của user khác.

## File và test

| File | Việc |
| --- | --- |
| `index.html` | trang tool (giao diện; gọi agent ở `127.0.0.1:7777`) |
| `install.ps1` / `uninstall.ps1` | cài / gỡ agent trên Windows |
| `install.sh` / `uninstall.sh` | cài / gỡ agent trên macOS |
| `agent/server.mjs` | server HTTP + API (quét + CPU %, tắt, bật, log, tắt hub, tự cập nhật, tự tắt khi rảnh) |
| `agent/model.mjs` | phân loại tiến trình: dev / được bảo vệ / tắt từ đâu (không I/O) |
| `agent/scan.ps1` | Windows: tiến trình + cổng LISTEN dạng JSON |
| `agent/scan-posix.mjs` | macOS: đọc `ps` + `lsof` |
| `test/` | test với snapshot giả lập, chạy được trên cả hai hệ điều hành |

`test/` và README này nằm trong `.vercelignore`. Phần còn lại được Vercel phục vụ, để lệnh cài tải được.

```
node --test port-hub/test/model.test.mjs
node --test port-hub/test/scan-posix.test.mjs
```
