  /* ---------------- 车库缩略图：六台车的侧视轮廓（SVG，跟随涂装换色） ---------------- */
  // 每台车按真实比例画：车顶高、轴距、车轮大小、尾翼都不一样，一眼能分出来
  const CAR_ART = {
    // 跑车：长头短尾、低矮车顶、小尾翼
    sports: {
      body: 'M8 56 L10 48 C14 43 24 40 36 39 L60 34 C72 23 84 19 102 18 L124 18 C142 20 154 26 164 36 L184 41 C190 43 193 47 193 53 L193 56 Z',
      wing: 'M4 30 L24 25 L25 30 L6 34 Z M13 31 L15 46 L19 46 L16 30 Z M24 29 L21 43 L25 43 L27 27 Z',
      glass: 'M64 34 C74 24 86 21 102 20 L122 20 C136 22 146 27 154 34 Z',
      stripe: [46, 51], wx: [52, 150], wr: 12.5
    },
    // 越野：高车顶、方盒子、车顶行李架
    g: {
      body: 'M8 56 L8 28 C8 22 12 18 20 17 L40 14 L52 7 C56 5 62 4 68 4 L134 4 C142 4 148 6 152 10 L166 17 L188 20 C193 21 195 25 195 30 L195 56 Z',
      wing: null,
      glass: 'M58 15 L68 8 C72 6 78 5 84 5 L132 5 C138 5 142 7 145 10 L156 15 Z',
      rail: 'M62 3 L146 3',
      stripe: [34, 39], wx: [50, 152], wr: 14
    },
    // 超跑：极低楔形、宽体、中置引擎进气
    f: {
      body: 'M5 56 L5 51 C7 45 13 42 21 41 L48 36 C60 28 72 24 90 23 L112 23 C130 25 142 31 152 40 L180 45 C189 47 194 50 194 55 L194 56 Z',
      wing: 'M10 36 L26 33 L27 37 L11 40 Z',
      glass: 'M54 35 C64 28 74 25 90 24 L110 24 C124 26 135 31 143 38 Z',
      stripe: [47, 52], wx: [48, 154], wr: 13
    },
    // 限定兰博：更薄更斜，高位大尾翼
    l: {
      body: 'M5 56 L5 50 L8 44 L20 39 L44 32 L58 25 L82 21 L110 21 L132 24 L150 37 L178 43 L194 47 L194 56 Z',
      wing: 'M6 18 L40 12 L41 19 L8 25 Z M14 22 L18 43 L22 43 L20 20 Z M30 19 L26 41 L30 41 L33 17 Z',
      glass: 'M60 26 L82 22 L108 22 L126 25 L136 34 L68 33 Z',
      stripe: [46, 51], wx: [46, 156], wr: 13
    },
    // 限定 F12：长机盖、座舱靠后、溜背短尾
    f12: {
      body: 'M6 56 L6 47 C7 42 11 38 18 37 L36 36 C46 30 56 25 68 23 L84 22 C96 23 106 28 116 35 L128 38 L176 43 C186 45 192 48 194 53 L194 56 Z',
      wing: null,
      glass: 'M112 36 C104 29 96 24 84 23 L68 23 C58 25 50 29 44 34 L112 36 Z',
      stripe: [44, 49], wx: [46, 150], wr: 13
    },
    // 典藏阿尔法 EVO：极低楔形、泡形座舱、上翘双段尾翼
    evo: {
      body: 'M4 56 L4 50 C5 46 9 43 16 42 L40 38 L58 30 C68 24 78 21 94 21 L118 21 C138 23 152 29 164 37 L186 42 C192 44 195 47 195 52 L195 56 Z',
      wing: 'M148 24 L180 18 L181 24 L150 30 Z M152 25 L156 30 L166 28 L164 23 Z',
      glass: 'M60 31 C70 25 80 22 94 22 L116 22 C128 24 138 28 146 34 L64 35 Z',
      stripe: [46, 51], wx: [44, 156], wr: 13.5
    },
    // 幻刃（Apollo EVO）的侧面轮廓
    hr: {
      body: 'M4 56 L4 50 C5 46 9 43 16 42 L40 38 L58 30 C68 24 78 21 94 21 L118 21 C138 23 152 29 164 37 L186 42 C192 44 195 47 195 52 L195 56 Z',
      wing: 'M148 24 L180 18 L181 24 L150 30 Z M152 25 L156 30 L166 28 L164 23 Z',
      glass: 'M60 31 C70 25 80 22 94 22 L116 22 C128 24 138 28 146 34 L64 35 Z',
      stripe: [38, 43], wx: [44, 156], wr: 13.5
    },
    // SF-26：开轮式单座，细长车鼻 + 高尾翼 + 外露四轮
    f1: {
      body: 'M8 56 L8 51 L20 48 L36 45 L48 41 L60 34 C70 29 80 27 92 26 L104 26 C114 27 122 30 128 35 L142 44 L156 47 L176 51 L194 54 L196 56 Z',
      wing: 'M10 15 L46 14 L47 21 L12 23 Z M46 13 L48 29 L52 29 L50 12 Z M13 19 L15 37 L19 37 L17 19 Z M178 50 L199 48 L200 54 L178 55 Z',
      glass: 'M106 26 C113 24 121 25 127 29 L121 31 L108 29 Z',
      stripe: [29, 33], wx: [30, 170], wr: 13
    },
    // 电动轿车：溜背、平滑、大玻璃顶
    t: {
      body: 'M8 56 C8 49 12 44 20 42 L46 37 C56 25 70 20 88 19 L122 19 C138 21 150 27 160 37 L182 42 C190 44 193 48 193 54 L193 56 Z',
      wing: null,
      glass: 'M50 36 C60 26 70 22 88 21 L120 21 C134 23 145 29 153 36 Z',
      stripe: [46, 51], wx: [50, 152], wr: 12.5
    }
  };

  function buildCarArt() {
    const wrap = $('models');
    if (!wrap) return;
    Array.from(wrap.querySelectorAll('.md[data-model]')).forEach((el) => {
      if (el.querySelector('.carart')) return;
      const a = CAR_ART[el.dataset.model];
      if (!a) return;
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'carart');
      svg.setAttribute('viewBox', '0 0 200 74');
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      const put = (tag, cls, d) => {
        const p = document.createElementNS(NS, tag);
        if (cls) p.setAttribute('class', cls);
        if (d) p.setAttribute('d', d);
        svg.appendChild(p);
        return p;
      };
      // 渐变（每张图一套，id 带车型避免重复）：漆面上亮下暗 + 轮毂金属盘
      const mid = el.dataset.model;
      const defs = document.createElementNS(NS, 'defs');
      const mkGrad = (id, stops, radial) => {
        const g = document.createElementNS(NS, radial ? 'radialGradient' : 'linearGradient');
        g.setAttribute('id', id);
        if (!radial) {
          g.setAttribute('x1', '0'); g.setAttribute('y1', '0');
          g.setAttribute('x2', '0'); g.setAttribute('y2', '1');
        }
        stops.forEach((s) => {
          const st = document.createElementNS(NS, 'stop');
          st.setAttribute('offset', s[0]);
          st.setAttribute('stop-color', s[1]);
          st.setAttribute('stop-opacity', s[2]);
          g.appendChild(st);
        });
        defs.appendChild(g);
        return id;
      };
      const gTop = mkGrad('ct' + mid, [['0', '#ffffff', '.18'], ['0.30', '#ffffff', '.05'], ['0.62', '#ffffff', '0'], ['1', '#ffffff', '0']]);
      const gBot = mkGrad('cb' + mid, [['0', '#000000', '0'], ['0.60', '#000000', '.07'], ['1', '#000000', '.40']]);
      const gRim = mkGrad('cr' + mid, [['0', '#f2f7ff', '.98'], ['0.62', '#b9c4d6', '.90'], ['1', '#5a6376', '.94']], true);
      svg.appendChild(defs);
      // 地面投影
      const shadow = put('ellipse', 'shadow', null);
      shadow.setAttribute('cx', '100'); shadow.setAttribute('cy', '62');
      shadow.setAttribute('rx', '86'); shadow.setAttribute('ry', '4.6');
      shadow.setAttribute('fill', 'rgba(0,0,0,.46)');
      // 车身（带一圈极细高光边，深色卡片上不至于糊成一块）
      const body = put('path', 'body', a.body);
      body.setAttribute('stroke', 'rgba(255,255,255,.26)');
      body.setAttribute('stroke-width', '0.9');
      body.setAttribute('stroke-linejoin', 'round');
      if (a.wing) {
        const w = put('path', 'body', a.wing);
        w.setAttribute('stroke', 'rgba(255,255,255,.22)');
        w.setAttribute('stroke-width', '0.8');
      }
      if (a.bedline) {
        const bl = put('path', null, a.bedline);
        bl.setAttribute('fill', 'none');
        bl.setAttribute('stroke', 'rgba(0,0,0,.38)');
        bl.setAttribute('stroke-width', '1.6');
      }
      if (a.rail) {
        const rl = put('path', null, a.rail);
        rl.setAttribute('fill', 'none');
        rl.setAttribute('stroke', 'rgba(255,255,255,.30)');
        rl.setAttribute('stroke-width', '2');
        rl.setAttribute('stroke-linecap', 'round');
      }
      // 漆面体积：沿车身轮廓压「上亮下暗」两层，纯色块变成有弧度的实物
      const shTop = put('path', 'sheen', a.body);
      shTop.setAttribute('fill', 'url(#' + gTop + ')');
      const shBot = put('path', 'sheen', a.body);
      shBot.setAttribute('fill', 'url(#' + gBot + ')');
      put('path', 'glass', a.glass);
      // 双条赛车条纹（跟车身涂装同一条）
      a.stripe.forEach((sy) => {
        const st = put('path', 'stripe', 'M16 ' + sy + ' L188 ' + sy);
        st.setAttribute('fill', 'none');
        st.setAttribute('stroke-width', '2.1');
        st.setAttribute('stroke-linecap', 'round');
      });
      // 轮组：轮胎侧壁 → 刹车盘 → 卡钳（跟喷绘同色）→ 金属盘面 → 十辐 → 中心螺母
      a.wx.forEach((cx0) => {
        const cx = +cx0, cy = 50, wr = a.wr;
        const circ = (cls, r2, fill) => {
          const c2 = document.createElementNS(NS, 'circle');
          c2.setAttribute('class', cls);
          c2.setAttribute('cx', cx); c2.setAttribute('cy', cy); c2.setAttribute('r', r2.toFixed(2));
          c2.setAttribute('fill', fill);
          svg.appendChild(c2);
          return c2;
        };
        circ('whl-t', wr, '#090b11');
        const side = circ('whl-s', wr * 0.84, '#151924');
        side.setAttribute('stroke', 'rgba(255,255,255,.08)');
        side.setAttribute('stroke-width', '0.6');
        // 刹车盘底色
        circ('whl-d', wr * 0.56, '#1a1e2a');
        // 卡钳：贴喷绘主色，露在辐条缝里
        const cal = document.createElementNS(NS, 'rect');
        cal.setAttribute('class', 'whl-c');
        cal.setAttribute('x', (cx - wr * 0.20).toFixed(2));
        cal.setAttribute('y', (cy - wr * 0.54).toFixed(2));
        cal.setAttribute('width', (wr * 0.40).toFixed(2));
        cal.setAttribute('height', (wr * 0.24).toFixed(2));
        cal.setAttribute('rx', (wr * 0.09).toFixed(2));
        cal.setAttribute('fill', '#5df3ff');
        cal.setAttribute('transform', 'rotate(18 ' + cx + ' ' + cy + ')');
        svg.appendChild(cal);
        // 五根金属辐条 + 外圈 + 中心螺母：像真轮毂，不是一块圆饼
        for (let s2 = 0; s2 < 5; s2++) {
          const ang = (s2 / 5) * Math.PI * 2 - Math.PI / 2;
          const ln = document.createElementNS(NS, 'path');
          ln.setAttribute('class', 'whl-sp');
          ln.setAttribute('d', 'M' + (cx + Math.cos(ang) * wr * 0.15).toFixed(2) + ' ' +
            (cy + Math.sin(ang) * wr * 0.15).toFixed(2) + ' L' +
            (cx + Math.cos(ang) * wr * 0.50).toFixed(2) + ' ' + (cy + Math.sin(ang) * wr * 0.50).toFixed(2));
          ln.setAttribute('stroke', 'url(#' + gRim + ')');
          ln.setAttribute('stroke-width', (wr * 0.17).toFixed(2));
          ln.setAttribute('stroke-linecap', 'round');
          svg.appendChild(ln);
        }
        const ring = circ('whl-r', wr * 0.50, 'none');
        ring.setAttribute('stroke', 'url(#' + gRim + ')');
        ring.setAttribute('stroke-width', (wr * 0.11).toFixed(2));
        circ('whl-h', wr * 0.16, '#e2eaf6');
        const hubDot = circ('whl-d', wr * 0.07, '#2b3040');
        hubDot.setAttribute('opacity', '.9');
      });
      el.insertBefore(svg, el.firstChild);
    });
  }

  function baseHexOf(colorHex) {
    const lv = liveryFor(colorHex) || {};
    return '#' + new THREE.Color(lv.base != null ? lv.base : colorHex).getHexString();
  }
  function accentHexOf(colorHex) {
    const lv = liveryFor(colorHex) || {};
    const c = lv.accent != null ? lv.accent : (lv.stripe != null ? lv.stripe : 0x5df3ff);
    return '#' + new THREE.Color(c).getHexString();
  }
  function stripeHexOf(colorHex) {
    const lv = liveryFor(colorHex) || {};
    return '#' + new THREE.Color(lv.stripe != null ? lv.stripe : 0xffffff).getHexString();
  }

  // 给一张卡片的矢量兜底图上色（用它自己那台车的出厂色 / 喷绘色，互不串色）
  function colorCarArt(card) {
    if (!card) return;
    const m = card.dataset.model;
    const col = lookResolved(m).color;
    const base = baseHexOf(col);
    const acc = accentHexOf(col);
    const stp = stripeHexOf(col);
    card.querySelectorAll('.carart .body').forEach((p) => p.setAttribute('fill', base));
    card.querySelectorAll('.carart .stripe').forEach((p) => p.setAttribute('stroke', stp));
    card.querySelectorAll('.carart .whl-c').forEach((p) => p.setAttribute('fill', acc));
  }

  function paintCarArt() {
    buildCarArt();
    const wrap = $('models');
    if (!wrap) return;
    Array.from(wrap.querySelectorAll('.md[data-model]')).forEach(colorCarArt);
    scheduleThumbs();
  }

  /* ---------------- 车库缩略图 ----------------
     出厂外观用预先画好的小图（src/images/cars，构建时注入 CAR_THUMBS），不必为了一张卡片下载整台车模。
     改过外观的车用真车模渲染一张并存进本地库；它的车模还没下载时先摆出厂图。 */
  let thumbRnd = null, thumbScene = null, thumbCam = null, thumbTimer = 0, thumbPending = false;
  const thumbCache = {};                 // 车型 → { sig, url }：改过外观的车最近一张渲染图
  let thumbSaved = false;                // 本地库里存的渲染图读完了没有
  const thumbW = 240, thumbH = 118;

  function initThumbRnd() {
    if (thumbRnd) return true;
    try {
      thumbRnd = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      thumbRnd.setPixelRatio(2);
      thumbRnd.setSize(thumbW, thumbH, false);
      thumbRnd.outputColorSpace = THREE.SRGBColorSpace;
      thumbRnd.toneMapping = THREE.ACESFilmicToneMapping;
      thumbRnd.toneMappingExposure = 1.08;
      thumbScene = new THREE.Scene();
      thumbCam = new THREE.PerspectiveCamera(21, thumbW / thumbH, 0.1, 200);
      thumbScene.add(new THREE.HemisphereLight(0xd2e2ff, 0x120a1e, 1.5));
      thumbScene.add(new THREE.AmbientLight(0xffffff, 0.55));
      const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(5, 9, 7); thumbScene.add(key);
      const fill = new THREE.DirectionalLight(0xdfe9ff, 1.0); fill.position.set(2, 1.2, 8); thumbScene.add(fill);
      const rimA = new THREE.DirectionalLight(0x63e6ff, 1.6); rimA.position.set(-7, 3, -6); thumbScene.add(rimA);
      const rimB = new THREE.DirectionalLight(0xff5f9e, 1.3); rimB.position.set(-8, 2, 6); thumbScene.add(rimB);
      if (scene && scene.environment) thumbScene.environment = scene.environment;
      return true;
    } catch (e) { thumbRnd = null; return false; }
  }

  function adjSig(a) {
    const x = a || {};
    const r = (v, d) => (typeof v === 'number' && isFinite(v)) ? Math.round(v * 100) : d * 100;
    return r(x.ss, 1) + ',' + r(x.sx, 0) + ',' + r(x.sy, 0) + ',' + r(x.hs, 1) + ',' + r(x.hx, 0) + ',' + r(x.hz, 0);
  }

  // 靠高模的车型 → 它的模型；其余车型是程序车，随时能画
  function thumbModelOf(m) {
    return { hr: HR_GLB, f1: F1_GLB, evo: EVO_GLB, lcr: LCR_GLB, lsv: LSV_GLB, g: G63_GLB, f488: F488_GLB, p1: P1_GLB, p1gtr: P1GTR_GLB, p911: P911_GLB, f80: F80_GLB, sf90: SF90_GLB }[m] || null;
  }
  const glbLoaderOf = (m) => ({ f1: loadF1GLB, hr: loadHuanrenGLB, evo: loadEvoGLB, lcr: loadLcrGLB, lsv: loadLsvGLB, g: loadG63GLB, f488: loadF488GLB, p1: loadP1GLB, p1gtr: loadP1GTRGLB, p911: loadP911GLB, f80: loadF80GLB, sf90: loadSf90GLB }[m]);
  // 外观 + 模型版本的指纹：和 CAR_THUMBS 里记的一致，就说明预制图可以直接用
  function thumbSig(m) {
    const l = lookResolved(m), glb = thumbModelOf(m);
    return 'v5|' + (glb ? mediaKey(glb.url) : 'p') + '|' + m + '|' + l.color + '|' + (l.decals.side + '/' + l.decals.hood + '/' + l.decals.wing)
      + '|' + l.nitroIdx + '|' + (l.wingIdx || 0) + '|' + (l.hoodIdx || 0)
      + '|' + Math.round(l.wingGloss * 100) + '|' + (l.decalSpot || 0)
      + '|' + (l.rimIdx || 0) + '|' + (l.rimTone || 0) + '|' + (l.caliper || 0) + '|' + adjSig(l.decalAdj)
      + '|' + Math.round(l.bodyGloss * 100)
      + '|' + Math.round(l.hoodGloss * 100);
  }

  // 给一台车拍一张缩略图：在它的副本上取景，不动原车
  function shootThumb(car, mime) {
    if (!initThumbRnd()) return null;
    if (scene && scene.environment) thumbScene.environment = scene.environment;
    const clone = car.clone(true);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    thumbScene.add(clone);
    clone.updateMatrixWorld(true);
    // 取景框只按「实心车身件」算，顺手把光束/阴影面/光晕这类大件藏掉
    const items = [];
    clone.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const mt = Array.isArray(o.material) ? o.material[0] : o.material;
      // 很淡的光束 / 光晕不画（缩略图里只会糊成一层雾）；玻璃保持原样，车才有那层反光
      if (mt && mt.transparent && (mt.opacity == null ? 1 : mt.opacity) < 0.5) { o.visible = false; return; }
      // 片状平面（落地光斑 / 假阴影 / 光束底片）在缩略图里看着像黑块，直接关掉
      if (o.geometry.type === 'PlaneGeometry') { o.visible = false; return; }
      if (o.userData && (o.userData.glow || o.userData.beam || o.userData.groundDecal)) { o.visible = false; return; }
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
      items.push({ o, b });
    });
    // 取景只按实心件算；不再按"个头大就藏"过滤，否则 F8 / 兰博这种整体车身被当成大件藏掉，
    // 卡片里只剩轮子和尾翼，看着就是一台"虚掉的散件车"
    // 但车模里偶尔混着被烘到世界坐标的件（越野/高模车轮、特效边角），一两个就把取景框拉到十几米，
    // 相机被带到别处、卡片里就是一张空白图 —— 先按"离车堆多远"把这类离群件剔掉，再取景。
    const box = new THREE.Box3();
    const centers = items.map((it) => it.b.getCenter(new THREE.Vector3()));
    const med = (arr) => { const a = arr.slice().sort((x, y) => x - y); return a[a.length >> 1] || 0; };
    const mx = med(centers.map((v) => v.x)), my = med(centers.map((v) => v.y)), mz = med(centers.map((v) => v.z));
    const near = items.filter((it, i) => {
      const p = centers[i];
      return Math.hypot(p.x - mx, p.y - my, p.z - mz) < 4.6;
    });
    (near.length ? near : items).forEach((it) => { box.union(it.b); });
    if (box.isEmpty()) box.setFromObject(clone);
    const c = box.getCenter(new THREE.Vector3());
    const s = box.getSize(new THREE.Vector3());
    const r = Math.max(s.x, s.z);
    const az = -0.95, dist = r * 1.60;
    thumbCam.position.set(c.x + Math.sin(az) * dist, c.y + dist * 0.34, c.z + Math.cos(az) * dist);
    thumbCam.lookAt(c.x, c.y * 0.98, c.z);
    thumbCam.updateProjectionMatrix();
    thumbRnd.render(thumbScene, thumbCam);
    const url = thumbRnd.domElement.toDataURL(mime || 'image/png', 0.92);
    thumbScene.remove(clone);
    return url;
  }

  function renderThumbFor(m, mime) {
    if (!initThumbRnd()) return null;
    const save = {
      model: carState.model, color: carState.color,
      decal: carState.decal, decs: decalsOf(), n: carState.nitroIdx, w: carState.wingIdx, hd: carState.hoodIdx,
      wg: Math.round(wingGlossVal() * 100) / 100, ds: carState.decalSpot || 0,
      rim: carState.rimIdx || 0, rmt: carState.rimTone || 0, adj: decalAdjOf(),
      bg: carState.bodyGloss, hg: carState.hoodGloss
    };
    // 和实车同一份解析：出厂色（EVO 白 / 越野灰白 / 兰博白）、出厂轮毂样式与涂装
    carState.model = m;
    Object.assign(carState, lookResolved(m));
    buildCar(carState.color);
    // 各车型的专属涂装管线（实车 rebuildLookCar 用的同一套），不跑这一步高模车会是一块未着色的黑件
    try { applyEvoPaint(); } catch (e) {}
    try { applyEvoBake(); } catch (e) {}
    applyModelPaints();
    const url = shootThumb(carGroup, mime);
    // 还原当前车的车模
    carState.model = save.model;
    carState.color = save.color;
    carState.decal = save.decal;
    carState.decals = save.decs || decalsFromLegacy(save.decal, save.ds || 0);
    carState.nitroIdx = save.n;
    carState.wingIdx = save.w == null ? 0 : save.w;
    carState.hoodIdx = save.hd == null ? 0 : save.hd;
    carState.wingGloss = save.wg == null ? 0.5 : save.wg;
    carState.decalSpot = save.ds == null ? 0 : save.ds;
    carState.decalAdj = save.adj || Object.assign({}, DEFAULT_DECAL_ADJ);
    carState.bodyGloss = save.bg == null ? 0.5 : save.bg;
    carState.hoodGloss = save.hg == null ? 0.5 : save.hg;
    carState.rimIdx = save.rim == null ? 0 : save.rim;
    carState.rimTone = save.rmt == null ? 0 : save.rmt;
    // 当前车的车模由 paintCarThumbs 收尾时统一重建一次，不必每画一张就建一遍
    return url;
  }

  function applyThumb(card, url) {
    let img = card.querySelector('img.carart');
    if (!img) {
      img = document.createElement('img');
      img.className = 'carart real';
      img.alt = '';
      const old = card.querySelector('svg.carart');
      if (old) old.replaceWith(img);
      else card.insertBefore(img, card.firstChild);
    }
    if (img.getAttribute('src') !== url) img.setAttribute('src', url);
  }

  // 车模归一：缩略图借用全局 carGroup，跑完必须把「当前这辆车」重建并归位
  function restoreCarNow() {
    try { buildCar(carState.color); } catch (e) {}
    carSyncFrames = 0;
    syncCarVisual(false);
    queueCarSync(6);
    queueShowSync();
  }

  // 一张卡片现在能摆什么图：url 为空表示还没有，redraw 表示可以（也需要）用车模重画
  function thumbStateOf(m) {
    const sig = thumbSig(m), stock = CAR_THUMBS[m], mine = thumbCache[m], glb = thumbModelOf(m);
    if (stock && stock.sig === sig) return { sig, url: stock.url, redraw: false };
    if (mine && mine.sig === sig) return { sig, url: mine.url, redraw: false };
    return { sig, url: stock && stock.url, redraw: thumbSaved && (!glb || !!glb.ready) };
  }

  function paintCarThumbs() {
    const wrap = $('models');
    if (!wrap) return;
    const todo = [];
    Array.from(wrap.querySelectorAll('.md[data-model]')).forEach((card) => {
      const m = card.dataset.model, st = thumbStateOf(m);
      if (st.redraw) todo.push({ card, m, sig: st.sig });
      else if (st.url) applyThumb(card, st.url);
    });
    if (!todo.length || !initThumbRnd()) return;
    // 跑图上不画缩略图：这里要连着重建几台车模，中途任何一次重建都会把全局 carGroup
    // 换成另一台车并停在原点，画面上就是"车没了、只剩背景"。先挂起，回菜单再画。
    if (race.state !== 'menu' && race.state !== 'finish' && !menuScreenOn()) { thumbPending = true; return; }
    const snap = {
      model: carState.model, color: carState.color, decal: carState.decal,
      decals: decalsOf(), nitroIdx: carState.nitroIdx, wingIdx: carState.wingIdx,
      hoodIdx: carState.hoodIdx, wingGloss: carState.wingGloss, decalSpot: carState.decalSpot || 0,
      rimIdx: carState.rimIdx || 0, rimTone: carState.rimTone || 0,
      decalAdj: decalAdjOf(), bodyGloss: carState.bodyGloss, hoodGloss: carState.hoodGloss
    };
    // 期间会临时换成别的车：挡住档案展台的同步，否则展台会定格在最后路过的那台车上
    thumbBusy = true;
    for (const t of todo) {
      try {
        const url = renderThumbFor(t.m);
        if (!url) continue;
        thumbCache[t.m] = { sig: t.sig, url };
        mediaPut('thumb:' + t.m, thumbCache[t.m]);
        applyThumb(t.card, url);
      } catch (e) { console.warn('[thumb] fail', t.m, e && e.message); }
    }
    thumbBusy = false;
    // 中途出异常也不能把车留在半成品状态
    carState.model = snap.model; carState.color = snap.color; carState.decal = snap.decal;
    carState.decals = snap.decals; carState.nitroIdx = snap.nitroIdx; carState.wingIdx = snap.wingIdx;
    carState.hoodIdx = snap.hoodIdx; carState.wingGloss = snap.wingGloss; carState.decalSpot = snap.decalSpot;
    carState.rimIdx = snap.rimIdx; carState.rimTone = snap.rimTone;
    carState.decalAdj = snap.decalAdj; carState.bodyGloss = snap.bodyGloss; carState.hoodGloss = snap.hoodGloss;
    restoreCarNow();
  }

  function scheduleThumbs() {
    if (thumbTimer) clearTimeout(thumbTimer);
    thumbTimer = setTimeout(() => { thumbTimer = 0; paintCarThumbs(); }, 40);
  }
  // 按出厂外观重画全部预制图，交给本地预览服务写进 src/images/cars（见 README「车库预制图」）
  async function bakeCarThumbs() {
    const models = Array.from(document.querySelectorAll('#models .md[data-model]')).map((c) => c.dataset.model);
    for (const m of models) {
      const glb = thumbModelOf(m);
      if (glb && !glb.ready) glbLoaderOf(m)();
      while (glb && !glb.ready) { if (glb.failed && !(glb.tries < 3)) throw new Error(m + ' 模型加载失败'); await bootSleep(200); }
    }
    await bootSleep(1500);                 // 模型内嵌贴图解码
    const out = {}, looks = carLooks;
    if (!initThumbRnd()) throw new Error('WebGL 不可用');
    carLooks = {}; thumbBusy = true;
    try { for (const m of models) out[m] = { sig: thumbSig(m), url: renderThumbFor(m, 'image/webp') }; }
    finally { carLooks = looks; thumbBusy = false; restoreCarNow(); }
    return (await fetch('/__bake', { method: 'POST', body: JSON.stringify(out) })).text();
  }
  // 上次改装后渲染的卡片图：读出来直接用，不必等车模
  Promise.all(['sports', 'g', 'f', 'f488', 't', 'l', 'f12', 'lsv', 'evo', 'hr', 'f1', 'p1', 'p1gtr', 'p911', 'f80', 'sf90'].map((m) =>
    mediaGet('thumb:' + m).then((v) => { if (v && v.sig && v.url && !thumbCache[m]) thumbCache[m] = v; })))
    .then(() => { thumbSaved = true; scheduleThumbs(); });

