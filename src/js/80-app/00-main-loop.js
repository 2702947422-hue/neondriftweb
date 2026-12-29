
  /* =========================================================
     15. 主循环
     ========================================================= */
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);

    // 动态分辨率：帧率掉了先降渲染分辨率，帧率富余再慢慢加回去，避免卡顿
    perfAcc += dt; perfFrames++;
    if (perfAcc >= 1.0) {
      const fps = perfFrames / perfAcc;
      perfAcc = 0; perfFrames = 0;
      perfFps = fps;
      const pe = $('pausePerf');
      if (pe && document.querySelector('#pause.on')) pe.textContent = Math.round(fps) + ' FPS · ' + prCap.toFixed(2) + '×';
      // 窗口被遮挡 / 切到后台时浏览器会把 rAF 压到 1fps，那不是真的掉帧：
      // 这种采样不参与判定，而且一回到前台就把分辨率拉满，别让"降档"被记住
      const occluded = document.hidden || document.visibilityState !== 'visible' || fps < 18;
      if (occluded) {
        if (!document.hidden && prCap < PR_MAX - 0.001) { prCap = PR_MAX; renderer.setPixelRatio(prCap); }
      } else if (nowSec() < perfQuietUntil) {
        // 刚进赛道 / 刚切图：着色器还在编译、贴图还在上传，这几秒的帧率不作数
      } else if (fps < 46) {
        lowFpsRuns++;
        if (lowFpsRuns >= 2 && prCap > 1.001) {
          prCap = Math.max(1, prCap - 0.06);
          renderer.setPixelRatio(prCap);
          lowFpsRuns = 0;
        }
      } else {
        lowFpsRuns = 0;
        // 回升比下降快：掉一档后 5 秒左右回到上限，不要一直糊着
        if (fps > 52 && prCap < PR_MAX - 0.001) {
          prCap = Math.min(PR_MAX, prCap + (fps > 58 ? 0.12 : 0.08));
          renderer.setPixelRatio(prCap);
        }
      }
    }
    // 阴影：现在场里只剩太阳一张阴影图，逐帧刷新才能跟着车连续走。
    // 之前是 30Hz 刷新，太阳又每帧跟着车 → 阴影每隔两帧蹦一格，
    // 车身下方的落地影和路边护栏影子"一格一格爬"，看起来就是一卡一卡。
    // 菜单/暂停时场景静止，直接跳过阴影重绘省掉整帧开销。
    renderer.shadowMap.needsUpdate =
      race.state === 'countdown' || race.state === 'race'
      || (race.state === 'finish' && Math.abs(carState.vLong) > 0.4);

    if (race.state === 'countdown') updateCountdown(dt);

    TouchDrive.frame(dt);

    const frozen = !!(window.__ND && window.__ND._freeze);
    if ((race.state === 'race' || race.state === 'finish') && !frozen) {
      physAcc += dt;
      let steps = 0;
      while (physAcc >= 1 / 120 && steps < 6) {
        ItemRace.step(1 / 120);      // 不是道具赛时就是 stepCar
        SpeedRace.step(1 / 120);
        physAcc -= 1 / 120;
        steps++;
        if (race.state === 'race') checkLap();
        else prevIdx = carState.idx;
      }
      if (steps >= 6) physAcc = 0;
    } else if (!frozen) {
      // 菜单/暂停时车辆静止
      carState.vLong *= 0.9; carState.vLat *= 0.9;
    }

    updateCarVisual(dt);
    updateWrongWay(dt);
    updateSmoke(dt);
    ageSkid(dt);
    updateSparks(dt);
    updateParkAnim(dt);
    ItemRace.frame(dt);
    SpeedRace.frame();
    updateGhosts(dt);
    liveTick();
    tickVBoard();
    onlineGate();
    socialTick();
    paintInviteBarIfNeeded();
    updateCamera(dt, nowSec());

    if (skyMat) skyMat.uniforms.uTime.value = nowSec();
    if (evoBandMats.length) { const _bt = nowSec(); for (let _i = 0; _i < evoBandMats.length; _i++) evoBandMats[_i].uniforms.uTime.value = _bt; }

    // 阳光跟随（保证阴影贴图覆盖车辆）
    const roadY = carState.pos.y || 0;   // 山路有几十米高差，灯光和天空都跟着车的高度走
    if (sunLight) {
      sunLight.position.set(carState.pos.x - 70, roadY + 72, carState.pos.z - 90);
      sunLight.target.position.set(carState.pos.x, roadY, carState.pos.z);
      sunLight.target.updateMatrixWorld();
    }
    if (fillLight) {
      fillLight.position.set(camera.position.x, camera.position.y + 4, camera.position.z);
      fillLight.target.position.set(carState.pos.x, roadY + 0.6, carState.pos.z);
      fillLight.target.updateMatrixWorld();
    }
    // 接地补光跟着车身朝向：阴影永远甩在车尾那一侧
    if (carShadowLight) {
      const fwd = forwardOf(carState.yaw);
      const rgt = rightOf(carState.yaw);
      carShadowLight.position.set(
        carState.pos.x + fwd.x * 9 + rgt.x * 7, roadY + 9,
        carState.pos.z + fwd.z * 9 + rgt.z * 7);
      carShadowLight.target.position.set(carState.pos.x, roadY + 0.25, carState.pos.z);
      carShadowLight.target.updateMatrixWorld();
    }
    // 前大灯照射跟着车头走（开关关掉时 intensity 为 0）
    if (carHeadLight) {
      const fwd = forwardOf(carState.yaw);
      carHeadLight.position.set(carState.pos.x + fwd.x * 2.1, roadY + 0.72, carState.pos.z + fwd.z * 2.1);
      carHeadLight.target.position.set(carState.pos.x + fwd.x * 19, roadY + 0.12, carState.pos.z + fwd.z * 19);
      carHeadLight.target.updateMatrixWorld();
    }
    if (window.__skyMesh) window.__skyMesh.position.set(camera.position.x, roadY, camera.position.z);
    if (stageGroup && stageGroup.userData.dust) stageGroup.userData.dust.rotation.y += dt * 0.018;

    achPopTick(dt);
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) {
        const el = $('toast');
        el.style.opacity = '0';
        el.style.transform = 'translate(-50%,-50%) scale(1.2)';
      }
    }

    // HUD 没显示时不刷新；一显示立刻补一次，不会露出旧数字
    if (hudEl.classList.contains('on')) {
      updateDial(dt);
      drawMinimap(dt);
      hudAcc += dt;
      if (hudAcc >= 1 / 30) { updateHUD(); hudAcc = 0; }
    } else { hudAcc = 1; speedPeak = 0; }
    Sfx.update();
    Music.update();
    MenuBGM.tick($('menu').classList.contains('on'), dt);
    Fireworks.update(dt);
    NitroCan.animate(dt, nowSec());

    // 涂装条纹按车体坐标对齐：每帧刷新车壳逆矩阵
    if (carShell && liveryUniforms.length) {
      // 先把整车（含父级）矩阵刷成当前帧，再取车壳逆矩阵。
      // 原来只 force 更新车壳，父节点矩阵还是上一帧的 → 逆矩阵落后一帧，
      // 车速一快喷绘就会在车身上来回滑一格，看起来就是"抖"。
      carGroup.updateMatrixWorld(true);
      liveryInv.copy(carShell.matrixWorld).invert();
      for (let i = 0; i < liveryUniforms.length; i++) liveryUniforms[i].uCarInv.value.copy(liveryInv);
    }

    if (carSyncFrames > 0) { carSyncFrames--; syncCarVisual(false); }
    else if (carGroup && (carGroup.parent !== scene || carGroup.visible === false
      || Math.abs(carGroup.position.x - carState.pos.x) > 1.2
      || Math.abs(carGroup.position.z - carState.pos.z) > 1.2)) {
      // 兜底：缩略图重建、换车、切图等任何路径把车挪出场景或挪离当前位置，都在这一帧拉回来
      syncCarVisual(false);
    } else {
      // 高模异步挂载失败或切图资源回收时，按车身网格数量做一次限频重建。
      ensurePlayerCarVisible();
    }
    // 兰博主动尾翼：车速越高翼面越平（减阻），刹车 / 弹射 / 氮气时立起来当下压力板
    if (lamboWingPivot) {
      const wv = Math.hypot(carState.vLong || 0, carState.vLat || 0);
      const wspd = Math.min(1, wv / 52);
      let wt = -0.045 + 0.018 * wspd;
      if (input.down && wv > 0.4) wt -= 0.115;
      if (carState.launchT > 0 || carState.burstT > 0) wt -= 0.055;
      lamboWingPivot.rotation.x += (wt - lamboWingPivot.rotation.x) * Math.min(1, dt * 7);
    }
    hideFarGroup();
    renderer.render(scene, camera);
  }

