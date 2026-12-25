# 霓虹漂移 Neondrift Web

纯静态前端发布目录，包含 `index.html`、模型、贴图、音频等资源。

## 部署

将本目录全部文件上传到 Nginx 站点根目录或对象存储静态网站即可。

如同域部署自建后端，可在 `index.html` 主脚本前注入：

```html
<script>window.ND_API_BASE = '/lbapi';</script>
```

未设置时默认连接原腾讯云接口，不影响已有发布版本。
