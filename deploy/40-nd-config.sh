#!/bin/sh
# 容器启动时按环境变量生成前端接口配置，避免把地址写死进 index.html
set -e
: "${ND_API_BASE:=/lbapi}"
printf "window.ND_API_BASE = '%s';\n" "$ND_API_BASE" > /usr/share/nginx/html/nd-config.js
echo "[nd] ND_API_BASE=$ND_API_BASE"
