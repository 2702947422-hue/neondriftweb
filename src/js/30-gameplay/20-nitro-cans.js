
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
        toast('氮气桶 +' + c.cans + ' · ' + (TouchDrive.on ? '点「氮气」释放' : '按 ' + KeyBinds.main('can') + ' 释放'));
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

  // 四个轮子的接地点，口径与 buildCar 里摆轮子的一致。k：0 后左、1 后右、2 前左、3 前右
  function wheelSpot(k, f, r) {
    const c = carState, sp = carSpec || { track: 0.9, axleF: 1.3, axleR: -1.3 };
    const front = k > 1, side = k % 2 ? 1 : -1, t = front ? sp.trackF : sp.trackR;
    const sx = side * (t != null ? t : sp.track + 0.035), az = front ? sp.axleF : sp.axleR;
    return { x: c.pos.x + f.x * az + r.x * sx, z: c.pos.z + f.z * az + r.z * sx, side };
  }

  // 漂移特效总控，每个物理步跑一次。胎痕、白烟、火星共用同一个“滑得多狠”，一起起、一起收，
  // 松手后跟着车的余滑慢慢淡掉
  let driftFxK = 0, smokeAcc = 0, sparkAcc = 0;
  function driftFX(dt) {
    const c = carState, sp = Math.hypot(c.vel.x, c.vel.z);
    const racing = race.state === 'race', ground = !(c.airH > 0.15);
    const sliding = racing && ground && sp > 9 && (c.drifting || (c.slide > 0.25 && c.slip > 0.14));
    const hard = sliding ? 0.25 + 0.75 * smoothstep((c.slip - 0.10) / 0.45) : 0;
    driftFxK += (hard - driftFxK) * (1 - Math.exp(-dt * (hard > driftFxK ? 14 : 8)));
    if (driftFxK < 0.01) driftFxK = 0;
    const burst = racing && ground && c.burstT > 0 ? clamp(c.burstT / 0.5, 0, 1) : 0;
    const f = forwardOf(c.yaw), r = rightOf(c.yaw);
    const out = clamp(c.vLat / 8, -1, 1);                              // 往哪边滑，哪边的轮子压得更重

    // 胎痕。轮胎横着蹭地时印子更宽：胎宽和接地长度按侧滑角折算
    const beta = Math.atan2(Math.abs(c.vLat), Math.max(1, Math.abs(c.vLong)));
    for (let k = 0; k < 4; k++) {
      const front = k > 1;
      if (!ground) { skidLift(k); continue; }
      const load = 0.86 + 0.14 * out * (k % 2 ? 1 : -1);
      // 前轮在反打、顺着车走，只留淡淡一道
      let want = front ? 0.34 * smoothstep((driftFxK - 0.45) / 0.5) * load : 0.96 * Math.sqrt(driftFxK) * load;
      if (!hard) want = 0;
      if (!front) want = Math.max(want, 0.50 * burst);
      if (want <= 0 && !skidLines[k].on) continue;
      const w = carSpec ? (front && carSpec.tireWF) || carSpec.tireW || 0.28 : 0.28;
      const p = wheelSpot(k, f, r);
      laySkid(k, p.x, p.z, want, 0.5 * (front ? w * 0.85 : w * 0.95 * Math.cos(beta) + 0.24 * Math.sin(beta)), dt);
    }

    // 白烟：滑得越狠越快，冒得越密越浓。先被车带着走一小段，再往外侧散开
    const puff = Math.max(driftFxK, burst * 0.45);
    if (puff > 0.05 && ground) {
      smokeAcc += dt * (20 + 130 * puff * clamp(sp / 40, 0.35, 1.2));
      while (smokeAcc >= 1) {
        smokeAcc -= 1;
        const k = Math.random() < 0.5 + 0.22 * out ? 1 : 0, p = wheelSpot(k, f, r), back = Math.random() * 0.35;
        emitSmoke(p.x - f.x * back, (c.pos.y || 0) + 0.16, p.z - f.z * back, 0.45 + 0.6 * puff,
          c.vel.x * 0.66 + r.x * out * 1.6, c.vel.z * 0.66 + r.z * out * 1.6);
      }
    } else smokeAcc = 0;

    if (sliding) spawnDriftSparks(dt, f, r, out);
    else sparkGlowTarget = 0;
  }

  // 漂移火花：所有车型漂移时轮胎都会与地面摩擦迸出火星
  // （限定车 AVENTADOR / F12 BERLINETTA 稍微更旺一点，保留质感层级）
  const LEGEND_SPARK = { l: 1.16, f12: 1.16 };
  function spawnDriftSparks(dt, f, r, out) {
    const c = carState, gy = c.pos.y || 0;
    const sp = Math.hypot(c.vel.x, c.vel.z) || 1;
    const bx = -c.vel.x / sp, bz = -c.vel.z / sp;      // 火星相对车身向后甩
    const power = clamp(sp / 42, 0.45, 1.2) * (0.35 + 0.85 * driftFxK) * (LEGEND_SPARK[c.model] || 1);
    sparkGlowTarget = 2.2 * power * driftFxK;
    if (sparkLight) sparkLight.position.set(c.pos.x - f.x * 0.9, gy + 0.38, c.pos.z - f.z * 0.9);
    sparkAcc += dt;
    if (sparkAcc < 0.018) return;
    sparkAcc = 0;
    // 火星先继承一部分车速，才能贴着车尾形成一条火星带
    const ivx = c.vel.x * 0.6, ivz = c.vel.z * 0.6;
    for (let k = 0; k < 4; k++) {
      // 后轮火星密、前轮稀；受力大的外侧轮更旺
      const front = k > 1, p = wheelSpot(k, f, r), load = 1 + 0.45 * out * p.side;
      const n = (front ? 0.9 : 3.6) * power * load, cnt = Math.floor(n + Math.random());
      if (!cnt) continue;
      // 接地点的一小团火光（橙红火舌，不是白团）
      emitSpark(p.x + (Math.random() - 0.5) * 0.16, gy + 0.09, p.z + (Math.random() - 0.5) * 0.16,
        ivx, 0.7, ivz, (front ? 0.30 : 0.52) * (0.8 + Math.random() * 0.45) * power * load, 0.09 + Math.random() * 0.06, 1);
      for (let q = 0; q < cnt; q++) {
        const back = (1.2 + Math.random() * 5.0) * power;
        const side = out * (0.4 + Math.random() * 2.5) * power;
        emitSpark(
          p.x + (Math.random() - 0.5) * 0.22, gy + 0.05 + Math.random() * 0.08, p.z + (Math.random() - 0.5) * 0.22,
          ivx + bx * back + r.x * side + (Math.random() - 0.5) * 1.8,
          0.8 + Math.random() * 3.6 * power,
          ivz + bz * back + r.z * side + (Math.random() - 0.5) * 1.8,
          0.06 + Math.random() * 0.07,
          0.22 + Math.random() * 0.36
        );
      }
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
