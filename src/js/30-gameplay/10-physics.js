
  /* =========================================================
     8. 物理
     ========================================================= */
  const PHYS = {
    engine: 33, maxSpeed: 80, boostMax: 96, boostAccel: 20,
    burstMax: 116, burstAccel: 78,
    launchAccel: 78, launchPush: 10,
    brake: 56, reverse: 15,
    maxYawRate: 1.95, grip: 7.8, handGrip: 2.7, drag: 0.0044
  };
  // 漂移手感（离线用真实 stepCar 调过：按住 1.2 秒出弯保留约八成车速，侧滑角停在 35° 上下）
  const DRIFT = {
    in: 13, out: 6.0,          // 抓地「松开 / 咬回」的快慢（每秒）。松手后留一小段余滑，车头不会被一把拽正
    soft: 0.50, max: 0.92,     // 侧滑角（弧度）到 soft 开始收，到 max 继续往里打也不再加大，不会转成打横
    yaw: 1.62, counter: 1.75,  // 往弯里打 / 反打的转向倍率：反打更灵，角度才收得住
    keep: 0.86,                // 侧滑磨掉的横向速度，有多少还给前进方向
    drag: 0.12,                // 漂移本身的减速
    kickTime: 0.09, kickWin: 0.32   // 起手甩尾分多久给完；按下漂移键后多久内打方向都算数
  };

  function forwardOf(yaw) { return { x: Math.sin(yaw), z: Math.cos(yaw) }; }
  function rightOf(yaw) { return { x: Math.cos(yaw), z: -Math.sin(yaw) }; }

  // 发卡弯经常是上下行紧贴的回环：只按平面距离选点，可能被旁边另一段不同高程的路吸走。
  // 这里投影到相邻线段，并把“与当前车身高度的连续性”作为很轻的惩罚；正常同一段路高差极小，
  // 只有空间重叠、高程差很大的另一条盘山支路才会被排除。
  function projectRoad(pos, hint, yPrev) {
    const R = 46;
    let best = null;
    for (let k = -R; k <= R; k++) {
      const i = (hint + k + N_SAMPLES * 2) % N_SAMPLES;
      const a = samples[i];
      const b = samples[(i + 1) % N_SAMPLES];
      const ex = b.p.x - a.p.x, ez = b.p.z - a.p.z;
      const l2 = ex * ex + ez * ez || 1;
      const len = Math.sqrt(l2);
      let t = ((pos.x - a.p.x) * ex + (pos.z - a.p.z) * ez) / l2;
      t = t < 0 ? 0 : (t > 1 ? 1 : t);
      const px = a.p.x + ex * t, pz = a.p.z + ez * t;
      const ya = a.p.y || 0, yb = b.p.y || 0;
      const y = ya + (yb - ya) * t;
      const dx = pos.x - px, dz = pos.z - pz;
      const d2 = dx * dx + dz * dz;
      const baseY = yPrev == null ? ya : yPrev;
      const dy = y - baseY;
      const score = d2 + 0.35 * dy * dy;
      if (!best || score < best.score) {
        best = {
          i, t, x: px, z: pz, y, len, score, d2,
          tx: ex / len, tz: ez / len,
          lx: -ez / len, lz: ex / len
        };
      }
    }
    return best;
  }

  function stepCar(dt) {
    const c = carState;
    // 记下这一步"之前"的位置/朝向：渲染时按剩余步长在两帧物理状态之间插值，
    // 车体运动才是连续的，不会一帧走两步、一帧走一步地顿
    c.rx0 = c.pos.x; c.rz0 = c.pos.z; c.ry0 = c.yaw; c.rh0 = c.pos.y || 0;
    const racing = race.state === 'race';
    // 每辆车的性能差异：加速 / 极速 / 抓地 / 车身稳定
    const perf = (carSpec && carSpec.perf) || { acc: 1, top: 1, grip: 1, stab: 1 };
    const topMax = PHYS.maxSpeed * perf.top;

    // 方向键：D / → 向右转（屏幕右），A / ← 向左转
    const steerK = perf.steer || 1;          // 打舵快慢（大 G 这类高重心车调快，不然入弯总慢半拍）
    // 键盘是 -1/0/1；手机轮盘给模拟量 steerAxis（左推为正），推多少转多少
    // 轮盘推量先做一层时间平滑：拇指快速抖动不会立刻打进转向，约 0.1 秒跟到八成
    if (typeof input.steerAxisT === 'number') {
      const tgt = input.steerAxisT, cur = input.steerAxis || 0;
      // 打舵方向（含反向打舵）跟得紧，回正稍缓：入弯不拖，松手不甩
      const sameDir = tgt * cur > 0;
      const wantMore = sameDir && Math.abs(tgt) > Math.abs(cur);
      const rate = ((wantMore || !sameDir) ? 24 : 15) * steerK;
      input.steerAxis += (tgt - cur) * Math.min(1, dt * rate);
      if (Math.abs(input.steerAxis - tgt) < 0.004) input.steerAxis = tgt;
    }
    const axIn = input.steerAxis || 0;
    const steerIn = axIn ? -axIn : ((input.right ? -1 : 0) + (input.left ? 1 : 0));
    c.steer += (steerIn - c.steer) * Math.min(1, dt * (7.4 + 6.8 * Math.abs(steerIn)) * steerK);

    const hb = input.hand && racing;
    const speed = Math.hypot(c.vel.x, c.vel.z);

    // --- 转向 ---
    const spdFactor = clamp(Math.abs(c.vLong) / 11, 0, 1) * (1 - 0.48 * clamp(Math.abs(c.vLong) / topMax, 0, 1));
    let yawRate = c.steer * PHYS.maxYawRate * perf.yaw * spdFactor;
    // slide：0 = 四轮咬地，1 = 完全滑开。漂移键只决定它往哪边走，抓地和转向都跟着它渐变
    const slide = c.slide = (c.slide || 0) + ((hb ? 1 : 0) - (c.slide || 0)) * Math.min(1, dt * (hb ? DRIFT.in : DRIFT.out));
    if (slide > 0.01) {
      const ang = Math.atan2(c.vLat, Math.max(4, c.vLong));
      const into = -Math.sign(ang) * c.steer > 0 || Math.abs(ang) < 0.05;
      const over = smoothstep((Math.abs(ang) - DRIFT.soft) / (DRIFT.max - DRIFT.soft));
      yawRate *= lerp(1, into ? DRIFT.yaw * (1 - over) : DRIFT.counter, slide);
    }
    if (!racing) yawRate *= 0.2;
    if (c.airH > 0.15) yawRate *= 0.7;       // 腾空时方向盘没那么管用
    if (c.vLong < -0.5) yawRate *= -1;
    c.yaw += yawRate * dt;

    // --- 速度分解 ---
    const f = forwardOf(c.yaw), r = rightOf(c.yaw);
    let vLong = c.vel.x * f.x + c.vel.z * f.z;
    let vLat = c.vel.x * r.x + c.vel.z * r.z;

    const boosting = racing && input.boost && c.boost > 0 && !c.boostLock;

    // --- 漂移喷射：漂移结束后按 W 触发一段强推进 ---
    if (racing && c.burstReady > 0) {
      c.burstHold = input.up ? (c.burstHold || 0) + dt : 0;
      c.burstIdle = (c.burstIdle || 0) + dt;
      // 手动：必须是"重新按一次"前进（按下那一帧），按着不放不会自己喷
      // —— 漂移时轮盘一直推着前进也没用，得松开再推一次，这样喷不喷完全由玩家决定
      const manual = input.up && !c.prevUp;
      const auto = BurstCfg.auto && c.burstIdle > 0.10 && (speed > 12 || input.up);
      if (manual || auto) startBurst();
      c.burstWindow -= dt;
      if (c.burstWindow <= 0) { c.burstReady = 0; c.burstHold = 0; c.burstIdle = 0; }
    }
    // --- 起步弹射：发车后双击前进键，向前急速窜出 ---
    if (c.launchCd > 0) c.launchCd -= dt;
    if (c.airBurstCd > 0) c.airBurstCd -= dt;
    if (c.landWin > 0) c.landWin -= dt;
    if (racing && input.up && !c.prevUp) {
      const tapNow = performance.now() / 1000;
      const sinceGo = performance.now() - (race.totalStart || 0);
      if (sinceGo < 5200 && Math.abs(c.vLong) < 28 && c.launchCd <= 0 && tapNow - c.upTapAt < 0.36) {
        startLaunch();
        c.upTapAt = -9;
      } else if (airBurstReady(c) && tapNow - c.upTapAt < 0.36) {     // 落地瞬间双击，直接喷一发
        startBurst();
        c.airBurstCd = 1.1;
        c.upTapAt = -9;
      } else {
        c.upTapAt = tapNow;
      }
    }
    c.prevUp = input.up;
    const launching = racing && c.launchT > 0;
    if (launching) c.launchT = Math.max(0, c.launchT - dt);
    const bursting = racing && c.burstT > 0;
    if (bursting) c.burstT = Math.max(0, c.burstT - dt);

    let accel = 0;
    if (racing && input.up) {
      accel += (PHYS.engine * perf.acc) * (1 - clamp(vLong / topMax, 0, 1)) + 4 * perf.acc;
      if (boosting) accel += PHYS.boostAccel * perf.acc;
    } else if (racing && input.down) {
      accel -= vLong > 0.3 ? PHYS.brake : PHYS.reverse;
    }
    if (launching) accel += PHYS.launchAccel * (0.35 + 0.65 * (c.launchT / Math.max(0.01, c.launchDur)));
    if (THEME.air) {                          // 有高差的新图：空中轮胎不吃力，下坡推、上坡拖
      if (c.airH > 0.15) accel *= 0.35;
      else if (racing && Math.abs(vLong) > 2) accel -= 12 * (c.roadSlope || 0) * (f.x * (c.roadTX || 0) + f.z * (c.roadTZ || 0));
    }
    if (bursting) accel += PHYS.burstAccel * (0.5 + 0.5 * (c.burstT / Math.max(0.01, c.burstDur)));   // 喷气不靠轮胎，腾空时也是全推力
    vLong += accel * dt;
    vLong -= vLong * Math.abs(vLong) * PHYS.drag * dt;
    if (!input.up && !input.down && !bursting && !launching) vLong -= vLong * 0.55 * dt;
    if (slide > 0.01) vLong -= vLong * DRIFT.drag * slide * dt;
    const vMax = (bursting || launching) ? PHYS.burstMax * perf.top : (boosting ? PHYS.boostMax * perf.top : topMax);
    if (vLong > vMax) vLong -= Math.min(vLong - vMax, (vLong - vMax) * 2.6 * dt + 3.4 * dt);
    vLong = Math.max(vLong, -15);

    // --- 侧向抓地 ---
    const gripBase = PHYS.grip * Math.pow(PHYS.handGrip / PHYS.grip, slide);
    // 车身稳定 = 更高的抓地（限定车最沉得住）
    const gripK = perf.grip * (0.94 + 0.06 * perf.stab);
    // 高速时抓地略微下降，漂移更顺滑
    const grip = gripBase * gripK * (1 - 0.22 * clamp(Math.abs(vLong) / topMax, 0, 1));
    const latIn = vLat;
    vLat *= Math.exp(-(c.airH > 0.15 ? grip * 0.5 : grip) * dt);
    // 轮胎把车「拨」向车头方向：漂移时磨掉的横向速度大部分变成往前的速度，而不是白白丢掉
    if (slide > 0.01 && vLong > 4) vLong = Math.sqrt(vLong * vLong + (latIn * latIn - vLat * vLat) * DRIFT.keep * slide);

    // --- 甩尾冲量：起手给车尾一点横向初速，分几步给完，车尾是「荡」出去而不是跳一下 ---
    // 每按一次漂移键只给一次。先按漂移再打方向、或者两个键同时按，都在这个窗口里等方向出来
    if (hb && !c.hbPrev) c.kickWin = DRIFT.kickWin;
    c.hbPrev = hb;
    if (!hb) c.kickWin = 0;
    else if (c.kickWin > 0) {
      c.kickWin -= dt;
      if (Math.abs(c.steer) > 0.20 && vLong > 12) {
        c.kickWin = 0;
        c.kickLeft = -Math.sign(c.steer) * 5.0 * clamp(vLong / 34, 0.5, 1.2);
      }
    }
    if (c.kickLeft) {
      const k = c.kickLeft * Math.min(1, dt / DRIFT.kickTime);
      vLat += k;
      c.kickLeft = Math.abs(c.kickLeft) < 0.05 ? 0 : c.kickLeft - k;
    }

    c.vLong = vLong;
    c.vLat = vLat;
    c.slip = Math.atan2(Math.abs(vLat), Math.max(1.2, Math.abs(vLong)));
    // 只有漂移 / 手刹侧滑才允许给车身震动，正常行驶一律不抖
    const shakyDrive = c.drifting || hb || slide > 0.3;

    c.vel.x = f.x * vLong + r.x * vLat;
    c.vel.z = f.z * vLong + r.z * vLat;
    c.pos.x += c.vel.x * dt;
    c.pos.z += c.vel.z * dt;

    // --- 赛道边界：红白减速带不减速，只有外侧软墙拦车 ---
    const yPrev = c.pos.y || 0;
    const roadHit = projectRoad(c.pos, c.idx, yPrev);
    const idx = roadHit.i;
    c.idx = idx;
    const s = samples[idx];
    // 山路起伏：直接使用当前投影段内的插值高度，发卡弯顶点也不会在相邻两段间来回跳。
    const sNx = samples[(idx + 1) % N_SAMPLES];
    const yTargetRaw = roadHit.y;
    // 秋名山这种大起伏山道，单个采样段高差可超过半米；旧逻辑把插值高度再夹在
    // “最近采样点 ±25cm”，陡坡中段反而把车压离路面。放宽绝对带，只限制单个
    // 120Hz 物理步的高度跳变（正常下坡每步 <15cm），切镜/回环异常时也不会瞬跳。
    const yBase = s.p.y || 0;
    let yTarget = Math.max(yBase - 1.2, Math.min(yBase + 1.2, yTargetRaw));
    const yStep = 0.45;
    if (THEME.air) stepAir(c, dt, yPrev, yTargetRaw, roadHit);
    else { c.pos.y = yPrev + Math.max(-yStep, Math.min(yStep, yTarget - yPrev)); c.airH = 0; }
    // 坡度沿 ±4 个采样的实际折线累计，不能用首尾直线距离：发卡弯处首尾可能在弯心两侧
    // 空间上很近，旧算法会把连续坡道误判成平路，车身俯仰突然回正，看起来像悬空/跳一下。
    {
      let pathLen = 0, pathDy = 0;
      for (let k = -4; k < 4; k++) {
        const a = samples[(idx + k + N_SAMPLES) % N_SAMPLES];
        const b = samples[(idx + k + 1 + N_SAMPLES) % N_SAMPLES];
        pathLen += Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z);
        pathDy += (b.p.y || 0) - (a.p.y || 0);
      }
      c.roadSlope = pathLen > 0.5 ? pathDy / pathLen : 0;
      if (THEME.air) c.roadSlope = ((sNx.p.y || 0) - yBase) / roadHit.len;   // 飞跃坡的坡顶是断开的，不能跨过去取平均
      c.roadTX = roadHit.tx;
      c.roadTZ = roadHit.tz;
    }
    if (!isFinite(c.roadSlope)) c.roadSlope = 0;
    const lat = (c.pos.x - roadHit.x) * roadHit.lx + (c.pos.z - roadHit.z) * roadHit.lz;
    const latAbs = Math.hypot(c.pos.x - roadHit.x, c.pos.z - roadHit.z);
    const hwHere = HALF_W;
    const curbIn = hwHere;                                   // 沥青边缘
    let wallOut = hwHere + 1.6; // 外侧软墙（贴着红白条外沿）
    if (THEME.id === 'akina') wallOut = Math.min(wallOut, AKINA.wall(idx, f.x * roadHit.lx + f.z * roadHit.lz));
    if (latAbs > curbIn && (c.airH < 0.5 || latAbs > wallOut)) {
      const sign = Math.sign(lat) || 1;
      // 减速带不再减速：压上红白条保留全部速度，只有外侧软墙才拦车，
      // 抓地力 / 甩尾冲量都按沥青算（实测压条与路面同油门同时速，条带只留震动反馈）。
      c.rumbleT = (c.rumbleT || 0) + dt;
      if (shakyDrive && Math.abs(c.vLong) > 8 && c.rumbleT > 0.075) {
        c.rumbleT = 0;
        bump(0.03 + Math.min(0.04, Math.abs(c.vLong) / 1800));
      }
      if (latAbs > wallOut) {
        // 沿“路中心 → 车”的方向推回来，不动前后位置；按采样点或单段法线放，车会被往回拽，贴墙一顿一顿
        const pull = wallOut / latAbs;
        c.pos.x = roadHit.x + (c.pos.x - roadHit.x) * pull;
        c.pos.z = roadHit.z + (c.pos.z - roadHit.z) * pull;
        const nx = roadHit.lx * sign, nz = roadHit.lz * sign;
        const tx = roadHit.tx, tz = roadHit.tz;
        const vn = c.vel.x * nx + c.vel.z * nz;
        // 玩家是否正主动往路中打方向：转向趋势（车头右向量 × 舵量）在内法线上的分量
        const away = clamp(-(Math.cos(c.yaw) * nx - Math.sin(c.yaw) * nz) * c.steer, 0, 1);
        if (vn > 0) {
          const vt = c.vel.x * tx + c.vel.z * tz;
          if (vn > 6) {
            // 重撞护栏：去掉向外分量，保留切向速度（至少留撞击速度的一半），车身顺势贴向切线
            const fd = f.x * tx + f.z * tz;
            const dirSign = Math.abs(vt) > 1.2 ? Math.sign(vt) : (fd >= 0 ? 1 : -1);
            const spdNow = Math.hypot(c.vel.x, c.vel.z);
            const keep = Math.min(Math.max(Math.abs(vt), spdNow * 0.62), 64) * Math.exp(-0.9 * dt);
            c.vel.x = tx * dirSign * keep;
            c.vel.z = tz * dirSign * keep;
            const wantYaw = Math.atan2(tx * dirSign, tz * dirSign);
            let dyaw = wantYaw - c.yaw;
            dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
            if (spdNow > 3 && away < 0.25) {
              // 对齐只按 dt 给、且速率不超过玩家打舵；玩家自己往路中打方向时完全不抢，
              // 否则贴墙持续接触时自动对齐会盖过转向，表现为黏在护栏上拐不出来。
              c.yaw += dyaw * Math.min(1, dt * 4.5);
            }
            bump(clamp(vn / 46, 0.06, 0.3) * (shakyDrive ? 1 : 0.55));
            wallPenalty(vn);
          } else {
            // 浅擦 / 贴着护栏走：只吸掉向外的法向速度，给一点向路中的回弹；
            // 玩家主动往路中打方向时再帮一把脱离速度。切向速度和车头交给玩家。
            const scrape = Math.exp(-0.35 * dt);
            const pushIn = Math.min(3.2, 0.25 + vn * 0.35 + away * Math.min(2.2, Math.abs(vt) * 0.08));
            c.vel.x = tx * vt * scrape - nx * pushIn;
            c.vel.z = tz * vt * scrape - nz * pushIn;
            // 车头还朝着墙时平缓摆正到切线，否则重撞之后只踩油门会一直顶着墙、几乎停住。
            // 车头已经朝路中就不管；玩家往路中打方向时也不插手。
            const noseOut = f.x * nx + f.z * nz;
            if (noseOut > 0.02 && away < 0.25) {
              const fd = f.x * tx + f.z * tz;
              const dirSign = Math.abs(vt) > 1.2 && c.vLong > 0 ? Math.sign(vt) : (fd >= 0 ? 1 : -1);
              const dyaw = Math.atan2(tx * dirSign, tz * dirSign) - c.yaw;
              c.yaw += Math.atan2(Math.sin(dyaw), Math.cos(dyaw)) * Math.min(1, dt * 4.5);
            }
          }
        }
      }
    } else {
      c.rumbleT = 0;
    }

    // --- 漂移计分 ---
    updateDrift(dt, speed, boosting);
    if (racing && THEME.pads) TrackFun.tick(dt, c, lat);
  }

  // 有高差的新图：车带着竖直速度走，坡顶一断就飞出去，落回路面才重新贴地
  function stepAir(c, dt, yPrev, road, hit) {
    const a = samples[hit.i], b = samples[(hit.i + 1) % N_SAMPLES];
    const v = c.vel.x * hit.tx + c.vel.z * hit.tz, climb = clamp((b.p.y - a.p.y) / hit.len, -0.3, 0.3) * v;
    if (Math.abs(yPrev - road) > 14) { c.pos.y = road; c.vy = c.airT = c.airH = 0; return; }   // 重置 / 换图
    const vy = (c.vy || 0) - THEME.air * dt, y = yPrev + vy * dt;
    if (y > road + 0.004) {
      c.pos.y = y; c.vy = vy; c.airH = y - road;
      c.airT = (c.airT || 0) + dt;
      return;
    }
    const drop = climb - vy, t = c.airT || 0;
    c.pos.y = road; c.vy = climb; c.airH = 0; c.airT = 0;
    // 过坡顶时一两帧的离缝不算飞起来，不给喷气窗口
    if (t >= 0.14) c.landWin = 0.34 + Math.min(0.34, Math.max(0, drop) * 0.07);
    if (t > 0.34 && race.state === 'race') TrackFun.land(c, t, drop);
  }

  // 现在双击前进能不能喷气：只认落地那一下（腾空途中不再给喷气，空中喷会把车顶飞的观感做坏）
  const airBurstReady = (c) => c.landWin > 0 && !(c.airBurstCd > 0);

  // 起步弹射：一记瞬时推背 + 短促高扭推进
  function startLaunch() {
    const c = carState;
    c.launchDur = 0.72;
    c.launchT = c.launchDur;
    c.launchCd = 1.8;
    const f = forwardOf(c.yaw);
    c.vel.x += f.x * PHYS.launchPush;
    c.vel.z += f.z * PHYS.launchPush;
    bump(0.8);
    Sfx.whoosh(1.2);
    Sfx.nitro(1.15);
    Sfx.blip(150, 0.34, 0.15, 'sawtooth', 0);
    Sfx.blip(360, 0.26, 0.11, 'square', 0.05);
    nitroI = Math.max(nitroI, 0.55);

    // 车尾氮气气浪 + 后轮空转白烟
    const rx = c.pos.x - f.x * 1.75, rz = c.pos.z - f.z * 1.75;
    for (let i = 0; i < 9; i++) {
      emitSmoke(rx + (Math.random() - 0.5) * 1.9, (c.pos.y || 0) + 0.22 + Math.random() * 0.42,
        rz + (Math.random() - 0.5) * 1.9, 1);
    }
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1;
      const wxp = c.pos.x - f.x * 1.35 + rightOf(c.yaw).x * side * 0.92;
      const wzp = c.pos.z - f.z * 1.35 + rightOf(c.yaw).z * side * 0.92;
      emitSmoke(wxp, (c.pos.y || 0) + 0.16, wzp, 0.8);
    }

    toast('弹 射 起 步');
  }

  // 放一桶（默认 E 键）：只有赛道上、并且有库存时才动
  function useNitroCan() {
    if (race.state !== 'race') return;
    const c = carState;
    if (c.cans <= 0) { toast('氮气桶 空 · 满槽自动攒'); return; }
    NitroCan.use(c);
    ST.cans++; saveST();
  }

  function startBurst() {
    const c = carState;
    c.burstReady = 0;
    c.burstHold = 0;
    c.burstIdle = 0;
    c.burstWindow = 0;
    c.burstDur = clamp(0.85 + (c.burstPower || 0) * 0.7, 0.85, 1.55);
    c.burstT = c.burstDur;
    // 起手一记推背
    c.boost = clamp(c.boost + 6, 0, 100);
    bump(0.55);
    Sfx.whoosh(0.7 + (c.burstPower || 0) * 0.5);
    burstTipEl.classList.add('fire');
  }

  function updateDrift(dt, speed, boosting) {
    const c = carState;
    const wasDrifting = c.drifting;
    const realSpeed = Math.hypot(c.vel.x, c.vel.z);
    // 漂移必须"按住漂移键 + 真侧滑"：只打方向（前轮转向）不算漂移，
    // 否则一拐弯就自动进漂移，按下漂移键反而什么都没多出来
    const hbNow = !!input.hand;
    // 已经在漂的时候门槛放低：左右换向会经过 0°，不能在那一下断掉连击、误触发喷射
    if (wasDrifting && hbNow) c.driftHold = c.slip > 0.16 ? 0.26 : (c.driftHold || 0) - dt;
    else c.driftHold = 0;
    const drifting = race.state === 'race' && hbNow && realSpeed > 9 &&
      ((c.slip > 0.16 && Math.abs(c.vLat) > 2.6) || c.driftHold > 0);

    if (drifting) {
      c.driftTime += dt;
      c.idleDrift = 0;
      race.combo = clamp(1 + c.driftTime * 0.75, 1, 5);
      race.maxCombo = Math.max(race.maxCombo, race.combo);
      const gain = realSpeed * c.slip * 6.6 * race.combo * dt;
      race.drift += gain;
      c.boost = clamp(c.boost + gain * 0.14, 0, 100);
      // 特效
      spawnDriftFX(dt);
    } else {
      sparkGlowTarget = 0;
      // 松手后的余滑：胎痕和白烟跟着车一起收，不会齐刷刷断掉
      if (race.state === 'race' && c.slide > 0.25 && c.slip > 0.14 && realSpeed > 9) spawnDriftFX(dt);
      // 漂移结束 → 蓄一发喷射
      if (wasDrifting && race.state === 'race' && c.driftTime > 0.3 && c.burstT <= 0) {
        c.burstReady = 1;
        c.burstWindow = 2.0;
        c.burstHold = 0;
        c.burstIdle = 0;
        c.burstPower = clamp((c.driftTime - 0.3) / 1.9, 0, 1);
      }
      c.idleDrift += dt;
      if (c.idleDrift > 0.45) {
        c.driftTime = 0;
        race.combo = 1;
      }
    }
    c.drifting = drifting;

    if (c.burstT > 0) spawnBurstFX(dt);
    if (boosting) {
      c.boost = clamp(c.boost - 26 * dt, 0, 100);
      // 喷空即上锁：否则松到 0 的那一帧回充 +0.01，下一帧又被判定为可用，
      // 表现为氮气有/无每帧翻转，尾焰与氮气灯跟着闪，行驶中一抽一抽的。
      if (c.boost <= 0.001) c.boostLock = true;
    } else if (race.state === 'race' && !input.boost) {
      // 只在松开氮气键时回充：按住到底不会一边回充一边又触发，彻底断开抖动回路
      c.boost = clamp(c.boost + 1.2 * dt, 0, 100);
    }
    if (c.boostLock && c.boost >= 8) c.boostLock = false;

    // 槽攒满 → 自动打包成氮气桶并清空槽（最多 2 桶）
    // 之前用"刚满"的上升沿判定，问题是有 2 桶时槽停在满格，玩家放掉一桶后
    // 这一槽再也不会被打包（一直满格却不出桶）。改成按状态判定：
    // 只要槽满、且还有空桶位就打包；放桶的瞬间槽里那一格自动变成新桶，
    // 表现就是"按 E → 桶数不降反回 2、槽清空"，能量账目对得上。
    if (race.state === 'race' && c.boost >= 99.9) NitroCan.store(c);
    c.boostWasFull = c.boost >= 99.9;

    NitroCan.tick(dt, c);
  }

  let burstFxAcc = 0;
  function spawnBurstFX(dt) {
    const c = carState;
    burstFxAcc += dt;
    if (burstFxAcc < 0.02) return;
    burstFxAcc = 0;
    const f = forwardOf(c.yaw), r = rightOf(c.yaw);
    const tX = carSpec ? carSpec.smokeX : 0.94;
    const tB = carSpec ? carSpec.smokeBack : 1.35;
    const spd0 = Math.hypot(c.vel.x, c.vel.z);
    const sAng = spd0 > 1.2 ? Math.atan2(c.vel.x, c.vel.z) : c.yaw;
    for (const sx of [-tX, tX]) {
      const x = c.pos.x - f.x * tB + r.x * sx;
      const z = c.pos.z - f.z * tB + r.z * sx;
      if (c.airH > 0.15) continue;
      emitSmoke(x, (c.pos.y || 0) + 0.32, z, 1.1);
      laySkid(sx < 0 ? 0 : 1, x, z, sAng, 0.215, 0.84);
    }
  }
