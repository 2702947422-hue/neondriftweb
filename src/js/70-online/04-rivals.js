
  /* =========================================================
     14d. 线上对战 · 对手的车
     位置来自 roomlive：每个采样带服务器时间和速度，渲染时推算到「此刻」再平滑修正，
     所以并排、超车看到的相对位置是准的，不会慢半拍，也不会一格一格跳。
     收不到实时位置时（旧版客户端、断网），退回按赛道进度估算。
     ========================================================= */
  let rivalGroup = null;
  const ghosts = {};              // pid -> 对手车（小地图也读它）
  let rivalBuildAt = 0;

  // 局内一键隐藏其他赛车（联网玩家 / AI / 影子共用 rivalGroup）。只藏模型和名牌，
  // 位置模拟、小地图、道具判定照常，恢复时不会跳位。偏好存本机。
  let hideRacers = false;
  try { hideRacers = localStorage.getItem('neondrift.hideRacers') === '1'; } catch (e) {}
  function setHideRacers(on) {
    hideRacers = !!on;
    try { localStorage.setItem('neondrift.hideRacers', hideRacers ? '1' : '0'); } catch (e) {}
    // 实际显隐由 updateGhosts 每帧按比赛状态统一写入，避免大厅里误显示
    return hideRacers;
  }
  function toggleHideRacers() { return setHideRacers(!hideRacers); }

  function makeNameSprite(text, color) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const x = c.getContext('2d');
    x.font = 'bold 28px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const w = Math.min(248, x.measureText(text).width + 34);
    x.fillStyle = 'rgba(6,10,20,.62)';
    x.beginPath();
    x.roundRect(128 - w / 2, 8, w, 46, 12);
    x.fill();
    x.strokeStyle = color;
    x.lineWidth = 2;
    x.stroke();
    x.fillStyle = '#ffffff';
    x.fillText(text, 128, 32);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.scale.set(4.4, 1.1, 1);
    sp.position.y = 2.55;
    return sp;
  }

  function rivalModel(m) {
    const k = normalizeRetiredCar(m || 'g');
    if (CAR_SPEC[k]) return k;
    return normalizeRetiredCar(Object.keys(CAR_SPEC).find((x) => m && x.startsWith(m)) || 'g');   // 旧客户端的车型名被截成 4 位
  }

  /* 按对方的车型和颜色造一台真车：借用整车管线建出来，克隆走，再把自己的车原样建回去 */
  function buildRivalBody(model, color) {
    const looks = carLooks, keep = { model: carState.model };
    for (const k in lookResolved(model)) keep[k] = carState[k];
    const own = [];
    let out = null;
    thumbBusy = true;
    try {
      carLooks = {};              // 别把自己的改装档案套到对手车上
      carState.model = model;
      Object.assign(carState, lookResolved(model), { color });
      buildCar(color);
      applyEvoPaint(); applyEvoBake(); applyModelPaints();
      carGroup.position.set(0, 0, 0);
      carGroup.rotation.set(0, 0, 0);
      const body = carGroup.clone(true);
      const twin = (o) => cloneCounterpart(carGroup, o, body);
      const spin = wheels.map((w) => ({ spin: twin(w.spin), pivot: twin(w.pivot), front: w.front, r: w.r || carSpec.wheelR }))
        .concat(evoWheels.map((w) => ({ spin: twin(w), r: 0.33 }))).filter((w) => w.spin);
      const shell = twin(carShell) || body;

      // 灯光、尾焰、光束这些由玩家操作驱动的特效不带走
      const drop = [];
      body.traverse((o) => {
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        if (!o.visible || o.isLight || o.isSprite || (m && m.transparent && m.blending === THREE.AdditiveBlending)) drop.push(o);
      });
      drop.forEach((o) => { if (o.parent) o.parent.remove(o); });
      batchStatic(body, new Set(spin.flatMap((w) => [w.pivot, w.spin]).filter(Boolean).concat(shell)), 0);

      // 材质换成自己的一份：主车的材质每帧都在被改（刹车灯、喷绘矩阵）
      const mats = new Map(), livery = [];
      const copy = (m) => {
        if (m === lampGlowMat) return rivalGlowMat;
        if (!m || m.isShaderMaterial) return m;
        if (!mats.has(m)) {
          const c = m.userData && m.userData.liverySetup ? cloneLiveryMaterial(m) : cloneBodyMaterial(m);
          if (c.userData.liveryU && c.userData.liveryU.uCarInv) livery.push(c.userData.liveryU.uCarInv.value);
          mats.set(m, c);
          own.push(c);
        }
        return mats.get(m);
      };
      body.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material); });
      // 小零件（螺丝、铭牌、格栅条、轮辐内侧……）单独记下来，离远了不画
      body.updateMatrixWorld(true);
      const small = [], size = new THREE.Sphere();
      body.traverse((o) => {
        if (!o.isMesh) return;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        if (size.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld).radius < 0.32) small.push(o);
      });
      out = { body, shell, wheels: spin, livery, own, small, far: false };
    } finally {
      carLooks = looks;
      Object.assign(carState, keep);
      thumbBusy = false;
      restoreCarNow();
      applyEvoPaint(); applyEvoBake(); applyModelPaints();
    }
    return out;
  }

  function disposeRivalBody(o) {
    if (!o.car) return;
    o.g.remove(o.car.body);
    o.car.body.traverse((n) => {
      if (n.geometry && !n.isSprite && !n.geometry.userData.sharedModel) n.geometry.dispose();
    });
    o.car.own.forEach((m) => m.dispose());
    o.car = null;
  }

  /* 大厅里的车图：对方刷过漆就照着他的车拍一张；出厂色直接用预制图 */
  function rivalThumb(car, model, color) {
    const looks = carLooks;
    carLooks = {};
    const stock = lookResolved(model).color;
    carLooks = looks;
    if (String(stock).toLowerCase() === color.toLowerCase() && CAR_THUMBS[model]) return null;
    // 喷绘按车壳坐标对齐，拍照时车停在原点
    car.body.updateMatrixWorld(true);
    _rivalInv.copy(car.shell.matrixWorld).invert().multiply(car.body.matrixWorld);
    for (const m of car.livery) m.copy(_rivalInv);
    try { return shootThumb(car.body); } catch (e) { return null; }
  }

  function setRivalTag(o, name, color) {
    if (o.tag) { o.g.remove(o.tag); o.tag.material.map.dispose(); o.tag.material.dispose(); }
    o.tag = makeNameSprite(name, color);
    o.g.add(o.tag);
    o.name = name;
    o.color = color;
  }

  function rivalFor(p) {
    let o = ghosts[p.pid];
    if (!o) {
      if (!rivalGroup) {
        rivalGroup = new THREE.Group();
        rivalGroup.visible = false;
        THREE.Object3D.prototype.add.call(scene, rivalGroup);
      }
      const g = new THREE.Group();
      g.rotation.order = 'YXZ';
      rivalGroup.add(g);
      o = ghosts[p.pid] = { g, tag: null, car: null, key: '', prog: 0, at: 0, s: null, yawRate: 0, turn: 0, placed: false };
    }
    const color = hexOf(p.color, '#5df3ff');
    if (o.color !== color || o.name !== p.name) setRivalTag(o, p.name, color);
    return o;
  }

  /* 车身提前在大厅里造好，一次只造一台；高模没下载过就顺便下载，来不及就先用不必下载的程序车 F12 顶上 */
  function prepareRivals() {
    if (NET.sit && NET.raceId) return;
    const racing = race.state === 'race' || race.state === 'pause' || race.state === 'finish';
    const lead = NET.goAt - serverTime();
    for (const p of fieldPlayers()) {
      if (p.pid === NET.me || p.wait) continue;
      const o = rivalFor(p), model = rivalModel(p.model), glb = thumbModelOf(model);
      const waiting = !!glb && !glb.ready;
      if (waiting && !glb.loading && !glb.failed && !racing) glbLoaderOf(model)();
      const key = model + o.color + (waiting ? '~' : '');
      if (o.key === key || thumbBusy) continue;
      // 比赛中重建整车会卡一下，除非对方现在连车都没有
      if (o.car && (racing || (race.state === 'countdown' && lead < 1500))) continue;
      const t = performance.now();
      if (t - rivalBuildAt < 350 && !racing) return;
      rivalBuildAt = t;
      const car = buildRivalBody(waiting ? 'f12' : model, o.color);
      disposeRivalBody(o);
      o.car = car;
      o.key = key;
      o.thumb = waiting || racing || !NET.room ? null : rivalThumb(car, model, o.color);
      o.thumbKey = model + o.color;
      o.g.add(car.body);
      if ($('lobby').classList.contains('on')) paintLobby();
      return;
    }
  }

  function removeRival(pid) {
    const o = ghosts[pid];
    disposeRivalBody(o);
    if (o.tag) { o.tag.material.map.dispose(); o.tag.material.dispose(); }
    rivalGroup.remove(o.g);
    delete ghosts[pid];
  }
  function clearRivals() { Object.keys(ghosts).forEach(removeRival); }
  function resetRivals() {
    for (const k in ghosts) Object.assign(ghosts[k], { prog: 0, at: 0, s: null, yawRate: 0, turn: 0, placed: false });
  }

  const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  function rivalSamples(list) {
    for (const q of list) {
      const o = ghosts[q.pid];
      if (!o || q.at <= o.at || !Array.isArray(q.p)) continue;
      const [x, y, z, yaw, vx, vz] = q.p;
      const dt = (q.at - o.at) / 1000;
      const near = o.s && dt < 1;
      o.yawRate = near ? clamp(wrapPi(yaw - o.s.yaw) / dt, -3, 3) : 0;
      // 行进方向的转弯速率：和车头朝向分开算，漂移时车头甩出去、路线还是照弯走
      o.turn = near && Math.hypot(vx, vz) > 4 && Math.hypot(o.s.vx, o.s.vz) > 4
        ? clamp(wrapPi(Math.atan2(vx, vz) - Math.atan2(o.s.vx, o.s.vz)) / dt, -2.5, 2.5) : 0;
      // 高度直接用对方报上来的路面高度，坡上再按升降速度往前推
      o.s = { x, y, z, yaw, vx, vz, vy: near ? clamp((y - o.s.y) / dt, -20, 20) : 0 };
      o.at = q.at;
      const p = NET.players.find((n) => n.pid === q.pid);
      if (p && !p.fin) p.prog = q.prog;
    }
  }

  function worldAtProg(prog) {
    const fi = (((prog % 1) + 1) % 1) * N_SAMPLES;
    const i0 = Math.floor(fi) % N_SAMPLES, k = fi - Math.floor(fi);
    const a = samples[i0], b = samples[(i0 + 1) % N_SAMPLES];
    if (!a || !b) return null;
    return {
      x: a.p.x + (b.p.x - a.p.x) * k, y: a.p.y + (b.p.y - a.p.y) * k, z: a.p.z + (b.p.z - a.p.z) * k,
      tx: a.t.x + (b.t.x - a.t.x) * k, tz: a.t.z + (b.t.z - a.t.z) * k,
      lx: a.left.x, lz: a.left.z,
      slope: (b.p.y - a.p.y) / (trackLength / N_SAMPLES)
    };
  }

  function updateGhosts(dt) {
    if (NET.room || Bots.list.length) prepareRivals();
    if (!rivalGroup) return;
    const show = fieldOn() && (inRace() || race.state === 'finish');
    rivalGroup.visible = show && !hideRacers;
    if (!show) return;
    const laps = race.totalLaps, now = serverTime(), alive = {};
    for (const p of fieldPlayers()) {
      if (p.pid === NET.me || p.wait) continue;
      const o = rivalFor(p);
      alive[p.pid] = 1;
      const age = (now - o.at) / 1000, live = !!o.s && age < 1.6;
      let vx = 0, vy = 0, vz = 0, tx, ty, tz, yaw, slope = 0;
      if (live) {
        const s = o.s, e = clamp(age, 0, 0.6);
        // 沿弧线往前推，而不是沿切线：弯里不会先冲出去再被拉回来
        const h = o.turn * e, ch = Math.cos(h / 2), sh = Math.sin(h / 2), c = Math.cos(h), n = Math.sin(h);
        tx = s.x + (s.vx * ch + s.vz * sh) * e; tz = s.z + (s.vz * ch - s.vx * sh) * e;
        vx = s.vx * c + s.vz * n; vz = s.vz * c - s.vx * n;
        yaw = s.yaw + o.yawRate * Math.min(e, 0.25);
        o.prog = p.fin ? o.prog : p.prog;
        const w = worldAtProg(o.prog + Math.hypot(vx, vz) * e / trackLength);
        vy = s.vy;
        ty = s.y + vy * e;
        slope = w ? w.slope * Math.sign(Math.sin(yaw) * w.tx + Math.cos(yaw) * w.tz) : 0;
      } else {
        const step = (Math.min(laps - 0.001, p.prog) - o.prog) * Math.min(1, dt * 4);
        o.prog += step;
        const w = worldAtProg(o.prog + 6 / N_SAMPLES * (p.prog > 0 ? 0 : 1));
        if (!w) continue;
        const lane = o.lane == null ? gridLane(p.slot) : o.lane;
        tx = w.x + w.lx * lane; ty = w.y; tz = w.z + w.lz * lane;
        yaw = Math.atan2(w.tx, w.tz);
        slope = w.slope;
        if (dt > 0) { const v = step * trackLength / dt; vx = Math.sin(yaw) * v; vz = Math.cos(yaw) * v; }
      }
      const pos = o.g.position;
      // 太远就直接到位（刚出现、断线回来），否则先按速度走，再把误差慢慢磨平
      if (!o.placed || Math.hypot(tx - pos.x, tz - pos.z) > 30) {
        pos.set(tx, ty, tz);
        o.g.rotation.y = yaw;
        o.placed = true;
      } else {
        const k = 1 - Math.exp(-dt * 9);
        if (live) { pos.x += vx * dt; pos.y += vy * dt; pos.z += vz * dt; }
        pos.x += (tx - pos.x) * k; pos.y += (ty - pos.y) * k; pos.z += (tz - pos.z) * k;
        o.g.rotation.y += wrapPi(yaw - o.g.rotation.y) * k;
      }
      o.g.rotation.x += (-Math.atan(slope) - o.g.rotation.x) * Math.min(1, dt * 8);
      // 跑完又收不到位置的车不留在赛道上挡视线
      o.g.visible = live || !p.fin;
      // 名牌：远处放大到能看清，贴身时缩小，不挡视线
      const dist = camera.position.distanceTo(pos), near = clamp(dist / 26, 0.42, 2.4);
      if (o.car && o.car.far !== dist > (o.car.far ? 26 : 30)) {
        o.car.far = !o.car.far;
        for (const m of o.car.small) m.visible = !o.car.far;
      }
      o.tag.scale.set(4.4 * near, 1.1 * near, 1);
      o.tag.position.y = 1.75 + 0.6 * near;
      animateRival(o, Math.sin(o.g.rotation.y) * vx + Math.cos(o.g.rotation.y) * vz, dt);
    }
    for (const pid in ghosts) if (!alive[pid]) removeRival(pid);
  }

  const _rivalInv = new THREE.Matrix4();
  function animateRival(o, speed, dt) {
    if (!o.car) return;
    const steer = clamp(o.yawRate * 0.35, -0.4, 0.4);
    for (const w of o.car.wheels) {
      w.spin.rotation.x += speed * dt / w.r;
      if (w.front && w.pivot) w.pivot.rotation.y += (steer - w.pivot.rotation.y) * Math.min(1, dt * 10);
    }
    if (o.car.livery.length) {
      o.g.updateMatrixWorld(true);
      _rivalInv.copy(o.car.shell.matrixWorld).invert();
      for (const m of o.car.livery) m.copy(_rivalInv);
    }
  }
