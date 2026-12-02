#!/bin/sh
cd "$(dirname "$0")/site" || exit 1
echo "============================================"
echo "  本地网站 http://localhost:8000"
echo "  按 Ctrl+C 停止"
echo "============================================"
if command -v python3 >/dev/null 2>&1; then
  python3 -m http.server 8000 &
elif command -v python >/dev/null 2>&1; then
  python -m http.server 8000 &
else
  echo "缺少 Python 3；可改用：npx serve site"
  exit 1
fi
sleep 1
if command -v open >/dev/null 2>&1; then open "http://localhost:8000/index.html"
elif command -v xdg-open >/dev/null 2>&1; then xdg-open "http://localhost:8000/index.html"
else echo "请手动打开 http://localhost:8000/index.html"; fi
wait
