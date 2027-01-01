
  /* =========================================================
     氮气桶：氮气槽攒满 → 自动打包成一桶并清空槽（最多同时 2 桶）
     按 E 释放一桶，给一段比漂移喷更猛、更久的推进
     槽没满时照样可以按住 氮气键 放常规氮气，两种资源玩家自己选
     ========================================================= */
  const NitroCan = {
    MAX: 2,
    cans: [],            // 路面不再刷实体桶；保留空数组，小地图 / 调试接口照旧可读
    ready: true,
    build() {},
    hide() {},
    reset() {},
    count() { return carState.cans | 0; },
    tick(dt, c) {
      if (c.canFlash > 0) c.canFlash = Math.max(0, c.canFlash - dt);
      if (c.canMute > 0) c.canMute = Math.max(0, c.canMute - dt);
    },
    animate() {},
    // 攒满一槽 → 入库一桶；已经有 2 桶就先憋在槽里不动（槽保持满，氮气键 照样能用）
    store(c) {
      if (c.cans >= this.MAX) return false;
      c.cans++;
      c.boost = 0;
      c.canFlash = 1.1;
      // 刚放掉一桶后那一格立即回填：此时只补库存，不再弹提示/音效，免得像"放了个寂寞"
      if (!(c.canMute > 0)) {
        Sfx.whoosh(0.85);
        toast('氮气桶 +' + c.cans + ' · ' + (document.body.classList.contains('mob') ? '上滑释放' : '按 ' + KeyBinds.main('can') + ' 释放'));
      }
      return true;
    },
    // 放一桶：2 秒满推力（漂移喷最长 1.55 秒），再叠一记推背
    use(c) {
      if (c.cans <= 0) return false;
      c.cans--;
      c.canMute = 0.4;         // 这 0.4 秒内满槽回填不弹提示（槽里那一格顶上来是正常结算）
      c.burstReady = 0; c.burstHold = 0; c.burstIdle = 0; c.burstWindow = 0;
      c.burstPower = 1;
      c.burstDur = 2.0;
      c.burstT = 2.0;
      c.vLong += 5.0;
      c.canFlash = 0.7;
      Sfx.whoosh(1.7);
      Sfx.nitro(1.25);
      return true;
    }
  };

  let fxAcc = 0, sparkAcc = 0;
  // 漂移火花：所有车型漂移时轮胎都会与地面摩擦迸出火星
  // （限定车 AVENTADOR / F12 BERLINETTA 稍微更旺一点，保留质感层级）
  const LEGEND_SPARK = { l: 1.16, f12: 1.16 };
  function spawnDriftFX(dt) {
    const c = carState;
    if (c.airH > 0.15) return;
    const gy = c.pos.y || 0;          // 路面高度：山道/高架都在几十米高程，特效必须跟着车走
    fxAcc += dt;
    const f = forwardOf(c.yaw), r = rightOf(c.yaw);
    if (fxAcc > 0.032) {
      fxAcc = 0;
      const tX = carSpec ? carSpec.smokeX : 0.94;
      const tB = carSpec ? carSpec.smokeBack : 1.3;
      const spd0 = Math.hypot(c.vel.x, c.vel.z);
      const sAng = spd0 > 1.2 ? Math.atan2(c.vel.x, c.vel.z) : c.yaw;
      const aIn = 0.62 + 0.33 * Math.min(1, (c.driftTime || 0) / 0.55);
      for (const sx of [-tX, tX]) {
        const x = c.pos.x - f.x * tB + r.x * sx;
        const z = c.pos.z - f.z * tB + r.z * sx;
        emitSmoke(x, gy + 0.35, z, 1);
        laySkid(sx < 0 ? 0 : 1, x, z, sAng, 0.275, aIn);
      }
    }
    spawnDriftSparks(dt, f, r);
  }

  function spawnDriftSparks(dt, f, r) {
    const c = carState;
    const gy = c.pos.y || 0;
    sparkAcc += dt;
    if (sparkAcc < 0.018) return;
    sparkAcc = 0;
    const sp = Math.hypot(c.vel.x, c.vel.z) || 1;
    const bx = -c.vel.x / sp, bz = -c.vel.z / sp;      // 火星相对车身向后甩
    const out = c.vLat >= 0 ? 1 : -1;                  // 侧滑方向：朝外侧甩
    const power = clamp(sp / 42, 0.45, 1.2) * clamp(c.slip / 0.45, 0.55, 1.25)
      * (LEGEND_SPARK[c.model] || 1);
    const tr = carSpec ? carSpec.track : 0.9;
    const aF = carSpec ? carSpec.axleF : 1.3, aR = carSpec ? carSpec.axleR : -1.3;
    // 火星先继承一部分车速，才能贴着车尾形成一条火星带
    const ivx = c.vel.x * 0.6, ivz = c.vel.z * 0.6;
    for (const sx of [-tr, tr]) {
      // 后轮火星更密、前轮更稀
      for (const wheel of [[aR, Math.round(4 + power * 4), 0.56], [aF, Math.round(1 + power * 2), 0.36]]) {
        const az = wheel[0], cnt = wheel[1];
        const x = c.pos.x + f.x * az + r.x * sx;
        const z = c.pos.z + f.z * az + r.z * sx;
        // 接地点的一小团火光（橙红火舌，不是白团）
        emitSpark(x + (Math.random() - 0.5) * 0.16, gy + 0.09, z + (Math.random() - 0.5) * 0.16,
          ivx, 0.7, ivz, wheel[2] * (0.8 + Math.random() * 0.45) * power, 0.09 + Math.random() * 0.06, 1);
        for (let k = 0; k < cnt; k++) {
          const back = (1.2 + Math.random() * 5.0) * power;
          const side = out * (0.4 + Math.random() * 2.5) * power;
          emitSpark(
            x + (Math.random() - 0.5) * 0.22, gy + 0.05 + Math.random() * 0.08, z + (Math.random() - 0.5) * 0.22,
            ivx + bx * back + r.x * side + (Math.random() - 0.5) * 1.8,
            1.0 + Math.random() * 4.0 * power,
            ivz + bz * back + r.z * side + (Math.random() - 0.5) * 1.8,
            0.09 + Math.random() * 0.11,
            0.22 + Math.random() * 0.36
          );
        }
      }
    }
    if (sparkLight) {
      sparkLight.position.set(c.pos.x - f.x * 0.9, gy + 0.38, c.pos.z - f.z * 0.9);
      sparkGlowTarget = 2.4 * power;
    }
  }

  function bump(power) {
    shake = Math.min(1.4, shake + power * 0.9);
  }

  // 磕碰惩罚：真撞上护栏/石雕按撞击法向速度扣氮气（贴墙滑行不扣）
  let wallHitAt = 0;
  function wallPenalty(vn) {
    const c = carState;
    if (race.state !== 'race') return;
    const now = performance.now();
    if (now - wallHitAt < 380) return;
    if (Math.abs(vn) < 6) return;
    wallHitAt = now;
    const pct = clamp((Math.abs(vn) - 6) / 46, 0.10, 0.40);
    const before = c.boost || 0;
    const loss = Math.min(before, 100 * pct);
    c.boost = Math.max(0, before - loss);
    if (c.boost <= 0.001) c.boostLock = true;
    bump(0.35);
    if (loss >= 1) toast('磕碰 · 氮气 -' + Math.round(loss) + '%');
    if (boostWrapEl) {
      boostWrapEl.classList.add('hit');
      clearTimeout(wallPenalty.timer);
      wallPenalty.timer = setTimeout(() => boostWrapEl.classList.remove('hit'), 420);
    }
  }
