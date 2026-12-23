#!/usr/bin/env bash
# Starts the site without a key, walks it in a browser, stops it again.
set -u
env -u GEMINI_API_KEY PORT=8788 node server/index.ts & server=$!
for _ in $(seq 1 25); do curl -sf -o /dev/null http://localhost:8788/ && break; sleep 0.2; done
PYTHONUTF8=1 timeout 70 "$(command -v py || command -v python3)" scripts/browser_check.py http://localhost:8788; result=$?
kill "$server"
exit $result
