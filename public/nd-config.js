/* 运行时接口配置（部署时可覆盖，不需要改 index.html）
   Docker 部署时容器启动会按环境变量 ND_API_BASE 重写本文件；
   本地直接打开时留空，游戏沿用内置默认接口。 */
window.ND_API_BASE = window.ND_API_BASE || '';
