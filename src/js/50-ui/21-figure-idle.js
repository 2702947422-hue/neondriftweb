  // ---- 待机动作：挥手 / 托腮思考 / 鼓掌 / 叉腰 / 手插口袋 ----
  const IDLE_SEQ = [
    { act: '', dur: 1700 },
    { act: 'wave', dur: 2400 },
    { act: '', dur: 1300 },
    { act: 'think', dur: 2500 },
    { act: '', dur: 1200 },
    { act: 'clap', dur: 2200 },
    { act: '', dur: 1300 },
    { act: 'hips', dur: 3300 },
    { act: '', dur: 1200 },
    { act: 'pocket', dur: 3400 },
    { act: '', dur: 1200 },
    { act: 'petals', dur: 4800 },
    { act: '', dur: 1200 }
  ];
  const IDLE_TOTAL = IDLE_SEQ.reduce((a, s) => a + s.dur, 0);
  const idleEase = (x) => x * x * (3 - 2 * x);

  const _petalV = new THREE.Vector3();

  // 女生马尾：始终带一点惯性侧摆
  function swayTail(ud, t, sway) {
    const T = ud && ud.tail;
    if (!T) return;
    T.g.rotation.z = T.z0 + Math.sin(t * 1.5) * 0.075 + sway * 0.05;
    T.g.rotation.x = T.x0 + Math.sin(t * 1.05 + 0.6) * 0.045;
    if (T.g2) T.g2.rotation.z = T.z2 + Math.sin(t * 1.5 - 0.85) * 0.14;
  }

  function hidePetals(ud) {
    if (!ud || !ud.petals) return;
    for (let i = 0; i < ud.petals.length; i++) ud.petals[i].m.visible = false;
    if (ud.handPetals) ud.handPetals.forEach((m) => { m.visible = false; m.scale.setScalar(1); });
  }

  // 抛花瓣：从当前手的位置出发，飞向空中再飘落
  function animatePetals(fig, ud, local, t) {
    if (!ud || !ud.petals) return;
    const vis = idleEase(Math.min(1, Math.min(local, 1 - local) * 4));
    let hx = 0.3, hy = 1.9, hz = 0.2;
    try {
      fig.updateMatrixWorld(true);
      ud.handR.getWorldPosition(_petalV);
      fig.worldToLocal(_petalV);
      hx = _petalV.x; hy = _petalV.y; hz = _petalV.z;
    } catch (e) {}
    for (let i = 0; i < ud.petals.length; i++) {
      const p = ud.petals[i];
      if (vis <= 0.002) { p.m.visible = false; continue; }
      p.m.visible = true;
      const u = (local * 1.8 + p.ph) % 1;
      const lift = 1.05 * u - 1.9 * u * u;
      p.m.position.set(
        hx + p.dx * u + Math.sin(t * 2.3 + p.sp) * 0.05,
        hy + 0.05 + lift * (0.75 + p.amp * 0.45),
        hz + p.dz * u + Math.cos(t * 1.9 + p.sp) * 0.05
      );
      p.m.rotation.set(t * p.rx + p.sp, t * p.ry, p.rz + Math.sin(t * 3.1 + p.sp) * 0.6);
      p.m.scale.setScalar(vis * (0.9 + p.amp * 0.35));
    }
    if (ud.handPetals) ud.handPetals.forEach((m) => { m.visible = vis > 0.01; m.scale.setScalar(1 - 0.5 * vis); });
  }

  // GLB 少女没有骨骼，待机动作只能整身演：呼吸 → 侧身看车（转身）→ 回正 → 走动两步 → 甩马尾
  let girlAnimT0 = 0, girlAnimLast = -1;
  // 校园少女是「分体模型」：头/上身/背包/腿/两鞋/两臂是 8 个独立节点（几何已相对各自关节切好），
  // 所以待机不是一个整体平移，而是按关节各自动作：转头、摆臂、呼吸起伏、重心换边、走动时摆腿。
  // 白发男：5 个关节组（头/上身/腿/两臂），动作比少女更收敛——呼吸、缓慢环顾、偶尔侧头看车、手臂微摆
  function boyParts(rig) {
    if (rig.userData && rig.userData.boyParts) return rig.userData.boyParts;
    const o = {};
    ['b_head', 'b_torso', 'b_legs', 'b_armL', 'b_armR'].forEach((nm) => {
      const f = rig.getObjectByName(nm); if (f) o[nm] = f;
    });
    if (rig.userData) rig.userData.boyParts = o;
    return o;
  }
  // 白发男：只留呼吸，其余待机（环顾、点头、摆臂、换重心）全部取消
  function boyIdle(rig, t) {
    const P = boyParts(rig);
    const breath = Math.sin(t * 1.25);
    if (P.b_head) P.b_head.rotation.set(0, 0, 0);
    if (P.b_torso) { P.b_torso.scale.set(1, 1 + 0.006 * breath, 1); P.b_torso.rotation.set(0, 0, 0); }
    if (P.b_armL) P.b_armL.rotation.set(0, 0, 0);
    if (P.b_armR) P.b_armR.rotation.set(0, 0, 0);
    if (P.b_legs) { P.b_legs.rotation.set(0, 0, 0); P.b_legs.position.y = 0.92; }
  }
  function girlParts(rig) {
    if (rig.userData && rig.userData.girlParts) return rig.userData.girlParts;
    const o = {};
    ['g_head', 'g_body', 'g_bag', 'g_legs', 'g_armL', 'g_armR', 'g_shoeL', 'g_shoeR'].forEach((nm) => {
      const f = rig.getObjectByName(nm); if (f) o[nm] = f;
    });
    if (rig.userData) rig.userData.girlParts = o;
    return o;
  }
  // 校园少女：只留呼吸。站位、朝向回到最初，转身 / 走动 / 甩马尾 / 摆臂全部取消
  function girlIdle(rig, t) {
    const BASE = 0.32;
    const breath = Math.sin(t * 1.45);
    rig.rotation.set(0, BASE, 0);
    rig.position.set(rig.userData.baseX || 0, 0, rig.userData.baseZ || 0.6);
    rig.scale.setScalar(1 + breath * 0.0026);
    if (rig.userData && rig.userData.girl) {
      const gp = girlParts(rig);
      if (gp.g_head) gp.g_head.rotation.set(0, 0, 0);
      if (gp.g_body) { gp.g_body.scale.set(1, 1 + 0.0065 * breath, 1); gp.g_body.rotation.set(0, 0, 0); }
      if (gp.g_armL) gp.g_armL.rotation.set(0, 0, 0);
      if (gp.g_armR) gp.g_armR.rotation.set(0, 0, 0);
      if (gp.g_legs) gp.g_legs.rotation.set(0, 0, 0);
      if (gp.g_bag) gp.g_bag.rotation.set(0, 0, 0);
    }
  }

  /* ===================== 人物待机动作（骨骼程序化驱动） =====================
     模型是 20 根骨骼的蒙皮：hips→spine→chest→neck→head，chest 挂两条手臂
     （shoulder→arm→forearm→hand），hips 挂两条腿（leg→shin→foot）。
     这里不再播那条烘焙剪辑（它会平移 hips，把整个人带着上下浮、脚还离地），
     而是每帧从「站立基准姿态」重新叠一层姿势：
       · 呼吸、重心轻摆、手臂自然轻晃 —— 脚一动不动，绝不会上下抖；
       · 手势按时间轴排队，每个手势自己带进场/退场缓动，动作之间不打架；
       · 抬手之前肩膀先动、头先看着手，这是"肢体协调"的关键（预备动作 → 主动作 → 收势）。 */
  const FIG_BONE_NAMES = ['hips', 'spine', 'chest', 'neck', 'head',
    'shoulderL', 'armL', 'forearmL', 'handL', 'shoulderR', 'armR', 'forearmR', 'handR',
    'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'];

  function figRig(root) {
    if (!root) return null;
    if (root.userData.rig) return root.userData.rig;
    const src = root.userData.skinRoot || root;
    const bones = {}, rest = {};
    let n = 0;
    for (const nm of FIG_BONE_NAMES) {
      const b = src.getObjectByName(nm);
      if (b) { bones[nm] = b; rest[nm] = b.quaternion.clone(); n++; }
    }
    if (n < 10) return null;
    const rig = { bones, rest, eul: {}, tmpQ: new THREE.Quaternion(), tmpE: new THREE.Euler() };
    for (const nm in bones) rig.eul[nm] = [0, 0, 0];
    root.userData.rig = rig;
    return rig;
  }

  const figSmooth = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1e-6)));
    return t * t * (3 - 2 * t);
  };
  // 进场 a..b 淡入、c..d 淡出，中间保持满权重
  const figWin = (u, a, b, c, d) => figSmooth(a, b, u) * (1 - figSmooth(c, d, u));

  /* 动作表：name 手势名，dur 时长(ms)，fn(u, t, add) 往姿势上叠加
     u = 该动作内部的 0..1 进度，t = 全局秒数，add(骨骼, x, y, z) 累加欧拉增量 */
  const FIG_ACTS = [
    { name: 'idle', dur: 3000 },
    { name: 'lookCar', dur: 5400 },
    { name: 'idle', dur: 1500 },
    { name: 'smile', dur: 3800 },
    { name: 'idle', dur: 1400 },
    { name: 'wave', dur: 3800 },
    { name: 'idle', dur: 1500 },
    { name: 'funny', dur: 4200 },
    { name: 'idle', dur: 1600 },
    { name: 'yawn', dur: 5200 },
    { name: 'idle', dur: 1600 },
    { name: 'hips', dur: 4200 },
    { name: 'idle', dur: 1800 }
  ];
  const FIG_TOTAL = FIG_ACTS.reduce((a, x) => a + x.dur, 0);

  const FIG_ACT_FN = {
    // 看自己的车：先转头，再带上上身，最后整个人略微侧过去；收的时候反过来
    lookCar(u, t, add) {
      const w = figWin(u, 0.02, 0.26, 0.76, 0.98);
      add('head', -0.04 * w, 0.46 * w, -0.04 * w);
      add('neck', -0.01 * w, 0.14 * w, 0);
      add('chest', 0, 0.17 * w, 0.02 * w);
      add('spine', 0, 0.07 * w, 0);
      add('armL', 0.04 * w, 0, 0.03 * w);
      add('armR', -0.02 * w, 0, -0.02 * w);
      add('head', 0.02 * Math.sin(t * 1.3) * w, 0, 0);      // 看着车时轻轻点一下头
    },
    // 微笑：下巴微抬、头稍歪，肩膀放松地上下一次（没有面部形变，用姿态表达"笑"）
    smile(u, t, add) {
      const w = figWin(u, 0.02, 0.22, 0.78, 0.98);
      const nod = Math.sin(t * 1.7) * 0.03 * w;
      add('head', -0.11 * w + nod, 0.07 * w, 0.05 * Math.sin(t * 1.05) * w);
      add('neck', -0.05 * w, 0.02 * w, 0);
      add('chest', -0.02 * w, 0, 0);
      add('shoulderL', 0, 0, 0.07 * w);
      add('shoulderR', 0, 0, -0.07 * w);
      add('armL', 0.03 * w, 0, 0.02 * w);
      add('armR', 0.03 * w, 0, -0.02 * w);
    },
    // 挥手：肩先抬 → 右臂抬到斜上方 → 小臂来回摆；头跟着看手，另一只手自然下垂
    wave(u, t, add) {
      const w = figWin(u, 0.02, 0.16, 0.84, 0.98);
      const lift = figSmooth(0.04, 0.22, u) * (1 - figSmooth(0.78, 0.96, u));
      const sw = Math.sin(t * 7.2);
      add('shoulderR', 0, 0, -0.10 * lift);
      add('armR', -0.14 * lift, 0.04 * lift, -0.44 * lift);
      add('forearmR', -0.20 * lift, 0, 0.56 * lift + sw * 0.16 * lift);
      add('handR', 0, 0, -sw * 0.22 * lift);
      add('head', 0.02 * w, -0.14 * lift, -0.06 * lift);
      add('chest', 0, -0.05 * lift, 0.02 * lift);
      add('armL', 0.05 * w, 0, 0.03 * w);
    },
    // 搞怪：歪头 + 耸肩 + 双手举到胸前比划，头左右晃（做鬼脸的姿态版）
    funny(u, t, add) {
      const w = figWin(u, 0.02, 0.18, 0.82, 0.98);
      const wob = Math.sin(t * 2.1) * w;
      add('head', -0.04 * w, 0.30 * wob, 0.28 * w + 0.10 * wob);
      add('neck', 0, 0.10 * wob, 0.08 * w);
      add('chest', -0.03 * w, 0.05 * wob, 0.06 * w);
      add('shoulderL', 0, 0, 0.11 * w);
      add('shoulderR', 0, 0, -0.11 * w);
      add('armL', -0.20 * w, 0, 0.22 * w);
      add('forearmL', -0.30 * w, 0, 0.12 * w);
      add('handL', -0.12 * w + Math.sin(t * 4.1) * 0.12 * w, 0, 0);
      add('armR', -0.20 * w, 0, -0.22 * w);
      add('forearmR', -0.30 * w, 0, -0.12 * w);
      add('handR', -0.12 * w - Math.sin(t * 4.1) * 0.12 * w, 0, 0);
    },
    // 打哈欠：仰头张嘴（下巴抬起）+ 右手抬到嘴边 → 收手后顺势伸个懒腰（双手上举、挺胸）
    yawn(u, t, add) {
      const w = figWin(u, 0.04, 0.20, 0.62, 0.80);
      const stretch = figWin(u, 0.60, 0.76, 0.90, 1.0);
      add('head', -0.34 * w - 0.10 * stretch, 0.05 * w, 0.02 * w);
      add('neck', -0.12 * w - 0.04 * stretch, 0, 0);
      add('chest', -0.06 * w - 0.05 * stretch, 0, 0);
      // 右手遮嘴：肩抬、大臂前抬并略内收，小臂折回来
      add('shoulderR', 0, 0, -0.08 * w);
      add('armR', -0.32 * w, 0, -0.14 * w);
      add('forearmR', -0.34 * w, 0, 0.16 * w);
      add('handR', -0.10 * w, 0, 0);
      // 伸懒腰：两臂往外打开、挺胸（幅度压在能保持布片不拉花的范围内）
      add('armL', 0, 0, 0.34 * stretch);
      add('forearmL', 0, 0, 0.08 * stretch);
      add('armR', 0, 0, -0.26 * stretch);
      add('shoulderL', 0, 0, 0.07 * stretch);
      add('shoulderR', 0, 0, -0.07 * stretch);
    },
    // 叉腰：两臂外撇、小臂折回扣在腰侧，抬下巴看着车
    hips(u, t, add) {
      const w = figWin(u, 0.02, 0.20, 0.80, 0.98);
      add('shoulderL', 0, 0, 0.10 * w);
      add('shoulderR', 0, 0, -0.10 * w);
      // 小臂折回的角度是布片拉花最狠的一处（0.96 会让裙摆/袖子被扯成扇形），压到 0.34
      add('armL', -0.08 * w, 0, 0.22 * w);
      add('forearmL', -0.16 * w, 0, 0.34 * w);
      add('armR', -0.08 * w, 0, -0.22 * w);
      add('forearmR', -0.16 * w, 0, -0.34 * w);
      add('head', -0.05 * w, 0.16 * w + Math.sin(t * 0.9) * 0.05 * w, 0.04 * w);
      add('chest', 0, 0.06 * w, 0);
    }
  };

  function figIdle(root, t) {
    const rig = figRig(root);
    if (!rig) {
      if (root.userData.animCtl) { try { root.userData.animCtl(t); } catch (e) {} return; }
      // 没有可识别的骨骼（外部导入模型）：只留整体呼吸，站姿保持模型自身姿态
      const br0 = Math.sin(t * 1.35);
      const by0 = (typeof root.userData.baseY === 'number') ? root.userData.baseY : (root.userData.baseY = root.position.y || 0);
      root.position.y = by0 + 0.0016 * (0.5 + 0.5 * br0);
      return;
    }
    const add = (nm, x, y, z) => {
      const e = rig.eul[nm];
      if (!e) return;
      e[0] += x || 0; e[1] += y || 0; e[2] += z || 0;
    };
    for (const nm in rig.eul) { const e = rig.eul[nm]; e[0] = e[1] = e[2] = 0; }

    // ---- 站姿：一根骨骼都不动，人物永远停在模型的原始装配姿态 ----
    // 骨架一根都不转，袖子/袖口/手掌就不会从原位被甩出去（"手移位 + 肩部割裂"的根因）。
    // 呼吸只做整体微起伏：不改任何关节，局部拼接永远不变，模型永远是完整的。
    const br = Math.sin(t * 1.35);
    const by = (typeof root.userData.baseY === 'number') ? root.userData.baseY : (root.userData.baseY = root.position.y || 0);
    root.position.y = by + 0.0016 * (0.5 + 0.5 * br);

    // ---- 手势时间轴：整条取消（看车 / 微笑 / 挥手 / 搞笑 / 打哈欠 / 叉腰 全停） ----
    const cur = { name: 'idle' }, u = 0;

    // ---- 落到骨骼：每根骨骼 = 基准姿态 × 增量欧拉 ----
    for (const nm in rig.bones) {
      const e = rig.eul[nm];
      const b = rig.bones[nm];
      if (!e || !b) continue;
      if (e[0] === 0 && e[1] === 0 && e[2] === 0) { b.quaternion.copy(rig.rest[nm]); continue; }
      rig.tmpE.set(e[0], e[1], e[2], 'YXZ');
      rig.tmpQ.setFromEuler(rig.tmpE);
      b.quaternion.copy(rig.rest[nm]).multiply(rig.tmpQ);
    }
    if (typeof window !== 'undefined' && window.__figHold) {      // 调试用：强制叠加指定骨骼
      for (const k in window.__figHold) add(k, ...window.__figHold[k]);
      for (const nm in rig.bones) {
        const e = rig.eul[nm], b = rig.bones[nm];
        if (e[0] === 0 && e[1] === 0 && e[2] === 0) { b.quaternion.copy(rig.rest[nm]); continue; }
        rig.tmpE.set(e[0], e[1], e[2], 'YXZ');
        rig.tmpQ.setFromEuler(rig.tmpE);
        b.quaternion.copy(rig.rest[nm]).multiply(rig.tmpQ);
      }
    }
    root.userData.actName = cur.name;
    root.userData.actU = u;
  }

  function poseIdle(fig, ms) {
    if (!fig || !fig.userData || !fig.userData.arms) return;
    const A = fig.userData.arms, head = fig.userData.head, ud = fig.userData;
    const R = A.r, L = A.l;
    // 每帧先复位到站姿
    R.pivot.rotation.set(0, 0, R.base);
    R.elbow.rotation.set(0, 0, 0);
    L.pivot.rotation.set(0, 0, L.base);
    L.elbow.rotation.set(0, 0, 0);
    if (head) head.rotation.set(0, 0, 0);

    const t = ms / 1000;
    // 兜底人形：同样只留呼吸，其余待机动作（挥手/思考/鼓掌/叉腰/摆马尾）全部取消
    const breath0 = Math.sin(t * 1.45);
    R.pivot.rotation.z += breath0 * 0.012;
    L.pivot.rotation.z -= breath0 * 0.012;
    R.pivot.rotation.x -= 0.03 + breath0 * 0.010;
    L.pivot.rotation.x -= 0.03 + breath0 * 0.010;
    R.elbow.rotation.x -= 0.19;
    L.elbow.rotation.x -= 0.19;
    if (head) head.rotation.set(breath0 * 0.010, 0, 0);
    return;
    // 站着的时候也不是一动不动：呼吸、重心轻摆、头自然微转
    const breath = Math.sin(t * 1.45);
    const sway = Math.sin(t * 0.58);
    const drift = Math.sin(t * 0.37);
    R.pivot.rotation.z += breath * 0.014;
    L.pivot.rotation.z -= breath * 0.014;
    R.pivot.rotation.x -= 0.03 + breath * 0.012;
    L.pivot.rotation.x -= 0.03 + breath * 0.012;
    R.pivot.rotation.z += 0.015;
    L.pivot.rotation.z -= 0.015;
    R.elbow.rotation.x -= 0.19 + breath * 0.024;
    L.elbow.rotation.x -= 0.19 + breath * 0.024;
    if (head) {
      head.rotation.y = sway * 0.05 + drift * 0.02;
      head.rotation.z = sway * 0.022;
      head.rotation.x = breath * 0.014;
    }

    let rest = ((ms % IDLE_TOTAL) + IDLE_TOTAL) % IDLE_TOTAL;
    let cur = IDLE_SEQ[0], local = 0;
    for (let i = 0; i < IDLE_SEQ.length; i++) {
      if (rest < IDLE_SEQ[i].dur) { cur = IDLE_SEQ[i]; local = rest / IDLE_SEQ[i].dur; break; }
      rest -= IDLE_SEQ[i].dur;
    }
    if (!cur.act) {
      // 没有动作：马尾照常轻摆，花瓣收回手心
      swayTail(ud, t, sway);
      hidePetals(ud);
      return;
    }
    // 进场/退场各占两成，中间保持住，用平滑曲线，动作不会"啪"地切入切出
    const s = idleEase(Math.min(1, Math.min(local, 1 - local) * 5));

    if (cur.act === 'wave') {
      // 大臂抬到斜上方，小臂折起来朝上，手掌左右晃 = 打招呼
      R.pivot.rotation.z = R.base + 1.02 * s + Math.sin(t * 2.1) * 0.05 * s;
      R.pivot.rotation.x = -0.30 * s;
      R.elbow.rotation.z = 1.62 * s + Math.sin(t * 9.5) * 0.18 * s;
      R.elbow.rotation.x = -0.16 * s + Math.sin(t * 9.5) * 0.32 * s;
      L.pivot.rotation.z = L.base - 0.06 * s;
      if (head) {
        head.rotation.z = -0.06 * s;
        head.rotation.y = -0.10 * s + Math.sin(t * 1.05) * 0.04 * s;
      }
    } else if (cur.act === 'think') {
      // 手托下巴，头微微歪着，慢慢点头 = 思考
      R.pivot.rotation.x = -0.72 * s;
      R.pivot.rotation.z = R.base + 0.02 * s;
      R.elbow.rotation.x = -2.38 * s;
      R.elbow.rotation.z = -0.42 * s;
      if (head) {
        head.rotation.z = 0.09 * s;
        head.rotation.x = 0.10 * s + Math.sin(t * 1.7) * 0.03 * s;
        head.rotation.y = -0.05 * s;
      }
      L.pivot.rotation.z = L.base - 0.10 * s;
    } else if (cur.act === 'clap') {
      // 两臂抬到胸前，手掌对着拍 = 鼓掌
      const beat = Math.sin(t * 11.5) * 0.5 + 0.5;
      R.pivot.rotation.x = -1.00 * s;
      R.pivot.rotation.z = R.base - 0.42 * s - 0.09 * beat * s;
      R.elbow.rotation.x = -0.66 * s;
      L.pivot.rotation.x = -1.00 * s;
      L.pivot.rotation.z = L.base + 0.42 * s + 0.09 * beat * s;
      L.elbow.rotation.x = -0.66 * s;
      if (head) {
        head.rotation.x = -0.06 * s + Math.sin(t * 11.5) * 0.022 * s;
        head.rotation.y = Math.sin(t * 1.6) * 0.03 * s;
      }
    } else if (cur.act === 'hips') {
      // 叉腰：两臂外撇、小臂折回扣在腰侧，肩膀沉下来，头轻轻左右看
      R.pivot.rotation.z = R.base + 0.60 * s;
      R.pivot.rotation.x = 0.10 * s;
      R.elbow.rotation.z = -1.42 * s;
      R.elbow.rotation.x = -0.32 * s;
      L.pivot.rotation.z = L.base - 0.60 * s;
      L.pivot.rotation.x = 0.10 * s;
      L.elbow.rotation.z = 1.42 * s;
      L.elbow.rotation.x = -0.32 * s;
      if (head) {
        head.rotation.y = Math.sin(t * 0.85) * 0.13 * s;
        head.rotation.z = 0.05 * s;
        head.rotation.x = -0.03 * s + Math.sin(t * 1.2) * 0.02 * s;
      }
    } else if (cur.act === 'petals' && ud.hasPetals) {
      // 抛花瓣：右臂先蓄力再高高扬起，花瓣从手心飞向空中
      const up = idleEase(Math.min(1, Math.max(0, (local - 0.12) / 0.24)));
      const dn = idleEase(Math.min(1, Math.max(0, (local - 0.86) / 0.14)));
      const arm = up * (1 - dn);
      R.pivot.rotation.z = R.base + 2.30 * arm;
      R.pivot.rotation.x = -0.20 * arm;
      R.elbow.rotation.z = 0.28 * arm;
      R.elbow.rotation.x = -0.16 * arm;
      // 左臂在胸前托着
      L.pivot.rotation.x = -0.60 * arm;
      L.pivot.rotation.z = L.base - 0.18 * arm;
      L.elbow.rotation.x = -1.02 * arm;
      if (head) {
        head.rotation.x = -0.24 * arm;
        head.rotation.y = Math.sin(t * 1.3) * 0.06 * arm;
      }
    } else if (cur.act === 'petals') {
      // 女生没有花瓣：改成双手在身侧轻轻摆一摆，头微微歪
      R.pivot.rotation.z = R.base + 0.16 * s;
      L.pivot.rotation.z = L.base - 0.16 * s;
      R.elbow.rotation.x = -0.34 * s;
      L.elbow.rotation.x = -0.34 * s;
      if (head) {
        head.rotation.z = 0.06 * s;
        head.rotation.y = Math.sin(t * 0.9) * 0.08 * s;
      }
    } else if (cur.act === 'pocket' && ud.hasPocket) {
      // 手插口袋：两臂垂在身侧、稍微外撇让开身体，小臂往前扣，手陷进裤兜里
      R.pivot.rotation.z = R.base + 0.13 * s;
      R.pivot.rotation.x = 0.04 * s;
      R.elbow.rotation.x = -0.60 * s;
      R.elbow.rotation.z = -0.42 * s;
      L.pivot.rotation.z = L.base - 0.13 * s;
      L.pivot.rotation.x = 0.04 * s;
      L.elbow.rotation.x = -0.60 * s;
      L.elbow.rotation.z = 0.42 * s;
      if (head) {
        head.rotation.x = 0.05 * s;
        head.rotation.y = Math.sin(t * 0.7) * 0.10 * s;
        head.rotation.z = 0.02 * s;
      }
    } else if (cur.act === 'pocket') {
      // 裙装没有口袋：手臂自然垂在裙侧、手微微向前搭着，松弛的站姿
      R.pivot.rotation.x = -0.055 * s;
      R.pivot.rotation.z = R.base - 0.085 * s;
      R.elbow.rotation.x = -0.26 * s;
      R.elbow.rotation.z = -0.10 * s;
      L.pivot.rotation.x = -0.055 * s;
      L.pivot.rotation.z = L.base + 0.085 * s;
      L.elbow.rotation.x = -0.26 * s;
      L.elbow.rotation.z = 0.10 * s;
      if (head) {
        head.rotation.x = 0.04 * s;
        head.rotation.y = Math.sin(t * 0.65) * 0.09 * s;
        head.rotation.z = -0.02 * s;
      }
    }

    swayTail(ud, t, sway);
    if (cur.act === 'petals') animatePetals(fig, ud, local, t);
    else hidePetals(ud);

    // 做动作的时候也保留一层呼吸与轻微晃动，姿态不会像定格的木头人
    R.pivot.rotation.z += breath * 0.008;
    L.pivot.rotation.z -= breath * 0.008;
    R.elbow.rotation.x += breath * 0.014;
    L.elbow.rotation.x += breath * 0.014;
    if (head) head.rotation.y += drift * 0.012;
  }

