
  window.__ND = {
    get trackLength() { return trackLength; },
    get akinaPts() { return (THEME.points || []).length; },
    get ach() { return { open: ACH_OPEN.size, defs: ACH_DEFS.length, pts: achTotalPts() }; },
    get chat() { return { open: CHAT.open, ch: CHAT.ch, counts: ['world','track','team'].map((k) => CHAT.msgs[k].length) }; },
    // 重画车库预制图：npm run bake 后打开本地预览，在控制台执行 await __ND.bakeThumbs()
    bakeThumbs: () => bakeCarThumbs(),
    achTick: (f) => achTick(f), chatOpen: (o, c) => chatOpen(o, c), chatSend: () => chatSend(),
    // 好友资料卡 / 聊天拖动：给自动化脚本一个可控入口
    fri: (pid) => (pid === undefined
      ? { cur: FRI.cur, n: (SOCIAL.friends || []).length, cache: Object.keys(FRI.map).length }
      : openFriCard(pid)),
    friClose: () => closeFriCard(),
    friSeed: (list) => { SOCIAL.friends = list || []; friMemo(SOCIAL.friends); paintSocial(); return (SOCIAL.friends || []).length; },
    chatPos: () => { const el = $('chat'); if (!el) return null; const r = el.getBoundingClientRect(); return { left: Math.round(r.left), top: Math.round(r.top), w: el.offsetWidth, h: el.offsetHeight, on: CHAT.open }; },
    chatResetPos: () => chatResetPos(true),
    // 手动一帧：无头/后台环境下 rAF 被压到 1fps，验证动效时用这个逐帧推进（dt 由 __ND.clock 控制）
    clock: () => clock,
    frame(n, dtMs) {
      const c = clock, orig = c.getDelta;
      c.getDelta = () => (dtMs == null ? 1 / 60 : dtMs / 1000);
      const k = n == null ? 1 : n;
      for (let i = 0; i < k; i++) animate();
      c.getDelta = orig;
      return k;
    },
    boy: () => ({ ready: !!FIG_SKIN.boy.buf, failed: !!FIG_SKIN.boy.failed, loading: !!FIG_SKIN.boy.loading,
      used: !!(showFig && showFig.userData && showFig.userData.boy) }),
    girl: () => ({ ready: !!FIG_SKIN.girl.buf, failed: !!FIG_SKIN.girl.failed, loading: !!FIG_SKIN.girl.loading,
      used: !!(showFig && showFig.userData && showFig.userData.girl) }),
    get renderer() { return renderer; }, get camera() { return camera; },
    carState, race, input, music: Music,
    buildCar, applyLcrPaint, applyLsvPaint, startRaceFlow, loadLcrGLB, loadLsvGLB, get carGroup() { return carGroup; },
    lsv: () => ({ ready: !!LSV_GLB.ready, failed: !!LSV_GLB.failed, loading: !!LSV_GLB.loading, tries: LSV_GLB.tries,
      attached: !!(carGroup && (() => { let f = false; carGroup.traverse((o) => { if (o.userData && o.userData.lsvGLB) f = true; }); return f; })()),
      meshes: (() => { let n = 0; if (carGroup) carGroup.traverse((o) => { if (o.isMesh && o.visible && o.userData && (o.userData.lsvPaint || o.userData.lsvGlass || o.parent && o.parent.userData.lsvGLB)) n++; }); return n; })() }),
    lsvMat: () => ({ paint: LSV_MAT.paint ? '#' + LSV_MAT.paint.color.getHexString() : '', rough: LSV_MAT.paint ? +LSV_MAT.paint.roughness.toFixed(3) : -1 }),
    g63: () => ({ ready: !!G63_GLB.ready, failed: !!G63_GLB.failed, loading: !!G63_GLB.loading, tries: G63_GLB.tries,
      attached: !!(carGroup && (() => { let f=false; carGroup.traverse((o)=>{ if(o.userData&&o.userData.g63GLB) f=true; }); return f; })()) }),
    applyG63Paint, loadG63GLB,
    f488: () => ({ ready: !!F488_GLB.ready, failed: !!F488_GLB.failed, loading: !!F488_GLB.loading, tries: F488_GLB.tries,
      attached: !!(carGroup && (() => { let f=false; carGroup.traverse((o)=>{ if(o.userData&&o.userData.f488GLB) f=true; }); return f; })()) }),
    f488Mat: () => ({ paint: F488_MAT.paint ? '#' + F488_MAT.paint.color.getHexString() : '' }),
    applyF488Paint, loadF488GLB,
    evoHd: () => ({ ready: !!EVO_GLB.ready, failed: !!EVO_GLB.failed, url: EVO_GLB.url }),
    lcr: () => ({ ready: !!LCR_GLB.ready, failed: !!LCR_GLB.failed, loading: !!LCR_GLB.loading,
      wheels: lcrWheels.length, fronts: lcrWheels.filter((w) => w.userData.front).length,
      mats: (() => { const s = new Set(); if (carGroup) carGroup.traverse((o) => { if (o.isMesh && o.visible && o.material) s.add(o.material); }); return s.size; })() }),
    p9: () => ({ ready: !!P9_GLB.ready, failed: P9_GLB.failed, loading: P9_GLB.loading, tries: P9_GLB.tries,
      attached: !!(carGroup && carGroup.userData.p9GLB), mats: P9_MAT.all.length }), menuBgm: MenuBGM, sfx: Sfx, surf: Surf, sfxCtx: () => Sfx.ctx, getScene: () => scene,
    burstCfg: BurstCfg,
    nitroCan: NitroCan,
    show: () => ({ fov: showCam ? showCam.fov : -1, asp: showCam ? showCam.aspect : -1, car: !!showCar, fig: !!showFig, pos: showCam ? [ +showCam.position.x.toFixed(2), +showCam.position.y.toFixed(2), +showCam.position.z.toFixed(2) ] : null }),
    get coins() { return coins; }, set coins(v) { coins = Math.max(0, Math.floor(+v || 0)); saveCoins(); paintCoinChip(); },
    get owned() { return owned; },
    earn: (n) => earnCoins(n),
    cloud: { cfg: CLOUD, state: cloud, sync: cloudSync, submit: cloudSubmit, board: board },
    auth: AUTH,
    fw: Fireworks,
    NET,
    netReq, applySnap, openLobby, createRoom, joinRoom, leaveRoom, beginOnlineRace,
    SOCIAL, socialTick, paintSocial, paintInviteBar, inviteFriends, addFriend, acceptInvite,
    ghostCount: () => Object.keys(ghosts).length,
    updateGhosts,
    ghostInfo: () => Object.keys(ghosts).map((k) => ({
      pid: k, name: ghosts[k].name,
      x: +ghosts[k].g.position.x.toFixed(1), z: +ghosts[k].g.position.z.toFixed(1),
      vis: ghosts[k].g.visible, prog: +ghosts[k].prog.toFixed(3)
    })),
    forceFinish: () => finishRace(),
    step(n) { for (let i = 0; i < n; i++) { stepCar(1 / 120); checkLap(); } },
    sparkLightI: () => (sparkLight ? +sparkLight.intensity.toFixed(2) : -1),
    sparkInfo() { let alive = 0; if (spark) for (let i = 0; i < spark.MAX; i++) if (spark.life[i] > 0) alive++; return { alive, max: spark ? spark.MAX : 0 }; },
    dbgSmoke(kind, back, y) {
      const c = carState;
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      const b = back == null ? 0 : +back, yy = y == null ? 1.2 : +y;
      for (let i = 0; i < 6; i++) {
        const x = c.pos.x - fx * b, z = c.pos.z - fz * b;
        if (kind === 2) emitExhaust(x, yy, z, 1, 1, -fx, -fz);
        else emitSmoke(x, yy, z, 1, false);
      }
      return true;
    },
    exhaustInfo() {
      const c = carState;
      let alive = 0, lastY = 0, sumF = 0, sumR = 0, sumA = 0, sumS = 0;
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      if (smoke) for (let i = 0; i < smoke.MAX; i++) if (smoke.life[i] > 0 && smoke.soft[i]) {
        alive++; lastY = smoke.pos[i * 3 + 1];
        const dx = smoke.pos[i * 3] - c.pos.x, dz = smoke.pos[i * 3 + 2] - c.pos.z;
        sumF += dx * fx + dz * fz; sumR += dx * fz - dz * fx;
        sumA += smoke.alpha[i]; sumS += smoke.size[i];
      }
      return {
        model: c.model, pipes: (EXHAUST_PIPES[c.model] || []).length,
        v: +Math.hypot(c.vLong || 0, c.vLat || 0).toFixed(2),
        idle: Math.abs(c.vLong) < 1.6 && Math.abs(c.vLat) < 1.6,
        softAlive: alive, lastY: +lastY.toFixed(2),
        emitted: exhaustEmitted, skip: exhaustSkip, state: race.state, launchT: c.launchT == null ? null : +(+c.launchT).toFixed(2),
        acc: +(+idleFxAcc).toFixed(3), frames: exhaustFrames,
        avgFwd: alive ? +(sumF / alive).toFixed(2) : 0, avgRight: alive ? +(sumR / alive).toFixed(2) : 0,
        avgAlpha: alive ? +(sumA / alive).toFixed(3) : 0, avgSize: alive ? +(sumS / alive).toFixed(3) : 0,
        pos: [+c.pos.x.toFixed(2), +c.pos.z.toFixed(2)], yaw: +c.yaw.toFixed(3),
        vis: smoke ? smoke.points.visible : null, par: smoke && smoke.points.parent ? smoke.points.parent.type : null,
        ro: smoke ? smoke.points.renderOrder : null, max: smoke ? smoke.MAX : 0
      };
    },
    gate: onlineGate,
    headlights: setHeadlights,
    rim: () => ({ style: carState.rimIdx, tone: carState.rimTone, spokes: rimStyleDef().n }),
    setRim(st, tn) {
      if (st != null) carState.rimIdx = Math.max(0, Math.min(RIM_STYLES.length - 1, st | 0));
      if (tn != null) carState.rimTone = Math.max(0, Math.min(RIM_TONES.length - 1, tn | 0));
      touchLook();
      buildCar(carState.color);
      if (carGroup) {
        carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
        carGroup.rotation.y = carState.yaw;
      }
      if (typeof syncShowCar === 'function') syncShowCar();
      return { style: carState.rimIdx, tone: carState.rimTone, spokes: rimStyleDef().n };
    },
    headInfo: () => ({ on: headOn, lamps: headParts.mats.length, glows: headParts.sprites.length, light: carHeadLight ? carHeadLight.intensity : -1 }),
    wingAngle: () => (lamboWingPivot ? +lamboWingPivot.rotation.x.toFixed(3) : null),
    seaInfo() {
      const out = { ship: [], gull: [], foam: 0, seaT: 0 };
      for (let i = 0; i < parkAnim.length; i++) {
        const a = parkAnim[i];
        if (a.type === 'ship') out.ship.push({ x: +a.g.position.x.toFixed(1), y: +a.g.position.y.toFixed(1), z: +a.g.position.z.toFixed(1) });
        else if (a.type === 'gull') out.gull.push({ x: +a.g.position.x.toFixed(1), y: +a.g.position.y.toFixed(1), z: +a.g.position.z.toFixed(1) });
        else if (a.type === 'sea') out.seaT = +a.u.value.toFixed(2);
      }
      return out;
    },
    showDbg() {
      let meshes = 0;
      if (showCar) showCar.traverse((o) => { if (o.isMesh) meshes++; });
      return { sig: showSig, has: !!showCar, meshes, rim: carState.rimIdx, tone: carState.rimTone, wing: carState.wingIdx, hood: carState.hoodIdx };
    },
    raceStart() {
      $('menu').classList.remove('on');
      resetRace();
      $('hud').classList.add('on');
      race.state = 'race';
      race.totalStart = performance.now();
      race.lapStart = performance.now();
    },
    setCam(px, py, pz, lx, ly, lz) { camOverride = { px, py, pz, lx, ly, lz }; },
    coastWin() { const w = coastTunnelStart(); const pts = []; for (let k = 0; k <= w.seg; k += 10) { const q = samples[(w.i0 + k) % N_SAMPLES]; pts.push([+q.p.x.toFixed(1), +q.p.z.toFixed(1)]); } return { i0: w.i0, seg: w.seg, halfW: HALF_W, len: +trackLength.toFixed(1), pts }; },
    xyPlaza: () => (XY_PLAZA ? { dist: +XY_PLAZA.dist.toFixed(1), x: +XY_PLAZA.x.toFixed(2), z: +XY_PLAZA.z.toFixed(2), halfW: XY_PLAZA.halfW, islandR: +XY_PLAZA.islandR.toFixed(2), discR: XY_PLAZA.discR } : null),
    xyBridge: () => (XY_BRIDGE ? { dist: +XY_BRIDGE.dist.toFixed(1), x: +XY_BRIDGE.x.toFixed(2), z: +XY_BRIDGE.z.toFixed(2) } : null),
    trackPt(i) { const q = samples[((i % N_SAMPLES) + N_SAMPLES) % N_SAMPLES]; return { x: +q.p.x.toFixed(2), y: +(q.p.y || 0).toFixed(2), z: +q.p.z.toFixed(2), tx: +q.t.x.toFixed(3), tz: +q.t.z.toFixed(3), lx: +q.left.x.toFixed(3), lz: +q.left.z.toFixed(3), halfW: HALF_W }; },
    camInfo() { return { px: +camera.position.x.toFixed(2), py: +camera.position.y.toFixed(2), pz: +camera.position.z.toFixed(2), fov: +camera.fov.toFixed(1) }; },
    proj(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return { x: +v.x.toFixed(2), y: +v.y.toFixed(2), z: +v.z.toFixed(2) }; },
    camRight() { const v = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); return { x: +v.x.toFixed(3), z: +v.z.toFixed(3) }; },
    showResult() { finishRace(); },
    setLook(patch) { Object.assign(lookState, patch || {}); saveLook(); syncShowFig(); paintLookUI(); return JSON.stringify(lookState); },
    zoomFig(d) { showZoom = d || 0; return showZoom; },
    clearCam() { camOverride = null; },
    zoomFig(d, ty) { showZoom = +d || 0; showZoomY = ty == null ? 0.94 : +ty; return showZoom; },
    fig() { return showFig; },
    lookEdit(on) { setLookEditing(on == null ? !lookEditing : !!on); return { editing: lookEditing, hidden: $('drvEdit') ? $('drvEdit').hidden : null }; },
    poseFig(ms) { poseFreeze = ms == null ? null : +ms; return poseFreeze; },
    setLook(patch) {
      Object.assign(lookState, patch || {});
      if (patch && patch.outfit) {
        const p = LOOK_PRESETS.find((x) => x.id === patch.outfit);
        if (p) { lookState.top = p.top; lookState.bottom = p.bottom; lookState.shoe = p.shoe; lookState.hair = p.hair; }
      }
      saveLook(); paintLookUI(); syncShowFig();
      return JSON.stringify(lookState);
    },
    trackInfo() { return { n: samples.length, len: +trackLength.toFixed(1), pts: samples.map((s) => ({ x: +s.p.x.toFixed(2), z: +s.p.z.toFixed(2) })) }; },
    refresh() { carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z); carGroup.rotation.set(0, carState.yaw, 0); },
    carPose() {
      if (!carGroup) return null;
      let meshes = 0, broken = 0;
      carGroup.traverse((o) => {
        if (o.isMesh) {
          meshes++;
          if (!o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) broken++;
        }
      });
      const par = carGroup.parent;
      return {
        vis: carGroup.visible,
        parent: par ? (par === scene ? 'scene' : (par === worldGroup ? 'world' : (par === stageGroup ? 'stage' : 'other'))) : 'none',
        x: +carGroup.position.x.toFixed(2), z: +carGroup.position.z.toFixed(2),
        meshes, broken, bodyMeshes: playerBodyMeshCount(), highBody: attachedHighBodyInfo(),
        shell: carShell ? { vis: carShell.visible, kids: carShell.children.length } : null
      };
    },
    setModel(m) {
      if (!CAR_SPEC[m]) return false;
      carState.model = m;
      Array.from($('models').children).forEach((n) => n.classList.toggle('sel', n.dataset.model === m));
      applyLook(m);
      renderCarStats();
      buildCar(carState.color);
      carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
      carGroup.rotation.y = carState.yaw;
      if (typeof buildSwatches === 'function') { buildSwatches(); buildNitroSwatches(); buildWingSwatches(); buildHoodSwatches(); paintTune(); paintGarage(); }
      return true;
    },
    looks() { return JSON.stringify(carLooks); },
    spec(m, o) { if (o) { Object.assign(CAR_SPEC[m], o); this.setModel(m); } return JSON.stringify(CAR_SPEC[m]); },
    info() {
      return {
        calls: renderer.info.render.calls, tris: renderer.info.render.triangles,
        pr: +prCap.toFixed(2), fps: +perfFps.toFixed(1), shadow: !!renderer.shadowMap.needsUpdate,
        state: race.state, shmap: sunLight ? sunLight.shadow.mapSize.x : 0
      };
    },
    perf(m) { return CAR_PERF[m] || CAR_PERF.sports; },
    unlockInfo() {
      const all = trackKeys();
      return {
        done: doneCount(), fast: fastCount(), total: all.length,
        unlocked: lamboUnlocked(), tracks: all.filter(isTrackDone),
        par: all.map((t) => ({
          t, diff: TRACK_PAR[t] && TRACK_PAR[t].diff, par: parMs(t),
          best: bestTotalOf(t) === Infinity ? null : bestTotalOf(t), fast: isTrackFast(t)
        }))
      };
    },
    markAllTracksDone() {
      trackKeys().forEach((t) => {
        tracksDone.add(t);
        if (!parBest[t] || parBest[t] > parMs(t)) parBest[t] = parMs(t) - 800;
      });
      saveTracksDone(); saveParBest(); refreshLamboCard(); return lamboUnlocked();
    },
    resetTracksDone() {
      tracksDone.clear(); parBest = {}; saveTracksDone(); saveParBest();
      lamboSaved = false; try { localStorage.removeItem(LS_UNLOCK); } catch (e) {}
      refreshLamboCard(); return doneCount();
    },
    visual() {
      const sh = carShell;
      return {
        roll: sh ? +sh.rotation.z.toFixed(3) : null,
        pitch: sh ? +sh.rotation.x.toFixed(3) : null,
        heave: sh ? +sh.position.y.toFixed(3) : null,
        steerWheels: wheels.filter((w) => w.front).map((w) => +w.pivot.rotation.y.toFixed(2)),
        spin: wheels.map((w) => +w.spin.rotation.x.toFixed(1)),
        evoSpin: evoWheels.map((w) => +w.rotation.x.toFixed(2))
      };
    }
  };

