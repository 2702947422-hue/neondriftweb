# 霓虹漂移 Neondrift Web

three.js 赛车游戏前端。源码在 `src/`，构建产物在 `dist/`，只发布 `dist/`。

## 目录

| 路径 | 内容 |
| --- | --- |
| `src/index.html` | 页面骨架（样式和脚本在构建时注入） |
| `src/styles/` | 样式，按文件名顺序拼接 |
| `src/js/` | 游戏代码，按目录和文件名顺序拼进**同一个闭包** |
| `src/vendor/` | three.js r158 与 GLTFLoader |
| `src/images/` | 登录门背景图、车库预制缩略图（`cars/`）、房间里的人物图（`figures/`） |
| `music/` | 背景歌曲原件，传到 OSS 的 `music/` 用，不进产物，也不进 git |
| `public/` | 贴图、`nd-config.js` 和还没放到 OSS 的模型，原样拷进产物 |
| `tools/build.mjs` | 构建脚本（esbuild 压缩、内容哈希、预压缩 gzip） |
| `tools/dev-server.mjs` | 本地静态服务，并把 `/lbapi` 转发到本机后端 |

`src/js/` 的分层：`00-core` 基础与赛道数据 → `10-world` 场景 → `20-vehicles` 车辆 → `30-gameplay` 物理与 HUD →
`40-audio` 声音 → `50-ui` 菜单界面 → `60-session` 比赛流程 → `70-online` 联机 → `80-app` 主循环与启动。

这些文件是同一个作用域的片段，不是 ES 模块：可以直接互相引用函数，但**文件名前缀决定执行顺序**，
顶层 `let`/`const` 必须排在首次执行到它的代码之前。

### 新增地图

1. `00-core/10-track-data.js` 登记走线、光照（`ground: 'kit'`；要有起伏就加 `elev: [[采样序号, 高度], …]`，地形由该图自己铺）。
2. 在 `10-world/` 新建一份 `MAP_KIT.<id>`，写路面、起点门、布景和选图剪影；共用工具与字段说明见 `71-map-kit.js`，完整例子看 72 ~ 77、79、81 ~ 88 和 91 ~ 99（后两批的公共布景在 `80-scene-kit.js`、`89-nature-kit.js`）。
   想加机关，在走线数据里写：`spans` 桥（第四项写 `'own'` 表示桥身由该图自己搭）、`jumps` 飞跃坡、`pads` 加速带，再写 `air`（腾空时的重力，写了车才会飞起来）；样子由 `build()` 末尾的 `TrackFun.build({...})` 决定，见 `78-track-fun.js`。
   急弯标志紧接着调 `TurnSigns.build({...})`，只用给配色，牌子按走线自动摆；自己做的路灯、门架要用 `TurnSigns.avoid` / `avoidGate` 报位置，免得挡住牌子。见 `78-turn-signs.js`。
3. `60-session/10-coins.js` 补目标时间与星级，`40-audio/20-bgm.js` 补曲子，`src/index.html` 的 `#tracks` 加一张卡。已上线的图改了走线，就在 `TRACK_REV` 里把版本加一，旧成绩不会混进来。

地图数变化后，通关类成就和限定车条件会自动按新的总数计算。

### 新增高模车

1. 模型放进 `public/`，在 `20-vehicles/54-glb-supercars.js` 的 `SUPER_CARS` 加一项：`fit` 是四个轮位，`dress` 按材质名分配漆面、玻璃和车灯。
2. `20-vehicles/00-specs.js` 补车型参数、性能和出厂色，`src/index.html` 的 `#models` 加一张卡，然后重画预制图（见下文）。
3. 量出灯片和排气管口的位置：车灯写进 `20-vehicles/35-lamps.js` 的 `CAR_LAMPS`，管口写进 `30-gameplay/21-exhaust.js` 的 `EXHAUSTS`（电车不写）。漏了不会报错，但这台车不亮灯、不冒尾气。

下架一台车就写进 `RETIRED_CAR_MAP`，旧存档和旧客户端里的它会自动换成指定的车。

### 键位与兑换码

- 键位在 `50-ui/01-keybinds.js`。界面上写按键名的地方加 `data-bind="动作"` 或调 `KeyBinds.main()`，改键后会一起变。不允许绑 Ctrl、Alt：Ctrl+W 会直接关掉网页。
- 人物等级在 `60-session/12-level.js`：每级所需经验、升级奖励、各项经验来源都在文件开头。调试用 `__ND.level(500)` 直接加经验。
- 兑换码在 `60-session/11-redeem.js`。码表在前端，懂技术的人能从网页源码里看到；每台设备各记各的使用记录。

### 好友与私信

顶栏「好友」和聊天窗「私信」在 `70-online/10-friends.js`、`80-app/21-dm.js`，菜单里每 5 秒、比赛中每 15 秒收一次。后端要先建 `lb_dms` 和 `lb_player_keys` 表。

