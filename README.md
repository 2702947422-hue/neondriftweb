# 霓虹漂移 Neondrift Web

纯静态前端发布目录，包含 `index.html`、模型、贴图、音频等资源。

## 部署

将本目录全部文件上传到 Nginx 站点根目录或对象存储静态网站即可。

## 接口地址（运行时配置）

`index.html` 头部会加载同目录的 `nd-config.js`，用它在运行时指定后端地址，不需要改主文件：

```js
window.ND_API_BASE = '/lbapi';
```

- 留空（默认）时沿用内置原腾讯云接口，本地直接打开、不影响已有发布版本。
- 也可以在浏览器里用 `localStorage.setItem('nd_api_base', 'https://<域名>/lbapi')` 临时覆盖。

## Docker 部署

`deploy/` 里是前端容器配置：

- `Dockerfile.web`：nginx:alpine 托管静态资源。
- `nginx.conf`：静态托管 + `/lbapi` 反代到 Compose 里的 `api:10010`，模型/贴图长缓存、页面不缓存。
- `40-nd-config.sh`：容器启动时按环境变量 `ND_API_BASE` 生成 `nd-config.js`，默认 `/lbapi`。

后端仓库的 `docker-compose.yml` 会以本目录为 build context 构建前端镜像，宿主机端口 10015。
