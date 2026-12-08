#!/bin/bash
# Port Hub agent installer for macOS. Run in Terminal:
#   curl -fsSL https://my-tools-omega-sand.vercel.app/port-hub/install.sh | bash
# Installs into ~/Library/Application Support/PortHub, adds "~/Applications/Port Hub.app" which opens porthub:// links
# (the page's "Bật hub" button), starts the agent. Nothing runs at login. Run again to update.
# Uninstall: curl -fsSL https://my-tools-omega-sand.vercel.app/port-hub/uninstall.sh | bash
set -euo pipefail
SITE="${PORTHUB_SITE:-https://my-tools-omega-sand.vercel.app/port-hub}"
DIR="$HOME/Library/Application Support/PortHub"
APP="$HOME/Applications/Port Hub.app"

NODE="$(command -v node || true)"
if [ -z "$NODE" ]; then
  echo "Port Hub cần Node.js 18+ (chưa có). Cài: brew install node  (hoặc tải ở https://nodejs.org) rồi chạy lại lệnh này."
  exit 1
fi
if [ "$("$NODE" -p 'process.versions.node.split(".")[0]')" -lt 18 ]; then
  echo "Node.js $("$NODE" -v) quá cũ, cần 18+."; exit 1
fi

# an older agent may be running: stop it so the new files are used
curl -fsS -m 2 -X POST -H 'x-hub: 1' http://127.0.0.1:7777/api/shutdown >/dev/null 2>&1 && sleep 0.4 || true

mkdir -p "$DIR"
for f in server.mjs model.mjs scan-posix.mjs apps.example.json; do
  curl -fsSL "$SITE/agent/$f" -o "$DIR/$f"
done

# launcher: start the agent in the background unless it is already listening.
# The node path is fixed here because apps opened from Finder do not get the Terminal PATH (Homebrew, nvm).
cat > "$DIR/start.sh" <<EOF
#!/bin/bash
cd "$DIR" || exit 1
/usr/sbin/lsof -nP -iTCP:7777 -sTCP:LISTEN >/dev/null 2>&1 && exit 0
SHELL="\${SHELL:-/bin/zsh}" nohup "$NODE" server.mjs >hub.log 2>&1 &
EOF
chmod +x "$DIR/start.sh"

# a tiny AppleScript app that handles porthub:// (it never uses the URL itself) and also starts the hub when opened
mkdir -p "$HOME/Applications"
rm -rf "$APP"
SCRIPT="$(mktemp -t porthub).applescript"
cat > "$SCRIPT" <<EOF
on run
  do shell script quoted form of "$DIR/start.sh" & " >/dev/null 2>&1 &"
end run
on open location theURL
  do shell script quoted form of "$DIR/start.sh" & " >/dev/null 2>&1 &"
end open location
EOF
osacompile -o "$APP" "$SCRIPT"
rm -f "$SCRIPT"
PLIST="$APP/Contents/Info.plist"
PB=/usr/libexec/PlistBuddy
$PB -c "Set :CFBundleIdentifier app.porthub.launcher" "$PLIST" 2>/dev/null || $PB -c "Add :CFBundleIdentifier string app.porthub.launcher" "$PLIST"
$PB -c "Add :LSUIElement bool true" "$PLIST" 2>/dev/null || true
$PB -c "Add :CFBundleURLTypes array" \
    -c "Add :CFBundleURLTypes:0 dict" \
    -c "Add :CFBundleURLTypes:0:CFBundleURLName string Port Hub" \
    -c "Add :CFBundleURLTypes:0:CFBundleURLSchemes array" \
    -c "Add :CFBundleURLTypes:0:CFBundleURLSchemes:0 string porthub" "$PLIST"
# Info.plist changed: re-sign ad hoc, or Apple Silicon refuses to open the app
codesign --force --deep --sign - "$APP" >/dev/null 2>&1 || true
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$APP" || true

"$DIR/start.sh"
echo "Đã cài Port Hub vào $DIR"
echo 'Lần sau chỉ cần mở trang Port Hub và bấm "Bật hub".'
[ -n "${PORTHUB_NO_OPEN:-}" ] || open "$SITE/"
