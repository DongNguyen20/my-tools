#!/bin/bash
# Port Hub agent uninstaller for macOS:
#   curl -fsSL https://my-tools-omega-sand.vercel.app/port-hub/uninstall.sh | bash
# Stops the agent, removes "~/Applications/Port Hub.app" and ~/Library/Application Support/PortHub (saved apps included).
# Apps it started keep running.
curl -fsS -m 2 -X POST -H 'x-hub: 1' http://127.0.0.1:7777/api/shutdown >/dev/null 2>&1 && sleep 0.4 || true
APP="$HOME/Applications/Port Hub.app"
[ -d "$APP" ] && /System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -u "$APP" 2>/dev/null
rm -rf "$APP" "$HOME/Library/Application Support/PortHub"
echo "Đã gỡ Port Hub."
