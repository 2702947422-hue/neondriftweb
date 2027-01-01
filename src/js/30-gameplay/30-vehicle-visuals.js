
  /* =========================================================
     9. 车辆视觉
     ========================================================= */
  let __visDt = 1 / 60;
  // 车身姿态用的弹簧：临界阻尼精确解，不过冲、跟帧长无关。起步和停下都带缓冲，
  // 目标值突然跳一下（擦墙、换路段、左右换向）也只会平顺地追过去，不会一抽
  const LEAN = { slope: { x: 0, v: 0 }, roll: { x: 0, v: 0 }, pitch: { x: 0, v: 0 }, heave: { x: 0, v: 0 }, wheel: { x: 0, v: 0 }, idle: { x: 0, v: 0 } };
  function leanTo(s, to, w, dt) {
    if (!Number.isFinite(to)) to = 0;
    const e = Math.exp(-w * dt), d = s.x - to, t = (s.v + w * d) * dt;
    s.x = to + (d + t) * e;
    s.v = (s.v - w * t) * e;
    if (!Number.isFinite(s.x) || !Number.isFinite(s.v)) s.x = s.v = 0;
    return s.x;
  }
  function resetLean() { for (const k in LEAN) LEAN[k].x = LEAN[k].v = 0; carAccelS = 0; }
  // 幅度软上限：越接近上限越难再加，但不会到顶就卡死不动
  const softCap = (v, max) => max * Math.tanh(v / max);

  // 每个物理步末尾记一次车身受的前后力。按世界坐标里的速度变化算：漂移时车头一转，
  // vLong 会跟着变，那不是真的加减速，车身不该点头；擦墙那一下的突变也先削平
  function feelAccel(c, vx0, vz0, dt) {
    const f = forwardOf(c.yaw);
    const a = ((c.vel.x - vx0) * f.x + (c.vel.z - vz0) * f.z) / dt;
    carAccelS += (clamp(a, -70, 70) - carAccelS) * (1 - Math.exp(-8.5 * dt));
    if (!isFinite(carAccelS)) carAccelS = 0;
  }
  function dts2() { return Number.isFinite(__visDt) ? Math.min(0.05, Math.max(__visDt, 1 / 240)) : 1 / 60; }
  function updateCarVisual(dt) {
    const c = carState;
    __visDt = Number.isFinite(dt) ? Math.min(0.05, Math.max(dt, 1 / 240)) : 1 / 60;
    // 渲染插值：物理固定 1/120 步进，而屏幕常见 60/75/120/144Hz，
    // 帧与步不是整数倍关系 → 有些帧走一步、有些帧走两步，
    // 车和影子就会"一顿一顿"（高刷屏尤其明显）。
    // 按累计余量在前后两个物理状态之间插值，位置就变成匀速连续的。
    let rA = 1;
    if (race.state === 'race' || race.state === 'finish' || race.state === 'countdown') {
      rA = clamp(physAcc * 120, 0, 1);
    }
    const rX = c.rx0 == null ? c.pos.x : c.rx0 + (c.pos.x - c.rx0) * rA;
    const rZ = c.rz0 == null ? c.pos.z : c.rz0 + (c.pos.z - c.rz0) * rA;
    const rYaw = c.ry0 == null ? c.yaw : c.ry0 + (c.yaw - c.ry0) * rA;
    // 山路起伏：车身高度同样按插值跟着路面走（以前这里写死 0，山道里车会被埋进路面）
    const rY = c.rh0 == null ? (c.pos.y || 0) : c.rh0 + ((c.pos.y || 0) - c.rh0) * rA;
    carGroup.position.set(
      Number.isFinite(rX) ? rX : c.pos.x,
      Number.isFinite(rY) ? rY : (c.pos.y || 0),
      Number.isFinite(rZ) ? rZ : c.pos.z
    );
    carGroup.rotation.order = 'YXZ';
    carGroup.rotation.y = Number.isFinite(rYaw) ? rYaw : c.yaw;
    // 整车俯仰要按“车头方向”投影路面坡度。发卡弯漂移时车身可能横过来：
    // 若仍直接套赛道纵向坡度，横滑中的车头会被错误抬起/扎下，视觉上像整车悬空。
    const carF = forwardOf(rYaw);
    const roadTX = Number.isFinite(c.roadTX) ? c.roadTX : carF.x;
    const roadTZ = Number.isFinite(c.roadTZ) ? c.roadTZ : carF.z;
    const roadSlope = Number.isFinite(c.roadSlope) ? c.roadSlope : 0;
    const gradeAlongCar = roadSlope * clamp(carF.x * roadTX + carF.z * roadTZ, -1, 1);
    const inAir = c.airH > 0.15;
    const pitchTarget = inAir ? Math.atan(clamp(c.vy / Math.max(14, Math.abs(c.vLong)), -0.3, 0.3)) * 0.75
      : Number.isFinite(gradeAlongCar) ? Math.atan(clamp(gradeAlongCar, -0.42, 0.42)) : 0;
    // 坡度是一段路一个值，直接跟会一格一格地顿
    c.slopeVis = leanTo(LEAN.slope, pitchTarget, inAir ? 7 : 20, dts2());
    // 上限略放宽到 ±0.24rad，覆盖秋名连续陡坡；坡度本身经过折线长基线平滑，不会因单点毛刺掀车。
    const pitchVis = clamp(-c.slopeVis, -0.24, 0.24);
    carGroup.rotation.x = Number.isFinite(pitchVis) ? pitchVis : 0;
    carGroup.rotation.z = 0;

    // 车身姿态：只有车壳（shell）做侧倾/俯仰/压缩，车轮留在水平层
    // 前后受力在物理步里量好（feelAccel），这里不再拿相邻帧的速度差去算：帧长一变就抖
    if (race.state !== 'race' && race.state !== 'finish') carAccelS *= Math.exp(-8.5 * dt);
    const accel = carAccelS, side = c.vLat;
    // 高速时车身不再做任何随机/正弦抖动：只用侧倾 + 俯仰 + 压缩，且幅度压小、跟随更慢，
    // 避免"开快了整台车在抖"的观感
    const roll = softCap(-side * 0.0052, 0.066);
    const pitch = softCap(accel * 0.00058, 0.026);
    // 压缩用平方曲线：左右换向经过正中时车身不会先弹起来再砸下去
    const heave = -0.015 * accel * accel / (accel * accel + 1600) - 0.013 * side * side / (side * side + 90);
    const body = carShell || carGroup;
    // 停车怠速：频率压到 1.5~2.3Hz 的"车身呼吸"，再叠一层 ~3.7Hz 的细纹，
    // 幅度随油门抬一点（给油更明显），怠速时只留一点点"活着"的呼吸感
    const idling = Math.abs(c.vLong) < 1.6 && Math.abs(c.vLat) < 1.6;
    const revK = input.up ? 1.45 : 1.0;
    const idleAmp = leanTo(LEAN.idle, idling ? 0.0028 * revK : 0, 6, dts2());      // 起步、停下时渐入渐出
    // 怠速抖动：原来 11Hz、幅度 0.007rad，车身和车上的喷绘图案看着一直在哆嗦；
    // 压到 ~4Hz、幅度降到三分之一，只留一点"活着"的呼吸感
    const idleT = nowSec();
    const idleRoll = idleAmp * (0.53 * Math.sin(idleT * 9.6) + 0.06 * Math.sin(idleT * 23.1));
    const idlePitch = idleAmp * (0.53 * Math.sin(idleT * 8.2 + 1.1) + 0.06 * Math.sin(idleT * 19.7));
    body.rotation.z = leanTo(LEAN.roll, roll, 10.5, dts2()) + idleRoll;
    body.rotation.x = leanTo(LEAN.pitch, pitch, 9, dts2()) + idlePitch;
    // 行驶中的路面颠簸整体取消：只在车停下时保留一点点怠速微抖
    const idleJit = idleAmp * 0.55 * Math.sin(idleT * 11.4 + 0.6);
    c.heave = leanTo(LEAN.heave, heave, 8, dts2());
    body.position.y = c.heave + idleJit;
    // 接地阴影随速度轻微变淡、拉长，强化高速掠地感
    if (carShadow) {
      const sp = Math.min(1, Math.abs(c.vLong) / 60);
      const airH = c.airH || 0, lift = 1 / (1 + airH * 0.55);   // 腾空时影子留在路面上，越高越淡
      carShadow.position.y = -airH;
      for (const m of carShadow.children) {
        m.material.opacity = (0.5 - sp * 0.14) * lift;
        m.scale.y = (carSpec ? carSpec.wheelR : 0.345) * (2.15 + sp * 0.55);
      }
      if (bellyShadow) {
        bellyShadow.position.y = 0.014 - airH;
        bellyShadow.material.opacity = (0.34 - sp * 0.1) * lift;
        bellyShadow.scale.set(bellyShadowBaseW * (1 + sp * 0.05), bellyShadowBaseL * (1 + sp * 0.09), 1);
      }
    }

    // 前轮朝向：平时跟方向盘，漂移时自动反打，指着车实际滑去的方向
    const wheelYaw = leanTo(LEAN.wheel, clamp(c.steer * 0.42 * (1 - 0.6 * (c.slide || 0))
      + (c.vLong > 4 ? Math.atan2(c.vLat, c.vLong) * 0.75 * (c.slide || 0) : 0), -0.6, 0.6), 22, dts2());
    // 高模 EVO：轮胎是模型自带的独立节点，按车速自转
    if (evoWheels.length) {
      const rr = 0.323;   // 烘焙后胎外径实测 0.323，跟地面同速，不出现"打滑跳一下"
      for (const w of evoWheels) {
        w.rotation.x += (c.vLong * dt) / rr;
        if (w.userData.cal && w.userData.cal.length) {
          for (const cc of w.userData.cal) cc.rotation.x = -w.rotation.x;   // 卡钳不跟着转
        }
        if (w.userData.front) w.rotation.y = wheelYaw;
      }
    }
    // 车轮
    for (const w of wheels) {
      w.spin.rotation.x += (c.vLong * dt) / (w.r || (carSpec ? carSpec.wheelR : 0.345));
      if (w.front) w.pivot.rotation.y = wheelYaw;
    }

    // 刹车灯
    const braking = input.down || input.hand;
    if (brakeMat) {
      if (brakeMat.userData && brakeMat.userData.grad) brakeMat.color.setHex(braking ? 0xffffff : headOn ? 0xf0d2d6 : 0x5a3a40);
      else brakeMat.color.setHex(braking ? 0xffa4b4 : headOn ? 0xff1830 : 0x4a0a14);
    }
    updateLamps(dt, braking);
    if (tailPoolMat) {
      tailPoolMat.opacity = lerp(tailPoolMat.opacity, braking ? 0.50 : headOn ? 0.22 : 0.05, Math.min(1, dt * 11));
    }

    // 尾焰
    const boosting = race.state === 'race' && input.boost && c.boost > 0 && !c.boostLock;
    const firing = c.burstT > 0;
    // 氮气见底（长下坡按住 氮气键 把槽抽空）时不该"啪"一下全灭：
    // 只要还按着 氮气键，就留一簇低功率余焰 / 短尾焰，表示气还在烧、只是不够了
    const starving = race.state === 'race' && input.boost && c.boost <= 0.01 && !firing;
    for (let i = 0; i < boostFlames.length; i++) {
      const fl = boostFlames[i];
      const target = (boosting || firing) ? (firing ? 0.6 : 0.52) : (starving ? 0.15 : 0);
      fl.material.opacity = lerp(fl.material.opacity, target, Math.min(1, dt * (firing ? 22 : 12)));
      const s = firing ? 1.5 + Math.sin(nowSec() * 55 + i) * 0.32
        : (boosting ? 1.12 + Math.sin(nowSec() * 40 + i) * 0.24
          : (starving ? 0.62 + Math.sin(nowSec() * 26 + i) * 0.10 : 0.82));
      fl.scale.set(s * 1.1, s * 1.1, 1);
    }

    // 氮气喷射：起步弹射 / 氮气键 氮气 / 漂移喷射 都从车尾喷出（颜色取菜单选择）
    const lk = c.launchT > 0 ? clamp(c.launchT / Math.max(0.01, c.launchDur), 0, 1) : 0;
    let nitroTarget = 0;
    if (lk > 0) nitroTarget = 0.42 + 0.58 * Math.sqrt(lk);
    else if (firing) nitroTarget = 0.92;
    else if (boosting) nitroTarget = 0.66;
    else if (starving) nitroTarget = 0.16;
    nitroI = lerp(nitroI, nitroTarget, Math.min(1, dt * (nitroTarget > nitroI ? 42 : 20)));
    if (nitroTarget > 0.3 && nitroPrev <= 0.3) { nitroAge = 0; }
    nitroPrev = nitroTarget;
    nitroAge = Math.min(9, nitroAge + dt);
    if (nitroI > 0.04) {
      const tnow = nowSec();
      const np = nitroPreset();
      NITRO_BLUE_COL.setHex(np.tail);
      for (let i = 0; i < nitroJets.length; i++) {
        const j = nitroJets[i];
        const flick = 0.86 + Math.sin(tnow * 74 + i * 2.1) * 0.09 + Math.sin(tnow * 131 + i) * 0.05;
        j.grp.visible = true;
        // 长度随拔射时间收短，同时高频抖动，像真气流
        const len = (1.10 + 2.10 * nitroI) * flick;
        const wide = 0.95 + 0.60 * nitroI;
        j.grp.scale.set(wide, wide, len);
        j.outer.material.opacity = Math.min(1, 1.15 * nitroI * flick);
        j.soft.scale.set(wide * 1.0, wide * 1.0, len * 0.46);
        j.soft.material.opacity = Math.min(1, 0.55 * nitroI * flick);
        j.soft.material.color.setHex(np.main);
        j.outer.material.color.set(np.css);
        j.core.material.opacity = Math.min(1, 1.0 * nitroI);
        j.core.material.color.setHex(np.core);
        j.mouth.material.opacity = Math.min(1, 0.72 * nitroI * flick);
        j.mouth.material.color.setHex(np.core);
        const ms = (0.42 + 0.34 * nitroI) * flick;
        j.mouth.scale.set(ms, ms, 1);
        for (let m = 0; m < j.mists.length; m++) {
          const mist = j.mists[m];
          const w = (0.44 + m * 0.4) * (0.58 + 0.4 * nitroI) * flick;
          mist.scale.set(w, w, 1);
          mist.material.opacity = Math.min(1, (0.46 - m * 0.14) * nitroI * flick);
          mist.material.color.setHex(np.main);
        }
        // 气柱随时间轻微上飘，制造“喷出去又扩散”的层次
        j.grp.rotation.x = Math.sin(tnow * 23 + i * 1.7) * 0.03 * nitroI;
        j.grp.rotation.z = Math.sin(tnow * 31 + i * 2.6) * 0.05 * nitroI;
        // 喷口甩出的高温火星：向后侧散开，读感更“喷”
        if (nitroI > 0.32) {
          const puffs = nitroI > 0.7 ? 4 : 2;
          for (let q = 0; q < puffs; q++) {
            j.grp.getWorldPosition(_nitroV);
            const sp = 9 + Math.random() * 16;
            const fwX = Math.sin(c.yaw), fwZ = Math.cos(c.yaw);
            emitSpark(_nitroV.x, _nitroV.y + (Math.random() - 0.5) * 0.1, _nitroV.z,
              -fwX * sp + (Math.random() - 0.5) * 4.2,
              (Math.random() - 0.35) * 2.4,
              -fwZ * sp + (Math.random() - 0.5) * 4.2,
              0.22 + Math.random() * 0.2, 0.34 + Math.random() * 0.38, 0);
          }
        }
        // 点火冲击环：0.42 秒内向外炸开并淡出
        const rk = clamp(nitroAge / 0.42, 0, 1);
        const rs = (0.38 + rk * 3.1) * (0.82 + 0.4 * nitroI);
        j.ring.scale.set(rs, rs, 1);
        j.ring.material.opacity = (1 - rk) * (1 - rk) * 0.92;
        j.ring.material.color.setHex(np.core);
        // 点火闪光：0.26 秒白炽爆一闪
        const fk = clamp(1 - nitroAge / 0.26, 0, 1);
        j.flare.material.opacity = fk * 0.95;
        const fsz = 1.6 + 2.1 * (1 - fk) + 0.5 * nitroI;
        j.flare.scale.set(fsz, fsz, 1);
        j.flare.material.color.setHex(np.core);
      }
      // 车尾地面被氮气照亮（由尾灯红转向氮气色）
      if (tailPoolMat) {
        tailPoolMat.color.lerpColors(TAIL_RED_COL, NITRO_BLUE_COL, nitroI);
        tailPoolMat.opacity = Math.max(tailPoolMat.opacity, 0.16 * nitroI);
      }
      if (carNitroLight) {
        carNitroLight.color.setHex(nitroI > 0.3 ? np.light : np.mist);
        carNitroLight.intensity = 1.7 * nitroI;
      }
    } else {
      for (const j of nitroJets) {
        j.grp.visible = false;
        j.outer.material.opacity = 0;
        j.core.material.opacity = 0;
        j.mouth.material.opacity = 0;
        for (const mist of j.mists) mist.material.opacity = 0;
        if (j.ring) j.ring.material.opacity = 0;
        if (j.flare) j.flare.material.opacity = 0;
        if (j.soft) j.soft.material.opacity = 0;
      }
      if (carNitroLight) carNitroLight.intensity = Math.max(0, carNitroLight.intensity - dt * 14);
      if (tailPoolMat) tailPoolMat.color.copy(TAIL_RED_COL);
    }

    shake = Math.max(0, shake - dt * 4.3);
  }
