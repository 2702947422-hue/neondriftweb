
  /* =========================================================
     人物小图：房间里给每位车手看的全身像
     形象代号 = 性别-套装（f-race、m-tux……），随心跳发给同房间的人。
     图是预先画好的（src/images/figures，构建时注入 FIG_THUMBS），不为别人的形象下载人物模型。
     ========================================================= */
  const lookCode = () => (lookState.gender === 'f'
    ? 'f-' + (GIRL_SUIT_NAME[lookState.girlSuit] ? lookState.girlSuit : 'orig')
    : 'm-' + currentBoySuit());

  // 旧版客户端不报形象、或代号不认识时返回 null，由界面用名字头像代替
  function lookInfo(code) {
    const [g, suit] = String(code || '').split('-');
    const name = g === 'f' ? GIRL_SUIT_NAME[suit] : (g === 'm' ? BOY_SUIT_NAME[suit] : '');
    const art = FIG_THUMBS[code];
    return name && art ? { url: art.url, name } : null;
  }

  // 重画全部人物小图，写进 src/images/figures（换了人物模型或贴图后用，见 README）
  async function bakeFigureThumbs() {
    const until = async (ok, what) => {
      for (let i = 0; !ok(); i++) { if (i > 300) throw new Error(what + ' 加载失败'); await bootSleep(100); }
    };
    const W = 240, H = 420, rnd = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    rnd.setSize(W, H, false);
    rnd.outputColorSpace = THREE.SRGBColorSpace;
    rnd.toneMapping = THREE.ACESFilmicToneMapping;
    rnd.toneMappingExposure = 1.12;
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, W / H, 0.1, 50);
    sc.environment = scene.environment;
    sc.add(new THREE.HemisphereLight(0xc4d2f5, 0x1a1424, 1.1));
    const lamp = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); sc.add(l); };
    lamp(0xffffff, 2.0, 2.6, 4.6, 4.8);
    lamp(0x63e6ff, 1.5, -4, 2.6, -3);
    lamp(0xff5f9e, 1.2, 4, 2.2, -3);

    const out = {};
    for (const [g, key, suits, load, apply] of [
      ['f', 'girl', GIRL_SUITS, loadGirlSuitTex, applyGirlSuit], ['m', 'boy', BOY_SUITS, loadBoySuitTex, applyBoySuit]]) {
      const S = FIG_SKIN[key];
      loadFigSkin(key);
      await until(() => S.buf, key);
      const fig = makeSkinFigure(key);
      await until(() => fig.userData.skinRoot, key);
      sc.add(fig);
      fig.rotation.y = 0.32;
      if (fig.userData.animCtl) for (let t = 0; t < 1; t += 0.05) fig.userData.animCtl(t);
      for (const { id } of suits) {
        let done = false;
        load(id, () => { done = true; });
        await until(() => done, key + '-' + id);
        await bootSleep(300);              // 模型内嵌贴图解码；自带的当前套装也已经换完
        apply(fig, id);
        fig.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(fig, true), c = box.getCenter(new THREE.Vector3());
        const tall = box.max.y - box.min.y, wide = box.max.x - box.min.x;
        const dist = Math.max(tall, wide * H / W) * 0.53 / Math.tan(cam.fov * Math.PI / 360);
        cam.position.set(c.x, c.y + tall * 0.06, c.z + dist);
        cam.lookAt(c);
        rnd.render(sc, cam);
        const tex = S.suits[id];
        out[g + '-' + id] = { sig: 'v1|' + mediaKey(S.url) + '|' + (tex ? mediaKey(tex) : ''), url: rnd.domElement.toDataURL('image/webp', 0.9) };
      }
      sc.remove(fig);
    }
    rnd.dispose();
    return (await fetch('/__bake?to=figures', { method: 'POST', body: JSON.stringify(out) })).text();
  }