车手编号会发给别人，不能当凭证，所以凡是带编号的请求都要带凭证：房间接口用 `roomReq`，好友和私信用 `70-online/01-identity.js` 的 `identReq`，不要直接用 `netReq`。

- 游客用本机随机密钥，存在 `ndIdent.v1`，不进云存档。清掉浏览器数据就等于换了一个新车手。
- 登录后编号跟着账号走，换设备登录能看到原来的好友和私信；退出登录换回这台设备的游客。
- 账号第一次登录时，会把这台设备的游客编号（连同好友和私信）收归账号。之后在别的设备登录，那边游客的好友不会自动合并，可在账号页手动并入。
- 同一账号在两台设备上进同一间房，以后进的为准。

### 比赛模式

分「普通模式」「竞速赛」「道具赛」三种，在选图页顶部或房间里由房主切换；`race.mode` 在开局时定下，比赛中不变。

- 普通模式：计时跑圈，成绩进榜单，算通关、达标和车辆解锁。
- 竞速赛、道具赛：只比名次，按名次发游戏币，不写任何计时成绩。单人时有 4 位电脑车手，房间里只有真人。
- 竞速赛没有道具，保留氮气，紧跟前车有尾流加速；道具赛没有氮气，靠路上的箱子拿道具。
- `30-gameplay` 里：`60-items` 模式名、道具表与概率，`61-item-models` 模型，`62-item-race` 规则、命中与画面，`63-bots` 电脑车手，`64-speed-race` 竞速赛与尾流。
- 加一种道具：在 `60-items.js` 的 `ITEMS` 加一项，再到 `62-item-race.js` 的 `fire` 写效果；要联机还得把名字加进后端的 `ItemEvents.cs`。
- 联机时道具事件随 `roomlive` 收发，**打没打中由被打的人自己判定**再告诉大家，各家画面有延迟也不会出现两种结果。

### 房间对战

`70-online` 里：`00-net` 心跳与房间状态，`02-lobby` 大厅界面，`04-rivals` 对手的车，`06-race-hud` 排名与成绩。

- 每 0.9 秒一次 `roompoll` 同步名单、准备和进度；比赛中每秒约 8 次 `roomlive` 交换实时位置。
- 所有时刻都换算成服务器时间，各家电脑的钟不准也能同时发车。
- 邀请链接是 `?room=房号`；刷新页面会自动回到原来的房间，正在跑的那一局不再续跑。
- 座位上显示每个人的人物、车（按本人的车漆）、称号和状态；人物和称号随心跳上报，没有这两项的旧客户端显示名字头像。
- 房主要等其他人都准备好才能开始，服务端同样会拦；只有自己一个人时可以直接开。
- 「换车」会取消准备并打开车库。这时菜单只剩车手 / 车库 / 改装，出口只有「返回房间」。
- 同房的人可以直接加好友，不用好友码：加上即互为好友，对方会收到提示。

## 开发

需要 Node.js 20 及以上。

```bash
npm ci
npm run dev       # 监听改动重新打包（不压缩），http://127.0.0.1:10015
npm run build     # 生产构建，输出 dist/
npm run preview   # 预览 dist/
```

本地服务会把接口固定指到 `/lbapi`，再转发给本机后端（默认 `http://127.0.0.1:8787`，用环境变量 `API` 修改），
不会碰到线上数据。

## 部署

执行 `npm run build`，把 **`dist/` 里的全部文件**上传到 Nginx 站点根目录或对象存储静态网站。

- `assets/` 下的文件名带内容哈希，可以永久缓存；`index.html` 和 `nd-config.js` 不要缓存。
- 旁边的 `.gz` 供 nginx `gzip_static on` 直接使用，不支持的环境忽略即可。

## 接口地址（运行时配置）

页面会加载同目录的 `nd-config.js`，用它在运行时指定后端地址，不需要重新构建：

```js
window.ND_API_BASE = '/lbapi';
```

- 留空（默认）时沿用内置原腾讯云接口。
- 也可以在浏览器里用 `localStorage.setItem('nd_api_base', 'https://<域名>/lbapi')` 临时覆盖。

## Docker 部署

`deploy/` 里是前端容器配置：

- `Dockerfile.web`：先用 Node 构建，再用 nginx:alpine 托管 `dist/`。
- `nginx.conf`：静态托管 + `/lbapi` 反代到 Compose 里的 `api:10010`，带哈希的资源永久缓存、模型/贴图 30 天、页面不缓存。
- `40-nd-config.sh`：容器启动时按环境变量 `ND_API_BASE` 生成 `nd-config.js`，默认 `/lbapi`。

后端仓库的 `docker-compose.yml` 会以本目录为 build context 构建前端镜像，宿主机端口 10015。

## 模型加载

