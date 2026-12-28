  /* =========================================================
     道具赛（三）：吃箱子、放道具、命中判定、画面
     ---------------------------------------------------------
     谁被打中由谁说了算：自己的车在本机判定，再把 hit 发给房里其他人；
     电脑车手由本机代管。别人的车在这里只负责演出来。
     事件走 roomlive 的 ev / events，用到的 k 就是道具名，外加 hit（被打中）和 gone（香蕉皮没了）。
     ========================================================= */

  /* 场上有谁：联机是房间里的人，单人的竞速赛、道具赛是自己加电脑车手 */
  const fieldPlayers = () => (NET.room ? NET.players : Bots.list);
  const fieldOn = () => (NET.room ? !!NET.raceId && !NET.sit : Bots.on);

  const ItemRace = (function () {
    const ROCKET_V = 150, BUBBLE_T = 0.9, BUBBLE_R = 6.5, BOX_BACK = 2.5, ROLL_T = 0.8;
    const SHIELD_T = 6, MAG_T = 3, INK_T = 4, SPIN_T = { missile: 1.35, banana: 1.1 }, TRAP_T = 2.1, SLOW_T = 2.6;
    const TAU = Math.PI * 2;

    let on = false, fx = {}, slots = [null, null];
    let root = null, warm = null, boxes = [], boxMesh = null;
    let missiles = [], bubbles = [], bananas = [], arcs = [];
    let outbox = [], evId = 0, seen = 0, localId = 0;
    let wiggle = 0, beepAt = 0, trailAt = 0, noteT = 0;

    /* ---------------- 每台车身上的状态 ---------------- */
    const fxOf = (pid) => fx[pid] || (fx[pid] = {
      spin: 0, spinT: 1, hop: 0, turn: 1, trap: 0, slow: 0, drag: 0, ink: 0, shield: 0, safe: 0, mag: null, bubble: null, dome: null
    });
    const held = (pid) => { const f = fx[pid]; return !!f && (f.spin > 0 || f.trap > 0); };

    function progNow(pid) {
      if (pid === NET.me) return race.state === 'finish' ? race.totalLaps : myProg();
      const b = Bots.get(pid);
      if (b) return b.pos;
      const p = NET.players.find((n) => n.pid === pid), o = ghosts[pid];
      if (!p) return 0;
      if (!o || !o.s) return p.prog;
      return p.prog + Math.hypot(o.s.vx, o.s.vz) * clamp((serverTime() - o.at) / 1000, 0, 0.6) / trackLength;
    }
    function speedOf(pid) {
      if (pid === NET.me) return Math.hypot(carState.vel.x, carState.vel.z);
      const b = Bots.get(pid), o = ghosts[pid];
      return b ? b.v : (o && o.s ? Math.hypot(o.s.vx, o.s.vz) : 0);
    }
    const posOf = (pid) => (pid === NET.me ? carState.pos : (Bots.get(pid) || (ghosts[pid] && ghosts[pid].g.position)));
    function latOf(pid) {
      const p = posOf(pid), w = p && worldAtProg(progNow(pid));
      return w ? clamp((p.x - w.x) * w.lx + (p.z - w.z) * w.lz, -HALF_W, HALF_W) : 0;
    }
    const roadPoint = (prog, lat) => { const w = worldAtProg(prog); return { x: w.x + w.lx * lat, y: w.y, z: w.z + w.lz * lat, ry: Math.atan2(w.tx, w.tz) }; };
    const nameOf = (pid) => { const p = fieldPlayers().find((n) => n.pid === pid); return p ? p.name : '对手'; };

    // 还在跑的人，从前到后
    const running = () => fieldPlayers().filter((p) => !p.wait && !p.out && !p.fin && p.online !== false)
      .map((p) => ({ pid: p.pid, at: progNow(p.pid) })).sort((a, b) => b.at - a.at);
    // dir = 1 找前面最近的车，-1 找后面的
    function near(pid, dir) {
      const me = progNow(pid);
      let best = null;
      for (const r of running()) {
        const gap = (r.at - me) * dir * trackLength;
        if (r.pid !== pid && gap > 0 && (!best || gap < best.gap)) best = { pid: r.pid, gap };
      }
      return best;
    }
    function place(pid) {
      const all = fieldPlayers().filter((p) => !p.wait), me = progNow(pid);
      return { n: Math.max(1, all.length), rank: 1 + all.filter((p) => p.pid !== pid && (p.fin || progNow(p.pid) > me)).length };
    }

    /* ---------------- 道具箱 ---------------- */
    function layBoxes() {
      const n = Math.max(6, Math.round(trackLength / 270)), cols = HALF_W > 8.4 ? 5 : 4, gap = (HALF_W * 2 - 3.4) / (cols - 1);
      const jumping = (i) => (THEME.jumps || []).some(([top, , run]) => (i - (top - run - 4) + N_SAMPLES) % N_SAMPLES < run + 32);
      boxes = [];
      for (let r = 0; r < n; r++) {
        let i = Math.round(46 + r * (N_SAMPLES - 60) / n), k = 0;
        while (jumping(i % N_SAMPLES) && k++ < 60) i++;
        i %= N_SAMPLES;
        if (i < 30 || boxes.some((b) => Math.abs(b.i - i) < 24)) continue;
        for (let c = 0; c < cols; c++) {
          const p = roadPoint(i / N_SAMPLES, (c - (cols - 1) / 2) * gap);
          boxes.push({ i, lat: (c - (cols - 1) / 2) * gap, x: p.x, y: p.y, z: p.z, off: 0, k: 1 });
        }
      }
      boxMesh = ItemModels.boxes(boxes.length);
      root.add(boxMesh);
    }
    // 碰到箱子就吃掉；远处的人吃箱子只在本机演出来，反正几秒就刷新
    function takeBox(p, quiet) {
      for (const b of boxes) {
        if (b.off > 0) continue;
        const dx = p.x - b.x, dz = p.z - b.z;
        if (dx * dx + dz * dz > 5.3 || Math.abs((p.y || 0) - b.y) > 2.4) continue;
        b.off = BOX_BACK; b.k = 0;
        if (!quiet) for (let i = 0; i < 14; i++) emitSpark(b.x, b.y + 1.3, b.z, (Math.random() - 0.5) * 15, 2 + Math.random() * 7, (Math.random() - 0.5) * 15, 0.16, 0.5, 0);
        return true;
      }
      return false;
    }
    function giveMe() {
      const i = slots[0] ? (slots[1] ? -1 : 1) : 0;
      Sfx.blip(820, 0.1, 0.09, 'triangle', 0); Sfx.blip(1240, 0.12, 0.08, 'triangle', 0.06);
      if (i < 0) return;
      const { n, rank } = place(NET.me);
      slots[i] = { k: rollItem(n > 1 ? (rank - 1) / (n - 1) : 0, n < 2), roll: ROLL_T };
    }

    /* ---------------- 放道具 ---------------- */
    function send(k, to, v) {
      if (!NET.raceId || NET.sit) return 0;
      outbox.push({ id: ++evId, k, to: to || '', v: (v || []).map((n) => +n.toFixed(4)) });
      return evId;
    }

    // 返回 false 表示这会儿用不上，道具留着
    function fire(pid, k) {
      const mine = pid === NET.me, prog = progNow(pid), p = posOf(pid), f = fxOf(pid), bot = Bots.get(pid);
      if (k === 'nitro') {
        if (bot) bot.nitro = 1.9;
        else {
          const c = carState, d = forwardOf(c.yaw);
          c.burstReady = c.burstWindow = 0; c.burstPower = 1; c.burstDur = c.burstT = 2;
          c.vel.x += d.x * 6; c.vel.z += d.z * 6;
          bump(0.6); Sfx.whoosh(1.7); Sfx.nitro(1.25);
        }
      } else if (k === 'shield') {
        f.shield = SHIELD_T;
        if (mine) { send(k); Sfx.blip(520, 0.24, 0.1, 'sine', 0); Sfx.blip(1040, 0.3, 0.08, 'sine', 0.07); }
      } else if (k === 'banana') {
        const q = roadPoint(prog - 5.5 / trackLength, latOf(pid));
        lay(pid + ':' + (mine && send(k, '', [q.x, q.y, q.z]) || 'L' + ++localId), pid, q);
        if (mine) Sfx.blip(300, 0.12, 0.09, 'sine', 0);
      } else if (k === 'bubble') {
        const t = near(pid, 1), aim = t && t.gap < 130 ? t : null;
        // 瞄着前车一会儿之后的位置扔；前面没人就往自己正前方扔
        const q = aim ? roadPoint(progNow(aim.pid) + speedOf(aim.pid) * BUBBLE_T / trackLength, latOf(aim.pid) + (bot ? (Math.random() - 0.5) * 9 : 0))
          : roadPoint(prog + (speedOf(pid) * BUBBLE_T + 40) / trackLength, latOf(pid));
        lob(pid, p, q, 0);
        if (mine) send(k, '', [p.x, p.y || 0, p.z, q.x, q.y, q.z]);
        whooshNear(pid, 0.7);
      } else if (k === 'missile') {
        const dir = near(pid, 1) ? 1 : -1, t = near(pid, dir);       // 领先时朝身后打
        if (!t) { if (mine) note('场上没有目标'); return false; }
        launch(pid, t.pid, prog + dir * 4 / trackLength, latOf(pid), dir);
        if (mine) send(k, t.pid, [prog + dir * 4 / trackLength, latOf(pid), dir]);
        whooshNear(pid, 1.2);
      } else if (k === 'magnet') {
        const t = near(pid, 1);
        if (!t) { if (mine) note('前面没有车，磁铁先留着'); return false; }
        pull(pid, t.pid, MAG_T);
        if (mine) { send(k, t.pid); Sfx.blip(180, 0.5, 0.12, 'sawtooth', 0); }
      } else {
        // 墨云、闪电：影响前面所有人；自己就是第一的话，影响后面所有人
        const lead = !near(pid, 1);
        if (mine) send(k, '', [prog, lead ? 1 : 0]);
        storm(k, pid, prog, lead);
        if (mine) { Sfx.whoosh(1); Sfx.blip(k === 'bolt' ? 1500 : 160, 0.3, 0.12, 'sawtooth', 0); }
      }
      return true;
    }
    function whooshNear(pid, g) {
      const p = posOf(pid), d = p ? Math.hypot(p.x - carState.pos.x, p.z - carState.pos.z) : 999;
      if (d < 140) Sfx.whoosh(g * (1 - d / 160));
    }

    function lay(id, owner, q) {
      if (bananas.some((b) => b.id === id)) return;
      const m = ItemModels.banana();
      m.position.set(q.x, q.y + 0.12, q.z);
      m.rotation.y = Math.random() * TAU;
      root.add(m);
      bananas.push({ id, owner, x: q.x, y: q.y, z: q.z, t: 0, m });
      if (bananas.length > 40) drop(bananas, bananas[0]);
    }
    function lob(owner, a, b, t) {
      const m = ItemModels.shell('bubble');
      root.add(m);
      bubbles.push({ owner, a: { x: a.x, y: (a.y || 0) + 1.2, z: a.z }, b, t, m, done: 0 });
    }
    function launch(owner, to, prog, lat, dir) {
      const m = ItemModels.missile();
      root.add(m);
      missiles.push({ owner, to, prog, lat, dir, t: 0, m });
    }
    function pull(pid, to, t) {
      const f = fxOf(pid);
      if (f.mag) ItemModels.drop(f.mag.beam);
      f.mag = { to, t, beam: ItemModels.beam() };
      root.add(f.mag.beam);
      fxOf(to).drag = t;
      if (to === NET.me) note(nameOf(pid) + ' 用磁铁吸住了你', 1);
    }
    function storm(k, by, prog, lead) {
      for (const p of fieldPlayers()) {
        if (p.pid !== by && (lead || progNow(p.pid) > prog)) strike(p.pid, k === 'smog' ? 'ink' : k, by);
      }
    }
    function drop(list, o) { ItemModels.drop(o.m); list.splice(list.indexOf(o), 1); }

    /* ---------------- 被打中 ---------------- */
    const HITS = ['missile', 'bubble', 'banana', 'ink', 'bolt'], HIT_ICON = { ink: 'smog' };

    // 返回 false = 没碰到（无敌中、已经跑完，或者这台车不归本机判定）
    function strike(pid, kind, by) {
      const mine = pid === NET.me, bot = Bots.get(pid);
      if (mine ? race.state !== 'race' : !bot || bot.fin) return false;
      const f = fxOf(pid);
      if (f.safe > 0 && kind !== 'ink') return false;
      const blocked = f.shield > 0;
      if (blocked) { f.shield = 0; f.safe = Math.max(f.safe, 0.6); if (kind === 'missile') boom(posOf(pid)); } else hurt(pid, kind);
      if (mine) {
        send('hit', by, [HITS.indexOf(kind), blocked ? 1 : 0]);
        if (blocked) { note('护盾挡下了' + ITEMS[HIT_ICON[kind] || kind].n); Sfx.blip(980, 0.2, 0.12, 'triangle', 0); }
        else note(kind === 'bubble' ? '左右连打，挣脱水泡' : { missile: '被导弹击中', banana: '踩到香蕉皮', ink: '视线被墨云遮住', bolt: '被闪电劈中，速度下降' }[kind], 1);
      }
      told(pid, kind, by, blocked);
      return true;
    }
    function hurt(pid, kind) {
      const f = fxOf(pid), p = posOf(pid);
      if (SPIN_T[kind]) {
        f.spin = f.spinT = SPIN_T[kind];
        f.trap = 0; f.hop = kind === 'missile' ? 1.7 : 0.35;
        f.turn = Math.random() < 0.5 ? -1 : 1;
        f.safe = f.spin + 1.5;
      } else if (kind === 'bubble') { f.trap = TRAP_T; f.spin = 0; f.safe = TRAP_T + 1.5; }
      else if (kind === 'ink') f.ink = INK_T;
      else if (kind === 'bolt') { f.slow = SLOW_T; if (p) arcs.push({ x: p.x, y: p.y || 0, z: p.z, pid, t: 0.4, m: bolt() }); }
      if (kind !== 'ink') f.mag = f.mag && (ItemModels.drop(f.mag.beam), null);
      if (p && kind === 'missile') boom(p);
      if (pid !== NET.me) return;
      const c = carState;
      if (kind !== 'ink') { c.burstT = c.burstReady = c.launchT = 0; bump(kind === 'missile' ? 1 : 0.5); }
      if (navigator.vibrate) { try { navigator.vibrate(kind === 'missile' ? 90 : 40); } catch (e) {} }
      if (kind === 'bubble') { wiggle = 0; Sfx.blip(420, 0.3, 0.12, 'sine', 0); Sfx.blip(260, 0.4, 0.1, 'sine', 0.1); }
      else if (kind === 'banana') { Sfx.blip(900, 0.4, 0.1, 'sine', 0); Sfx.blip(500, 0.4, 0.1, 'sine', 0.12); }
      else if (kind === 'bolt') Sfx.blip(90, 0.6, 0.22, 'sawtooth', 0);
    }
    function boom(p) {
      const y = (p.y || 0) + 0.8;
      for (let i = 0; i < 34; i++) emitSpark(p.x, y, p.z, (Math.random() - 0.5) * 26, 2 + Math.random() * 13, (Math.random() - 0.5) * 26, 0.2 + Math.random() * 0.25, 0.4 + Math.random() * 0.5, 0);
      for (let i = 0; i < 12; i++) emitSmoke(p.x + (Math.random() - 0.5) * 3, y, p.z + (Math.random() - 0.5) * 3, 1.2);
      const d = Math.hypot(p.x - carState.pos.x, p.z - carState.pos.z);
      if (d < 160) Sfx.fireworkBoom(0, 0.9 * (1 - d / 170));
    }
    const bolt = () => { const l = ItemModels.beam(); l.material.color.set(0xfff27a); root.add(l); return l; };

    function told(pid, kind, by, blocked) {
      const li = document.createElement('li'), a = document.createElement('b'), b = document.createElement('b'), box = $('itFeed');
      a.textContent = by === pid ? '' : nameOf(by);
      b.textContent = nameOf(pid);
      li.innerHTML = itemIcon(HIT_ICON[kind] || kind) + (blocked ? itemIcon('shield') : '');
      li.prepend(a); li.append(b);
      li.classList.toggle('me', pid === NET.me || by === NET.me);
      box.append(li);
      while (box.children.length > 3) box.firstChild.remove();
      setTimeout(() => li.remove(), 3600);
      if (by === NET.me && pid !== NET.me) {
        note(blocked ? nameOf(pid) + ' 的护盾挡下了' + ITEMS[HIT_ICON[kind] || kind].n : '命中 ' + nameOf(pid));
        if (!blocked) { Sfx.blip(760, 0.1, 0.1, 'triangle', 0); Sfx.blip(1140, 0.16, 0.1, 'triangle', 0.08); }
      }
    }
    function note(text, bad) {
      const el = $('itNote');
      setText(el, text);
      el.className = 'on' + (bad ? ' bad' : '');
      noteT = 1.8;
    }

    /* ---------------- 联机收发 ---------------- */
    const netOut = () => ({ race: NET.raceId, since: seen, ev: outbox.slice(0, 8) });
    function netIn(d) {
      if (!on || !d.events) return;                    // 旧服务端没有这两项
      outbox = outbox.filter((e) => e.id > (d.ack || 0));
      for (const e of d.events) {
        if (e.seq <= seen) continue;
        seen = e.seq;
        if (e.pid !== NET.me) onEvent(e, Math.max(0, (serverTime() - e.at) / 1000), e.v || []);
      }
    }
    function onEvent(e, age, v) {
      const num = (n) => v.length >= n && v.every(Number.isFinite);
      if (e.k === 'banana') { if (num(3) && age < 60) lay(e.pid + ':' + e.id, e.pid, { x: v[0], y: v[1], z: v[2] }); return; }
      if (e.k === 'gone') { const b = bananas.find((n) => n.id === e.to); if (b) drop(bananas, b); return; }
      if (age > 3) return;                             // 断线回来别把几秒前的攻击再挨一遍
      if (e.k === 'shield') fxOf(e.pid).shield = SHIELD_T - age;
      else if (e.k === 'missile' && num(3)) launch(e.pid, e.to, v[0] + v[2] * ROCKET_V * age / trackLength, v[1], v[2] < 0 ? -1 : 1);
      else if (e.k === 'bubble' && num(6)) lob(e.pid, { x: v[0], y: v[1], z: v[2] }, { x: v[3], y: v[4], z: v[5] }, Math.min(age, BUBBLE_T));
      else if (e.k === 'magnet') pull(e.pid, e.to, MAG_T - age * 0.5);
      else if ((e.k === 'smog' || e.k === 'bolt') && num(2)) storm(e.k, e.pid, v[0], !!v[1]);
      else if (e.k === 'hit' && num(2) && HITS[v[0]]) {
        if (v[1]) fxOf(e.pid).shield = 0; else hurt(e.pid, HITS[v[0]]);
        told(e.pid, HITS[v[0]], e.to, !!v[1]);
      }
    }

    /* ---------------- 每个物理步 ---------------- */
    const DRIVE = ['up', 'down', 'left', 'right', 'hand', 'boost', 'steerAxis', 'steerAxisT'];
    function step(dt) {
      if (!on) { stepCar(dt); return; }
      if (warm) { ItemModels.drop(warm); warm = null; }
      const c = carState, f = fxOf(NET.me), racing = race.state === 'race', stuck = racing && (f.spin > 0 || f.trap > 0);
      for (const pid in fx) tickFx(fx[pid], dt);
      c.boost = 0;                                     // 道具赛没有氮气槽，加速全靠道具、漂移和加速带
      if (stuck) {
        if (f.trap > 0) struggle(f);
        const keep = DRIVE.map((k) => input[k]);
        DRIVE.forEach((k) => { input[k] = k.startsWith('steer') ? 0 : false; });
        c.burstReady = c.burstT = c.launchT = 0;
        stepCar(dt);
        DRIVE.forEach((k, i) => { input[k] = keep[i]; });
        c.prevUp = true;
        slowBy(c, Math.exp(-(f.trap > 0 ? 2.2 : 1.6) * dt));
        // 打转时车头慢慢摆回路的方向，恢复控制后不用先找路
        if (Number.isFinite(c.roadTX)) c.yaw += wrapPi(Math.atan2(c.roadTX, c.roadTZ) - c.yaw) * Math.min(1, dt * 3);
      } else {
        stepCar(dt);
        if (racing && f.slow > 0 && c.vLong > PHYS.maxSpeed * 0.56) slowBy(c, Math.exp(-1.5 * dt));
        if (racing && f.drag > 0) slowBy(c, Math.exp(-0.24 * dt));
      }
      if (racing && f.mag) {
        const d = forwardOf(c.yaw), gap = (progNow(f.mag.to) - progNow(NET.me)) * trackLength;
        if (gap < 9) f.mag.t = 0;
        else if (c.vLong < 118) { c.vel.x += d.x * 36 * dt; c.vel.z += d.z * 36 * dt; }
      }
      for (const s of slots) if (s && s.roll > 0) s.roll -= dt;
      for (const b of boxes) if (b.off > 0) b.off -= dt;
      if (racing && takeBox(c.pos)) giveMe();
      if (NET.room) for (const pid in ghosts) if (ghosts[pid].g.visible) takeBox(ghosts[pid].g.position, true);
      Bots.step(dt);
      stepWorld(dt);
    }
    function slowBy(c, k) { c.vel.x *= k; c.vel.z *= k; c.vLong *= k; c.vLat *= k; }
    function struggle(f) {
      const s = input.steerAxisT ? Math.sign(input.steerAxisT) : (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (s && s !== wiggle) { if (wiggle) { f.trap -= 0.17; Sfx.blip(600, 0.05, 0.06, 'sine', 0); } wiggle = s; }
    }
    function tickFx(f, dt) {
      for (const k of ['spin', 'trap', 'slow', 'drag', 'ink', 'shield', 'safe']) if (f[k] > 0) f[k] = Math.max(0, f[k] - dt);
      if (f.mag && (f.mag.t -= dt) <= 0) { ItemModels.drop(f.mag.beam); f.mag = null; }
    }

    function stepWorld(dt) {
      // 归本机判定的车：自己和电脑车手
      const mine = [NET.me].concat(Bots.on ? Bots.list.filter((p) => p.pid !== NET.me).map((p) => p.pid) : []);
      for (const m of missiles.slice()) {
        m.t += dt;
        m.prog += m.dir * ROCKET_V * dt / trackLength;
        const p = fieldPlayers().find((n) => n.pid === m.to);
        m.gap = p && !p.fin ? (progNow(m.to) - m.prog) * m.dir * trackLength : Infinity;
        if (m.gap < 170) m.lat += (latOf(m.to) - m.lat) * Math.min(1, dt * 4);
        if (m.gap <= 1.5) {
          strike(m.to, 'missile', m.owner);            // 打的是别人：等对方的 hit 到了再炸
          drop(missiles, m);
        } else if (m.t > 5.5 || m.gap === Infinity) drop(missiles, m);
      }
      for (const b of bubbles.slice()) {
        b.t += dt;
        if (b.t < BUBBLE_T) continue;
        if (!b.done) {
          b.done = 1;
          for (const pid of mine) {
            const p = posOf(pid);
            if (pid !== b.owner && Math.hypot(p.x - b.b.x, p.z - b.b.z) < BUBBLE_R && Math.abs((p.y || 0) - b.b.y) < 5) strike(pid, 'bubble', b.owner);
          }
        }
        if (b.t > BUBBLE_T + 0.4) drop(bubbles, b);
      }
      for (const b of bananas.slice()) {
        b.t += dt;
        if (b.t > 60) { drop(bananas, b); continue; }
        for (const pid of mine) {
          const p = posOf(pid), dx = p.x - b.x, dz = p.z - b.z;
          if (dx * dx + dz * dz > 5 || Math.abs((p.y || 0) - b.y) > 1.5 || (pid === b.owner && b.t < 1.2)) continue;
          if (strike(pid, 'banana', b.owner) === false) continue;
          if (pid === NET.me) send('gone', b.id);
          drop(bananas, b);
          break;
        }
      }
    }

    /* ---------------- 每一帧的画面 ---------------- */
    const _o = new THREE.Object3D(), _v = new THREE.Vector3();
    function pose(f, t) {
      let ry = 0, y = 0, rz = 0;
      if (f.spin > 0) {
        const k = 1 - f.spin / f.spinT;
        ry = f.turn * TAU * 2 * (1 - (1 - k) * (1 - k));
        y = f.hop * Math.sin(Math.PI * Math.min(1, k * 1.5));
      } else if (f.trap > 0) {
        y = 1.15 * Math.min(1, (TRAP_T - f.trap) * 4, f.trap * 4) + Math.sin(t * 3.4) * 0.12;
        ry = Math.sin(t * 2.2) * 0.35; rz = Math.sin(t * 2.9) * 0.16;
      }
      return { ry, y, rz };
    }
    // 在 updateCarVisual 之后、updateGhosts 之前调用：别人的车在后者里要按最终姿态算喷绘矩阵
    function frame(dt) {
      if (noteT > 0 && (noteT -= dt) <= 0) $('itNote').className = '';
      if (!on) return;
      const t = nowSec(), me = fxOf(NET.me), self = pose(me, t);
      if (self.y || self.ry) {
        carGroup.rotation.y += self.ry; carGroup.rotation.z += self.rz; carGroup.position.y += self.y;
        if (carShadow) carShadow.position.y -= self.y;
      }
      for (const pid in ghosts) {
        const o = ghosts[pid];
        if (!o.car) continue;
        const q = pose(fxOf(pid), t);
        o.car.body.rotation.set(0, q.ry, q.rz);
        o.car.body.position.y = q.y;
      }
      Bots.frame();
      for (const pid in fx) shells(pid, fx[pid], t, dt);
      drawBoxes(t, dt); drawThings(t, dt);
      paintHud(t, me);
    }
    function shells(pid, f, t) {
      const g = pid === NET.me ? carGroup : (ghosts[pid] && ghosts[pid].g);
      const want = (key, kind, left, r) => {
        if (left <= 0 || !g) { if (f[key]) { ItemModels.drop(f[key]); f[key] = null; } return; }
        if (!f[key]) { f[key] = ItemModels.shell(kind); root.add(f[key]); }
        const m = f[key], lift = kind === 'bubble' && pid !== NET.me ? pose(f, t).y : 0;
        m.position.set(g.position.x, g.position.y + 0.7 + lift, g.position.z);
        m.scale.setScalar(r * (1 + Math.sin(t * 5) * 0.02));
        // 护盾快没了就闪
        m.material.uniforms.uK.value = Math.min(1, left * 3) * (kind === 'shield' && left < 1.4 ? 0.55 + 0.45 * Math.sin(t * 22) : 1);
      };
      want('dome', 'shield', f.shield, 2.75);
      want('bubble', 'bubble', f.trap, 2.85);
      if (!f.mag) return;
      const a = g && g.position, b = pid && f.mag.to === NET.me ? carGroup.position : (ghosts[f.mag.to] && ghosts[f.mag.to].g.position);
      if (a && b) zigzag(f.mag.beam, a.x, a.y + 0.7, a.z, b.x, b.y + 0.7, b.z, 0.5);
    }
    function zigzag(line, x0, y0, z0, x1, y1, z1, amp) {
      const p = line.geometry.attributes.position, n = p.count - 1;
      for (let i = 0; i <= n; i++) {
        const k = i / n, j = i && i < n ? amp : 0;
        p.setXYZ(i, x0 + (x1 - x0) * k + (Math.random() - 0.5) * j * 2, y0 + (y1 - y0) * k + (Math.random() - 0.5) * j, z0 + (z1 - z0) * k + (Math.random() - 0.5) * j * 2);
      }
      p.needsUpdate = true;
    }
    function drawBoxes(t, dt) {
      boxes.forEach((b, i) => {
        b.k = b.off > 0 ? 0 : Math.min(1, b.k + dt * 4);
        const s = b.k || 0.0001;
        _o.position.set(b.x, b.y + 1.35 + Math.sin(t * 2.4 + i) * 0.16, b.z);
        _o.rotation.set(0.35, t * 1.5 + i, 0.2);
        _o.scale.setScalar(s); _o.updateMatrix(); boxMesh.cubes.setMatrixAt(i, _o.matrix);
        _o.position.y = b.y + 0.06; _o.rotation.set(0, 0, 0); _o.updateMatrix(); boxMesh.rings.setMatrixAt(i, _o.matrix);
      });
      boxMesh.cubes.instanceMatrix.needsUpdate = boxMesh.rings.instanceMatrix.needsUpdate = true;
    }
    function drawThings(t, dt) {
      const puff = t - trailAt > 0.028;
      if (puff) trailAt = t;
      for (const m of missiles) {
        const q = roadPoint(m.prog, m.lat);
        m.m.position.set(q.x, q.y + 1.05, q.z);
        m.m.rotation.set(0, q.ry + (m.dir < 0 ? Math.PI : 0), t * 9);
        if (puff) emitSmoke(q.x, q.y + 1.05, q.z, 0.6);
      }
      for (const b of bubbles) {
        const k = Math.min(1, b.t / BUBBLE_T), after = clamp((b.t - BUBBLE_T) / 0.4, 0, 1);
        b.m.position.set(b.a.x + (b.b.x - b.a.x) * k, b.a.y + (b.b.y + 0.6 - b.a.y) * k + 28 * k * (1 - k), b.a.z + (b.b.z - b.a.z) * k);
        b.m.scale.setScalar(after ? 1.3 + (BUBBLE_R - 1.3) * Math.sqrt(after) : 1.3);
        b.m.material.uniforms.uK.value = 1 - after;
      }
      for (const a of arcs.slice()) {
        const p = posOf(a.pid) || a;
        zigzag(a.m, p.x + 2, (p.y || 0) + 30, p.z + 2, p.x, (p.y || 0) + 0.6, p.z, 1.6);
        if ((a.t -= dt) <= 0) drop(arcs, a);
      }
    }

    /* ---------------- HUD ---------------- */
    let elA, elB, elName, elAim, elWarn, elInk, elPad;
    function paintSlot(el, s, t) {
      // 抽奖时图标轮着跳，停下来才是真的
      const k = s ? (s.roll > 0 ? ITEM_KEYS[Math.floor(t * 14) % ITEM_KEYS.length] : s.k) : '';
      if (el.__k !== k) { el.__k = k; el.firstElementChild.innerHTML = k ? itemIcon(k) : ''; }
      el.classList.toggle('has', !!s && s.roll <= 0);
      el.classList.toggle('roll', !!s && s.roll > 0);
    }
    function paintHud(t, me) {
      const s = slots[0], ready = s && s.roll <= 0;
      paintSlot(elA, s, t); paintSlot(elB, slots[1], t); paintSlot(elPad, s, t);
      setText(elName, ready ? ITEMS[s.k].n : '');
      // 要瞄准的道具：提前告诉你会打到谁
      let aim = '';
      if (ready && ITEMS[s.k].aim) {
        const a = near(NET.me, 1) || (s.k === 'missile' && near(NET.me, -1));
        aim = a ? '目标 ' + nameOf(a.pid) + ' · ' + Math.round(a.gap) + 'm' : '没有目标';
      } else if (ready) aim = ITEMS[s.k].d;
      setText(elAim, aim);
      let gap = Infinity;
      for (const m of missiles) if (m.to === NET.me && m.gap < gap) gap = m.gap;
      const warn = race.state === 'race' && gap < 900;
      elWarn.classList.toggle('on', warn);
      if (warn) {
        setText(elWarn, '导弹来袭 ' + Math.max(0, Math.round(gap / 5) * 5) + 'm');
        if (t - beepAt > clamp(gap / 500, 0.09, 0.45)) { beepAt = t; Sfx.blip(1320, 0.06, 0.09, 'square', 0); }
      }
      setStyle(elInk, 'opacity', me.ink > 0 ? Math.min(1, me.ink * 1.4, (INK_T - me.ink) * 6).toFixed(2) : '0');
    }

    /* ---------------- 开局 / 收场 ---------------- */
    function arm() {
      disarm();
      if (race.mode !== 'item') return;
      on = true;
      root = new THREE.Group();
      scene.add(root);
      layBoxes();
      if (!NET.room) Bots.start();
      // 倒计时里先把每种模型画一遍，免得第一次出现时卡一下编译着色器
      warm = new THREE.Group();
      warm.add(ItemModels.missile(), ItemModels.banana(), ItemModels.shell('shield'), ItemModels.shell('bubble'), ItemModels.beam());
      warm.traverse((o) => { o.frustumCulled = false; });
      const s = samples[14];
      warm.position.set(s.p.x, s.p.y + 0.5, s.p.z);
      warm.scale.setScalar(0.001);
      root.add(warm);
      document.body.classList.add('itemrace');
    }
    function disarm() {
      Bots.stop();
      if (!on) return;
      on = false;
      for (const pid in ghosts) if (ghosts[pid].car) { ghosts[pid].car.body.rotation.set(0, 0, 0); ghosts[pid].car.body.position.y = 0; }
      ItemModels.drop(root);
      root = warm = boxMesh = null;
      fx = {}; slots = [null, null];
      boxes = []; missiles = []; bubbles = []; bananas = []; arcs = [];
      outbox = []; evId = seen = 0;
      $('itFeed').innerHTML = '';
      $('itNote').className = '';
      elWarn.classList.remove('on');
      document.body.classList.remove('itemrace');
    }

    return {
      get on() { return on; },
      get slots() { return slots; }, get boxes() { return boxes; }, get bananas() { return bananas; }, get missiles() { return missiles; },
      arm, disarm, step, frame, fire, strike, fxOf, held, near, place, progNow, takeBox, netOut, netIn,
      use() {
        if (!on || race.state !== 'race' || held(NET.me)) return;
        const s = slots[0];
        if (!s || s.roll > 0) return;
        if (fire(NET.me, s.k)) slots = [slots[1], null];
      },
      swap() {
        if (!on || !slots[1]) return;
        slots.reverse();
        Sfx.blip(660, 0.05, 0.06, 'sine', 0);
      },
      bind() {
        elA = $('itA'); elB = $('itB'); elName = $('itName'); elAim = $('itAim'); elWarn = $('itWarn'); elInk = $('itInk'); elPad = $('tBoost');
        const tap = (el, fn) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
        tap(elA, this.use); tap(elB, this.swap);
      }
    };
  })();
