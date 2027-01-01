
  /* =========================================================
     尾气：排气管口的烟 + 收油 / 升挡时的回火
     整套只有一个点精灵对象（一次绘制），玩家和附近对手共用。
     ========================================================= */
  // 排气管口的位置（车身局部坐标：x 横向、y 高度、z 前后，负为车尾），在各车模型上量出来的。
  // x 不为 0 的自动左右各一个；side = 从车侧排出；没写的车（特斯拉是电车）没有尾气。新车上架时在这里加一行
  const EXHAUSTS = {
    g: { at: [[0.96, 0.33, -0.76]], side: true },
    f488: { at: [[0.33, 0.325, -1.95]] },
    lsv: { at: [[0.18, 0.72, -2.08]] },
    hr: { at: [[0.095, 0.70, -2.15], [0, 0.54, -2.15]] },
    f1: { at: [[0, 0.66, -2.2]] },
    p1: { at: [[0, 0.63, -2.1]] },
    p911: { at: [[0.08, 0.27, -2.31]] },
    sf90: { at: [[0.195, 0.60, -2.1]] },
    m8gte: { at: [[0.98, 0.17, -0.72]], side: true },
    mustang: { at: [[0.69, 0.20, -2.31], [0.566, 0.20, -2.31]] },
    r8: { at: [[0.665, 0.345, -2.1]] },
    rb22: { at: [[0, 0.60, -1.85]] }
  };
  const exhaustPipes = {};
  function pipesOf(model) {
    if (exhaustPipes[model]) return exhaustPipes[model];
    const e = EXHAUSTS[model], out = [];
    for (const [x, y, z] of e ? e.at : []) {
      for (const s of x ? [-1, 1] : [1]) {
        // dx/dy/dz：喷出方向
        out.push({ x: x * s, y, z, dx: e.side ? s * 0.9 : s * (x ? 0.06 : 0), dy: 0.08, dz: e.side ? -0.42 : -1 });
      }
    }
    return (exhaustPipes[model] = out);
  }

  const EX_MAX = 320, EX_RIVAL_R = 60;
  let exhaustFX = null;
  const exhaustSelf = { acc: 0 };
  const backfires = [];            // 还没响的那几下：{ t 剩余秒数, power }
  let backfireGlow = 0, exhaustEmitted = 0;

  // 一团边缘不规则的烟：几十个小软团叠成
  function puffTexture() {
    const S = 128, c = document.createElement('canvas');
    c.width = c.height = S;
    const x = c.getContext('2d');
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * S * 0.25, r = S * (0.10 + Math.random() * 0.13);
      const px = S / 2 + Math.cos(a) * d, py = S / 2 + Math.sin(a) * d;
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, 'rgba(255,255,255,0.20)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, S, S);
    }
    return new THREE.CanvasTexture(c);
  }

  function buildExhaust() {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(EX_MAX * 3), look = new Float32Array(EX_MAX * 4);   // look = 不透明度、直径（米）、火焰热度、转角
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aLook', new THREE.BufferAttribute(look, 4).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,   // 同 flameMaterial
      uniforms: {
        uMap: { value: puffTexture() }, uColor: { value: new THREE.Color() }, uScale: { value: 500 },
        uLamp: { value: new THREE.Vector4() }                       // 自己车尾灯的位置与亮度：近处的烟被映红
      },
      vertexShader: `
        attribute vec4 aLook;
        uniform float uScale; uniform vec4 uLamp;
        varying vec4 vLook; varying float vRed;
        void main(){
          vLook = aLook;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vLook.x *= smoothstep(0.5, 2.4, -mv.z);                   // 贴到镜头上的淡掉，不糊屏
          vec3 d = position - uLamp.xyz;
          vRed = uLamp.w / (1.0 + dot(d, d) * 2.2);
          gl_PointSize = aLook.y * uScale / max(0.05, -mv.z);
          mv.z += min(aLook.y * 0.5, -mv.z * 0.5);                  // 深度往镜头挪半径那么多，烟团下沿不会被路面切出一条直线
          vec4 p = projectionMatrix * mv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_Position.z = p.z / p.w * gl_Position.w;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap; uniform vec3 uColor;
        varying vec4 vLook; varying float vRed;
        void main(){
          vec2 uv = gl_PointCoord - 0.5;
          float s = sin(vLook.w), c = cos(vLook.w);
          float a = texture2D(uMap, mat2(c, s, -s, c) * uv + 0.5).a * smoothstep(0.5, 0.36, length(uv));
          if (vLook.z > 0.0) {
            // 回火：中心白黄、外圈橙、末尾发红
            a *= vLook.x;
            vec3 f = mix(vec3(1.0, 0.24, 0.04), vec3(1.0, 0.66, 0.20), clamp(vLook.z * a * 1.6, 0.0, 1.0));
            f = mix(f, vec3(1.0, 0.95, 0.78), smoothstep(0.55, 1.0, a * vLook.z));
            gl_FragColor = vec4(f * a * 1.25, a * 0.72);
          } else {
            a *= vLook.x;
            if (a < 0.004) discard;
            gl_FragColor = vec4((uColor + vec3(0.62, 0.05, 0.08) * vRed) * a, a);
          }
        }
      `
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.visible = false;
    points.renderOrder = 3;
    scene.add(points);
    const f = (n) => new Float32Array(EX_MAX * n);
    exhaustFX = { points, mat, pos, look, geo, idx: 0, vel: f(3), age: f(1), life: f(1), size: f(1), grow: f(1), alpha: f(1), heat: f(1), spin: f(1), alive: 0, dt: 0 };
  }

  function exhaustPuff(x, y, z, vx, vy, vz, o) {
    const e = exhaustFX, i = e.idx;
    e.idx = (i + 1) % EX_MAX;
    const s = (o.age || 0) - e.dt;                                  // age：两帧之间就该冒出来的，补上已经飞过的那一小段；本帧末尾还会统一推进 dt，先扣掉
    e.pos[i * 3] = x + vx * s; e.pos[i * 3 + 1] = y + vy * s; e.pos[i * 3 + 2] = z + vz * s;
    e.vel[i * 3] = vx; e.vel[i * 3 + 1] = vy; e.vel[i * 3 + 2] = vz;
    e.age[i] = s; e.life[i] = o.life; e.size[i] = o.size; e.grow[i] = o.grow; e.alpha[i] = o.alpha; e.heat[i] = o.heat || 0;
    e.look[i * 4 + 3] = Math.random() * 6.283; e.spin[i] = (Math.random() - 0.5) * 2.4;
    exhaustEmitted++;
  }

  // 一辆车这一帧的运动：直接看画面里的位置差，自己的车和对手的车一视同仁
  function trackMotion(m, g, dt) {
    const p = g.position, dx = p.x - m.x, dy = p.y - m.y, dz = p.z - m.z;
    const ok = dt > 0 && m.x != null && dx * dx + dy * dy + dz * dz < 64;   // 复位、刚出现会跳一大步，不算速度
    m.vx = ok ? dx / dt : 0; m.vy = ok ? dy / dt : 0; m.vz = ok ? dz / dt : 0;
    m.x = p.x; m.y = p.y; m.z = p.z;
    g.updateMatrix();
  }

  const _exP = new THREE.Vector3(), _exD = new THREE.Vector3();
  function pipeAt(g, pp) {
    _exP.set(pp.x, pp.y, pp.z).applyMatrix4(g.matrix);
    _exD.set(pp.dx, pp.dy, pp.dz).transformDirection(g.matrix);
  }

  // rate = 停着时整车每秒几团，load = 0 怠速 ~ 1 全油门。开起来越快冒得越密、每团越淡，才连成一条烟带而不是一颗颗圆点
  function breathe(m, g, model, dt, rate, load, dense) {
    const pipes = pipesOf(model);
    if (!pipes.length || rate <= 0) { m.acc = 0; return; }
    const v = Math.hypot(m.vx, m.vz), fast = Math.min(1, v / 45), still = rate;
    rate *= 1 + Math.min(2.6, v * 0.09);
    m.acc = Math.min(m.acc + rate * dt, 12);
    const keep = 0.84;                                              // 刚出管口时还带着车的大半速度，随后被空气拖住
    while (m.acc >= 1) {
      m.acc -= 1;
      const s = Math.min(dt, m.acc / rate);
      m.next = ((m.next || 0) + 1) % pipes.length;
      pipeAt(g, pipes[m.next]);
      const push = 0.7 + load * 2.6 + Math.random() * 0.6, r = () => (Math.random() - 0.5) * (0.25 + load * 0.5);
      const vx = m.vx * keep + _exD.x * push + r(), vy = m.vy * keep + _exD.y * push + 0.15 + r() * 0.5, vz = m.vz * keep + _exD.z * push + r();
      exhaustPuff(_exP.x - m.vx * s, _exP.y - m.vy * s, _exP.z - m.vz * s, vx, vy, vz, {
        age: s, life: (1.25 + Math.random() * 0.65) * (1 - 0.55 * fast),
        size: 0.13 + Math.random() * 0.05 + 0.08 * fast, grow: 0.80 + load * 0.35 + Math.random() * 0.3,
        alpha: dense * (still > 20 ? 0.36 : 0.50) * (1 - 0.35 * Math.min(1, v / 12)) * (1 - 0.45 * fast)
      });
    }
  }

  // 排气管放炮：delays 是每一下离现在多少秒，和声音（Sfx.crackle）用同一份
  function backfire(power, delays) {
    if (!pipesOf(carState.model).length) return;
    for (const t of delays) if (backfires.length < 16) backfires.push({ t, power });
  }
  function popFlame(power) {
    const m = exhaustSelf, k = clamp(0.55 + power * 0.55, 0.5, 1.1);
    for (const pp of pipesOf(carState.model)) {
      if (Math.random() < 0.18) continue;                           // 不是每根管每次都喷
      pipeAt(carGroup, pp);
      const { x, y, z } = _exP, d = _exD;
      for (let i = 0; i < 5; i++) {
        const sp = (1.5 + i * 1.7) * k, j = () => (Math.random() - 0.5) * 0.7;
        exhaustPuff(x, y, z, m.vx + d.x * sp + j(), m.vy + d.y * sp + j(), m.vz + d.z * sp + j(),
          { life: 0.08 + Math.random() * 0.07, size: (0.30 - i * 0.03) * k, grow: 0.26 * k, alpha: 1, heat: 1 - i * 0.12 });
      }
      for (let i = 0; i < 2; i++) {
        const sp = 4 + Math.random() * 6, j = () => (Math.random() - 0.5) * 2.6;
        emitSpark(x, y, z, m.vx * 0.85 + d.x * sp + j(), m.vy + 0.4 + Math.random() * 1.4, m.vz * 0.85 + d.z * sp + j(),
          0.06 + Math.random() * 0.06, 0.18 + Math.random() * 0.22, 0);
      }
      exhaustPuff(x, y, z, m.vx * 0.7 + d.x * 2, m.vy * 0.7 + 0.3, m.vz * 0.7 + d.z * 2,
        { life: 0.55, size: 0.2, grow: 0.7, alpha: 0.3 });
    }
    backfireGlow = Math.max(backfireGlow, k);
  }

  function clearExhaust() {
    backfires.length = 0; backfireGlow = 0; exhaustSelf.x = null; exhaustSelf.acc = 0;
    if (!exhaustFX || !exhaustFX.alive) return;
    exhaustFX.life.fill(0); exhaustFX.look.fill(0); exhaustFX.alive = 0; exhaustFX.points.visible = false;
  }

  // 在自己的车和对手的车都摆好之后、渲染之前调用
  function updateExhaust(dt) {
    if (!exhaustFX) { if (!scene) return; buildExhaust(); }
    const on = race.state === 'race' || race.state === 'countdown' || race.state === 'finish';
    if (race.state === 'pause') return;                             // 暂停：烟停在原地
    if (!on || menuScreenOn()) { clearExhaust(); return; }
    const e = exhaustFX, c = carState, icy = THEME.id === 'ice';
    e.dt = dt;

    // 自己的车
    trackMotion(exhaustSelf, carGroup, dt);
    const v = Math.hypot(exhaustSelf.vx, exhaustSelf.vz), gas = race.state !== 'finish' && !!input.up;
    const load = gas ? 1 - 0.55 * Math.min(1, v / 55) : 0;
    let rate = gas ? 32 : v < 3 ? 16 : 10;
    if (nitroI > 0.3) rate *= 0.3;                                  // 氮气火舌已经占满管口
    breathe(exhaustSelf, carGroup, c.model, dt, rate, load, icy ? 1.35 : 1);

    // 附近的对手：稀一点就够
    if (rivalGroup && rivalGroup.visible) {
      for (const pid in ghosts) {
        const o = ghosts[pid];
        if (!o.car || !o.g.visible || o.g.position.distanceToSquared(camera.position) > EX_RIVAL_R * EX_RIVAL_R) { o.ex = null; continue; }
        const m = o.ex || (o.ex = { acc: 0 });
        trackMotion(m, o.g, dt);
        breathe(m, o.g, o.key.split('#')[0], dt, 9, 0.4, icy ? 1.2 : 0.9);
      }
    }

    // 回火
    for (let i = backfires.length - 1; i >= 0; i--) {
      const b = backfires[i];
      b.t -= dt;
      if (b.t <= 0) { backfires.splice(i, 1); popFlame(b.power); }
    }
    backfireGlow *= Math.exp(-dt * 16);
    if (carNitroLight && nitroI <= 0.04 && backfireGlow > 0.02 && !(EXHAUSTS[c.model] || {}).side) {      // 这盏灯在车尾，侧排的车照不到
      carNitroLight.color.setHex(0xff8a30);
      carNitroLight.intensity = 3.2 * backfireGlow;
    }

    // 推进
    const drag = Math.exp(-dt * 3.2);
    let alive = 0;
    for (let i = 0; i < EX_MAX; i++) {
      if (e.age[i] >= e.life[i]) { e.look[i * 4] = 0; e.look[i * 4 + 1] = 0; continue; }
      e.age[i] += dt;
      const t = Math.min(1, e.age[i] / e.life[i]), q = i * 3, hot = e.heat[i] > 0;
      e.pos[q] += e.vel[q] * dt; e.pos[q + 1] += e.vel[q + 1] * dt; e.pos[q + 2] += e.vel[q + 2] * dt;
      if (!hot) {
        e.vel[q] *= drag; e.vel[q + 2] *= drag;
        e.vel[q + 1] = e.vel[q + 1] * drag + 0.42 * (1 - drag);     // 热气慢慢往上飘
      }
      e.look[i * 4] = e.alpha[i] * (hot ? 1 - t * t : Math.min(1, t * 8) * Math.pow(1 - t, 1.5));
      e.look[i * 4 + 1] = e.size[i] + e.grow[i] * (hot ? t : Math.sqrt(t));
      e.look[i * 4 + 2] = e.heat[i] * (1 - t * 0.6);
      e.look[i * 4 + 3] += e.spin[i] * dt;
      alive++;
    }
    e.alive = alive;
    e.points.visible = alive > 0;
    if (!alive) return;
    e.geo.attributes.position.needsUpdate = true;
    e.geo.attributes.aLook.needsUpdate = true;

    const u = e.mat.uniforms;
    u.uColor.value.setHex(0x8f95aa, THREE.LinearSRGBColorSpace).lerp(_exCol.setHex(icy ? 0x98a3b4 : 0xc6cad2, THREE.LinearSRGBColorSpace), skyDay());
    u.uScale.value = camera.projectionMatrix.elements[5] * renderer.domElement.height / 2;
    _exP.set(0, 0.65, -2.2).applyMatrix4(carGroup.matrix);
    u.uLamp.value.set(_exP.x, _exP.y, _exP.z, lampTail);
  }
  const _exCol = new THREE.Color();