- 只下载当前选中的车和当前性别的人物；车库卡片用 `src/images/cars/` 里的预制图，不为缩略图下载整台车模。
- 下载过的 `.glb` 存进浏览器 IndexedDB（库名 `nd-media`），以后直接从本地读。键里带着版本号，换了模型会自动重新下载，旧的自动清掉。
- **版本号不用手写**：构建时按文件内容（MD5）生成 `?v=`，换文件时替换 `public/` 里的同名文件；已经移出 git 的素材还要更新登记，见「上传模型到 OSS」；背景歌曲见下文。
- 下载前会核对线上文件和构建时是不是同一份。CDN 返回旧包时立刻中断，换一个网址重取，还不对就用站点自带的那份。
- 顺序是本地库 → OSS → 同源文件。连续 15 秒没有收到新数据才算超时。

**车库预制图**：换了车模、出厂颜色或默认改装后要重画一次。先 `npm run build`，再 `npm run bake`，
打开 http://localhost:10015 在控制台执行 `await __ND.bakeThumbs()`，图片会写回 `src/images/cars/`，最后重新构建。
哪台车的模型换过、预制图需要重画，构建时会提示。
没有重画时，程序车会现场渲染，靠高模的车会先显示旧图，等模型下载后再更新。
房间里的人物图同理：换了人物模型或服装后执行 `await __ND.bakeFigures()`，写回 `src/images/figures/`。

**先加跨域响应头**：素材域名走的是阿里云 ESA。在 ESA 控制台给 `dirtrally.wuxianhuanjing.com` 固定加上 `Access-Control-Allow-Origin: *`
（规则 > 转换规则 > 修改响应头 > ESA到客户端，类型选静态，操作方式选添加）。
OSS 只在请求带 `Origin` 时才回跨域头。有人直接打开素材网址后，ESA 会缓存一份不带跨域头的，缓存期内浏览器取不到模型和贴图；
大部分素材网站里没有备份，所以**要先加好响应头，再配下面的长缓存**。

**CDN 缓存**：给 `/neon/*.glb` 和 `/music/*.m4a` 配缓存规则（例如 30 天，保留查询参数），否则每次请求几乎都要回源。

## 背景歌曲

- 歌曲从 `https://dirtrally.wuxianhuanjing.com/music/` 边下边播，歌单是 `40-audio/20-bgm.js` 的 `BGM_LIST`。菜单里一直放；比赛中默认放地图配乐，可在设置页或暂停页换成背景歌曲。N 下一首，B 上一首。
- 网络跟不上时自动暂停，攒够 10 秒缓冲再从原位置接着放。OSS 上没有的歌会跳过，一首都没有时改放程序生成的配乐。
- 加歌或换歌：文件放进 `music/`，执行 `python tools/bgm/render.py --list` 登记版本号，新歌再往 `BGM_LIST` 加一行；**先把文件传到 OSS 的 `music/`，再部署页面**。
- 必须是索引在前的 m4a，否则要整首下完才出声：`ffmpeg -i 原文件 -c:a aac -b:a 192k -movflags +faststart music/bgmN.m4a`。
- `bgm4` 到 `bgm8` 写在 `tools/bgm/songs.py`，`bgm9` 到 `bgm20` 写在 `tools/bgm/beats.py`，`bgm21` 到 `bgm40`（DJ 版）写在 `tools/bgm/dj.py`，改完执行 `python tools/bgm/render.py bgm5` 重新生成（需要 numpy、scipy、ffmpeg）。
- `bgm41` 到 `bgm46` 带人声，歌词和脚本在 `tools/bgm/vocal.py`，用开源模型 ACE-Step 1.5 生成，要在有显卡的机器上跑（步骤写在文件开头）。

## 上传模型到 OSS

```bash
OSS_DRY_RUN=1 python3 tools/oss_upload_runtime.py          # 先看会传哪些
OSS_AK=xxx OSS_SK=xxx python3 tools/oss_upload_runtime.py
```

内容没变的文件会跳过；传完自动核对玩家实际访问的 CDN 网址。**先上传，再部署页面**；顺序反了也不会用错模型，只是会多绕一次。

大部分模型和贴图只在 OSS 上，内容登记在 `src/media-remote.json`，git 仓库和服务器构建的网站里都没有它们，OSS 不通就加载不了。
这些文件在 `.gitignore` 里，本地 `public/` 可以留着，本地构建以它为准；**服务器构建只看登记**。
所以换这类素材要三步：替换 `public/` 里的文件，传到 OSS，更新登记里的 `size` 和 `md5`。漏了登记，服务器上会继续用旧版本号。

还没传到 OSS、仍留在 git 里的有 15 个：已下架的 `supra.glb` 和 12 张 `supra_*.jpg`、`cybertruck.glb`，以及没有用到的 `rb22_carbon_weave.png`。
两台车的加载代码还在，直接删文件会构建失败；重新上架前先把文件传到 OSS。
上传并核对后可以同样搬走：登记 `size` 和 `md5`，加进 `.gitignore`，再执行 `git rm --cached`。
注意上传脚本只扫描 `.glb` 和 `boy_*`、`girl_*`、`p911_mark_*` 的 jpg，其余贴图要手动上传。
