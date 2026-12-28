
  /* =========================================================
     4.5 主页面背景：独立霓虹展台（不在任何赛道里）
     ========================================================= */
  const STAGE_X = 5200, STAGE_Z = 5200;
  let stageGroup = null;
  const MENU_SKY = { top: 0x05040f, mid: 0x241046, horizon: 0x6b2f8f, sun: 0xa77dff };

  function menuScreenOn() {
    const el = $('menu');
    return !!el && el.classList.contains('on');
  }

  function buildMenuStage() {
    if (stageGroup) return stageGroup;
    const G = new THREE.Group();
    G.position.set(STAGE_X, 0, STAGE_Z);
    G.userData.mats = [];
    const add = (m) => { G.add(m); return m; };
    const keep = (m) => { G.userData.mats.push(m); return m; };
    const glow = (col, op) => keep(new THREE.MeshBasicMaterial({
      color: col, transparent: true, opacity: op, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    }));
    const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const texFrom = (c, rx, ry) => {
      const t = new THREE.CanvasTexture(c);
      if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      if (rx || ry) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); }
      return t;
    };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const TAU = Math.PI * 2;

    /* ---------- 地面：湿沥青 + 霓虹拉丝反光 + 边缘格栅 ---------- */
    const floorTex = (() => {
      const c = cvs(1024, 1024), x = c.getContext('2d');
      x.fillStyle = '#05050b'; x.fillRect(0, 0, 1024, 1024);
      const rg = x.createRadialGradient(512, 512, 16, 512, 512, 508);
      rg.addColorStop(0, 'rgba(104,196,255,.20)');
      rg.addColorStop(0.16, 'rgba(58,86,190,.11)');
      rg.addColorStop(0.44, 'rgba(78,24,124,.07)');
      rg.addColorStop(1, 'rgba(2,2,6,0)');
      x.fillStyle = rg; x.fillRect(0, 0, 1024, 1024);
      x.strokeStyle = 'rgba(122,190,255,.055)'; x.lineWidth = 1;
      for (let i = 0; i <= 1024; i += 32) {
        x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 1024); x.stroke();
        x.beginPath(); x.moveTo(0, i); x.lineTo(1024, i); x.stroke();
      }
      // 湿地上的霓虹长反光：几道斜向拉丝，让地面像刚下过雨
      for (let i = 0; i < 30; i++) {
        const a = rnd(0, TAU), r0 = rnd(40, 470), len = rnd(80, 300);
        const col = ['rgba(120,240,255,', 'rgba(255,110,200,', 'rgba(160,130,255,'][i % 3];
        const g2 = x.createLinearGradient(512 + Math.cos(a) * r0, 512 + Math.sin(a) * r0,
          512 + Math.cos(a) * (r0 + len), 512 + Math.sin(a) * (r0 + len));
        g2.addColorStop(0, col + '0)');
        g2.addColorStop(0.5, col + (0.05 + Math.random() * 0.08).toFixed(3) + ')');
        g2.addColorStop(1, col + '0)');
        x.strokeStyle = g2; x.lineWidth = rnd(1.4, 4.2);
        x.beginPath();
        x.moveTo(512 + Math.cos(a) * r0, 512 + Math.sin(a) * r0);
        x.lineTo(512 + Math.cos(a) * (r0 + len), 512 + Math.sin(a) * (r0 + len));
        x.stroke();
      }
      // 边缘压暗：光只留在展台附近，外圈沉进黑里
      const vg = x.createRadialGradient(512, 512, 300, 512, 512, 512);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(0.62, 'rgba(2,2,7,.55)');
      vg.addColorStop(1, 'rgba(2,2,7,.92)');
      x.fillStyle = vg; x.fillRect(0, 0, 1024, 1024);
      // 边缘一圈起跑格栅
      const cell = 1024 / 44;
      x.fillStyle = 'rgba(196,220,255,.11)';
      for (let i = 0; i < 44; i++) {
        if (i % 2) continue;
        x.fillRect(i * cell, 0, cell, cell);
        x.fillRect(i * cell, 1024 - cell, cell, cell);
        x.fillRect(0, i * cell, cell, cell);
        x.fillRect(1024 - cell, i * cell, cell, cell);
      }
      return texFrom(c);
    })();
    const floor = add(new THREE.Mesh(
      new THREE.CircleGeometry(46, 96),
      keep(new THREE.MeshStandardMaterial({
        map: floorTex, color: 0x08080e, metalness: 0.05, roughness: 0.96, envMapIntensity: 0.30
      }))   // 低金属度 + 高粗糙：掠射角不会整片泛灰，湿地反光交给贴图里的拉丝
    ));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;

    // 车下的光池
    const pool = add(new THREE.Mesh(new THREE.CircleGeometry(6.6, 64), glow(0x7de8ff, 0.075)));
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.02;

    // 舞台光环（由内到外四圈）
    [[6.2, 6.55, 0x5df3ff, 0.80], [9.6, 9.94, 0xff5fa2, 0.54], [14.4, 14.74, 0x8a6bff, 0.36], [22.2, 22.56, 0x5df3ff, 0.24]]
      .forEach((r, i) => {
        const m = add(new THREE.Mesh(new THREE.RingGeometry(r[0], r[1], 128), glow(r[2], r[3])));
        m.rotation.x = -Math.PI / 2;
        m.position.y = 0.024 + i * 0.008;
      });

    // 外圈虚线跑道线：一圈短促的白色刻度，竞技场的感觉
    const tickGeo = new THREE.PlaneGeometry(0.16, 1.1);
    const tickMat = keep(new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.22, fog: false }));
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * TAU;
      const t = add(new THREE.Mesh(tickGeo, tickMat));
      t.rotation.set(-Math.PI / 2, 0, -a);
      t.position.set(Math.cos(a) * 17.4, 0.026, Math.sin(a) * 17.4);
    }

    /* ---------- 环形看台：三级台阶 + 观众席光点 ---------- */
    const standMat = keep(new THREE.MeshBasicMaterial({ color: 0x090714, side: THREE.DoubleSide, fog: false }));
    const tier = [[25.6, 1.35], [28.2, 2.55], [30.8, 3.75]];
    tier.forEach(([r, y], i) => {
      const m = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.35, 96, 1, true), standMat));
      m.position.y = y;
      const edge = add(new THREE.Mesh(new THREE.RingGeometry(r - 0.03, r + 0.15, 128), glow(i % 2 ? 0x8a6bff : 0x5df3ff, 0.20)));
      edge.rotation.x = -Math.PI / 2; edge.position.y = y + 0.66;
    });
    // 观众：密密麻麻的冷光小点，远看是一片人海
    {
      const N = 520, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
      const c1 = new THREE.Color(0x8fe6ff), c2 = new THREE.Color(0xff9ad0), c3 = new THREE.Color(0xc9b3ff);
      for (let i = 0; i < N; i++) {
        const t = tier[i % 3], a = rnd(0, TAU), r = t[0] + rnd(-0.55, 0.55);
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = t[1] + rnd(0.15, 0.85);
        pos[i * 3 + 2] = Math.sin(a) * r;
        const cc = [c1, c2, c3][i % 3];
        col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;
      }
      const cg = new THREE.BufferGeometry();
      cg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      cg.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const dot = (() => {
        const c = cvs(32, 32), x = c.getContext('2d');
        const rg = x.createRadialGradient(16, 16, 0, 16, 16, 16);
        rg.addColorStop(0, 'rgba(255,255,255,1)');
        rg.addColorStop(0.4, 'rgba(220,240,255,.55)');
        rg.addColorStop(1, 'rgba(180,220,255,0)');
        x.fillStyle = rg; x.fillRect(0, 0, 32, 32);
        return new THREE.CanvasTexture(c);
      })();
      const crowd = add(new THREE.Points(cg, keep(new THREE.PointsMaterial({
        map: dot, size: 0.2, vertexColors: true, transparent: true, opacity: 0.85,
        blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
      }))));
      G.userData.crowdTex = dot;
    }

    /* ---------- 顶棚桁架 + 八盏射灯 ---------- */
    const trussMat = keep(new THREE.MeshStandardMaterial({ color: 0x1b2030, metalness: 0.76, roughness: 0.42 }));
    const truss = add(new THREE.Mesh(new THREE.TorusGeometry(33, 0.26, 8, 120), trussMat));
    truss.rotation.x = Math.PI / 2; truss.position.y = 17;
    const trussGlow = add(new THREE.Mesh(new THREE.TorusGeometry(33, 0.34, 6, 120), glow(0x5df3ff, 0.16)));
    trussGlow.rotation.x = Math.PI / 2; trussGlow.position.y = 17;
    const beamGeo = new THREE.ConeGeometry(3.4, 12.6, 20, 1, true);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.39;
      const fx = Math.cos(a) * 33, fz = Math.sin(a) * 33;
      const body = add(new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.66, 0.9), trussMat));
      body.position.set(fx, 16.55, fz);
      body.lookAt(0, 16.55, 0);
      const col = i % 2 ? 0xff5fa2 : 0x5df3ff;
      const beam = add(new THREE.Mesh(beamGeo, keep(new THREE.MeshBasicMaterial({
        color: col, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending,
        depthWrite: false, side: THREE.DoubleSide, fog: false
      }))));
      beam.position.set(fx, 10.1, fz);
    }

    /* ---------- 围合墙：暗色面板 + 竖向灯缝 ---------- */
    const wallTex = (() => {
      const c = cvs(512, 256), x = c.getContext('2d');
      const lg = x.createLinearGradient(0, 256, 0, 0);
      lg.addColorStop(0, 'rgba(8,5,18,1)');
      lg.addColorStop(0.30, 'rgba(20,9,44,.96)');
      lg.addColorStop(0.58, 'rgba(48,16,86,.62)');
      lg.addColorStop(0.80, 'rgba(88,26,116,.22)');
      lg.addColorStop(1, 'rgba(88,26,116,0)');
      x.fillStyle = lg; x.fillRect(0, 0, 512, 256);
      // 竖向灯缝：冷暖交替，疏密不均
      for (let i = 0; i < 128; i++) {
        const px = i * 4 + 1;
        const tall = 20 + ((i * 53) % 44);
        x.fillStyle = i % 3 === 0 ? 'rgba(120,240,255,.075)' : (i % 3 === 1 ? 'rgba(255,130,220,.055)' : 'rgba(160,140,255,.05)');
        x.fillRect(px, 246 - tall, 1.6, tall);
      }
      // 面板分缝
      x.fillStyle = 'rgba(0,0,0,.55)';
      for (let i = 0; i < 512; i += 64) x.fillRect(i, 0, 2, 256);
      // 底部两道霓虹压边
      x.fillStyle = 'rgba(150,250,255,.9)'; x.fillRect(0, 248, 512, 2.4);
      x.fillStyle = 'rgba(255,120,200,.42)'; x.fillRect(0, 240, 512, 1.3);
      return texFrom(c, 16, 1);
    })();
    const wall = add(new THREE.Mesh(
      new THREE.CylinderGeometry(46, 46, 13, 96, 1, true),
      keep(new THREE.MeshBasicMaterial({ map: wallTex, transparent: true, depthWrite: false, side: THREE.BackSide, fog: false }))
    ));
    wall.position.y = 6.5;

    // 墙脚与墙顶各一条压边光，消掉「地面到墙」那道黑带
    const skirt = add(new THREE.Mesh(new THREE.TorusGeometry(45.7, 0.22, 6, 128), glow(0x5df3ff, 0.34)));
    skirt.rotation.x = Math.PI / 2; skirt.position.y = 0.42;
    const skirt2 = add(new THREE.Mesh(new THREE.TorusGeometry(45.6, 0.16, 6, 128), glow(0xff5fa2, 0.22)));
    skirt2.rotation.x = Math.PI / 2; skirt2.position.y = 1.15;
    // 墙顶城市光污染带：天边一条紫粉色亮带
    const haze = add(new THREE.Mesh(new THREE.CylinderGeometry(46.4, 46.4, 5.5, 96, 1, true),
      keep(new THREE.MeshBasicMaterial({
        map: (() => {
          const c = cvs(64, 128), x = c.getContext('2d');
          const g = x.createLinearGradient(0, 128, 0, 0);
          g.addColorStop(0, 'rgba(126,60,180,.42)');
          g.addColorStop(0.55, 'rgba(96,44,150,.16)');
          g.addColorStop(1, 'rgba(80,30,130,0)');
          x.fillStyle = g; x.fillRect(0, 0, 64, 128);
          return texFrom(c, 6, 1);
        })(), transparent: true, depthWrite: false, side: THREE.BackSide,
        blending: THREE.AdditiveBlending, fog: false
      }))));
    haze.position.y = 12.6;

    /* ---------- 一圈灯柱 ---------- */
    const poleGeo = new THREE.CylinderGeometry(0.085, 0.085, 6.2, 6);
    const headGeo = new THREE.SphereGeometry(0.22, 8, 6);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU;
      const col = i % 3 === 0 ? 0xff5fa2 : (i % 3 === 1 ? 0x5df3ff : 0x9d7bff);
      const pm = add(new THREE.Mesh(poleGeo, glow(col, 0.40)));
      pm.position.set(Math.cos(a) * 36.4, 3.1, Math.sin(a) * 36.4);
      const head = add(new THREE.Mesh(headGeo, keep(new THREE.MeshBasicMaterial({ color: col }))));
      head.position.set(pm.position.x, 6.3, pm.position.z);
    }

    /* ---------- 环形 LED 大屏：一圈品牌灯箱，给背景立住主题 ---------- */
    const makePoster = (kind) => {
      const c = cvs(720, 600), x = c.getContext('2d');
      const ACC = [['#6ff2ff', '#2a6bff'], ['#ff5fa2', '#ff2f6e'], ['#a98bff', '#6a3bff'],
        ['#ffc46b', '#ff7a3c'], ['#5dffc8', '#22b8ff']][kind % 5];
      x.fillStyle = '#06030d'; x.fillRect(0, 0, 720, 600);
      // 斜向扫描底纹
      for (let i = -600; i < 1400; i += 14) {
        x.strokeStyle = 'rgba(120,220,255,.045)'; x.lineWidth = 2;
        x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 300, 600); x.stroke();
      }
      // 外框
      const fg = x.createLinearGradient(0, 0, 720, 600);
      fg.addColorStop(0, ACC[0]); fg.addColorStop(1, ACC[1]);
      x.strokeStyle = fg; x.lineWidth = 7; x.strokeRect(12, 12, 696, 576);
      x.globalAlpha = 0.42; x.lineWidth = 2; x.strokeRect(26, 26, 668, 548); x.globalAlpha = 1;
      // 四角刻度
      x.fillStyle = ACC[0];
      [[40, 40], [680, 40], [40, 560], [680, 560]].forEach(([cx, cy]) => x.fillRect(cx - 3, cy - 3, 6, 6));
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.save(); x.translate(0, -78);   // 统一上移：菜单盖住下半屏，只留顶部一条可见
      const tg = x.createLinearGradient(0, 90, 0, 470);
      tg.addColorStop(0, '#ffffff'); tg.addColorStop(0.55, ACC[0]); tg.addColorStop(1, ACC[1]);
      if (kind % 5 === 0) {
        x.fillStyle = tg; x.font = '900 128px "Arial Black", Impact, sans-serif';
        x.fillText('NEON', 360, 190); x.fillText('DRIFT', 360, 320);
        x.fillStyle = 'rgba(170,240,255,.9)'; x.font = '600 32px Arial, sans-serif';
        x.fillText('N I G H T   C I R C U I T', 360, 425);
      } else if (kind % 5 === 1) {
        x.fillStyle = tg; x.font = '900 112px "Arial Black", Impact, sans-serif';
        x.fillText('TIME', 360, 185); x.fillText('ATTACK', 360, 305);
        x.strokeStyle = ACC[0]; x.lineWidth = 11; x.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const bx = 268 + i * 52;
          x.beginPath(); x.moveTo(bx, 385); x.lineTo(bx + 38, 425); x.lineTo(bx, 465); x.stroke();
        }
      } else if (kind % 5 === 2) {
        x.strokeStyle = ACC[0]; x.lineWidth = 4;
        for (let r = 76; r <= 218; r += 26) {
          x.globalAlpha = 0.22 + (218 - r) / 520;
          x.beginPath(); x.arc(360, 270, r, -Math.PI * 0.78, Math.PI * 0.78); x.stroke();
        }
        x.globalAlpha = 1;
        x.fillStyle = tg; x.font = '900 84px "Arial Black", Impact, sans-serif';
        x.fillText('SECTOR', 360, 230);
        x.fillStyle = ACC[0]; x.font = '900 152px "Arial Black", Impact, sans-serif';
        x.fillText('07', 360, 360);
        x.fillStyle = 'rgba(170,240,255,.85)'; x.font = '600 28px Arial, sans-serif';
        x.fillText('D R I F T   Z O N E', 360, 470);
      } else if (kind % 5 === 3) {
        x.fillStyle = tg; x.font = '900 116px "Arial Black", Impact, sans-serif';
        x.fillText('MAX', 360, 175); x.fillText('SPEED', 360, 295);
        x.strokeStyle = ACC[1]; x.lineWidth = 3; x.globalAlpha = 0.55;
        for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(150, 372 + i * 22); x.lineTo(570, 372 + i * 22); x.stroke(); }
        x.globalAlpha = 1;
      } else {
        x.fillStyle = tg; x.font = '900 124px "Arial Black", Impact, sans-serif';
        x.fillText('NIGHT', 360, 185); x.fillText('RUN', 360, 305);
        x.fillStyle = ACC[0]; x.font = '600 30px Arial, sans-serif';
        x.fillText('2 4 : 0 0   —   0 6 : 0 0', 360, 425);
      }
      x.restore();
      // 底部一条跑马灯细线
      x.fillStyle = ACC[0]; x.globalAlpha = 0.75; x.fillRect(60, 512, 600, 3); x.globalAlpha = 1;
      return texFrom(c);
    };
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.22;
      const R = 43.2;
      const px = Math.cos(a) * R, pz = Math.sin(a) * R;
      const ry = Math.atan2(-Math.cos(a), -Math.sin(a));
      const frame = add(new THREE.Mesh(new THREE.PlaneGeometry(10.0, 6.0),
        keep(new THREE.MeshBasicMaterial({ color: 0x090610, side: THREE.DoubleSide, fog: false }))));
      frame.position.set(px * 1.006, 6.05, pz * 1.006);
      frame.rotation.y = ry;
      const posterTex = makePoster(i);
      const panel = add(new THREE.Mesh(new THREE.PlaneGeometry(9.5, 5.55),
        keep(new THREE.MeshBasicMaterial({ map: posterTex, side: THREE.DoubleSide, fog: false }))));
      panel.position.set(px, 6.05, pz);
      panel.rotation.y = ry;
      // 同一张贴图再叠一层叠加混合：ACES 色调映射会把纯色压灰，这样屏才真的在发光
      const bloom = add(new THREE.Mesh(new THREE.PlaneGeometry(9.5, 5.55),
        keep(new THREE.MeshBasicMaterial({
          map: posterTex, side: THREE.DoubleSide, transparent: true, opacity: 0.55,
          blending: THREE.AdditiveBlending, depthWrite: false, fog: false
        }))));
      bloom.position.set(px * 0.999, 6.05, pz * 0.999);
      bloom.rotation.y = ry;
      // 屏下方的洗墙光
      const wash = add(new THREE.Mesh(new THREE.PlaneGeometry(10.4, 2.0), glow(i % 2 ? 0xff5fa2 : 0x5df3ff, 0.09)));
      wash.position.set(px * 0.997, 2.75, pz * 0.997);
      wash.rotation.y = ry;
    }

    /* ---------- 远景楼群：三层纵深，每栋都有亮窗 ---------- */
    const facadeTex = () => {
      const c = cvs(96, 256), x = c.getContext('2d');
      x.fillStyle = '#080511'; x.fillRect(0, 0, 96, 256);
      for (let gy = 6; gy < 252; gy += 9) {
        for (let gx = 5; gx < 92; gx += 8) {
          if (Math.random() > 0.44) continue;
          const t = Math.random();
          x.fillStyle = t < 0.56 ? 'rgba(126,236,255,.95)' : (t < 0.84 ? 'rgba(255,150,220,.9)' : 'rgba(255,214,150,.85)');
          x.globalAlpha = 0.22 + Math.random() * 0.78;
          x.fillRect(gx, gy, 3.4, 4);
        }
      }
      x.globalAlpha = 1;
      x.fillStyle = 'rgba(0,0,0,.34)';
      for (let gy = 0; gy < 256; gy += 9) x.fillRect(0, gy, 96, 1);
      return c;
    };
    const layers = [
      { n: 38, r0: 58, r1: 86, h0: 15, h1: 38, tint: 0xdfe9ff, w0: 5, w1: 12 },
      { n: 32, r0: 92, r1: 128, h0: 20, h1: 50, tint: 0xaebbd8, w0: 7, w1: 16 },
      { n: 28, r0: 136, r1: 182, h0: 24, h1: 62, tint: 0x7b86ae, w0: 9, w1: 22 }
    ];
    const beaconGeo = new THREE.SphereGeometry(0.28, 6, 5);
    const beaconMat = keep(new THREE.MeshBasicMaterial({ color: 0xff4f6e, fog: false }));
    layers.forEach((L, li) => {
      for (let i = 0; i < L.n; i++) {
        const a = (i / L.n) * TAU + li * 0.37 + rnd(-0.05, 0.05);
        const rad = rnd(L.r0, L.r1);
        const w = rnd(L.w0, L.w1), h = rnd(L.h0, L.h1);
        const t = texFrom(facadeTex(), Math.max(1, Math.round(w / 9)), Math.max(1, Math.round(h / 30)));
        const mat = keep(new THREE.MeshBasicMaterial({ map: t, color: L.tint, fog: false }));
        const b = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat));
        b.position.set(Math.cos(a) * rad, h / 2 - 2.5, Math.sin(a) * rad);
        // 楼顶航空障碍灯：只给一部分高楼加，避免满屏红点
        if (i % 5 === 0 && h > L.h0 + (L.h1 - L.h0) * 0.5) {
          const bc = add(new THREE.Mesh(beaconGeo, beaconMat));
          bc.position.set(b.position.x, h - 2.4, b.position.z);
        }
      }
    });

    /* ---------- 浮尘 + 飘浮的霓虹火星 ---------- */
    const dotTex = (() => {
      const c = cvs(32, 32), x = c.getContext('2d');
      const rg = x.createRadialGradient(16, 16, 0, 16, 16, 16);
      rg.addColorStop(0, 'rgba(255,255,255,1)');
      rg.addColorStop(0.45, 'rgba(210,240,255,.5)');
      rg.addColorStop(1, 'rgba(180,220,255,0)');
      x.fillStyle = rg; x.fillRect(0, 0, 32, 32);
      return new THREE.CanvasTexture(c);
    })();
    const N = 340, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * TAU;
      const rad = Math.sqrt(Math.random()) * 44;
      pos[i * 3] = Math.cos(a) * rad;
      pos[i * 3 + 1] = 0.5 + Math.random() * 17;
      pos[i * 3 + 2] = Math.sin(a) * rad;
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = add(new THREE.Points(pg, keep(new THREE.PointsMaterial({
      color: 0xcfeaff, map: dotTex, size: 0.12, transparent: true, opacity: 0.5,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
    }))));
    G.userData.dust = dust;

    // 火星：粉紫色大一点的浮点，慢慢往上飘（只在展台里，不影响赛道）
    const M = 90, epos = new Float32Array(M * 3);
    for (let i = 0; i < M; i++) {
      const a = Math.random() * TAU, rad = Math.sqrt(Math.random()) * 30;
      epos[i * 3] = Math.cos(a) * rad;
      epos[i * 3 + 1] = rnd(0.6, 14);
      epos[i * 3 + 2] = Math.sin(a) * rad;
    }
    const eg = new THREE.BufferGeometry();
    eg.setAttribute('position', new THREE.BufferAttribute(epos, 3));
    const embers = add(new THREE.Points(eg, keep(new THREE.PointsMaterial({
      color: 0xff8ad0, map: dotTex, size: 0.30, transparent: true, opacity: 0.42,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
    }))));
    G.userData.embers = embers;

    const moving = new Set([dust, embers]);
    batchStatic(G, moving);
    freezeStatic(G, moving);
    stageGroup = G;
    THREE.Object3D.prototype.add.call(scene, G);
    return G;
  }
  // 展台和赛道相隔几千米，不可能同时入镜：镜头不在的那一组整组跳过，省掉几百个节点的遍历。
  // 带点光源的赛道保持可见，避免灯光数量变化触发着色器重编译。
  function hideFarGroup() {
    const atStage = camera.position.x > STAGE_X / 2 && camera.position.z > STAGE_Z / 2;
    if (stageGroup) stageGroup.visible = atStage;
    if (worldGroup) worldGroup.visible = !atStage || worldGroup.userData.hasLights;
  }
  // 把车停到展台上：菜单/主页面永远用这块新背景，不再借用赛道
  function parkInStage() {
    if (!stageGroup) buildMenuStage();
    carState.pos.x = STAGE_X;
    carState.pos.y = 0;               // 从山路中途退回菜单时别把海拔带上展台
    carState.pos.z = STAGE_Z;
    carState.yaw = 0.88;
    carState.vel.x = 0; carState.vel.z = 0;
    carState.vLong = 0; carState.vLat = 0;
    carState.slip = 0; carState.steer = 0;
    carState.drifting = false; carState.driftTime = 0;
    carState.burstT = 0; carState.burstReady = 0;
    if (typeof carGroup !== 'undefined' && carGroup) {
      carGroup.position.set(STAGE_X, 0, STAGE_Z);
      carGroup.rotation.set(0, carState.yaw, 0);
    }
    camLook.x = STAGE_X; camLook.y = 1.02; camLook.z = STAGE_Z;
    camera.position.set(STAGE_X - Math.sin(carState.yaw) * 11.2, 4.4, STAGE_Z - Math.cos(carState.yaw) * 11.2);
    // 展台用固定的冷色夜景灯：不跟着某张赛道的夕阳/雪原调子走
    if (sunLight) { sunLight.color.setHex(0xd8e4ff); sunLight.intensity = 1.15; }
    if (hemiLight) { hemiLight.color.setHex(0x6b7ca8); hemiLight.groundColor.setHex(0x100a1e); hemiLight.intensity = 0.72; }
    if (rimLight) { rimLight.color.setHex(0x74e8ff); rimLight.intensity = 1.55; }
    if (fillLight) fillLight.intensity = 0.7;
    if (scene && scene.fog) scene.fog.density = 0.0016;
    if (skyMat) {
      const u = skyMat.uniforms;
      u.uTop.value.setHex(MENU_SKY.top);
      u.uMid.value.setHex(MENU_SKY.mid);
      u.uHorizon.value.setHex(MENU_SKY.horizon);
      u.uSun.value.setHex(MENU_SKY.sun);
      if (u.uMoon) u.uMoon.value = 1;
      u.uGlow.value = 1;
      u.uSunK.value = 1;
      u.uStar.value = 1.0;
    }
    menuT = 0.9;
    if (thumbPending) { thumbPending = false; scheduleThumbs(); }
  }

  // 进图瞬间的表观保险：车的挂载 / 矩阵 / 可见性 / 着色器一次对齐。
  // 现象：点「进入赛道」后整车短暂不显示，只剩背景。原因有两处叠加 ——
  //   a) buildWorld 期间 scene.add 被重定向到 worldGroup，车有机会被塞进去，之后被 dispose；
  //   b) 进图那几帧要重建世界、还要现场编译新材质，帧被拉长，车状态没在同一帧刷新完就露出空白。
  let carSyncFrames = 0;
  let carRescueCount = 0;
  let lastCarRescueAt = 0;
  function isUnderObject(o, root) {
    if (!root) return false;
    for (let p = o; p; p = p.parent) if (p === root) return true;
    return false;
  }
  // 统计真正的车身网格：程序轮、接地阴影、漂移贴花都不算。
  // 兰博高模异步挂载/切图资源回收异常时，可能只剩轮子和阴影，需要重建车组。
  function playerBodyMeshCount() {
    if (!carGroup) return 0;
    let n = 0;
    carGroup.traverse((o) => {
      if (!o.isMesh) return;
      if (o.userData && o.userData.groundDecal) return;
      if (isUnderObject(o, carShadow) || isUnderObject(o, bellyShadow)) return;
      let visible = true;
      for (let p = o; p; p = p.parent) {
        if (p.visible === false) { visible = false; break; }
      }
      if (!visible) return;
      for (let p = o; p; p = p.parent) {
        if (p.userData && p.userData.wheel) return;
      }
      n++;
    });
    return n;
  }
  function attachedHighBodyInfo() {
    if (!carGroup) return { key: '', roots: 0, meshes: 0, visible: 0 };
    const key = { f1: 'f1GLB', hr: 'hrGLB', evo: 'evoGLB', lsv: 'lsvGLB', g: 'g63GLB', f488: 'f488GLB' }[carState.model] || (SUPER_CARS[carState.model] ? carState.model + 'GLB' : '');
    if (!key) return { key: '', roots: 0, meshes: 0, visible: 0 };
    const roots = [];
    carGroup.traverse((o) => {
      if (o !== carGroup && o.userData && o.userData[key]) roots.push(o);
    });
    let meshes = 0, visible = 0;
    for (const root of roots) {
      root.traverse((o) => {
        if (!o.isMesh) return;
        meshes++;
        let v = true;
        for (let p = o; p; p = p.parent) if (p.visible === false) { v = false; break; }
        if (v) visible++;
      });
    }
    return { key, roots: roots.length, meshes, visible };
  }
  function ensurePlayerCarVisible() {
    if (!carGroup || !carState) return false;
    if (race.state !== 'countdown' && race.state !== 'race' && race.state !== 'finish') return false;
    const now = performance.now();
    if (carRescueCount >= 4 || now - lastCarRescueAt < 1000) return false;
    const high = attachedHighBodyInfo();
    let bodyMissing = false;
    if (high.key) {
      const glbReady = !!thumbModelOf(carState.model).ready;
      // 高模已就绪却没有挂载根/可见网格：挂载被切图销毁或移除，需要重建。
      // 高模仍在加载时保留程序 fallback，不用少量网格数误触发重建。
      bodyMissing = glbReady && (high.roots === 0 || high.visible === 0);
    } else {
      bodyMissing = playerBodyMeshCount() < 1;
    }
    if (!bodyMissing) return false;
    lastCarRescueAt = now;
    carRescueCount++;
    try {
      buildCar(carState.color);
      if (carGroup) {
        if (carGroup.parent !== scene) THREE.Object3D.prototype.add.call(scene, carGroup);
        carGroup.visible = true;
        if (carShell) carShell.visible = true;
        carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
        carGroup.rotation.set(0, carState.yaw, 0);
        carGroup.updateMatrixWorld(true);
      }
      queueCarSync(12);
      return true;
    } catch (e) {
      console.warn('player car rescue failed', e);
      return false;
    }
  }
  function syncCarVisual(prewarm) {
    if (!carGroup) return;
    if (carGroup.parent !== scene) THREE.Object3D.prototype.add.call(scene, carGroup);
    carGroup.visible = true;
    if (carShell) carShell.visible = true;
    carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
    carGroup.rotation.set(0, carState.yaw, 0);
    carGroup.updateMatrixWorld(true);
    if (camera) camera.updateMatrixWorld(true);
    ensurePlayerCarVisible();
    if (prewarm && renderer && renderer.compile) {
      // 着色器预热放到下一帧再做：进场第一帧要先把车正常画出来，不能被编译卡住
      requestAnimationFrame(() => {
        try { if (carGroup) renderer.compile(carGroup, camera); } catch (e) {}
      });
    }
  }
  function queueCarSync(n) { carSyncFrames = Math.max(carSyncFrames, n | 0); }

  function resetRace() {
    ItemRace.disarm();
    SpeedRace.disarm();
    Fireworks.stop();
    NitroCan.reset();
    carRescueCount = 0;
    lastCarRescueAt = 0;
    clearSkid();
    perfQuietUntil = nowSec() + 3;
    const s = samples[6];
    carState.pos.x = s.p.x + s.left.x * 3.4;
    carState.pos.z = s.p.z + s.left.z * 3.4;
    carState.pos.y = s.p.y || 0;      // 进图必须落在本图路面上，别把上一张图的高度带进来
    carState.yaw = Math.atan2(s.t.x, s.t.z);
    carState.vel.x = 0; carState.vel.z = 0;
    carState.vLong = 0; carState.vLat = 0;
    carState.steer = 0; carState.boost = 40; carState.boostLock = false;
    carState.cans = 0; carState.canFlash = 0; carState.boostWasFull = false;
    carState.idx = 6; carState.drifting = false; carState.driftTime = 0; carState.slip = 0;
    carState.burstReady = 0; carState.burstT = 0; carState.burstHold = 0;
    carState.burstWindow = 0; carState.burstDur = 1; carState.burstPower = 0; carState.prevUp = false;
    carState.launchT = 0; carState.launchCd = 0; carState.upTapAt = -9;
    carState.landWin = 0; carState.airBurstCd = 0;
    resetWrongWay();
    carState.slopeVis = 0; carState.roadSlope = 0;
    carState.vy = 0; carState.airH = 0; carState.airT = 0;
    TrackFun.reset();
    race.lap = 1; race.best = Infinity; race.totalStart = 0; race.lapStart = 0;
    race.back = 0; race.drift = 0; race.combo = 1; race.maxCombo = 1;
    race.state = 'menu';
    input.up = input.down = input.left = input.right = input.hand = input.boost = false; input.steerAxis = 0; input.steerAxisT = 0;
    carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
    carGroup.rotation.set(0, carState.yaw, 0);
    prevIdx = carState.idx = 6;
    camera.position.set(carState.pos.x - Math.sin(carState.yaw) * 11, 4.2, carState.pos.z - Math.cos(carState.yaw) * 11);
    camLook.x = carState.pos.x; camLook.y = 1; camLook.z = carState.pos.z;
    menuT = 0;
    if (!mapPath) buildMinimap();
    $('hud').classList.remove('on');
    setMapExpanded(false);
    camSnap = true;
    camRaceActive = false;
    $('hintbar').classList.add('on');
    if (menuScreenOn()) {
      parkInStage();
    } else {
      applyTheme(TRACK_DEFS[carState.track] || TRACK_DEFS.neon);
      syncCarVisual(true);
      queueCarSync(8);
      // 进图第一张画面必须带车：后面哪怕有缩略图重建 / 音频解码 / 着色器编译把主线程卡住，
      // 屏幕上留住的也是"有车的赛道"，不会再出现只有背景没有车的一秒
      if (camera) camera.lookAt(camLook.x, camLook.y, camLook.z);
      if (renderer && renderer.render) { try { renderer.render(scene, camera); } catch (e) {} }
    }
  }

  function startCountdown() {
    race.state = 'countdown';
    race.countdownT = 3.4;
    document.body.classList.add('racing');
    $('hud').classList.add('on');
    $('hintbar').classList.add('on');
    // 高速(hot)/极速(over)配色首次生效时浏览器要整块重新光栅化，实测单帧 120~150ms，
    // 表现就是冲刺时一卡一卡。趁倒计时先把这套样式跑一遍，比赛中再切换就不会顿。
    if (speedHudEl) {
      speedHudEl.classList.add('hot', 'over');
      requestAnimationFrame(() => { speedHudEl.classList.remove('hot', 'over'); });
    }
    setTimeout(() => $('hintbar').classList.remove('on'), 5000);
    lastCountLabel = '';
    speedPeak = 0;
    ItemRace.arm();
    SpeedRace.arm();
    paintVBoard();
  }

  let lastCountLabel = '';
  const cdLights = () => Array.from($('cdLights').children);
  function updateCountdown(dt) {
    const online = NET.raceId && !NET.sit;
    if (online) {
      // 线上对战：用服务器发车时刻驱动倒数，多端同时 GO
      race.countdownT = (NET.goAt - serverTime()) / 1000 + 0.4;
    } else {
      race.countdownT -= dt;
    }
    const el = $('countdown');
    const num = $('cdNum');
    const label = $('cdLabel');
    const isGo = race.countdownT <= 0.4 && race.countdownT > -0.55;
    el.classList.toggle('on', race.countdownT > -0.55);
    let txt = '';
    if (race.countdownT > 0.4) txt = String(Math.min(3, Math.ceil(race.countdownT - 0.4)));
    else if (isGo) txt = 'GO!';
    if (txt !== lastCountLabel) {
      lastCountLabel = txt;
      num.textContent = txt;
      el.classList.toggle('go', txt === 'GO!');
      const gas = window.matchMedia && window.matchMedia('(pointer:coarse)').matches ? '油门' : KeyBinds.main('up');
      label.textContent = txt === 'GO!' ? '全 速 出 发'
        : '双击 ' + gas + ' 弹射起步' + (THEME.air ? ' · 落地双击 喷气' : '');
      const lit = txt === 'GO!' ? 3 : (4 - Number(txt)); // 3→1灯 2→2灯 1→3灯 GO→全绿
      cdLights().forEach((d, i) => d.classList.toggle('on', txt === 'GO!' || i < lit));
      num.style.transition = 'none';
      num.style.transform = 'scale(1.34)';
      num.style.opacity = '1';
      requestAnimationFrame(() => {
        num.style.transition = 'transform .42s cubic-bezier(.2,.9,.25,1), opacity .3s';
        num.style.transform = 'scale(1)';
      });
      if (txt) Sfx.countBeep(txt === 'GO!' ? 'go' : 'tick');
      if (txt === 'GO!') {
        const fl = $('cdFlash');
        fl.classList.remove('on');
        void fl.offsetWidth;
        fl.classList.add('on');
      }
    }
    if (race.countdownT <= 0) {
      race.state = 'race';
      // 对战的计时从统一的发车时刻算起：谁的机器加载慢，也不会凭空多出时间
      race.totalStart = race.lapStart = performance.now() + (online ? Math.min(0, race.countdownT * 1000) : 0);
      el.classList.remove('on');
    }
    if (race.countdownT <= -0.55 && lastCountLabel !== '') {
      lastCountLabel = '';
      el.classList.remove('on', 'go');
    }
  }

  function togglePause() {
    const online = !!NET.raceId && !NET.sit;
    if (race.state === 'race') {
      setText($('pauseSub'), online ? '对战进行中，计时不会停' : (document.body.classList.contains('mob') ? '点「继续」回到比赛' : '按 ESC 继续'));
      $('btnRestart').style.display = online ? 'none' : '';
      $('btnForfeit').style.display = online ? '' : 'none';
      setText($('btnQuit'), online ? '离 开 房 间' : '退 出 本 场');
      race.state = 'pause';
      race.pauseAt = performance.now();
      document.body.classList.remove('racing');
      $('pause').classList.add('on');
      input.up = input.down = input.left = input.right = input.hand = input.boost = false; input.steerAxis = 0; input.steerAxisT = 0;
    } else if (race.state === 'pause') {
      // 对战里暂停不停表，否则暂停就成了作弊
      const delta = online ? 0 : performance.now() - (race.pauseAt || performance.now());
      race.lapStart += delta;
      race.totalStart += delta;
      race.state = 'race';
      document.body.classList.add('racing');
      $('pause').classList.remove('on');
    }
  }

  function restartRace() {
    if (NET.raceId && !NET.sit) return;      // 对战不能自己重开
    $('result').classList.remove('on');
    $('pause').classList.remove('on');
    resetRace();
    startCountdown();
  }

  // 退出本场：丢掉本场进度，回到菜单（保留车型/涂装/焰色等选择）；keepRoom 为 true 时不离开对战房间
  function quitToMenu(keepRoom) {
    document.body.classList.remove('racing');
    $('pause').classList.remove('on');
    $('result').classList.remove('on');
    $('countdown').classList.remove('on', 'go');
    $('driftHud').classList.remove('on');
    $('hud').classList.remove('on');
    try { closeTrackPick(); } catch (ePick) {}
    lastCountLabel = '';
    if (keepRoom !== true) leaveRoom(true);
    resetRace();
    if (lookEditing) setLookEditing(false);
    $('menu').classList.add('on');
    parkInStage();
    renderBoard($('menuBoard'), carState.track, 0);
    fitMenuCard();
    Sfx.blip(520, 0.12, 0.1, 'sine', 0);
    Sfx.blip(310, 0.18, 0.09, 'sine', 0.06);
  }

  // ===== 完赛评级：总耗时 / 目标时间 的比值决定 C B A S SS SSS =====
  const LS_GRADE = 'neondrift.grade.v2';
  const GRADES = ['C', 'B', 'A', 'S', 'SS', 'SSS'];
  const GRADE_CUT = [1.16, 1.08, 1.02, 0.98, 0.94, 0.90];   // 比值 ≤ 该档就升一级
  const GRADE_COLOR = ['#7cc4ff', '#63e8c8', '#ffe066', '#ffa552', '#ff5f9e', '#ffd88a'];
  let gradeBest = {};
  try { gradeBest = JSON.parse(localStorage.getItem(LS_GRADE) || '{}') || {}; } catch (e) { gradeBest = {}; }
  // 云存档合并进来之后，把只在启动时读一次的进度重新读一遍，选图页和榜单当场更新，不用刷新网页
  window.addEventListener('nd:save-applied', () => {
    const read = (k, d) => authParse(localStorage.getItem(k)) || d;
    tracksDone = new Set(read(LS_DONE, []));
    parBest = read(LS_PARBEST, {});
    gradeBest = read(LS_GRADE, {});
    board = read(LS_BOARD, {});
    lamboSaved = lamboSaved || localStorage.getItem(LS_UNLOCK) === '1';
    refreshLamboCard();                       // 里面会重画赛道卡上的目标时间
    paintCarPrices();
    if ($('tpick').children.length) paintTrackPick();
    paintTrackPane();
    paintRank();
  });
  function gradeIdx(total, par) {
    if (!par || !isFinite(par) || par <= 0) return 2;      // 没有目标时间的赛道按 A 兜底
    const r = total / par;
    let i = 0;
    for (let k = 0; k < GRADE_CUT.length; k++) if (r <= GRADE_CUT[k]) i = k + 1;
    return Math.min(i, GRADES.length - 1);
  }
  function noteGradeBest(t, i) {
    t = recKey(t);
    if (i <= (gradeBest[t] == null ? -1 : gradeBest[t])) return false;
    gradeBest[t] = i;
    try { localStorage.setItem(LS_GRADE, JSON.stringify(gradeBest)); } catch (e) {}
    return true;
  }
  function paintGrade(total, par) {
    const i = gradeIdx(total, par);
    const bd = $('resGrade');
    if (!bd) return i;
    bd.className = 'gbadge g' + i;
    bd.style.fontSize = (GRADES[i].length > 2 ? 28 : (GRADES[i].length > 1 ? 34 : 42)) + 'px';
    bd.innerHTML = '<span>' + GRADES[i] + '</span>';
    const tier = $('resTier');
    if (tier) {
      tier.style.setProperty('--gc', GRADE_COLOR[i]);
      Array.prototype.forEach.call(tier.children, (el, k) => el.classList.toggle('on', k <= i));
    }
    const cmp = $('resGradeCmp');
    if (cmp) {
      if (par && isFinite(par)) {
        const d = Math.abs(total - par) / 1000;
        cmp.innerHTML = '目 标 ' + fmtPar(par) + ' · ' + (total <= par
          ? '快 <b>' + d.toFixed(2) + 's</b>'
          : '慢 <b>' + d.toFixed(2) + 's</b>');
      } else cmp.textContent = '本 图 未 设 目 标 时 间';
    }
    const isNew = noteGradeBest(carState.track, i);
    const bestEl = $('resGradeBest');
    if (bestEl) {
      const best = gradeBest[recKey(carState.track)];
      bestEl.innerHTML = '本 赛 道 最 高 ' + GRADES[best] + (isNew ? ' · 新 纪 录' : '');
      bestEl.style.color = isNew ? GRADE_COLOR[i] : 'rgba(255,255,255,.44)';
    }
    return i;
  }

  // 结算页的目标时间一行：达标金色，未达标给出差距
  function paintParLine(total, par, wasFast) {
    const el = $('resPar');
    if (!el) return;
    if (!par || par === Infinity) { el.textContent = ''; el.classList.remove('hit'); return; }
    const hit = total <= par;
    const d = Math.abs(total - par) / 1000;
    el.classList.toggle('hit', hit);
    el.innerHTML = '目 标 <b>' + fmt(par) + '</b> · ' + (hit
      ? '达 标 ✓ 快 ' + d.toFixed(2) + 's' + (wasFast ? '' : ' · 首 次 达 标')
      : '差 ' + d.toFixed(2) + 's，再干净一点');
  }

  // 关门时间到：本场判「未完成」，不记成绩、不算通关
  function finishDNF() {
    if (race.state === 'finish') return;
    race.state = 'finish';
    NET.dnf = NET.out = true;
    $('pause').classList.remove('on');
    const tip = $('closeTip');
    if (tip) tip.classList.remove('on');
    $('result').classList.toggle('ranked', rankOnly(race.mode));
    $('resTitle').textContent = '未 完 成';
    $('resTotal').textContent = '未 完 成';
    $('resBest').textContent = fmt(race.best);
    $('resDrift').textContent = Math.floor(race.drift).toLocaleString('en-US');
    $('resCombo').textContent = '×' + race.maxCombo.toFixed(1);
    $('resKicker').textContent = 'ONLINE VERSUS · ' + displayName();
    const tier = $('resTier');
    if (tier) {
      tier.style.setProperty('--gc', 'rgba(255,255,255,.22)');
      Array.prototype.forEach.call(tier.children, (el) => el.classList.remove('on'));
    }
    const gb = $('resGrade');
    if (gb) {
      gb.className = 'gbadge';
      gb.style.fontSize = '34px';
      gb.innerHTML = '<span>—</span>';
    }
    const cmp = $('resGradeCmp');
    if (cmp) cmp.textContent = '第 一 名 已 冲 线 · 10 秒 关 门';
    const bestEl = $('resGradeBest');
    if (bestEl) {
      bestEl.textContent = '未 完 成 · 本 场 不 计 成 绩';
      bestEl.style.color = 'rgba(255,255,255,.44)';
    }
    const par = $('resPar');
    if (par) { par.classList.remove('hit'); par.textContent = ''; }
    const rl = $('resRank');
    if (rl) {
      rl.innerHTML = '';
      rl.appendChild(document.createTextNode('本场对战 · '));
      const b = document.createElement('b');
      b.textContent = '未完成';
      rl.appendChild(b);
      rl.appendChild(document.createTextNode('（超时关门）'));
    }
    const rb = $('resBoard');
    if (rb) {
      rb.innerHTML = '';
      const li = document.createElement('li');
      li.innerHTML = '<span class="rk">—</span><span class="nm">关门时间到 · 本场不计成绩</span><span class="tm">未完成</span>';
      rb.appendChild(li);
    }
    awardRace({ dnf: true });
    input.up = input.down = input.hand = input.boost = false;
    $('btnAgain').style.display = 'none';
    $('btnAgainOnline').style.display = '';
    Sfx.blip(240, 0.28, 0.12, 'sine', 0);
    paintVersusResult();
    $('result').classList.add('on');
    $('hintbar').classList.remove('on');
    netTick(true);
  }

  function finishRace() {
    if (race.state === 'finish') return;   // 幂等：重复触发不会记两次成绩
    // 展演镜头重新从当前机位平滑缓入
    camera.userData.fxK = 0; camera.userData.fxLook = null;
    const ranked = rankOnly(race.mode), spot = ranked ? ItemRace.place(NET.me) : null;     // 名次要趁自己还算「在跑」时数
    race.state = 'finish';
    const total = performance.now() - race.totalStart;
    NET.finishMs = Math.round(total);
    const online = !!NET.raceId && !NET.sit;
    $('result').classList.toggle('ranked', ranked);
    $('resTitle').textContent = '完 赛';
    $('resTotal').textContent = fmt(total);
    $('resBest').textContent = fmt(race.best);
    $('resDrift').textContent = Math.floor(race.drift).toLocaleString('en-US');
    $('resCombo').textContent = '×' + race.maxCombo.toFixed(1);
    $('resKicker').textContent = (ranked ? race.mode.toUpperCase() + ' RACE · ' : (online ? 'ONLINE VERSUS · ' : 'RACE COMPLETE · ')) + displayName();

    if (ranked) settleRanked(total, online, spot); else settleTimed(total, online);

    // 冲线庆祝：胜利号角 + 空中烟花，烟花先放一会儿再弹成绩单
    Sfx.victory();
    Fireworks.start();
    menuT = 0;
    input.up = input.down = input.hand = input.boost = false;
    setTimeout(() => {
      if (race.state !== 'finish') return;
      Fireworks.safe = true;
      $('result').classList.add('on');
      $('hintbar').classList.remove('on');
    }, 1500);

    // 线上对战：马上把完赛时间上报，并刷新对战排名
    $('btnAgain').style.display = online ? 'none' : '';
    $('btnAgainOnline').style.display = online ? '' : 'none';
    paintVersusResult();
    if (online) netTick(true);
  }

  // 竞速赛、道具赛只按名次发奖：不进榜、不算通关和达标，靠尾流和道具跑出的时间不和计时赛混在一起
  function settleRanked(total, online, spot) {
    Bots.finishMe(total);
    $('resRank').textContent = '';
    awardRace({ track: carState.track, laps: race.totalLaps || 3, rank: spot.rank, count: spot.n });
    stOnRace({
      track: carState.track, total, rank: spot.rank, drift: race.drift, maxCombo: race.maxCombo, topSpeed: raceTopKmh,
      win: online && spot.n > 1 && spot.rank === 1
    });
    toast('第 ' + spot.rank + ' 名');
  }

  // 普通模式：记榜、通关、达标、评级、发奖
  function settleTimed(total, online) {
    const tk = carState.track, parNow = parOf(tk, race.totalLaps || 3), wasFast = isTrackFast(tk);

    // 记入排行榜
    const { rank, entry, count } = recordResult(total, race.best);
    lastResultTs = entry.ts;
    setRankLine(rank, count);
    renderBoard($('resBoard'), carState.track, entry.ts);
    renderBoard($('menuBoard'), carState.track, 0);

    // 通关记录：集齐全部地图 + 每图冲进目标时间，才解锁限定车
    const hadLambo = lamboUnlocked();
    const firstClear = !tracksDone.has(carState.track);
    const prevTotalBest = parBest[recKey(carState.track)] || 0;
    tracksDone.add(carState.track);
    saveTracksDone();
    noteParBest(carState.track, total);
    paintParLine(total, parNow, wasFast);
    paintGrade(total, parNow);
    awardRace({
      track: carState.track, total, par: parNow, laps: race.totalLaps || 3,
      firstClear, newRecord: !prevTotalBest || total < prevTotalBest - 1, drift: race.drift, dnf: false
    });
    stOnRace({
      track: carState.track, total, grade: GRADES[gradeIdx(total, parNow)],
      drift: race.drift, maxCombo: race.maxCombo, topSpeed: raceTopKmh,
      win: online && NET.players.length > 1 && !NET.players.some((p) => p.fin && p.pid !== NET.me)
    });
    refreshLamboCard();

    // 云端提交（异步，失败不影响本机榜）
    cloudSubmit(entry, carState.track).then((d) => {
      if (!d) return;
      renderBoard($('resBoard'), carState.track, entry.ts);
      renderBoard($('menuBoard'), carState.track, 0);
      if (!online && (d.rank || d.count)) setRankLine(d.rank || rank, d.count || count);
      // 云端成绩也可能是"别的地图已通关"的证据
      refreshLamboCard();
    });

    // 第一次把这张图跑进目标时间
    if (!wasFast && total <= parNow) {
      setTimeout(() => {
        if (race.state !== 'finish') return;
        toast('目标达成 · ' + (TRACK_DEFS[tk] ? TRACK_DEFS[tk].name : tk) + ' · ' + fmtPar(parNow));
      }, 1000);
    }

    // 刚好集齐全部地图：解锁限定车
    if (!hadLambo && lamboUnlocked()) {
      setTimeout(() => {
        if (race.state !== 'finish') return;
        toast('限定车解锁 · AVENTADOR + F12 BERLINETTA');
        Sfx.victory && Sfx.victory();
      }, 2300);
    }
  }

  function setRankLine(rank, count) {
    const rl = $('resRank');
    if (!rl) return;
    rl.innerHTML = '';
    rl.appendChild(document.createTextNode('本赛道第 '));
    const b = document.createElement('b');
    b.textContent = String(rank);
    rl.appendChild(b);
    rl.appendChild(document.createTextNode(' 名 / 共 ' + count + ' 条 · ' + (rank === 1 ? '新的最快纪录！' : '继续冲更快的圈')));
  }

  /* ===== 逆行提示 =====
     只比车头朝向和赛道切线：夹角超过约 110° 而且车在往前开才算。
     倒车、原地掉头、蹭墙弹开都不提示；掉回正确方向后半秒内自己消失。 */
  let wrongT = 0, wrongOn = false;
  function showWrongWay(on) {
    if (on === wrongOn) return;
    wrongOn = on;
    $('wrongWay').classList.toggle('on', on);
    if (on) Sfx.blip(220, 0.22, 0.12, 'square', 0);
  }
  function resetWrongWay() { wrongT = 0; showWrongWay(false); }
  function updateWrongWay(dt) {
    if (race.state !== 'race') { resetWrongWay(); return; }
    const t = samples[carState.idx].t, f = forwardOf(carState.yaw);
    const wrong = carState.vLong > 5.5 && f.x * t.x + f.z * t.z < -0.34;
    wrongT = wrong ? Math.min(0.9, wrongT + dt) : Math.max(0, wrongT - dt * 1.8);
    showWrongWay(wrongT > (wrongOn ? 0.1 : 0.5));
  }

  let prevIdx = 6;
  function checkLap() {
    if (race.state !== 'race') { prevIdx = carState.idx; return; }
    const idx = carState.idx;
    const N = N_SAMPLES;
    // 倒着开过起跑线：记一笔，之后要先补回来，不然原地倒车再前进就白赚一圈
    if (prevIdx < N * 0.28 && idx > N * 0.72) race.back = (race.back || 0) + 1;
    // 正向穿过起跑线
    if (prevIdx > N * 0.72 && idx < N * 0.28 && !(race.back > 0 && race.back--)) {
      const lapMs = performance.now() - race.lapStart;
      race.best = Math.min(race.best, lapMs);
      race.lapStart = performance.now();
      race.lap++;
      toast('LAP ' + Math.min(race.lap, race.totalLaps) + ' / ' + race.totalLaps);
      if (race.lap > race.totalLaps) finishRace();
    }
    prevIdx = idx;
  }

  let toastTimer = 0;
  function toast(text) {
    const el = $('toast');
    el.textContent = text;
    el.style.opacity = '1';
    el.style.transform = 'translate(-50%,-50%) scale(1)';
    toastTimer = 1.1;
  }
