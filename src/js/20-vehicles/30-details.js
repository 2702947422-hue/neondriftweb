  /* ---------------- 车辆细节补强：前照灯光柱 + 车内座舱 ---------------- */
  // sill = 车窗下沿高度，cabinZ = 座舱中心 z（各车 A 柱位置不同）
  const CABIN_SPEC = {
    sports: { sill: 0.815, cabinZ: -0.06 },
    f: { sill: 0.790, cabinZ: 0.00 },
    l: { sill: 0.780, cabinZ: -0.04 },
    f12: { sill: 0.800, cabinZ: -0.22 },
    t: { sill: 0.785, cabinZ: -0.02 },
    g: { sill: 1.120, cabinZ: 0.26 },
  };

  function addCarDetails(g, spec, paintMat, trimMat, glassMat, chromeMat, accent) {
    const bb = new THREE.Box3().setFromObject(g);
    if (!isFinite(bb.max.x) || bb.max.x < 0.3) return;
    const W = bb.max.x, H = bb.max.y, Zf = bb.max.z;
    const P = CABIN_SPEC[carState.model] || { sill: H * 0.70, cabinZ: 0.0 };

    // ---- 车内座舱：透过玻璃能看到仪表台/座椅/方向盘，车不再是空壳 ----
    {
      const cab = new THREE.Group();
      const seatMat = new THREE.MeshStandardMaterial({ color: 0x14161f, roughness: 0.78, metalness: 0.25 });
      const dashMat = new THREE.MeshStandardMaterial({ color: 0x0f1118, roughness: 0.62, metalness: 0.35 });
      const trimM = new THREE.MeshStandardMaterial({ color: P.accentTrim || 0x2b3040, roughness: 0.5, metalness: 0.5 });
      const sill = P.sill;
      const w = W * 0.62;             // 舱内半宽（玻璃内壁）
      const zBack = P.cabinZ - 0.62, zFront = P.cabinZ + 0.50;
      // 仪表台
      const dash = new THREE.Mesh(new THREE.BoxGeometry(w * 2, 0.16, 0.34), dashMat);
      dash.position.set(0, sill - 0.10, zFront - 0.06);
      cab.add(dash);
      const dashTop = new THREE.Mesh(new THREE.BoxGeometry(w * 1.94, 0.07, 0.26), trimM);
      dashTop.position.set(0, sill - 0.02, zFront - 0.04);
      cab.add(dashTop);
      // 方向盘（左舵）
      const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.017, 8, 20), new THREE.MeshStandardMaterial({
        color: 0x0b0d12, roughness: 0.45, metalness: 0.35
      }));
      wheelRing.position.set(-w * 0.42, sill - 0.04, zFront - 0.20);
      wheelRing.rotation.x = -0.34;
      cab.add(wheelRing);
      // 两张座椅：坐垫 + 靠背 + 小头枕
      for (const sx of [-1, 1]) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.09, 0.34), seatMat);
        seat.position.set(sx * w * 0.42, sill - 0.34, zBack + 0.30);
        cab.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.36, 0.10), seatMat);
        back.position.set(sx * w * 0.42, sill - 0.18, zBack + 0.12);
        back.rotation.x = -0.16;
        cab.add(back);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.09), seatMat);
        head.position.set(sx * w * 0.42, sill - 0.02, zBack + 0.08);
        head.rotation.x = -0.16;
        cab.add(head);
      }
      // 中央通道
      const tunnel = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.10, 0.62), dashMat);
      tunnel.position.set(0, sill - 0.32, zBack + 0.42);
      cab.add(tunnel);
      g.add(cab);
    }

    // 前照灯：只保留灯组自身发亮。原来的光锥 + 灯前圆形光晕在夜里是两团白雾，已去掉
    if (THEME.id === 'neon') {
      // 尾灯红光晕
      const Zb = bb.min.z;
      for (const sx of [-1, 1]) {
        const tailSprite = new THREE.Sprite(new THREE.SpriteMaterial({
          map: glowTex || makeGlowTexture(), color: 0xff3550, transparent: true,
          opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
        }));
        tailSprite.scale.set(0.85, 0.42, 1);
        tailSprite.position.set(sx * W * 0.62, H * 0.44, Zb + 0.02);
        g.add(tailSprite);
      }
    }
  }

  /* ---------------- 前大灯开关 ---------------- */
  const LS_HEAD = 'neondrift.headlights.v1';
  const HEAD_TINTS = [0xfff6e0, 0xf4ecd6, 0xfff4d8, 0xfff4dc, 0xfff4d6, 0xffd8a0, 0xf2f8ff];
  // 前灯光柱 / 灯罩光晕 / 地面光斑的暖白色，开关要一起跟着灭
  const HEAD_GLOWS = [0xfff0cf, 0xfff2d4, 0xfff2d0, 0xfff0d2, 0xffe6b8];
  const headParts = { mats: [], sprites: [] };
  let headOn = (localStorage.getItem(LS_HEAD) || 'on') !== 'off';

  function collectHeadParts() {
    headParts.mats.length = 0;
    headParts.sprites.length = 0;
    if (!carGroup) return;
    const seen = new Set();
    carGroup.traverse((o) => {
      const hx = (o.material && o.material.color) ? o.material.color.getHex() : -1;
      if (HEAD_GLOWS.indexOf(hx) >= 0 && o.material && (o.isSprite || (o.isMesh && o.material.isMeshBasicMaterial))) {
        o.material.userData = o.material.userData || {};
        if (o.material.userData.headBase == null) o.material.userData.headBase = (o.material.opacity == null ? 0.35 : o.material.opacity);
        if (headParts.sprites.indexOf(o) < 0) headParts.sprites.push(o);
        return;
      }
      const m = o.material;
      if (o.isMesh && m && m.isMeshBasicMaterial && m.color) {
        const hex = m.color.getHex();
        if (hex === 0xd8f4ff) m.toneMapped = false;
        if (HEAD_TINTS.indexOf(hex) >= 0 && !seen.has(m)) {
          seen.add(m);
          m.userData = m.userData || {};
          if (m.userData.headTint == null) m.userData.headTint = hex;
          headParts.mats.push(m);
        }
      }
    });
  }

  function applyHeadlights() {
    for (const m of headParts.mats) {
      if (headOn) {
        m.color.setHex(m.userData.headTint == null ? 0xfff6e0 : m.userData.headTint);
        // 发光面亮度超过 1：镜头里是一块更亮的灯片，而不是再堆一层光晕
        m.color.multiplyScalar(1.25);
      } else {
        m.color.setHex(0x23242a);
      }
    }
    for (const s of headParts.sprites) {
      s.visible = headOn;
      if (s.material) {
        const b = (s.material.userData && s.material.userData.headBase != null) ? s.material.userData.headBase : 0.3;
        s.material.opacity = headOn ? b : 0;
      }
    }
    if (carHeadLight) {
      // 不切 visible：灯光数量一变，three 会把场上所有材质重编译一遍，按一下 L 就顿一下。
      // 改成常驻只调强度，亮度和原来一致，但没有重编译。
      carHeadLight.visible = true;
      carHeadLight.intensity = headOn ? 11 : 0;
    }
    const on = $('hlOn'), off = $('hlOff');
    if (on) on.classList.toggle('on', headOn);
    if (off) off.classList.toggle('on', !headOn);
    const hb = $('hlBtn');
    if (hb) {
      hb.classList.toggle('off', !headOn);
      const lab = hb.querySelector('b');
      if (lab) lab.textContent = '车灯 ' + (headOn ? '开' : '关');
    }
  }

  function setHeadlights(v) {
    headOn = !!v;
    try { localStorage.setItem(LS_HEAD, headOn ? 'on' : 'off'); } catch (e) {}
    applyHeadlights();
    if (typeof Sfx !== 'undefined' && Sfx.blip) Sfx.blip(headOn ? 760 : 420, 0.12, 0.07, 'sine', 0);
    const tip = headOn ? '车灯已打开' : '车灯已关闭';
    if (typeof toast === 'function') toast(tip);
  }

  /* 座舱玻璃在车头/车尾两端向内收，避免玻璃比车身宽、侧面露出黑鳍（穿模） */
  function taperCabin(geo, span, amt) {
    const p = geo.attributes.position;
    const half = 1 - (amt == null ? 0.17 : amt);
    for (let i = 0; i < p.count; i++) {
      const zAxis = Math.abs(p.getX(i));                 // 旋转前的形状横坐标 = 车长方向
      const t = Math.min(1, Math.max(0, (zAxis - 0.34) / (span || 0.62)));
      const s = t * t * (3 - 2 * t);                     // smoothstep 收口
      p.setZ(i, p.getZ(i) * (1 - (1 - half) * s));
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  /* 座舱收肩：越靠近车顶，左右两侧越往里收（tumblehome），
     配合 extrude 的倒角，侧窗到车顶之间是一条圆滑的肩线，不再是一块方盒子 */
  function domeCabin(geo, y0, y1, k) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = Math.min(1, Math.max(0, (p.getY(i) - y0) / ((y1 - y0) || 1)));
      const sm = t * t * (3 - 2 * t);
      p.setZ(i, p.getZ(i) * (1 - k * sm));
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  /* 座舱冠顶：把平顶沿车宽方向鼓成穹顶，中间拱起、两侧落下去，
     顶视和正视都不再是一块黑板 */
  function crownCabin(geo, y0, rise, halfW, pow) {
    const p = geo.attributes.position;
    const hw = halfW || 0.56, e = pow || 2.0;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y <= y0) continue;
      const t = Math.min(1, Math.abs(p.getZ(i)) / hw);
      const k = Math.max(0, 1 - Math.pow(t, e));
      p.setY(i, y + rise * k * Math.min(1, (y - y0) / 0.22));
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  /* 座舱压顶：绕玻璃底边把屋顶压低，车看起来更宽、更贴地（跑车比例） */
  function squashCabin(geo, baseY, k) {
    geo.translate(0, -baseY, 0);
    geo.scale(1, k, 1);
    geo.translate(0, baseY, 0);
    geo.computeVertexNormals();
    return geo;
  }

  /* 座舱雕形：从腰线往上按高度把宽度收进去，越靠车顶越窄（tumblehome）。
     指数 1.45 让腰线附近几乎不动、接近车顶时仍在继续内收，
     侧窗到车顶就是一条连续的弧肩，而不是"竖板 + 平顶"的方盒子。 */
  function sculptCabin(geo, yBase, yTop, narrow, pow, start) {
    const p = geo.attributes.position;
    const span = (yTop - yBase) || 1;
    const e = pow || 1.5;
    const s0 = start == null ? 0.50 : start;
    for (let i = 0; i < p.count; i++) {
      const t = Math.min(1, Math.max(0, (p.getY(i) - yBase) / span));
      const u = Math.min(1, Math.max(0, (t - s0) / (1 - s0)));
      p.setZ(i, p.getZ(i) * (1 - narrow * Math.pow(u, e)));
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  // 尾翼光泽：0 哑光 → 1 镜面，直接改材质参数，不重建车模
  function applyWingGloss() {
    if (!wingPaintMat) return;
    const def = wingPaintDef();
    const base = def.key === 'body' ? 0.165 : def.rough;
    const g = Math.max(0, Math.min(1, wingGlossVal()));
    const r0 = Math.min(0.60, base + 0.17);       // 哑光端
    const r1 = Math.max(0.04, base * 0.34);       // 镜面端
    wingPaintMat.roughness = r0 + (r1 - r0) * g;
    wingPaintMat.clearcoat = 0.5 + 0.5 * g;
    wingPaintMat.clearcoatRoughness = 0.32 - 0.30 * g;
    wingPaintMat.envMapIntensity = 1.0 + 0.36 * g;
    wingPaintMat.needsUpdate = false;
  }

  /* 前后车牌：白底黑字，内容取 CAR_BLURB 里的车型名。
     贴图按车型缓存，车身重建时不重复画 canvas。 */
  const plateTexCache = new Map();
  function plateTexture(name) {
    if (plateTexCache.has(name)) return plateTexCache.get(name);
    // 1024x246（约 4.15:1 的真车牌比例）：近景里字口不再糊
    const W = 1024, H = 246;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c2 = cv.getContext('2d');
    c2.fillStyle = '#f4f4f0';
    c2.fillRect(0, 0, W, H);
    c2.strokeStyle = '#15151a';
    c2.lineWidth = 14;
    c2.strokeRect(18, 18, W - 36, H - 36);
    c2.fillStyle = '#15151a';
    for (const px of [60, W - 60]) {
      c2.beginPath(); c2.arc(px, H * 0.5, 11, 0, Math.PI * 2); c2.fill();
    }
    const inner = W - 208;
    let fs2 = 140;
    const setFont = (v) => {
      c2.font = '900 ' + v + 'px "Arial Black", "Arial Bold", Arial, "Microsoft YaHei", sans-serif';
    };
    setFont(fs2);
    while (c2.measureText(name).width > inner && fs2 > 36) { fs2 -= 3; setFont(fs2); }
    c2.fillStyle = '#121216';
    c2.textAlign = 'center';
    c2.textBaseline = 'middle';
    c2.fillText(name, W / 2, H * 0.54);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    plateTexCache.set(name, tex);
    return tex;
  }

  // 个别车型的牌照微调：w=牌宽，frontK/rearK=车身高度比例（0 底 1 顶）
  const PLATE_TUNE = {
    // EVO 系：前后车牌全部不挂（模型车尾那块白底黑字的牌子就是这里挂上去的）
    evo: { w: 0.30, noFront: true, noRear: true, rearK: 0.58 },
    hr: { w: 0.30, noFront: true, noRear: true },      // 幻刃：同壳型，前后牌照都不挂
    f1: { w: 0.30, noFront: true, noRear: true },      // SF-26：F1 本来不挂牌照
    lsv: { w: 0.30, noFront: true, noRear: true },   // 典藏兰博 SV：同样不挂牌照
    g: { w: 0.32, noFront: true, noRear: true },     // G63 高模：前后牌照不挂
    f488: { w: 0.30, noFront: true, noRear: true },  // 488 Pista 高模：前后牌照不挂
    p1: { w: 0.30, noFront: true, noRear: true },    // 以下几台：车模自带尾标，不叠游戏牌照
    p1gtr: { w: 0.30, noFront: true, noRear: true },
    p911: { w: 0.30, noFront: true, noRear: true },
    f80: { w: 0.30, noFront: true, noRear: true },
    sf90: { w: 0.30, noFront: true, noRear: true },
    tesla: { w: 0.30, noFront: true, noRear: true },   // Roadster 概念车不挂牌照
    cybertruck: { w: 0.34, noFront: true, noRear: true },   // 车模自带尾牌，不叠游戏牌照
    m8gte: { w: 0.30, noFront: true, noRear: true },        // M8 GTE：赛车不挂牌照
    rb22: { w: 0.30, noFront: true, noRear: true },        // RB22：F1 不挂牌照
    koenigsegg: { w: 0.30, noFront: true, noRear: true },  // 柯尼塞格：高模自带车尾细节，不叠程序牌照
    mustang: { w: 0.30, noFront: true, noRear: true },      // 野马 GT500：高模自带前后牌照框与车标，不叠程序牌照
    supra: { w: 0.30, noFront: true, noRear: true },        // 牛魔王：高模自带车尾细节，不叠程序牌照
    r8: { w: 0.30, noFront: true, noRear: true },           // 奥迪 R8：高模自带牌照框与车标，不叠程序牌照
    f: { w: 0.34, frontK: 0.32, rearK: 0.60 },
  };

  function addLicensePlates(g) {
    const name = (CAR_BLURB[carState.model] || [])[0];
    if (!name) return;
    g.updateMatrixWorld(true);
    const targets = [];
    g.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const mm = o.material;
      if (mm && mm.transparent && mm.opacity < 0.55) return;   // 玻璃/灯罩不吃射线
      targets.push(o);
    });
    if (!targets.length) return;
    const box = new THREE.Box3();
    const tmpBox = new THREE.Box3();
    for (const o of targets) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      tmpBox.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      const dz = tmpBox.max.z - tmpBox.min.z;
      if (dz > 1.0 && dz < 8.0) box.union(tmpBox);
    }
    if (box.isEmpty()) return;
    const y0 = Math.max(box.min.y, 0.04);
    const spanY = Math.max(0.92, box.max.y - y0);
    const tune = PLATE_TUNE[carState.model] || null;
    let pw = Math.min(0.46, Math.max(0.30, (box.max.x - box.min.x) * 0.44));
    if (tune && tune.w) pw = tune.w;
    const ph = pw / 4.15;
    const tex = plateTexture(name);
    const ray = new THREE.Raycaster();
    const dbg = window.__PLATE_LOG ? (window.__PLATEDBG = window.__PLATEDBG || []) : null;
    if (dbg) dbg.push({ box: [+box.min.x.toFixed(2), +box.max.x.toFixed(2), +box.min.y.toFixed(2), +box.max.y.toFixed(2),
      +box.min.z.toFixed(2), +box.max.z.toFixed(2)], targets: targets.length, model: carState.model });
    // 从车外沿 z 轴往里打一条射线，取外壳上朝外的第一处命中
    const probe = (x, y, dirZ) => {
      ray.set(new THREE.Vector3(x, y, dirZ > 0 ? box.max.z + 1.6 : box.min.z - 1.6),
        new THREE.Vector3(0, 0, -dirZ));
      ray.far = 9;
      const hit = ray.intersectObjects(targets, false)[0];
      if (!hit || !hit.face) return { why: 'nohit' };
      const nw = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
      const om = hit.object.material;
      return { z: hit.point.z, n: nw, nx: +nw.x.toFixed(2), ny: +nw.y.toFixed(2), nz: +nw.z.toFixed(2),
        mat: (om && om.type) || '?', paint: !!(om && (om.type === 'MeshPhysicalMaterial' || om.clearcoat !== undefined)) };
    };
    // 采样估一下这块地方会不会被更靠外的零件挡住（排气尾喉、包围等）
    const blocked = (cand, dirZ) => {
      const hw = pw * 0.40, hh = ph * 0.40;
      for (const [dx, dy] of [[0, 0], [0, 0.8], [0, -0.8], [0.8, 0], [-0.8, 0]]) {
        const r = probe(cand.x + dx * hw, cand.y + dy * hh, dirZ);
        if (r.z == null) continue;
        if ((r.z - cand.z) * dirZ > 0.03) return true;
      }
      return false;
    };
    const blockedList = [];
    const pick = (dirZ) => {
      const ot = tune && (dirZ > 0 ? (tune.frontKs || tune.frontK) : tune.rearK);
      const order = ot != null
        ? (Array.isArray(ot) ? ot : [ot])
        : (dirZ > 0
          ? [0.32, 0.36, 0.28, 0.40, 0.24, 0.44, 0.20, 0.48]
          : [0.46, 0.50, 0.42, 0.54, 0.38, 0.58, 0.34, 0.30]);
      const xs = [0, 0.30, -0.30, 0.14, -0.14];
      // 两轮：先只认车身漆面（挂在黑色格栅/排气包围上会被挡掉），退一步再放宽到任何硬壳
      for (const onlyPaint of [true, false]) {
        for (const k of order) {
          const y = y0 + spanY * k;
          for (const x of xs) {
            const r = probe(x, y, dirZ);
            if (dbg) dbg.push({ dir: dirZ, k, x, y: +y.toFixed(3), z: r.z == null ? null : +r.z.toFixed(3),
              n: r.nx == null ? r.why : [r.nx, r.ny, r.nz], mat: r.mat });
            if (r.z == null) continue;
            if (r.n.z * dirZ < 0.45) continue;
            if (onlyPaint && !r.paint) continue;
            const cand = { x, y, z: r.z, n: r.n };
            if (blocked(cand, dirZ)) { blockedList.push(cand); continue; }
            return cand;
          }
        }
      }
      // 全被挡（中置排气那种）：退一步用它，总比没有牌照强
      return blockedList.length ? blockedList[0] : null;
    };
    const put = (hit, dirZ) => {
      if (!hit) return;
      const mat = new THREE.MeshStandardMaterial({
        map: tex, metalness: 0.06, roughness: 0.36, envMapIntensity: 0.5,
        emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.52
      });
      const n = hit.n.clone().normalize();
      const rightV = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), n).normalize();
      const upV = new THREE.Vector3().crossVectors(n, rightV).normalize();
      const holder = new THREE.Group();
      holder.position.set(hit.x || 0, hit.y, hit.z + dirZ * 0.028);
      holder.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(rightV, upV, n));
      // 牌背暗色薄板：牌不再是一张飘在漆面上的纸，边缘有厚度
      const back = new THREE.Mesh(
        new THREE.BoxGeometry(pw + 0.016, ph + 0.016, 0.012),
        new THREE.MeshStandardMaterial({ color: 0x14141a, metalness: 0.32, roughness: 0.58 })
      );
      back.position.z = -0.0075;
      holder.add(back);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), mat);
      mesh.renderOrder = 3;
      holder.add(mesh);
      // 关键：挂到车身组 carShell，转弯侧倾 / 刹车点头时牌照跟车一起动，不再浮在原地
      (carShell || g).add(holder);
    };
    if (!(tune && tune.noFront)) put(pick(1), 1);
    if (!(tune && tune.noRear)) put(pick(-1), -1);
  }

