# Port Hub

Bảng điều khiển chạy trên máy (Windows hoặc macOS) để xem cổng nào đang mở, tiến trình dev nào đang chạy ngầm, rồi tắt/bật bằng một nút. Không đăng lên web: thư mục này nằm trong `.vercelignore`.

- [Cài trên máy mới](#cài-trên-máy-mới)
- [Mở / tắt hub](#mở--tắt-hub)
- [Trang có gì](#trang-có-gì)
- [App đã lưu](#app-đã-lưu)
- [An toàn](#an-toàn)
- [File và test](#file-và-test)

## Cài trên máy mới

Chỉ cần **Node.js 18 trở lên**. Không có `npm install`, vì hub không dùng thư viện ngoài.

| | Windows 10/11 | macOS |
| --- | --- | --- |
| Node.js | tải bản LTS ở nodejs.org | `brew install node` hoặc tải ở nodejs.org |
| Công cụ hệ thống | PowerShell, `taskkill` (có sẵn) | `ps`, `lsof`, `kill` (có sẵn) |

Chép (hoặc `git clone`) repo này, rồi vào thư mục `port-hub`.

## Mở / tắt hub

| | Windows | macOS |
| --- | --- | --- |
| Mở | nhấp đúp `start-hub.cmd` | nhấp đúp `start-hub.command` |
| Tắt hub | `stop-hub.cmd` | `stop-hub.command` |

- Server chạy ngầm, rồi trình duyệt mở `http://localhost:7777`. Nếu hub đang chạy rồi thì chỉ mở trình duyệt.
- Tắt hub thì các app do hub bật vẫn chạy tiếp.
- macOS, lần đầu:
  - Nếu macOS chặn file `.command`, bấm chuột phải → Open.
  - Nếu file mất quyền chạy (ví dụ chép qua USB), chạy `chmod +x *.command` một lần.
  - Cửa sổ Terminal đóng lại được ngay.
- Đổi cổng: đặt biến môi trường `HUB_PORT` (với `.cmd` phải sửa thêm số 7777 trong file).

## Trang có gì

- **App đã lưu:** các lệnh hay dùng (ví dụ `npm run dev` của một repo). Nút ▶ Bật / ■ Tắt, Mở link, xem Log, mở Thư mục, Sửa, Xoá.
- **Cổng đang mở:** mặc định chỉ hiện cổng của tiến trình dev (node, python, java, postgres…). Tích “Hiện cả cổng của hệ thống / app khác” để xem hết. Nhãn `LAN` = máy khác trong mạng cũng vào được.
- **Tiến trình chạy ngầm:** tiến trình dev không mở cổng, kể cả trình duyệt headless do công cụ tự động hoá bỏ lại. Mỗi nhóm cha–con gộp thành một dòng.
- Tự làm mới mỗi 5 giây (tắt được ở góc trên).

Nút ■ Tắt tắt cả cây tiến trình, và leo lên các tiến trình khởi chạy `npm` / `npx` / `cmd /c` / `sh -c` để không còn tiến trình mồ côi. Số trong ngoặc, ví dụ “Tắt (3)”, là số tiến trình sẽ bị tắt.
- Windows: `taskkill /T /F`.
- macOS: gửi SIGTERM từ con lên cha, sau 1,5 giây tiến trình nào còn sống thì SIGKILL.

## App đã lưu

Lưu trong `apps.json`. File này riêng cho từng máy (đường dẫn mỗi máy một khác) nên không commit; xem mẫu ở `apps.example.json`. Thêm/sửa ngay trên trang là được.

```json
{ "id": "web-dev", "name": "Web (dev)", "cwd": "~/code/my-web", "cmd": "npm run dev", "port": 5173, "url": null }
```

- `cwd`: Windows `F:\\code\\my-web`, macOS được dùng `~/…`.
- `port`: hub nhìn cổng này để biết app đang bật hay tắt, và để tìm tiến trình cần tắt (kể cả khi app được bật từ terminal khác).
- Trên macOS, lệnh chạy qua login shell (`$SHELL -lc`), nên PATH có Homebrew / nvm như trong Terminal.
- Log của mỗi lần bật ở `logs/<id>.log`.

## An toàn

- Chỉ nghe trên `127.0.0.1`. Chặn Host lạ (chống DNS rebinding), và mọi lệnh POST phải có header `x-hub: 1`, nên trang web khác không gọi được.
- Không cho tắt (hiện mờ, không có nút Tắt):
  - tiến trình hệ thống;
  - chính hub;
  - Claude Code / VS Code;
  - runtime của công cụ AI khác (Codex);
  - trên macOS, thêm tiến trình của user khác.

## File và test

| File | Việc |
| --- | --- |
| `server.mjs` | server HTTP + API (quét, tắt, bật, log) |
| `model.mjs` | phân loại tiến trình: dev / được bảo vệ / tắt từ đâu (không I/O) |
| `scan.ps1` | Windows: tiến trình + cổng LISTEN dạng JSON |
| `scan-posix.mjs` | macOS: đọc `ps` + `lsof` |
| `index.html` | giao diện |
| `apps.example.json` | mẫu app đã lưu |
| `start-hub.*` / `stop-hub.*` | mở / tắt hub (`.cmd` Windows, `.command` macOS) |

Test (chạy được trên cả hai hệ điều hành, dùng snapshot giả lập):

```
node --test test/model.test.mjs
node --test test/scan-posix.test.mjs
```
