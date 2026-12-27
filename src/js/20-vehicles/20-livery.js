  /* ---------------- 车身喷绘（侧裙贴图） ----------------
     做法：把一张 1024x288 的透明画布当作“贴纸”，在车漆着色器里按车身坐标投影到
     左右两侧（z→u，y→v，负 x 侧镜像），所以贴纸严格贴着曲面跟着车型走。
     同一套 drawDecal 也用来画 UI 里的小缩略图。 */
  const DECAL_IDS = ['none', 'flag', 'num', 'cart', 'flame', 'star', 'wave'];
  const DECALS = {
    none: { name: '无 喷 绘', note: '只留双条条纹，干净利落。' },
    flag: { name: '赛 车 旗 帜', note: '斜切格子旗 + 细描边，经典厂队味。' },
    num: { name: '大 型 号 码', note: '车门大号 07，配一圈荧光描边。' },
    cart: { name: '卡 通 人 物', note: '戴护目镜的Q版车手，带气泡台词。' },
    flame: { name: '火 焰', note: '两道后拉的火焰，速度感最强。' },
    star: { name: '星 芒', note: '霓虹星爆 + 星点，夜场最亮。' },
    wave: { name: '波 浪 条', note: '流水波浪线，复古涂装感。' }
  };
  const decalTexCache = {};

  // 统一的喷绘绘制：w/h 为画布尺寸，accent 为主色条带色
  function drawDecal(ctx, w, h, id, accent) {
    const A = accent || '#5df3ff';
    const W = h * 3.556;             // 画布比例固定，避免拉伸
    ctx.clearRect(0, 0, w, h);
    if (id === 'none' || !DECALS[id]) return;
    ctx.save();
    ctx.scale(w / W, h / h);
    const cx = W / 2, cy = h / 2;

    if (id === 'flag') {
      // 格子旗横幅：只占车门中段一条，边缘留白
      ctx.save();
      ctx.translate(cx, cy - h * 0.04);
      ctx.rotate(-0.05);
      const bw = W * 0.58, bh2 = h * 0.48;
      const cell = bh2 / 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-bw / 2, -bh2 / 2, bw, bh2);
      ctx.clip();
      for (let r2 = 0; r2 < 2; r2++) {
        for (let c2 = 0; c2 < Math.ceil(bw / cell) + 1; c2++) {
          if ((r2 + c2) % 2) continue;
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 0.96;
          ctx.fillRect(-bw / 2 + c2 * cell, -bh2 / 2 + r2 * cell, cell, cell);
        }
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.lineWidth = h * 0.026;
      ctx.strokeStyle = A;
      ctx.strokeRect(-bw / 2, -bh2 / 2, bw, bh2);
      // 旗尾两道速度线
      ctx.lineWidth = h * 0.03;
      ctx.beginPath();
      ctx.moveTo(bw / 2 + h * 0.07, -bh2 * 0.3);
      ctx.lineTo(bw / 2 + h * 0.42, -bh2 * 0.44);
      ctx.moveTo(bw / 2 + h * 0.07, bh2 * 0.3);
      ctx.lineTo(bw / 2 + h * 0.42, bh2 * 0.44);
      ctx.stroke();
      // 左侧小旗杆块
      ctx.fillStyle = A;
      ctx.globalAlpha = 0.92;
      ctx.fillRect(-bw / 2 - h * 0.1, -bh2 * 0.55, h * 0.05, bh2 * 1.1);
      ctx.restore();
      ctx.globalAlpha = 1;
    } else if (id === 'num') {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 ' + Math.round(h * 0.76) + 'px "Arial Black", Impact, system-ui, sans-serif';
      ctx.lineWidth = h * 0.105;
      ctx.strokeStyle = 'rgba(8,10,18,.85)';
      ctx.strokeText('07', cx, cy + h * 0.02);
      ctx.lineWidth = h * 0.045;
      ctx.strokeStyle = A;
      ctx.strokeText('07', cx, cy + h * 0.02);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('07', cx, cy + h * 0.02);
      ctx.font = '700 ' + Math.round(h * 0.115) + 'px system-ui, sans-serif';
      ctx.fillStyle = A;
      ctx.textAlign = 'left';
      const tag = 'NEON  DRIFT';
      let tx = cx - W * 0.1;
      ctx.fillText(tag.split('').join(' '), tx, cy + h * 0.36);
    } else if (id === 'cart') {
      // Q 版车手：头盔 + 护目镜 + 笑脸
      const r2 = h * 0.34;
      ctx.save();
      ctx.translate(cx - W * 0.06, cy);
      ctx.lineWidth = h * 0.05;
      ctx.strokeStyle = 'rgba(8,10,18,.9)';
      ctx.fillStyle = '#f6f9ff';
      ctx.beginPath();
      ctx.arc(0, 0, r2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 头盔上盖
      ctx.beginPath();
      ctx.arc(0, 0, r2, Math.PI * 1.02, Math.PI * 1.98);
      ctx.closePath();
      ctx.fillStyle = A;
      ctx.fill();
      ctx.stroke();
      // 护目镜
      ctx.beginPath();
      ctx.ellipse(0, -r2 * 0.12, r2 * 0.74, r2 * 0.34, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#1b2233';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-r2 * 0.24, -r2 * 0.18, r2 * 0.2, r2 * 0.1, -0.3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      ctx.fill();
      // 笑脸
      ctx.beginPath();
      ctx.arc(0, r2 * 0.28, r2 * 0.34, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.lineWidth = h * 0.045;
      ctx.strokeStyle = 'rgba(8,10,18,.9)';
      ctx.stroke();
      // 台词气泡
      ctx.beginPath();
      const bx = r2 * 1.5, by = -r2 * 0.55, bw = r2 * 1.5, bh = r2 * 0.78;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + bw, by);
      ctx.lineTo(bx + bw, by + bh);
      ctx.lineTo(bx + r2 * 0.3, by + bh);
      ctx.lineTo(bx, by + bh + r2 * 0.24);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = h * 0.04;
      ctx.strokeStyle = 'rgba(8,10,18,.9)';
      ctx.stroke();
      ctx.fillStyle = '#131826';
      ctx.font = '900 ' + Math.round(h * 0.24) + 'px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('GO!', bx + r2 * 0.16, by + bh * 0.52);
      ctx.restore();
    } else if (id === 'flame') {
      const grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, 'rgba(255,72,120,0)');
      grad.addColorStop(0.35, '#ff4d7d');
      grad.addColorStop(0.72, A);
      grad.addColorStop(1, 'rgba(93,243,255,0)');
      ctx.fillStyle = grad;
      for (let k = 0; k < 3; k++) {
        const y0 = h * (0.34 + k * 0.16);
        ctx.beginPath();
        ctx.moveTo(W * 0.06, y0 + h * 0.12);
        ctx.bezierCurveTo(W * 0.28, y0 - h * 0.3, W * 0.52, y0 + h * 0.22, W * 0.78, y0 - h * 0.12);
        ctx.bezierCurveTo(W * 0.9, y0 - h * 0.26, W * 0.97, y0 - h * 0.02, W * 0.99, y0 + h * 0.04);
        ctx.bezierCurveTo(W * 0.8, y0 + h * 0.24, W * 0.4, y0 + h * 0.3, W * 0.06, y0 + h * 0.12);
        ctx.fill();
      }
    } else if (id === 'star') {
      const drawStar = (sx, sy, r2, rot) => {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const ang = rot + (i / 10) * Math.PI * 2;
          const rr = i % 2 ? r2 * 0.42 : r2;
          const px = sx + Math.cos(ang) * rr;
          const py = sy + Math.sin(ang) * rr;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      };
      ctx.fillStyle = A;
      drawStar(cx - W * 0.16, cy, h * 0.46, 0);
      ctx.fillStyle = '#ffffff';
      drawStar(cx - W * 0.16, cy, h * 0.3, 0.3);
      ctx.fillStyle = A;
      drawStar(cx + W * 0.12, cy - h * 0.16, h * 0.15, 0.2);
      drawStar(cx + W * 0.24, cy + h * 0.2, h * 0.1, 0.5);
    } else if (id === 'wave') {
      ctx.strokeStyle = A;
      for (let k = 0; k < 3; k++) {
        ctx.lineWidth = h * (0.05 - k * 0.011);
        ctx.globalAlpha = 1 - k * 0.28;
        ctx.beginPath();
        const y0 = h * (0.34 + k * 0.13);
        for (let x = W * 0.06; x <= W * 0.9; x += W / 60) {
          const y = y0 + Math.sin((x / W) * Math.PI * 5 + k * 0.9) * h * 0.09;
          if (x <= W * 0.06 + 0.01) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function decalCanvas(id, accent, w, h) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');
    drawDecal(ctx, w, h, id, accent);
    return cv;
  }

  let blankDecalTex = null;
  function blankDecal() {
    if (blankDecalTex) return blankDecalTex;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 2;
    blankDecalTex = new THREE.CanvasTexture(cv);
    return blankDecalTex;
  }

  function decalTexture(id, accent) {
    if (id === 'none' || !DECALS[id]) return null;
    const key = id + '|' + accent;
    if (decalTexCache[key]) return decalTexCache[key];
    const cv = decalCanvas(id, accent, 1024, 288);
    const tex = new THREE.CanvasTexture(cv);
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    try {
      const mx = (renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy) ? renderer.capabilities.getMaxAnisotropy() : 4;
      tex.anisotropy = Math.min(8, Math.max(4, mx));
    } catch (e) { tex.anisotropy = 4; }
    decalTexCache[key] = tex;
    return tex;
  }

  /* 车体涂装着色：双条赛车条纹 + 车顶暗面 + 纵向渐变。
     放样车壳用 aProf（截面参数）画条纹，条纹严格贴着曲面、不会在折角处拉丝；
     其余方盒件用车身坐标 x 画，靠 carShell 逆矩阵保证各部件对齐。 */
  const liveryUniforms = [];
  const liveryInv = new THREE.Matrix4();
  function applyLiveryMaterial(m, def, roofY, shared, profUse) {
    const _dAccent = '#' + new THREE.Color(def.accent != null ? def.accent : def.stripe).getHexString();
    const _dec = decalsOf();
    const dTexS = decalTexture(_dec.side, _dAccent);
    const dTexH = decalTexture(_dec.hood, _dAccent);
    const dTexW = decalTexture(_dec.wing, _dAccent);
    const _adj = decalAdjOf();
    const _bg = Math.max(0, Math.min(1, typeof carState.bodyGloss === 'number' ? carState.bodyGloss : 0.5));
    const _hg = Math.max(0, Math.min(1, typeof carState.hoodGloss === 'number' ? carState.hoodGloss : 0.5));
    const u = shared ? {
      uStripe: shared.uStripe, uRoofCol: shared.uRoofCol,
      uRoofY: shared.uRoofY, uRoofOn: shared.uRoofOn, uCarInv: shared.uCarInv,
      uBandA: shared.uBandA, uBandB: shared.uBandB, uBandC: shared.uBandC, uBandD: shared.uBandD,
      uProfUse: { value: profUse ? 1 : 0 },
      uDecalS: shared.uDecalS, uDecalOnS: shared.uDecalOnS,
      uDecalH: shared.uDecalH, uDecalOnH: shared.uDecalOnH,
      uDecalW: shared.uDecalW, uDecalOnW: shared.uDecalOnW,
      uDecalSpot: shared.uDecalSpot,
      uHoodCol: shared.uHoodCol, uHoodOn: shared.uHoodOn,
      uHz0: shared.uHz0, uHz1: shared.uHz1, uHw: shared.uHw,
      uDecSS: shared.uDecSS, uDecSO: shared.uDecSO,
      uDecHS: shared.uDecHS, uDecHO: shared.uDecHO,
      uDecWS: shared.uDecWS, uDecWO: shared.uDecWO,
      uWingOn: shared.uWingOn, uWingZ0: shared.uWingZ0, uWingZ1: shared.uWingZ1, uWingHw: shared.uWingHw,
      uGradOn: shared.uGradOn,
      uBodyGloss: shared.uBodyGloss, uHoodGloss: shared.uHoodGloss
    } : {
      uStripe: { value: new THREE.Color(def.stripe) },
      uRoofCol: { value: new THREE.Color(def.roof) },
      uRoofY: { value: roofY || 0 },
      uRoofOn: { value: roofY ? 1 : 0 },
      uCarInv: { value: new THREE.Matrix4() },
      uBandA: { value: 0.055 }, uBandB: { value: 0.155 },
      uBandC: { value: 0.255 }, uBandD: { value: 0.355 },
      uProfUse: { value: profUse ? 1 : 0 },
      uDecalS: { value: dTexS || blankDecal() },
      uDecalOnS: { value: dTexS ? 1 : 0 },
      uDecalH: { value: dTexH || blankDecal() },
      uDecalOnH: { value: dTexH ? 1 : 0 },
      uDecalW: { value: dTexW || blankDecal() },
      uDecalOnW: { value: dTexW ? 1 : 0 },
      uDecalOn: { value: (dTexS || dTexH || dTexW) ? 1 : 0 },
      uDecalSpot: { value: 0 },
      uHoodCol: { value: new THREE.Color(0x15181f) },
      uHoodOn: { value: 0 },
      uHz0: { value: 0.6 }, uHz1: { value: 2.2 }, uHw: { value: 0.75 },
      uDecSS: { value: new THREE.Vector2(_adj.ss, _adj.ss) },
      uDecSO: { value: new THREE.Vector2(_adj.sx, _adj.sy) },
      uDecHS: { value: new THREE.Vector2(_adj.hs, _adj.hs) },
      uDecHO: { value: new THREE.Vector2(_adj.hx, _adj.hz) },
      uDecWS: { value: new THREE.Vector2(_adj.ws, _adj.ws) },
      uDecWO: { value: new THREE.Vector2(_adj.wx, _adj.wz) },
      uWingOn: { value: 0 },
      uWingZ0: { value: -2.10 }, uWingZ1: { value: -1.80 }, uWingHw: { value: 0.72 },
      uGradOn: { value: 1 },
      uBodyGloss: { value: _bg }, uHoodGloss: { value: _hg }
    };
    if (!shared) liveryUniforms.push(u);
    // 安装函数做成工厂：主车用一份，展示台的克隆车再复制一份自己的 uniform
    const mkSetup = (uu) => (shader) => {
      Object.assign(shader.uniforms, uu);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform mat4 uCarInv;\nattribute vec2 aProf;\nvarying vec3 vCarP;\nvarying vec3 vCarN;\nvarying vec2 vProf;')
        .replace('#include <begin_vertex>', [
          '#include <begin_vertex>',
          'mat4 toCar = uCarInv * modelMatrix;',
          'vCarP = (toCar * vec4(position, 1.0)).xyz;',
          'vCarN = normalize((toCar * vec4(objectNormal, 0.0)).xyz);',
          'vProf = aProf;'
        ].join('\n'));
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', [
          '#include <common>',
          'uniform vec3 uStripe;',
          'uniform vec3 uRoofCol;',
          'uniform float uRoofY;',
          'uniform float uRoofOn;',
          'uniform float uBandA;',
          'uniform float uBandB;',
          'uniform float uBandC;',
          'uniform float uBandD;',
          'uniform float uProfUse;',
          'uniform sampler2D uDecalS;',
          'uniform sampler2D uDecalH;',
          'uniform sampler2D uDecalW;',
          'uniform float uDecalOnS;',
          'uniform float uDecalOnH;',
          'uniform float uDecalOnW;',
          'uniform float uDecalOn;',
          'uniform float uDecalSpot;',
          'uniform vec2 uDecSS;',
          'uniform vec2 uDecSO;',
          'uniform vec2 uDecHS;',
          'uniform vec2 uDecHO;',
          'uniform vec2 uDecWS;',
          'uniform vec2 uDecWO;',
          'uniform float uWingOn;',
          'uniform float uWingZ0;',
          'uniform float uWingZ1;',
          'uniform float uWingHw;',
          'uniform float uGradOn;',
          'uniform float uBodyGloss;',
          'uniform float uHoodGloss;',
          'uniform vec3 uHoodCol;',
          'uniform float uHoodOn;',
          'uniform float uHz0;',
          'uniform float uHz1;',
          'uniform float uHw;',
          'varying vec3 vCarP;',
          'varying vec3 vCarN;',
          'varying vec2 vProf;'
        ].join('\n'))
        .replace('#include <color_fragment>', [
          '#include <color_fragment>',
          'float ax = mix(abs(vCarP.x), abs(vProf.x), uProfUse);',
          'float inA = smoothstep(uBandA - 0.011, uBandA + 0.011, ax) * (1.0 - smoothstep(uBandB - 0.011, uBandB + 0.011, ax));',
          'float inB = smoothstep(uBandC - 0.011, uBandC + 0.011, ax) * (1.0 - smoothstep(uBandD - 0.011, uBandD + 0.011, ax));',
          'float topF = mix(smoothstep(0.62, 0.84, vCarN.y), smoothstep(0.34, 0.62, vProf.y), uProfUse);',
          'float band = clamp(inA + inB, 0.0, 1.0) * topF * smoothstep(-0.78, -0.32, vCarP.z) * (1.0 - smoothstep(1.28, 1.62, vCarP.z));',
          // 机盖涂装：顶面 + 车头那段 + 中央宽度，边缘都做软化，避免硬边
          'diffuseColor.rgb = mix(diffuseColor.rgb, uStripe, band);',
          // 机盖涂装：整块盖面（含车头那块上表面），边界贴着肩线走
          'if (uHoodOn > 0.5) {',
          '  float hoodZ = smoothstep(uHz0 - 0.04, uHz0 + 0.07, vCarP.z) * (1.0 - smoothstep(uHz1 - 0.10, uHz1 + 0.04, vCarP.z));',
          '  float hoodUp = smoothstep(0.14, 0.50, vCarN.y);',
          '  float hoodX = 1.0 - smoothstep(uHw - 0.09, uHw + 0.04, abs(vCarP.x));',
          '  diffuseColor.rgb = mix(diffuseColor.rgb, uHoodCol, hoodZ * hoodUp * hoodX * 0.985);',
          '}',
          // 机盖区域遮罩（和机盖涂装同一块区域，但不受「机盖涂装」是否开启影响）
          'float hoodGM = smoothstep(uHz0 - 0.04, uHz0 + 0.07, vCarP.z) * (1.0 - smoothstep(uHz1 - 0.10, uHz1 + 0.04, vCarP.z));',
          'hoodGM *= smoothstep(0.14, 0.50, vCarN.y) * (1.0 - smoothstep(uHw - 0.09, uHw + 0.04, abs(vCarP.x)));',
          // 光泽系数：0.5 = 出厂状态，0 = 哑光，1 = 镜面
          'float bodyMul = 1.0 + max(0.0, 0.5 - uBodyGloss) * 2.2 - max(0.0, uBodyGloss - 0.5) * 1.1;',
          'float bodyCC = clamp(0.26 + min(1.0, uBodyGloss * 2.0) * 0.74, 0.0, 1.0);',
          'float bodyCCR = 1.0 + max(0.0, 0.5 - uBodyGloss) * 5.6 - max(0.0, uBodyGloss - 0.5) * 0.8;',
          'float hoodMul = 1.0 + max(0.0, 0.5 - uHoodGloss) * 2.6 - max(0.0, uHoodGloss - 0.5) * 1.5;',
          'float hoodCC = clamp(0.22 + min(1.0, uHoodGloss * 2.0) * 0.78, 0.0, 1.0);',
          'float hoodCCR = 1.0 + max(0.0, 0.5 - uHoodGloss) * 7.0 - max(0.0, uHoodGloss - 0.5) * 1.2;',
          'float roofM = uRoofOn * smoothstep(uRoofY - 0.06, uRoofY + 0.03, vCarP.y);',
          'diffuseColor.rgb = mix(diffuseColor.rgb, uRoofCol, roofM * 0.88);',
          'float gradL = clamp((vCarP.z + 2.45) / 4.9, 0.0, 1.0);',
          'diffuseColor.rgb *= mix(1.0, mix(0.80, 1.07, gradL), uGradOn);',
          // 侧裙喷绘：按车身坐标投影，负 x 侧镜像保证两侧图案都正向
          // 三个贴图位置（两侧 / 机盖 / 尾翼）各自独立的纹理与开关，改一处不影响别处
          'if (uWingOn < 0.5 && uDecalOnS > 0.5) {',
          '  float dA = 0.0;',
          '  vec3 dRGB = vec3(0.0);',
          // 以门板中心为锚点缩放：放大就是图案变大，而不是把图案挤出车门
          '  float dU = 0.5 + (vCarP.z - 0.87 - uDecSO.x) / (1.44 * uDecSS.x);',
          '  float dV = 0.5 + (vCarP.y - 0.623 - uDecSO.y) / (0.406 * uDecSS.y);',
          // 车身右面（x>0）看过去 U 是倒的，只镜像右面，文字才都正向
          '  dU = mix(dU, 1.0 - dU, step(0.0, vCarP.x));',
          // 侧面判定改用坐标：车门凹槽处的法线是斜的，用朝向阈值会把中间挖掉一块
          '  float sideM = smoothstep(uHw * 0.40, uHw * 0.66, abs(vCarP.x));',
          '  sideM *= (1.0 - smoothstep(0.80, 0.96, abs(vCarN.y)));',
          // 边缘软化：硬裁边在镜头缓动时会一格一格跳，看起来像喷绘在抖
          '  float inU = smoothstep(0.0, 0.014, dU) * (1.0 - smoothstep(0.986, 1.0, dU));',
          '  inU *= smoothstep(0.0, 0.022, dV) * (1.0 - smoothstep(0.976, 1.0, dV));',
          '  vec4 dcol = texture2D(uDecalS, vec2(clamp(dU, 0.0, 1.0), clamp(dV, 0.0, 1.0)));',
          '  dA = dcol.a * sideM * inU;',
          '  dRGB = dcol.rgb;',
          // 机盖：宽度铺满机盖，高度按图幅比例，追车视角看字是正的
          '  if (uDecalOnH > 0.5) {',
          '    float hwB = max(0.30, uHw) * 0.70;',
          '    float hw2 = hwB * uDecHS.x;',
          '    float hspan = max(0.001, (2.0 * hwB) / 3.556) * uDecHS.y;',
          '    float zc = uHz0 + (uHz1 - uHz0) * 0.52 + uDecHO.y;',
          '    float hU = (vCarP.x + hw2 - uDecHO.x) / (2.0 * hw2);',
          '    float hV = (vCarP.z - zc) / hspan + 0.5;',
          '    float hoodIn = smoothstep(0.14, 0.50, vCarN.y);',
          '    hoodIn *= smoothstep(uHz0, uHz0 + 0.10, vCarP.z) * (1.0 - smoothstep(uHz1 - 0.14, uHz1, vCarP.z));',
          '    float inH = smoothstep(0.0, 0.012, hU) * (1.0 - smoothstep(0.988, 1.0, hU));',
          '    inH *= smoothstep(0.0, 0.03, hV) * (1.0 - smoothstep(0.97, 1.0, hV));',
          '    vec4 dcol2 = texture2D(uDecalH, vec2(clamp(hU, 0.0, 1.0), clamp(hV, 0.0, 1.0)));',
          '    float a2 = dcol2.a * hoodIn * inH;',
          '    if (a2 > dA) { dA = a2; dRGB = dcol2.rgb; }',
          '  }',
          '  diffuseColor.rgb = mix(diffuseColor.rgb, dRGB, clamp(dA, 0.0, 1.0));',
          '}',
          // 尾翼：按翼面自身的长宽铺满，跟随翼面迎角；只有尾翼材质会走这支
          'if (uWingOn > 0.5 && uDecalOnW > 0.5) {',
          '  float wW = max(0.10, uWingHw);',
          '  float wSX = wW * uDecWS.x;',
          '  float wcZ = (uWingZ0 + uWingZ1) * 0.5 + uDecWO.y;',
          '  float wSZ = max(0.02, (uWingZ1 - uWingZ0) * 0.5) * uDecWS.y;',
          // 尾翼基本只从车尾看：u 反向，站车后看图案和文字才是正的（和两侧/机盖的镜像规则不同）
          '  float wU = 0.5 + (uDecWO.x - vCarP.x) / (2.0 * wSX);',
          '  float wV = (vCarP.z - wcZ) / wSZ * 0.5 + 0.5;',
          '  float wingUp = smoothstep(0.12, 0.46, vCarN.y);',
          '  float inW = smoothstep(0.0, 0.012, wU) * (1.0 - smoothstep(0.988, 1.0, wU));',
          '  inW *= smoothstep(0.0, 0.03, wV) * (1.0 - smoothstep(0.97, 1.0, wV));',
          '  vec4 dcolW = texture2D(uDecalW, vec2(clamp(wU, 0.0, 1.0), clamp(wV, 0.0, 1.0)));',
          '  float aw = dcolW.a * wingUp * inW;',
          '  diffuseColor.rgb = mix(diffuseColor.rgb, dcolW.rgb, clamp(aw, 0.0, 1.0));',
          '}'
        ].join('\n'))
        .replace('#include <normal_fragment_maps>', [
          '#include <normal_fragment_maps>',
          '{',
          '  vec3 ndV = normalize(vViewPosition);',
          '  float ndF = pow(1.0 - clamp(dot(normal, ndV), 0.0, 1.0), 3.0);',
          '  // 珠光：掠射角把底色提亮并略微偏冷，漆面边缘有厚度感（不发黄）',
          '  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.15 + vec3(0.02, 0.026, 0.036), ndF * 0.42);',
          '  // 金属漆颗粒：只在近处扰动底漆法线，清漆层保持镜面；远处淡出避免闪烁',
          '  float ndNear = clamp(1.0 - length(vViewPosition) / 9.0, 0.0, 1.0);',
          '  ndNear *= ndNear;',
          '  vec3 ndP = floor(vCarP * 140.0);',
          '  float ndH = fract(sin(dot(ndP, vec3(12.9898, 78.233, 37.719))) * 43758.5453);',
          '  vec3 ndR = vec3(ndH, fract(ndH * 91.7), fract(ndH * 37.3)) - 0.5;',
          '  normal = normalize(normal + ndR * 0.045 * ndNear);',
          '}'
        ].join('\n'))
        // 车身 / 机盖光泽：直接改片元里的粗糙度与清漆强度，拖滑杆不用重建车模
        .replace('#include <roughnessmap_fragment>', [
          '#include <roughnessmap_fragment>',
          'roughnessFactor *= bodyMul * mix(1.0, hoodMul, hoodGM);'
        ].join('\n'))
        .replace('#include <lights_physical_fragment>', [
          '#include <lights_physical_fragment>',
          '#ifdef USE_CLEARCOAT',
          'material.clearcoat = clamp(material.clearcoat * bodyCC * mix(1.0, hoodCC, hoodGM), 0.0, 1.0);',
          'material.clearcoatRoughness = clamp(material.clearcoatRoughness * mix(bodyCCR, hoodCCR, hoodGM), 0.006, 0.85);',
          '#endif'
        ].join('\n'));
    };
    m.onBeforeCompile = mkSetup(u);
    m.userData.liveryU = u;
    m.userData.liverySetup = mkSetup;
    m.customProgramCacheKey = () => (profUse ? 'ndLiveryProf' : 'ndLiveryBox');
    m.needsUpdate = true;
    return u;
  }

  /* 展示台/幽灵车这类克隆件：材质默认与主车共用 uniform，
     里面的 uCarInv 永远是主车的车壳逆矩阵 —— 克隆车停在别处就会按主车坐标算图案，
     主车一动，展示台上的喷绘就跟着一格一格抖。这里给克隆件配一套自己的 uniform。 */
  function cloneLiveryUniforms(u) {
    const o = {};
    for (const k in u) {
      const v = u[k] ? u[k].value : null;
      if (v && v.isColor) { o[k] = { value: v.clone() }; }
      else if (v && v.isMatrix4) { o[k] = { value: v.clone() }; }
      else { o[k] = { value: v }; }
    }
    return o;
  }

  function cloneLiveryMaterial(om) {
    const keep = om.userData || {};
    const setup = keep.liverySetup, baseU = keep.liveryU;
    if (!setup || !baseU) return om;
    // clone() 会 JSON 拷贝 userData，先把带 THREE 对象的字段摘掉再克隆
    om.userData = {};
    let cm = null;
    try { cm = om.clone(); } finally { om.userData = keep; }
    if (!cm) return om;
    const cu = cloneLiveryUniforms(baseU);
    cm.userData = {};
    cm.onBeforeCompile = setup(cu);
    cm.customProgramCacheKey = om.customProgramCacheKey;
    cm.userData.liveryU = cu;
    cm.userData.liverySetup = setup;
    cm.needsUpdate = true;
    return cm;
  }

  // 在克隆体里找到和源对象对应的那一个节点（按子节点索引路径走）
  function cloneCounterpart(root, target, cloneRoot) {
    if (!root || !target || !cloneRoot) return null;
    const path = [];
    let o = target;
    while (o && o !== root) { if (!o.parent) return null; path.unshift(o.parent.children.indexOf(o)); o = o.parent; }
    if (o !== root) return null;
    let t = cloneRoot;
    for (let i = 0; i < path.length; i++) { t = t.children[path[i]]; if (!t) return null; }
    return t;
  }

  // 方块车身（G 系 / 皮卡）的上亮下暗分层
  function shadeBoxGeo(geo) {
    const pos = geo.attributes.position;
    const p = geo.parameters || {};
    const h = p.height || 1;
    const col = [];
    for (let i = 0; i < pos.count; i++) {
      const t = Math.max(0, Math.min(1, pos.getY(i) / h + 0.5));
      const f = 0.60 + 0.44 * Math.pow(t, 0.7);
      col.push(f, f * 0.975, f * 1.045);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return geo;
  }

