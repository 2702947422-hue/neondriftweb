
  /* =========================================================
     10. 摄像机
     ---------------------------------------------------------
     镜头挂在「画面上的车」身上：只对 朝向 / 距离 / 高度 / 俯仰 / 视野 这几个量做弹簧，
     从不在世界坐标里追车。这样车速再快也不会被甩远，帧长忽长忽短车也不会在画面里抖。
     每种视角只负责算出自己的机位（pose），切换、开场、冲线都是在两个机位之间过渡。
     机位：x/y/z 相对车的位置，yaw/pitch/roll 朝向，fov 视野。
     角度约定同 forwardOf：yaw 增大 = 往画面左边转。
     ========================================================= */
  const CamRig = (() => {
    const CHASE = {
      chase: { dist: 6.7, high: 2.35, tilt: -0.118, fov: 57, gain: 15, yawW: 10.5, bend: 0.42 },
      far:   { dist: 10.8, high: 4.15, tilt: -0.190, fov: 54, gain: 11, yawW: 8.0, bend: 0.36 }
    };
    const INTRO = 2.2;                       // 倒计时里绕到车尾用的秒数，留最后一秒多给玩家看路
    // 系统关了动画的玩家：去掉倾斜，震动、冲击和开场环绕收到很小；车速带来的视野变化是速度反馈，照常保留
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const ease = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
    const euler = new THREE.Euler(0, 0, 0, 'YXZ'), local = new THREE.Vector3();

    // 临界阻尼弹簧的精确解：不过冲，跟帧长无关
    const make = () => ({ x: 0, v: 0 });
    function spring(s, to, w, dt) {
      const e = Math.exp(-w * dt), d = s.x - to, t = (s.v + w * d) * dt;
      s.x = to + (d + t) * e;
      s.v = (s.v - w * t) * e;
      return s.x;
    }
    const springYaw = (s, to, w, dt) => spring(s, s.x + wrap(to - s.x), w, dt);

    const S = { yaw: make(), topYaw: make(), bend: make(), slope: make(), fov: make(), pull: make(), lift: make(), bob: make(), roll: make(), spd: make(), tun: make() };
    const car = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
    const road = { bend: 0, slope: 0 };
    let view = '', from = null, mix = 1, mixT = 0.45, last = null, lastY = 0, air = 0, airV = 0, fired = 0, finT = 0, finSide = 1, backWas = false, lens = null, phase = '';

    // 车在画面上的位置（物理步之间插过值的），不是物理位置
    function readCar() {
      const c = carState, g = carGroup;
      const ok = g && Math.abs(g.position.x - c.pos.x) < 3 && Math.abs(g.position.z - c.pos.z) < 3;
      car.x = ok ? g.position.x : c.pos.x;
      car.y = ok ? g.position.y : (c.pos.y || 0);
      car.z = ok ? g.position.z : c.pos.z;
      // 朝向自己插值，不读车身节点：道具赛中招时车身会原地打转，镜头不能跟着转
      const moving = race.state === 'race' || race.state === 'finish' || race.state === 'pause';
      car.yaw = moving && c.ry0 != null ? c.ry0 + (c.yaw - c.ry0) * clamp(physAcc * 120, 0, 1) : c.yaw;
      car.pitch = ok ? -g.rotation.x : 0;
    }

    // 往前看一段路：弯有多急、坡有多陡。只看路本身的走向，不看车头，玩家左右修方向时镜头不会跟着晃
    function readRoad(speed) {
      const n = N_SAMPLES, i0 = carState.idx, a = samples[i0], yaw0 = Math.atan2(a.t.x, a.t.z);
      const step = trackLength / n;
      const along = (car.x - a.p.x) * a.t.x + (car.z - a.p.z) * a.t.z;
      const reach = (clamp(16 + speed * 0.62, 16, 62) + clamp(along, -step, step)) / step;
      const k = Math.floor(reach), f = reach - k;
      const b = samples[(i0 + k) % n].p, d = samples[(i0 + k + 1) % n].p;
      const dx = lerp(b.x, d.x, f) - a.p.x, dz = lerp(b.z, d.z, f) - a.p.z;
      const facing = Math.cos(car.yaw - yaw0);                     // 逆行、打横时不替玩家看弯
      road.bend = wrap(Math.atan2(dx, dz) - yaw0) * clamp((facing - 0.35) / 0.4, 0, 1);
      const rise = (lerp(b.y || 0, d.y || 0, f) - (a.p.y || 0)) / Math.max(8, Math.hypot(dx, dz));
      road.slope = Math.atan(clamp(lerp(carState.roadSlope || 0, rise, 0.55), -0.4, 0.4)) * facing;
    }

    function reset() {
      readCar(); readRoad(0);
      for (const k in S) S[k].x = S[k].v = 0;
      S.yaw.x = S.topYaw.x = car.yaw;
      S.slope.x = road.slope;
      S.fov.x = CHASE.chase.fov;
      view = currentCamView().id;
      from = last = null; mix = 1; lastY = car.y; air = airV = fired = finT = 0; backWas = false; lens = null;
    }

    // 所有视角共用的那几个量，每帧推进一次
    function advance(dt) {
      const c = carState, speed = Math.hypot(c.vel.x, c.vel.z), quiet = calm.matches ? 0.4 : 1;
      readRoad(speed);
      const sr = spring(S.spd, clamp(speed / PHYS.maxSpeed, 0, 1.4), 6, dt);
      const slide = c.slide || 0;
      // 漂移时镜头偏向车实际在走的方向：既看得见车身甩出的角度，也看得见出口
      const slip = Math.atan2(c.vLat, Math.max(6, c.vLong)) * clamp((c.vLong - 4) / 8, 0, 1);
      const head = car.yaw + clamp(slip, -0.8, 0.8) * lerp(0.2, 0.58, slide);
      springYaw(S.yaw, head, (CHASE[view] || CHASE.chase).yawW, dt);
      springYaw(S.topYaw, head, 4.2, dt);
      spring(S.bend, clamp(road.bend, -0.55, 0.55) * clamp((speed - 5) / 18, 0, 1), 5.2, dt);
      spring(S.slope, road.slope, 6, dt);

      // 视野跟车速走；氮气、喷射、弹射再撑开一截，点火那一下给个冲劲
      const boosting = race.state === 'race' && input.boost && c.boost > 0 && !c.boostLock;
      const thrust = Math.max(c.launchT > 0 ? c.launchT / Math.max(0.01, c.launchDur) : 0, c.burstT > 0 ? 0.55 + 0.45 * c.burstT / Math.max(0.01, c.burstDur) : 0);
      const kick = Math.max(c.launchT || 0, c.burstT || 0);
      if (kick > fired + 0.1) S.fov.v += 42 * quiet;
      fired = kick;
      const def = CHASE[view] || CHASE.chase;
      const wide = def.fov + (def.gain * smoothstep(sr) + 4 * Math.max(0, sr - 1) + (boosting ? 4.5 : 0) + 6.5 * thrust);
      spring(S.fov, wide, wide > S.fov.x ? 6.5 : 3.2, dt);
      // 加速时车往前窜一点，刹车时贴上来一点
      spring(S.pull, clamp(carAccelS * 0.015, -0.55, 1.0), 5.2, dt);
      // 压弯：往弯里轻轻倾一点
      const turn = wrap(car.yaw - (advance.yaw == null ? car.yaw : advance.yaw)) / Math.max(dt, 1e-3);
      advance.yaw = car.yaw;
      spring(S.roll, clamp(turn * speed * 0.00055, -0.032, 0.032) * (calm.matches ? 0 : 1), 4, dt);

      // 上下：坡道刚性跟随；飞起来时镜头只跟一部分，车会从画面里「升」起来，落地再沉一下
      const dy = car.y - lastY, flying = c.airH > 0.15;
      // 贴地时实际高差和按坡度推算的总差一点点（坡度一段路一个值），3 厘米以内不理会，不然镜头跟着路段一颤一颤
      const expect = Math.sin(Math.atan(c.roadSlope || 0)) * (c.vel.x * (c.roadTX || 0) + c.vel.z * (c.roadTZ || 0)) * dt;
      if (Math.abs(dy) > 5) S.bob.x = S.bob.v = 0;
      else S.bob.x = clamp(S.bob.x - (flying ? dy * (dy > 0 ? 0.55 : 0.3) : dy - expect - clamp(dy - expect, -0.03, 0.03)), -1.2, 1.2);
      if (!flying && air > 0.25) S.bob.v -= Math.min(3.4, Math.abs(airV) * 0.3) * quiet;
      air = flying ? air + dt : 0;
      airV = c.vy || 0;
      lastY = car.y;
      spring(S.bob, 0, flying ? 3.2 : 7.5, dt);
      const inTun = THEME.id === 'akina' && AKINA.inTunnel(c.idx);
      spring(S.tun, inTun ? 1 : 0, 5, dt);
      return sr;
    }

    // 机位不出赛道走廊、不钻山坡；被挤开时重新对准车，顺便回报抬高了多少
    // orbit：冲线环绕用，允许探出护栏一点；被挤近了就升高俯拍，并且始终正对着车
    function contain(p, dt, orbit) {
      let x = car.x + p.x, z = car.z + p.z;
      const hit = projectRoad({ x, z }, carState.idx, car.y);
      const off = Math.hypot(x - hit.x, z - hit.z), lim = HALF_W + (orbit ? 2.8 : 1.3 + clamp((p.y - 2.8) * 0.9, 0, 3));      // 机位越高，越过护栏也不碍事
      if (off > lim) { x = hit.x + (x - hit.x) * lim / off; z = hit.z + (z - hit.z) * lim / off; }
      let floor = hit.y + 1.0;
      if (THEME.elev) floor = Math.max(floor, (THEME.id === 'akina' ? akinaHeight : KIT.h)(x, z) + 1.2);
      const need = Math.max(0, floor - (car.y + p.y), orbit ? (5.2 - Math.hypot(x - car.x, z - car.z)) * 0.9 : 0);
      spring(S.lift, need, need > S.lift.x ? 16 : 3, dt);
      let y = Math.max(car.y + p.y + S.lift.x, floor - 0.4);
      if (THEME.id === 'akina') {
        local.set(x, y, z);
        AKINA.cave(local, carState.idx);
        x = local.x; y = local.y; z = local.z;
      }
      const nx = x - car.x, ny = y - car.y, nz = z - car.z;
      const flat = Math.max(2, Math.hypot(nx, nz)), aim = orbit ? 1 : 0.75;
      p.yaw += wrap(Math.atan2(-nx, -nz) - Math.atan2(-p.x, -p.z)) * aim;
      p.pitch -= (Math.atan(ny / flat) - Math.atan(p.y / Math.max(2, Math.hypot(p.x, p.z)))) * aim;
      p.x = nx; p.y = ny; p.z = nz;
      return p;
    }

    // 跟车机位。turn：绕车转多少（0 = 车尾，π = 车头）；near：离车的倍数
    function chasePose(def, sr, dt, turn, near, high) {
      const big = carSpec || { camBack: 0, camHeight: 0 };
      const fov = S.fov.x, yaw = S.yaw.x + (turn || 0);
      // 视野撑开的同时把镜头往前推：车在画面里大小基本不变，变的是两边的路往后飞
      const dolly = Math.pow(Math.tan(def.fov * Math.PI / 360) / Math.tan(fov * Math.PI / 360), 0.6);
      const dist = ((def.dist + big.camBack * 0.8) * (1 + 0.2 * sr) * dolly + S.pull.x) * (near || 1);
      const up = (def.high + big.camHeight * 0.6 + sr * 0.3) * (high || 1);
      const s = S.slope.x * Math.cos(turn || 0), bend = S.bend.x * def.bend * (turn ? 0 : 1);
      return contain({
        x: -Math.sin(yaw) * dist, y: up - Math.tan(s) * dist * 0.85 + S.bob.x, z: -Math.cos(yaw) * dist,
        yaw: yaw + bend, pitch: def.tilt + s * 0.9 - Math.atan(S.bob.x / dist) * 0.4, roll: S.roll.x, fov
      }, dt);
    }

    // 车头视角架在前挡风上沿，低头能看到自己的机盖。车壳高矮差很多，直接从上往下量
    function measureLens() {
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), up = new THREE.Vector3(0, 1, 0);
      const list = [];
      carGroup.updateMatrixWorld(true);
      carGroup.traverse((o) => {
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        if (o.isMesh && o.visible && m && m.visible !== false && m.blending === THREE.NormalBlending) list.push(o);
      });
      const z = 0.45;
      let top = 0;
      for (const dz of [-0.15, 0.1, 0.35]) for (const dx of [-0.3, 0, 0.3]) {
        local.set(dx, 4, z + dz).applyAxisAngle(up, car.yaw);
        ray.set(local.add(carGroup.position), down);
        ray.far = 4;
        const h = ray.intersectObjects(list, false)[0];
        if (h) top = Math.max(top, h.point.y - car.y);
      }
      return { group: carGroup, n: list.length, z, y: clamp(top || 1.15, 0.8, 2.2) + 0.13 };
    }

    function hoodPose(sr) {
      if (!lens || lens.group !== carGroup) lens = measureLens();
      const cp = Math.cos(car.pitch), sp = Math.sin(car.pitch);
      const fwd = lens.z * cp - lens.y * sp, up = lens.y * cp + lens.z * sp;
      const slip = Math.atan2(carState.vLat, Math.max(6, carState.vLong)) * (carState.slide || 0);
      return {
        x: Math.sin(car.yaw) * fwd, y: up, z: Math.cos(car.yaw) * fwd,
        yaw: car.yaw + clamp(slip, -0.5, 0.5) * 0.45 + S.bend.x * 0.26, pitch: car.pitch - 0.075, roll: S.roll.x * 0.8,
        fov: S.fov.x + 8
      };
    }

    function topPose(sr, dt) {
      const yaw = S.topYaw.x, back = 11, up = 19 + sr * 6, ahead = 2.5 + sr * 6;
      const p = {
        x: -Math.sin(yaw) * back, y: up, z: -Math.cos(yaw) * back,
        yaw: yaw + S.bend.x * 0.2, pitch: -Math.atan(up / (back + ahead)), roll: 0, fov: 50 + sr * 5
      };
      // 隧道里没有俯视的高度：降到跟车机位
      return S.tun.x > 0.002 ? blend(p, chasePose(CHASE.far, sr, dt), S.tun.x) : p;
    }

    // 绕车时从哪边走：车靠哪边的墙，就从另一边绕，镜头总在路中央那一侧
    function openSide() {
      const s = samples[carState.idx];
      return (car.x - s.p.x) * s.left.x + (car.z - s.p.z) * s.left.z > 0 ? -1 : 1;
    }

    // 冲线后绕着车走半圈停在车头侧前方，再慢慢转
    function finishPose(dt) {
      if (!finT) finSide = openSide();
      finT += dt;
      const turn = finSide * (2.45 * ease(finT / 3.4) + finT * 0.03), yaw = car.yaw + turn;
      const big = carSpec || { camBack: 0, camHeight: 0 }, dist = 6.6 + big.camBack, up = 1.55 + big.camHeight * 0.5 + 0.7 * Math.sin(Math.PI * ease(finT / 3.4));
      const s = S.slope.x * Math.cos(turn);
      return contain({
        x: -Math.sin(yaw) * dist, y: up - Math.tan(s) * dist, z: -Math.cos(yaw) * dist,
        yaw, pitch: -Math.atan((up - 0.75) / dist) + s, roll: 0, fov: 46
      }, dt, true);
    }

    // 两个机位都在车外时，混的是「车偏离画面中心多少」，过渡途中车始终留在画面里；有一头在车上（车头视角）就直接混朝向
    function blend(a, b, k) {
      const p = { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k), roll: lerp(a.roll, b.roll, k), fov: lerp(a.fov, b.fov, k) };
      const flat = (q) => Math.hypot(q.x, q.z), toCar = (q) => Math.atan2(-q.x, -q.z), drop = (q) => -Math.atan2(q.y, flat(q));
      if (Math.min(flat(a), flat(b), flat(p)) > 2.5) {
        p.yaw = toCar(p) + lerp(wrap(a.yaw - toCar(a)), wrap(b.yaw - toCar(b)), k);
        p.pitch = drop(p) + lerp(a.pitch - drop(a), b.pitch - drop(b), k);
      } else {
        p.yaw = a.yaw + wrap(b.yaw - a.yaw) * k;
        p.pitch = lerp(a.pitch, b.pitch, k);
      }
      return p;
    }
    // 过渡期间车还在跑、还在转：起点机位按车身坐标记，跟着车走
    function turnPose(p, a) {
      const s = Math.sin(a), c = Math.cos(a);
      return { ...p, x: p.x * c + p.z * s, z: p.z * c - p.x * s, yaw: p.yaw + a };
    }
    function startMix(sec) { if (last) { from = last; mix = 0; mixT = sec; } }

    function put(p) {
      // 横向视野两头都有底线：竖屏不能窄得看不见弯，超宽屏不能宽得两边拉花
      const half = (deg) => Math.tan(deg * Math.PI / 360) / camera.aspect;
      const t = clamp(Math.tan(p.fov * Math.PI / 360), half(52), Math.max(half(52), half(116)));
      const fov = Math.atan(t) * 360 / Math.PI;
      // 震动只转镜头不挪机位，不会把镜头震进墙里；轻微的碰擦几乎不动，重撞才明显
      const k = Math.pow(Math.min(1, shake), 1.6) * (calm.matches ? 0.2 : 1), ts = nowSec();
      const n = (a, b, o) => Math.sin(ts * a + o) * 0.62 + Math.sin(ts * b + o * 2.3) * 0.38;
      camera.position.set(car.x + p.x, car.y + p.y, car.z + p.z);
      euler.set(p.pitch + n(37, 61, 0.4) * k * 0.017, p.yaw + Math.PI + n(31, 53, 2.1) * k * 0.012, p.roll + n(27, 47, 4.2) * k * 0.022);
      camera.quaternion.setFromEuler(euler);
      if (Math.abs(fov - camera.fov) > 0.003) { camera.fov = fov; camera.updateProjectionMatrix(); }
    }

    function update(realDt) {
      const state = race.state, finish = state === 'finish';
      if (camSnap) { camSnap = false; reset(); }
      const dt = state === 'pause' ? 0 : realDt;
      readCar();
      const sr = dt > 0 ? advance(dt) : S.spd.x;

      // 回头看：直接切，不做过渡，松手就回来
      const back = state === 'race' && !!input.look;
      if (back) { backWas = true; put(chasePose(CHASE.chase, sr, dt, Math.PI, 1.05, 1.05)); return; }
      if (backWas) { backWas = false; mix = 1; }

      const id = finish ? 'finish' : currentCamView().id;
      if (id !== view) { view = id; startMix(finish ? 1.5 : 0.45); lens = null; }
      if (state !== phase) { if (phase === 'countdown') lens = null; phase = state; }      // 高模可能在倒计时里才装上，开跑时重新量一次
      let p = view === 'finish' ? finishPose(dt) : view === 'hood' ? hoodPose(sr) : view === 'top' ? topPose(sr, dt) : chasePose(CHASE[view], sr, dt);

      // 倒计时：独自发车时从车头侧前方低机位绕到车尾；旁边停着对手就改成从高处落下来，不然会穿过别人的车
      if (state === 'countdown') {
        const k = ease((3.3 - race.countdownT) / INTRO), r = 1 - k;
        if (k < 1) {
          const crowd = rankOnly(race.mode) || (NET.raceId && !NET.sit);
          const q = crowd ? chasePose(CHASE.chase, 0, dt, 0.35 * r, 1 + 0.9 * r, 1 + 2.3 * r)
            : chasePose(CHASE.chase, 0, dt, (calm.matches ? 0.6 : 2.5) * openSide() * r, 1 - 0.16 * r, 1 - 0.58 * r + 0.25 * Math.sin(Math.PI * k));
          q.pitch += (crowd ? -0.26 : 0.085) * r;
          q.fov = lerp(crowd ? 52 : 46, q.fov, k);
          p = view === 'chase' ? q : blend(q, p, ease((k - 0.55) / 0.45));
        }
      }
      if (mix < 1) {
        mix = Math.min(1, mix + realDt / mixT);
        const k = ease(mix), a = turnPose(from, car.yaw);
        const cross = (a.x * p.x + a.z * p.z < 0 || view === 'hood') ? 1 : 0;      // 要越过车顶的切换，中途抬高一点
        p = blend(a, p, k);
        if (!finish) p.y += cross * Math.sin(Math.PI * k) * 0.9;
      }
      last = turnPose(p, -car.yaw);
      put(p);
    }
    return { update };
  })();

  function updateCamera(dt) {
    if (camOverride) {
      camera.position.set(camOverride.px, camOverride.py, camOverride.pz);
      camera.lookAt(camOverride.lx, camOverride.ly, camOverride.lz);
      camera.updateProjectionMatrix();
    } else if (race.state === 'menu') menuCamera(dt);
    else CamRig.update(dt);
  }

  // 开场门和主页面：低机位慢慢绕车
  function menuCamera(dt) {
    const c = carState;
    menuT += dt;
    // 开场门：车占画面主体（竖屏时把车顶到上半屏，给下面的卡片让位）
    const portrait = camera.aspect < 1;
    // 环绕速度 0.085 rad/s，约 74 秒一圈：在主页面上正好是盐湖从黄昏到深夜再回来
    const a = menuT * 0.085 + (GATING ? 0.92 : 0.6);
    const rad = GATING ? (portrait ? 10.6 : 8.8) : (carSpec ? carSpec.menuRad : 11.5);
    const px = c.pos.x + Math.sin(a) * rad;
    const pz = c.pos.z + Math.cos(a) * rad;
    const py = GATING ? (portrait ? 1.25 + Math.sin(menuT * 0.32) * 0.10 : 1.85 + Math.sin(menuT * 0.32) * 0.12)
      : 2.3 + Math.sin(menuT * 0.21) * 0.35;      // 主页面机位放低：地平线落在画面中部，卡片四周才看得到天和倒影
    // 把车身推向画面右侧，左侧留给菜单面板（门页：宽屏靠右让卡片，竖屏居中偏上）
    const lookY = GATING ? (portrait ? 0.42 : 0.98) : 1.45;
    const dir = new THREE.Vector3(c.pos.x - px, lookY - py, c.pos.z - pz).normalize();
    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    const side = GATING ? (camera.aspect < 1.25 ? 0 : -2.5) : -5.6;
    camera.position.set(px, py, pz);
    camera.lookAt(c.pos.x + right.x * side, lookY, c.pos.z + right.z * side);
    camera.fov = lerp(camera.fov, 50, 0.06);
    camera.updateProjectionMatrix();
  }
