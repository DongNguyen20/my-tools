#!/bin/bash
# macOS: stop the Port Hub server itself (apps it started keep running).
PORT="${HUB_PORT:-7777}"
PIDS=$(lsof -nP -tiTCP:"$PORT" -sTCP:LISTEN 2>/dev/null)
if [ -n "$PIDS" ]; then kill $PIDS && echo "Port Hub stopped."; else echo "Port Hub is not running."; fi
