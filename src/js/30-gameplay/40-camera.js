
  /* =========================================================
     10. 摄像机
     ========================================================= */
  let camDrift = 0;                // 漂移时镜头相对车头的偏角（弧度，平滑过）
  function updateCamera(dt, t) {
    const c = carState;

    if (camOverride) {
      camera.position.set(camOverride.px, camOverride.py, camOverride.pz);
      camera.lookAt(camOverride.lx, camOverride.ly, camOverride.lz);
      camera.updateProjectionMatrix();
      return;
    }

    if (race.state === 'menu' || race.state === 'finish') {
      menuT += dt;
      // 开场门：低机位慢慢绕车的特写，车占画面主体（竖屏时把车顶到上半屏，给下面的卡片让位）
      const portrait = camera.aspect < 1;
      const gateA = menuT * 0.085 + 0.92;
      // 环绕速度 0.085 rad/s，约 74 秒一圈：在主页面上正好是盐湖从黄昏到深夜再回来
      const a = GATING ? gateA : menuT * 0.085 + 0.6;
      const atMenu = race.state === 'menu';
      const rad = GATING ? (portrait ? 10.6 : 8.8)
        : (race.state === 'finish' ? 12 + Math.sin(menuT * 0.3) * 2 : (carSpec ? carSpec.menuRad : 11.5));
      const px = c.pos.x + Math.sin(a) * rad;
      const pz = c.pos.z + Math.cos(a) * rad;
      const baseY = race.state === 'finish' ? (c.pos.y || 0) : 0;   // 山路冲线后镜头要留在路面高度
      const py = baseY + (GATING ? (portrait ? 1.25 + Math.sin(menuT * 0.32) * 0.10 : 1.85 + Math.sin(menuT * 0.32) * 0.12)
        : atMenu ? 2.3 + Math.sin(menuT * 0.21) * 0.35      // 主页面机位放低：地平线落在画面中部，卡片四周才看得到天和倒影
          : 4.6 + Math.sin(menuT * 0.5) * 0.6);
      // 把车身推向画面右侧，左侧留给菜单面板（门页：宽屏靠右让卡片，竖屏居中偏上）
      const lookY = baseY + (GATING ? (portrait ? 0.42 : 0.98) : atMenu ? 1.45 : (carSpec ? carSpec.lookY : 0.92));
      const dir = new THREE.Vector3(c.pos.x - px, lookY - py, c.pos.z - pz).normalize();
      const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
      const side = GATING ? (camera.aspect < 1.25 ? 0 : -2.5) : (atMenu ? -5.6 : 0);
      const lookX = c.pos.x + right.x * side;
      const lookZ = c.pos.z + right.z * side;
      if (race.state === 'finish') {
        // 冲线后镜头不再瞬移：用 1.2 秒把机位从车尾平滑滑进展演轨道
        const ud = camera.userData;
        ud.fxK = Math.min(1, (ud.fxK || 0) + dt / 1.2);
        const e = 1 - Math.pow(1 - ud.fxK, 3);
        camera.position.x += (px - camera.position.x) * e;
        camera.position.y += (py - camera.position.y) * e;
        camera.position.z += (pz - camera.position.z) * e;
        if (!ud.fxLook) ud.fxLook = new THREE.Vector3(camLook.x, camLook.y, camLook.z);
        ud.fxLook.x += (lookX - ud.fxLook.x) * e;
        ud.fxLook.y += (lookY - ud.fxLook.y) * e;
        ud.fxLook.z += (lookZ - ud.fxLook.z) * e;
        camera.lookAt(ud.fxLook.x, ud.fxLook.y, ud.fxLook.z);
      } else {
        camera.position.set(px, py, pz);
        camera.lookAt(lookX, lookY, lookZ);
      }
      camera.fov = lerp(camera.fov, 50, 0.06);
      camera.updateProjectionMatrix();
      return;
    }

    const f = forwardOf(c.yaw), r = rightOf(c.yaw);
    const drivingCamActive = race.state === 'race' || race.state === 'countdown' || race.state === 'pause';
    if (drivingCamActive && !camRaceActive) camSnap = true;
    camRaceActive = drivingCamActive;
    const speed = Math.hypot(c.vel.x, c.vel.z);
    camSpdS += (clamp(speed / PHYS.maxSpeed, 0, 1.2) - camSpdS) * Math.min(1, dt * 4.5);
    const spdRatio = camSpdS;
    // 竖屏视野窄，机位后拉 + 抬高，补回两侧被裁掉的画面
    const portK = camera.aspect < 1 ? Math.min(1, 1 / camera.aspect - 1) : 0;
    const camViewDef = currentCamView();
    let back = 6.9 + spdRatio * 2.1 + (carSpec ? carSpec.camBack : 0) + portK * 1.35;
    let height = 2.55 + spdRatio * 0.65 + (carSpec ? carSpec.camHeight : 0) + portK * 0.4;
    let lookAhead = 6;
    let lookHeight = 1.05;
    if (camViewDef.id === 'far') {
      back = back * 1.32 + 1.35;
      height = height * 1.24 + 0.55;
      lookAhead = 8.5;
      lookHeight = 1.18;
    }
    // 漂移时镜头往「车实际在走的方向」偏一部分：车身甩出来的角度看得见，弯道出口也不会被甩出画面
    const slipAng = c.vLong > 6 ? Math.atan2(c.vLat, c.vLong) * (c.slide || 0) : 0;
    camDrift = camSnap ? 0 : camDrift + (clamp(slipAng, -0.7, 0.7) * 0.46 - camDrift) * Math.min(1, dt * 5.5);
    const cf = forwardOf(c.yaw + camDrift), cr = rightOf(c.yaw + camDrift);
    const lean = clamp(c.vLat * 0.075, -1.5, 1.5) * (1 - 0.6 * (c.slide || 0));
    const boosting = race.state === 'race' && input.boost && c.boost > 0 && !c.boostLock;

    // 抖动不再用逐帧随机数（那会一格一格地跳），改用几个正弦叠加，抖动是连续的
    const ts = nowSec();
    const shK = Math.min(1, shake);
    const sx = (Math.sin(ts * 34.7) * 0.6 + Math.sin(ts * 18.3) * 0.4) * shK * 0.17;
    const sy = (Math.cos(ts * 29.1) * 0.6 + Math.sin(ts * 13.7) * 0.4) * shK * 0.12;
    const sz = (Math.sin(ts * 24.3) * 0.55 + Math.cos(ts * 41.9) * 0.45) * shK * 0.10;

    if (camViewDef.id === 'hood' || camViewDef.id === 'top') {
      let desiredX, desiredY, desiredZ, lookX, lookY, lookZ, viewK, targetFov;
      if (camViewDef.id === 'hood') {
        // 前保险杠机位：轴位 + 前悬估算，避免把相机塞进驾驶舱被不透明车壳挡住。
        const axleF = carSpec && carSpec.axleF != null ? carSpec.axleF : 1.43;
        const frontDist = carSpec && carSpec.hoodZ != null ? carSpec.hoodZ : axleF + 0.74;
        desiredX = c.pos.x + f.x * frontDist + r.x * lean * 0.12 + sx * 0.22;
        desiredZ = c.pos.z + f.z * frontDist + r.z * lean * 0.12 + sz * 0.22;
        desiredY = (c.pos.y || 0) + 0.98 + sy * 0.28;
        lookX = c.pos.x + f.x * 26 + r.x * lean * 0.08;
        lookZ = c.pos.z + f.z * 26 + r.z * lean * 0.08;
        lookY = (c.pos.y || 0) + 0.82;
        viewK = camSnap ? 1 : 1 - Math.exp(-dt * 18);
        targetFov = 69 + spdRatio * 12 + (boosting ? 6 : 0)
          + (camera.aspect < 1 ? 15 : 0)
          + (c.burstT > 0 ? 7 : 0) + (c.launchT > 0 ? 8 : 0);
      } else {
        desiredX = c.pos.x - f.x * 1.1;
        desiredZ = c.pos.z - f.z * 1.1;
        desiredY = (c.pos.y || 0) + 18.5 + spdRatio * 3.2;
        lookX = c.pos.x + f.x * 5.5;
        lookZ = c.pos.z + f.z * 5.5;
        lookY = (c.pos.y || 0);
        if (THEME.id === 'akina' && AKINA.inTunnel(c.idx)) {      // 隧道里没有俯视的高度，改成贴着洞顶往前看
          desiredX = c.pos.x - f.x * 9;
          desiredZ = c.pos.z - f.z * 9;
          desiredY = (c.pos.y || 0) + 6.4;
        }
        viewK = camSnap ? 1 : 1 - Math.exp(-dt * 5.2);
        targetFov = 53 + spdRatio * 5 + (camera.aspect < 1 ? 18 : 0);
      }
      if (camSnap) {
        camera.position.set(desiredX, desiredY, desiredZ);
        camLook.x = lookX; camLook.y = lookY; camLook.z = lookZ;
        camSnap = false;
      } else {
        camera.position.x = lerp(camera.position.x, desiredX, viewK);
        camera.position.y = lerp(camera.position.y, desiredY, viewK);
        camera.position.z = lerp(camera.position.z, desiredZ, viewK);
        camLook.x = lerp(camLook.x, lookX, viewK);
        camLook.y = lerp(camLook.y, lookY, viewK);
        camLook.z = lerp(camLook.z, lookZ, viewK);
      }
      if (THEME.id === 'akina') AKINA.cave(camera.position, c.idx);
      camera.lookAt(camLook.x, camLook.y, camLook.z);
      const nfov = lerp(camera.fov, targetFov, 1 - Math.exp(-dt * 5));
      if (Math.abs(nfov - camera.fov) > 0.005) {
        camera.fov = nfov;
        camera.updateProjectionMatrix();
      }
      return;
    }

    const desiredX = c.pos.x - cf.x * back + cr.x * lean + sx;
    const desiredZ = c.pos.z - cf.z * back + cr.z * lean + sy;
    const desiredY = height + (c.pos.y || 0) + sz;

    const k = camSnap ? 1 : 1 - Math.exp(-dt * 8.6);
    camSnap = false;
    camera.position.x = lerp(camera.position.x, desiredX, k);
    camera.position.y = lerp(camera.position.y, desiredY, k);
    camera.position.z = lerp(camera.position.z, desiredZ, k);

    const lookX = c.pos.x + cf.x * lookAhead + cr.x * lean * 0.55;
    const lookZ = c.pos.z + cf.z * lookAhead + cr.z * lean * 0.55;
    // 山道：相机不许钻进山坡里（发卡弯内侧坡会挡住机位）
    if (THEME.elev) {
      if (THEME.id === 'akina') AKINA.cave(camera.position, c.idx);
      const gy = (THEME.id === 'akina' ? akinaHeight : KIT.h)(camera.position.x, camera.position.z) + 1.55;
      if (camera.position.y < gy) {
        // 机位被内侧山坡挡到时：先往车尾方向拉近一点，再抬高，避免俯视整台车
        const dip = gy - camera.position.y;
        const pull = Math.min(1, dip / 2.6) * 0.6;
        camera.position.x = lerp(camera.position.x, c.pos.x - f.x * 2.2, pull);
        camera.position.z = lerp(camera.position.z, c.pos.z - f.z * 2.2, pull);
        camera.position.y += dip * 0.9;
      }
    }
    camLook.x = lerp(camLook.x, lookX, k);
    camLook.y = lerp(camLook.y, lookHeight + (c.pos.y || 0), k);
    camLook.z = lerp(camLook.z, lookZ, k);
    camera.lookAt(camLook.x, camLook.y, camLook.z);

    const fovSpeedGain = camViewDef.id === 'far' ? 11 : 17;
    let targetFov = 58 + spdRatio * fovSpeedGain + (boosting ? 8 : 0)
      + (camera.aspect < 1 ? (1 - camera.aspect) * 34 : 0)
      + (c.burstT > 0 ? 9 + 5 * (c.burstT / Math.max(0.01, c.burstDur)) : 0)
      + (c.launchT > 0 ? 11 * (c.launchT / Math.max(0.01, c.launchDur)) : 0);
    if (camViewDef.id === 'far') targetFov -= 2.5;
    const nfov = lerp(camera.fov, targetFov, 1 - Math.exp(-dt * 4));
    if (Math.abs(nfov - camera.fov) > 0.005) {
      camera.fov = nfov;
      camera.updateProjectionMatrix();
    }
  }
