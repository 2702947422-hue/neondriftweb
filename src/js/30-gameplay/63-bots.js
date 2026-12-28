  /* =========================================================
     电脑车手：单人的竞速赛、道具赛里的对手
     ---------------------------------------------------------
     不跑整车物理，沿赛道中线推进：按弯道算每一格该开多快，整圈用时对齐这张图的目标时间，
     再加横向走线、躲香蕉皮、吃箱子；竞速赛没有道具，就隔一阵在直道上放一次氮气。画面直接借用联机对手那一套（ghosts / updateGhosts）。
     ========================================================= */
  const Bots = (function () {
    const CAST = [
      { pid: 'bot1', name: '夜航', model: 'f488', color: '#ff8a1f', slot: 0 },
      { pid: 'bot2', name: '阿漂', model: 'f12', color: '#35d0ff', slot: 1 },
      { pid: 'bot3', name: '小烈', model: 'g', color: '#9dff3c', slot: 3 },
      { pid: 'bot4', name: '雨刮器', model: 'l', color: '#ff4fd8', slot: 4 }
    ];
    const SKILL = [0.89, 0.92, 0.96, 1.0];           // 单圈用时 ÷ 目标时间，每局打乱
    let list = [], on = false, lane = null, clockT = 0, spareT = 0, stormT = 0, flameAt = 0, listAt = 0;

    // 登记车手；真正造车由 prepareRivals 一次一台慢慢来，所以选图页就先登记
    function cast() {
      if (NET.room || list.length) return;
      clearRivals();
      list = CAST.map((b) => Object.assign({ prog: 0, pos: 0, fin: false, t: 0, v: 0, lat: 0, x: 0, y: 0, z: 0, yaw: 0 }, b));
      list.push({ pid: NET.me, slot: 2, prog: 0, fin: false, t: 0 });
      paintMe();
    }
    function paintMe() {
      Object.assign(list.find((p) => p.pid === NET.me), { name: displayName(), model: carState.model, color: carState.color });
    }

    /* 每一格的参考速度、走线偏移、转向：换图后第一次开局时算 */
    function plan() {
      if (lane && lane.src === samples) return;
      const N = N_SAMPLES, ds = trackLength / N, at = (i) => samples[(i + N * 2) % N];
      const raw = [], turn = [], v = [], lat = [], yaw = [];
      for (let i = 0; i < N; i++) {
        const a = at(i - 2).t, b = at(i + 2).t;
        yaw[i] = Math.atan2(at(i).t.x, at(i).t.z);
        raw[i] = wrapPi(Math.atan2(b.x, b.z) - Math.atan2(a.x, a.z)) / (4 * ds);
      }
      const mean = (arr, i, w) => { let s = 0; for (let k = -w; k <= w; k++) s += arr[(i + k + N) % N]; return s / (w * 2 + 1); };
      for (let i = 0; i < N; i++) { turn[i] = mean(raw, i, 3); v[i] = Math.min(72, Math.sqrt(62 / Math.max(0.0001, Math.abs(turn[i])))); }
      for (let pass = 0; pass < 2; pass++) {
        for (let i = N - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[(i + 1) % N] ** 2 + 2 * 46 * ds));
        for (let i = 0; i < N; i++) v[i] = Math.min(v[i], Math.sqrt(v[(i - 1 + N) % N] ** 2 + 2 * 20 * ds));
      }
      // 朝弯心靠：yaw 增大是往 left 的反方向转
      for (let i = 0; i < N; i++) lat[i] = -clamp(mean(raw, i, 9) * 95, -1, 1) * HALF_W * 0.5;
      const time = v.reduce((s, x) => s + ds / x, 0), want = parOf(carState.track, 1) / 1000;
      const k = Number.isFinite(want) ? time / want : 1;
      lane = { src: samples, v: v.map((x) => Math.min(104, x * k)), lat, turn, yaw };
    }

    function start() {
      cast();
      paintMe();
      plan();
      const skill = SKILL.slice().sort(() => Math.random() - 0.5);
      list.forEach((b, i) => {
        Object.assign(b, { prog: 6 / N_SAMPLES, pos: 6 / N_SAMPLES, fin: false, t: 0, v: 0, lat: gridLane(b.slot), latV: 0, vy: 0, road: null, nitro: 0, nerve: Math.random(),
          skill: skill[i % 4], wait0: 0.1 + Math.random() * 0.45, bias: (Math.random() - 0.5) * 5, item: null, roll: 0, hold: 0, itemAge: 0, rest: 0, gas: 4 + Math.random() * 7 });
        if (b.pid !== NET.me) settle(b, 0);
      });
      clockT = spareT = 0; stormT = 14;
      on = true;
      NET.dnf = false;
      resetRivals();
      placeOnGrid();
    }

    // 由进度和横向偏移算出世界坐标、车头朝向
    function settle(b, dt) {
      const w = worldAtProg(b.pos), i = Math.floor(((b.pos % 1) + 1) % 1 * N_SAMPLES);
      const ox = b.x, oz = b.z;
      b.x = w.x + w.lx * b.lat; b.z = w.z + w.lz * b.lat;
      if (!dt) { b.y = w.y; b.yaw = Math.atan2(w.tx, w.tz); b.vx = b.vz = b.yawRate = 0; return; }
      b.vx = (b.x - ox) / dt; b.vz = (b.z - oz) / dt;
      // 坡顶飞出去、再落回来，和玩家的车同一套重力
      const climb = (w.y - (b.road == null ? w.y : b.road)) / dt;
      b.road = w.y;
      if (THEME.air) {
        const vy = (b.vy || 0) - THEME.air * dt, y = b.y + vy * dt;
        if (y > w.y + 0.004 && y - w.y < 30) { b.y = y; b.vy = vy; }
        else { b.y = w.y; b.vy = clamp(climb, -30, 0.3 * b.v); }
      } else { b.y = w.y; b.vy = 0; }
      // 弯里车头往里多甩一点，看着像在漂
      const slip = clamp(lane.turn[i] * b.v * 0.28, -0.42, 0.42);
      const want = Math.atan2(w.tx * b.v + w.lx * b.latV, w.tz * b.v + w.lz * b.latV) + (b.v > 6 ? slip : 0);
      const turn = b.v > 1 ? wrapPi(want - b.yaw) * Math.min(1, dt * 7) : 0;
      b.yaw += turn;
      b.yawRate = turn / dt;
    }

    /* 横向往哪走：走线 → 没道具就去找箱子 → 躲香蕉皮 → 别和旁边的车贴在一起 */
    function steer(b, dt) {
      const i = Math.floor(((b.pos % 1) + 1) % 1 * N_SAMPLES), ahead = (o) => ((o - i + N_SAMPLES) % N_SAMPLES) * trackLength / N_SAMPLES;
      let to = lane.lat[(i + 6) % N_SAMPLES] + b.bias;
      if (!b.item && b.rest <= 0) {
        let best = null;
        for (const x of ItemRace.boxes) {
          const d = ahead(x.i);
          if (x.off > 0 || d < 4 || d > 75) continue;
          const c = d * 0.05 + Math.abs(x.lat - b.lat);
          if (!best || c < best.c) best = { c, lat: x.lat };
        }
        if (best) to = best.lat;
      }
      for (const n of ItemRace.bananas) {
        const dx = n.x - b.x, dz = n.z - b.z, along = dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw);
        if (along < 0 || along > 26 + b.nerve * 16) continue;
        const w = worldAtProg(b.pos), l = b.lat + dx * w.lx + dz * w.lz;
        if (Math.abs(l - to) < 3 && b.nerve > 0.35) to = l + (l > 0 ? -3.6 : 3.6);
      }
      for (const o of list) {
        if (o === b) continue;
        const me = o.pid === NET.me, d = ((me ? ItemRace.progNow(o.pid) : o.pos) - b.pos) * trackLength;
        if (Math.abs(d) > 7) continue;
        const w = worldAtProg(b.pos), l = me ? (carState.pos.x - w.x) * w.lx + (carState.pos.z - w.z) * w.lz : o.lat;
        if (Math.abs(l - b.lat) < 2.7) to = b.lat + (l > b.lat || (l === b.lat && o.slot > b.slot) ? -2.4 : 2.4);
      }
      const room = HALF_W - 1.5, want = clamp((clamp(to, -room, room) - b.lat) * 1.9, -8, 8) * Math.min(1, b.v / 18);
      b.latV += (want - b.latV) * Math.min(1, dt * 6);
      b.lat = clamp(b.lat + b.latV * dt, -room, room);
    }

    const straight = (i) => Math.abs(lane.turn[i % N_SAMPLES]) < 0.006;
    // 捏着道具等时机。针对玩家的攻击有总冷却，不会四台车轮番打你
    function useItem(b, dt) {
      if (b.roll > 0) { b.roll -= dt; return; }
      if (!b.item || ItemRace.held(b.pid)) return;
      b.itemAge += dt;
      if (b.itemAge < b.hold) return;
      const k = b.item, f = ItemRace.near(b.pid, 1), r = ItemRace.near(b.pid, -1), late = b.itemAge > b.hold + 9;
      const onMe = (t) => t && t.pid === NET.me, i = Math.floor(((b.pos % 1) + 1) % 1 * N_SAMPLES);
      let ok = false;
      if (k === 'nitro') ok = straight(i + 12);
      else if (k === 'shield') ok = ItemRace.missiles.some((m) => m.to === b.pid && m.gap < 160 && b.nerve > 0.4) || b.itemAge > b.hold + 4;
      else if (k === 'banana') ok = (r && r.gap < 60) || late;
      else if (k === 'smog' || k === 'bolt') ok = clockT > stormT && (!!f || k === 'smog');
      else {
        const t = f || (k === 'missile' ? r : null);
        ok = !!t && t.gap > 12 && t.gap < (k === 'bubble' ? 125 : 420) && !(onMe(t) && clockT < spareT);
        if (ok && onMe(t)) spareT = clockT + 9;
      }
      if (!ok) { if (late && k !== 'nitro') b.item = null; return; }
      if (k === 'smog' || k === 'bolt') stormT = clockT + 16;
      ItemRace.fire(b.pid, k);
      b.item = null;
      b.rest = 4 + Math.random() * 7;                  // 歇一会儿再捡：四台车不停互相炸，谁都跑不快
    }

    function step(dt) {
      if (!on) return;
      const racing = race.state === 'race', mine = ItemRace.progNow(NET.me);
      if (racing) clockT += dt;
      for (const b of list) {
        if (b.pid === NET.me) continue;
        if ((b.wait0 -= dt) > 0) continue;
        const f = ItemRace.fxOf(b.pid), i = Math.floor(((b.pos % 1) + 1) % 1 * N_SAMPLES);
        if (f.spin > 0 || f.trap > 0) {
          b.v *= Math.exp(-(f.trap > 0 ? 2.2 : 1.6) * dt);
          b.latV *= Math.exp(-3 * dt);
          b.lat = clamp(b.lat + b.latV * dt, 1.5 - HALF_W, HALF_W - 1.5);
        } else {
          // 离玩家太远就收一收、追一追，场面不会散
          const gap = (b.pos - mine) * trackLength;
          const rubber = !racing ? 0.8 : gap > 0 ? 1 - Math.min(0.24, Math.max(0, gap - 20) / 800) : 1 + Math.min(0.2, -gap / 700);
          let v = lane.v[(i + 2) % N_SAMPLES] / b.skill * rubber;
          if (b.nitro > 0) { b.nitro -= dt; v = Math.min(112, v + 24); }
          if (f.mag) v = Math.min(108, v + 13);
          if (f.slow > 0) v = Math.min(v, PHYS.maxSpeed * 0.56);
          if (f.drag > 0) v *= 0.92;
          if (f.ink > 0) v *= 0.93;
          b.v += clamp(v - b.v, -46 * dt, (b.nitro > 0 ? 62 : 27 * (1 - b.v / 150)) * dt);
          steer(b, dt);
        }
        if (f.mag && ItemRace.near(b.pid, 1) && ItemRace.near(b.pid, 1).gap < 9) f.mag.t = 0;
        b.pos += b.v * dt / trackLength;
        settle(b, dt);
        if (!b.fin) {
          b.prog = b.pos;
          if (b.pos >= race.totalLaps) { b.fin = true; b.prog = race.totalLaps; b.t = performance.now() - race.totalStart; continue; }
          if (b.rest > 0) b.rest -= dt;
          if (ItemRace.takeBox(b) && !b.item && b.rest <= 0) {
            const { n, rank } = ItemRace.place(b.pid);
            b.item = rollItem((rank - 1) / (n - 1)); b.roll = 0.8; b.itemAge = 0;
            b.hold = 0.6 + Math.random() * 3; b.nerve = Math.random();
          }
          if (racing && race.mode === 'speed') {
            if ((b.gas -= dt) <= 0 && straight(i + 12) && straight(i + 26)) { b.nitro = 1.8; b.gas = 9 + Math.random() * 8; }
          } else if (racing) useItem(b, dt);
        }
      }
    }

    // 把这一刻的位置交给 updateGhosts，和收到联机对手的实时位置是同一个入口
    function publish() {
      if (!on) return;
      const go = race.state === 'race' || race.state === 'finish', now = serverTime();
      for (const b of list) {
        const o = ghosts[b.pid];
        if (!o) continue;
        o.s = { x: b.x, y: b.y, z: b.z, yaw: b.yaw, vx: go ? b.vx : 0, vz: go ? b.vz : 0, vy: go ? b.vy : 0 };
        o.at = now; o.turn = 0; o.yawRate = go ? b.yawRate : 0;
      }
    }

    function frame() {
      if (!on) return;
      publish();
      const t = nowSec();
      if (t - flameAt > 0.028) {
        flameAt = t;
        for (const b of list) if (b.nitro > 0) {
          const d = forwardOf(b.yaw);
          for (let i = 0; i < 3; i++) emitSpark(b.x - d.x * 2.2, b.y + 0.45, b.z - d.z * 2.2, d.x * b.v * 0.7 + (Math.random() - 0.5) * 3, 0.6, d.z * b.v * 0.7 + (Math.random() - 0.5) * 3, 0.3, 0.16, 0);
        }
      }
      // 玩家冲线后电脑还在跑，成绩单跟着刷新
      if (race.state === 'finish' && t - listAt > 0.5) { listAt = t; paintVersusResult(); }
    }

    return {
      get on() { return on; }, get list() { return list; },
      get: (pid) => (list.length && pid !== NET.me && list.find((b) => b.pid === pid)) || null,
      cast, start, step, frame,
      stop() { on = false; },
      // 进了联机房间就把电脑车手撤掉
      drop() { on = false; if (list.length) { list = []; clearRivals(); } },
      finishMe(t) { const p = list.find((b) => b.pid === NET.me); if (p) { p.fin = true; p.t = t; p.prog = race.totalLaps; } },
      final: () => (on ? { laps: race.totalLaps, players: list.slice().sort((a, b) => (!!b.fin - !!a.fin) || (a.fin ? a.t - b.t : b.prog - a.prog)) } : null)
    };
  })();
