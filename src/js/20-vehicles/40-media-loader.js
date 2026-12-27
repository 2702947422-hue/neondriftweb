  // ===== 阿尔法EVO 高模（用户上传 GLB）=====
  // 源模型：evo.glb（减面后 ~2.6MB / 1024 贴图）。原始坐标：X 为车长、Y 为高（车轮贴地 y=0）、Z 为车宽。
  // 模型本身比例偏窄偏高，这里按游戏车身尺寸做非等比装配：车长 4.24、车宽 1.86、车高 1.16。
  // evo.glb 已在离线阶段做过姿态烘焙：车头朝 +Z、车轮贴地 y=0、车长 4.24、车宽 1.92、车高 1.06，运行时不需再旋转/缩放
  // v2：用户新导出的 EVO（Tripo 高模，贴图颜色已烘到顶点色，6.7MB / 12.7 万顶点）
  // 装配：车长 4.24 不变，横向拉宽到 1.92、纵向压到 1.155，贴近实车比例
  // ===== 大模型外置：阿里云 OSS（自定义域名）+ 完整 URL 加载 =====
  // 页面托管单应用上限 50MB，四个大模型挪到对象存储用绝对地址取；
  // 对象存储没配 CORS 或暂时不通时，自动回退到同源文件（pub 里还留着就照旧能玩）。
  const MEDIA_BASE = 'https://dirtrally.wuxianhuanjing.com/neon/';
  // 素材清单 MEDIA_FILES 由构建生成：{ 文件名: { md5, size } }。版本号取自文件内容，换了文件网址自动跟着变，
  // 不需要（也不允许）在代码里手写 ?v=。
  const mediaURL = (name) => MEDIA_BASE + name + mediaVersion(name);
  const mediaLocal = (url) => {
    const u = String(url);
    return u.indexOf(MEDIA_BASE) === 0 ? u.slice(MEDIA_BASE.length) : '';
  };
  const mediaInfo = (url) => MEDIA_FILES[mediaLocal(url).split('?')[0]];
  // ===== 模型本地库 =====
  // 浏览器自带缓存装不下 7MB 以上的单个文件（每次打开都重新下载），所以下载过的模型存进 IndexedDB。
  // 键里带着版本号：换了模型就是新键，旧版本和已下架的模型会自动清掉。存不了（隐私模式 / 空间不足）就当没有，照常下载。
  let mediaDbOnce = null;
  function mediaDb() {
    if (!mediaDbOnce) mediaDbOnce = new Promise((resolve) => {
      try {
        const q = indexedDB.open('nd-media', 1);
        q.onupgradeneeded = () => q.result.createObjectStore('kv');
        q.onsuccess = () => { q.result.onversionchange = () => q.result.close(); resolve(q.result); };
        q.onerror = () => resolve(null);
        // 个别旧浏览器 open 会一直没有回音；第二个定时器是让主线程刚卡完时，已排队的成功事件先跑
        setTimeout(() => setTimeout(() => resolve(null), 500), 4000);
      } catch (e) { resolve(null); }
    });
    return mediaDbOnce;
  }
  async function mediaStore(mode, run) {
    const db = await mediaDb();
    if (!db) return undefined;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction('kv', mode);
        const rq = run(tx.objectStore('kv'));
        tx.oncomplete = () => resolve(rq && rq.result);
        tx.onerror = tx.onabort = () => resolve(undefined);
      } catch (e) { resolve(undefined); }
    });
  }
  const mediaGet = (key) => mediaStore('readonly', (st) => st.get(key));
  const mediaPut = (key, val) => mediaStore('readwrite', (st) => { st.put(val, key); });
  const mediaDrop = (key) => mediaStore('readwrite', (st) => { st.delete(key); });
  const mediaKey = (url) => 'file:' + (mediaLocal(url) || url);
  async function mediaKeep(url, buf) {
    const key = mediaKey(url), base = key.split('?')[0];
    const keys = (await mediaStore('readonly', (st) => st.getAllKeys())) || [];
    for (const k of keys) {
      const b = String(k).split('?')[0];
      if (k !== key && (b === base || (b.startsWith('file:') && !MEDIA_FILES[b.slice(5)]))) await mediaDrop(k);
    }
    await mediaPut(key, buf);
  }
  // 头部写明的长度和实际一致才算完整：错误页、下到一半的文件都不能进本地库
  function isWholeGLB(buf) {
    if (!(buf instanceof ArrayBuffer) || buf.byteLength < 20) return false;
    const v = new DataView(buf);
    return v.getUint32(0, true) === 0x46546C67 && v.getUint32(8, true) === buf.byteLength;
  }
  // 超时按「多久没有新数据」算，不按总时长算：慢网下大模型只要还在下就不掐断
  const MEDIA_STALL_MS = 15000;
  // want = 清单里的 { md5, size }：先看响应头，内容对不上就立刻掐断，不白下整个旧包
  async function downloadMedia(url, want, onProgress) {
    const ac = new AbortController();
    let timer = 0;
    const alive = () => { clearTimeout(timer); timer = setTimeout(() => ac.abort(), MEDIA_STALL_MS); };
    alive();
    try {
      const r = await fetch(url, { signal: ac.signal });
      if (!r.ok) throw new Error('http ' + r.status);
      const total = r.headers.get('content-encoding') ? 0 : Number(r.headers.get('content-length')) || 0;
      const etag = (r.headers.get('etag') || '').replace(/"/g, '').toLowerCase();   // 对象存储的 ETag 就是 MD5
      if (want && (/^[0-9a-f]{32}$/.test(etag) ? etag !== want.md5 : total && total !== want.size)) throw staleMedia(url);
      const reader = r.body.getReader();
      const parts = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        alive();
        parts.push(value); got += value.length;
        if (onProgress && total) onProgress(Math.min(1, got / total));
      }
      if (want && got !== want.size) throw staleMedia(url);
      const out = new Uint8Array(got);
      let at = 0;
      for (const p of parts) { out.set(p, at); at += p.length; }
      return out.buffer;
    } catch (e) { ac.abort(); throw e; } finally { clearTimeout(timer); }
  }
  const staleMedia = (url) => Object.assign(new Error('stale ' + url), { stale: true });
  // 对象存储 → 同源文件，只认和清单一致的内容。
  // 页面比素材先上线时，CDN 会把旧文件锁在新网址下；遇到就换一个每 10 分钟变一次的网址绕过去。
  async function fetchMedia(url, onProgress) {
    const want = mediaInfo(url), tries = [url, mediaLocal(url)];
    let err = null, stale = false;
    for (let i = 0; i < tries.length; i++) {
      try { return { buf: await downloadMedia(tries[i], want, onProgress), exact: true }; }
      catch (e) {
        err = e;
        if (e.stale && i === 0) { stale = true; tries.splice(1, 0, url + '.' + Math.floor(Date.now() / 600000).toString(36)); }
      }
    }
    if (!stale) throw err;
    // 哪里都没有新版：旧文件也比缺车强，先用着，但不存本地
    console.warn('[media] outdated copy in use', url);
    return { buf: await downloadMedia(url, null, onProgress), exact: false };
  }
  // 取一个 .glb：本地库 → 对象存储 → 同源文件
  async function loadMedia(url, onProgress) {
    const saved = await mediaGet(mediaKey(url));
    if (isWholeGLB(saved)) return saved;
    const { buf, exact } = await fetchMedia(url, onProgress);
    if (!isWholeGLB(buf)) throw new Error('incomplete ' + url);
    if (exact) mediaKeep(url, buf);
    return buf;
  }
  // 车库卡片上的下载进度（obj.card = 车型 id）
  function paintLoadProgress(obj, ratio) {
    const card = obj.card && document.querySelector('#models .md[data-model="' + obj.card + '"]');
    if (!card) return;
    card.classList.toggle('loading', ratio != null);
    if (ratio != null) card.dataset.load = '加载 ' + Math.floor(ratio * 100) + '%';
  }
  function glbLoad(obj, onLoad, onFail) {
    loadMedia(obj.url, (r) => paintLoadProgress(obj, r))
      .then((buf) => new Promise((ok, no) => { new THREE.GLTFLoader().parse(buf, '', ok, no); })
        .catch((e) => { mediaDrop(mediaKey(obj.url)); throw e; }))
      .then((gltf) => {
        paintLoadProgress(obj, null);
        // 车模几何由所有副本共用，重建车时靠这个标记跳过释放
        gltf.scene.traverse((o) => { if (o.geometry) o.geometry.userData.sharedModel = true; });
        try { onLoad(gltf); } catch (e) { console.error('[model] setup failed', obj.url, e); }
      }, (e) => {
        paintLoadProgress(obj, null);
        console.warn('[model] load failed', obj.url, e && e.message);
        if (onFail) onFail();
      });
  }
  const EVO_GLB = { url: mediaURL('evo_hd.glb'), aero: false, scale: 1.0, sx: 1.0, sy: 1.0, rotY: 0, card: 'evo', ready: null, failed: false, tries: 0 };
