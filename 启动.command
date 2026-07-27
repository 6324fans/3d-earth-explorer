#!/bin/bash
# 🌍 3D 地球 · 一键启动脚本
# 双击运行：自动在本目录起一个本地 HTTP 服务并打开浏览器。
# 关闭本终端窗口（或按 Ctrl+C）即停止服务。

cd "$(dirname "$0")" || exit 1

PORT=8688
while lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; do
  PORT=$((PORT + 1))
done

PY=python3
command -v python3 >/dev/null 2>&1 || PY=python

( sleep 1; open "http://localhost:$PORT" ) &

echo "🌍 3D 地球已启动：http://localhost:$PORT"
echo "   关闭本窗口或按 Ctrl+C 即可停止服务"
"$PY" -m http.server "$PORT"
