#!/bin/bash
# macOS: double-click to start Port Hub in the background (if it is not running yet) and open it in the browser.
cd "$(dirname "$0")" || exit 1
PORT="${HUB_PORT:-7777}"
if ! command -v node >/dev/null 2>&1; then
  echo "Chưa có Node.js. Cài bằng: brew install node  (hoặc tải ở https://nodejs.org)"
  read -r -p "Nhấn Enter để đóng…" _
  exit 1
fi
if ! lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  nohup node server.mjs >logs-hub.txt 2>&1 &
  sleep 1
fi
open "http://localhost:$PORT"
echo "Port Hub đang chạy ở http://localhost:$PORT — có thể đóng cửa sổ Terminal này."
