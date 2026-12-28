  // 与车型无关的贴图：换车、改装会反复重建整车，所有车共用一张，不再每次新建
  let jetTexShared = null, carBlobTexShared = null;
  const carBlobTexture = () => carBlobTexShared || (carBlobTexShared = makeShadowTexture());
  // 按需加载：只有选到阿尔法EVO 时才会去拉 evo.glb（7MB），其他车型不下载
  function buildCar(colorHex) {
    // 已下架车型：老存档/对战同步里停在兰博 / 皮卡 / 战刃时，自动换回当前在售车型。
    carState.model = normalizeRetiredCar(carState.model);
    if (!CAR_SPEC[carState.model]) carState.model = 'sports';
    if (carGroup) {
      scene.remove(carGroup);
      // 高模几何是所有副本共用的（glbLoad 打了 sharedModel 标记），只释放这台车自己生成的轮子、贴片、灯带等
      carGroup.traverse((o) => {
        if (o.geometry && !o.isSprite && !o.geometry.userData.sharedModel) o.geometry.dispose();
      });
    }
    wheels = [];
    evoWheels = [];
    lcrWheels = [];
    boostFlames = [];
    liveryUniforms.length = 0;
    carArchDeck = null;
    carBodySt = null;
    lamboWingPivot = null;

    const liv = liveryFor(colorHex);
    const accent = (carState.model === 'evo' && !liv.accent) ? 0xd21f2c : (liv.accent || 0xff3d6e);
    const g = new THREE.Group();

    const paintMat = new THREE.MeshPhysicalMaterial({
      // 金属底漆偏粗糙、清漆层极光滑：两层叠起来才有"底漆散光 + 清漆镜面"的真实车漆层次
      color: new THREE.Color(liv.base), metalness: 0.56, roughness: 0.165,
      clearcoat: 1.0, clearcoatRoughness: 0.040, envMapIntensity: 1.68,
      transparent: false, opacity: 1, side: THREE.DoubleSide
    });
    // 车顶暗面只对顶棚独立的车型开启（GT / 法拉利）；其余车型顶棚本身是玻璃或碳纤
    const roofY = carState.model === 'sports' ? 1.12 : (carState.model === 'f' ? 1.03 : (carState.model === 'f12' ? 1.06 : 0));
    paintMat.userData.liv = { def: liv, roofY, uniforms: null };
    paintMat.userData.liv.uniforms = applyLiveryMaterial(paintMat, liv, roofY);
    // 尾翼涂装材质：同色时用车身底色（不带条纹），其它工艺色用固定色 + 清漆
    const wp = wingPaintDef();
    wingPaintMat = wp.key === 'body'
      ? new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(liv.base), metalness: 0.56, roughness: 0.165,
          clearcoat: 1.0, clearcoatRoughness: 0.040, envMapIntensity: 1.68,
          transparent: false, opacity: 1, side: THREE.DoubleSide
        })
      : new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(wp.hex), metalness: wp.metal, roughness: wp.rough,
          clearcoat: 1.0, clearcoatRoughness: 0.032, envMapIntensity: 1.58,
          transparent: false, opacity: 1, side: THREE.DoubleSide
        });
    wingPaintMat.name = 'wingPaint';
    // 尾翼也能贴喷绘：给尾翼材质挂同一套涂装着色器，uWingOn=1 表示它只认「尾翼」这个贴图位置，
    // 车身那三种位置（两侧 / 机盖）不会跑到尾翼上；尾翼自身也不吃纵向渐变，颜色和车身一致。
    if (wingPaintMat.isMeshPhysicalMaterial) {
      const wliv = { def: liv, roofY: 0, uniforms: null };
      wingPaintMat.userData.liv = wliv;
      wliv.uniforms = applyLiveryMaterial(wingPaintMat, liv, 0);
      const wlu = wliv.uniforms;
      wlu.uWingOn.value = 1;
      wlu.uGradOn.value = 0;
      wlu.uHoodOn.value = 0;
      wlu.uDecalSpot.value = carState.decalSpot || 0;
    }
    applyWingGloss();
    // 机盖涂装：把选中的颜色与区域写进（共享的）车身着色 uniform
    const lvu = paintMat.userData.liv.uniforms;
    if (lvu && lvu.uHoodOn) {
      const hz = HOOD_ZONE[carState.model] || [0.6, 2.15, 0.75];
      const hp = hoodPaintDef();
      lvu.uHz0.value = hz[0];
      lvu.uHz1.value = hz[1];
      lvu.uHw.value = hz[2];
      if (lvu.uDecalSpot) lvu.uDecalSpot.value = carState.decalSpot || 0;
      if (wingPaintMat && wingPaintMat.userData.liv && wingPaintMat.userData.liv.uniforms) {
        const wlu2 = wingPaintMat.userData.liv.uniforms;
        if (wlu2.uDecalSpot) wlu2.uDecalSpot.value = carState.decalSpot || 0;
      }
      applyDecalAdj();
      applyGloss();
      if (hp.key === 'body') {
        lvu.uHoodOn.value = 0;
      } else {
        lvu.uHoodCol.value.setHex(hp.hex);
        lvu.uHoodOn.value = 1;
      }
    }
    const trimMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(liv.kit), metalness: 0.55, roughness: 0.42, envMapIntensity: 1.0 });
    // 车窗玻璃：深蓝黑、不透明、有镜面光泽（调暗但不是死黑，也不透）
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x111a2b, metalness: 0.40, roughness: 0.125, envMapIntensity: 1.02,
      transparent: false, opacity: 1, side: THREE.DoubleSide
    });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 1.0, roughness: 0.17, envMapIntensity: 1.55 });

    const spec = CAR_SPEC[carState.model] || CAR_SPEC.sports;
    carSpec = spec;
    spec.perf = CAR_PERF[carState.model] || CAR_PERF.sports;

    if (carState.model === 'g') {
      // G63 高模没到时先用程序化 SUV 顶着，加载完成自动重建
      if (!G63_GLB.ready) buildTruck(g, paintMat, trimMat, glassMat, chromeMat, accent);
    } else if (carState.model === 'f488') {
      // 488 高模没到时先用程序化法拉利车身顶着，加载完成自动重建
      if (!F488_GLB.ready) buildFerrari(g, paintMat, trimMat, glassMat, chromeMat, accent);
    } else if (carState.model === 'p1') {
      // 迈凯伦 P1 高模没到时先用 EVO 概念壳顶着，加载完成自动重建
      if (!P1_GLB.ready) buildEvo(g, paintMat, trimMat, glassMat, chromeMat, accent);
    } else if (carState.model === 'p1gtr') {
      // P1 GTR 高模没到时先用 EVO 概念壳顶着，加载完成自动重建
      if (!P1GTR_GLB.ready) buildEvo(g, paintMat, trimMat, glassMat, chromeMat, accent);
    } else if (carState.model === 'p911') {
      // 911 GT3 RS 高模没到时先用 EVO 概念壳顶着，加载完成自动重建
      if (!P911_GLB.ready) buildEvo(g, paintMat, trimMat, glassMat, chromeMat, accent);
    } else if (carState.model === 'f80') {
      // 法拉利 F80 高模没到时先用 EVO 概念壳顶着，加载完成自动重建
      if (!F80_GLB.ready) buildEvo(g, paintMat, trimMat, glassMat, chromeMat, accent);
    } else if (carState.model === 'sf90') {
      // 法拉利 SF90 XX 高模没到时先用 EVO 概念壳顶着，加载完成自动重建
      if (!SF90_GLB.ready) buildEvo(g, paintMat, trimMat, glassMat, chromeMat, accent);
    } else if (carState.model === 'f') {
      buildFerrari(g, paintMat, trimMat, glassMat, chromeMat, accent);
    } else if (carState.model === 'l') {
      buildLambo(g, paintMat, trimMat, glassMat, chromeMat, accent);
    } else if (carState.model === 'f12') {
      buildF12(g, paintMat, trimMat, glassMat, chromeMat, accent);
    } else if (carState.model === 'evo') {
      if (EVO_GLB.ready) {
        // 典藏 EVO 高模就绪：只用 GLB，不建程序化车身
        evoProcCount = 0;
      } else {
        buildEvo(g, paintMat, trimMat, glassMat, chromeMat, accent);
        evoProcCount = g.children.length;
      }
    } else if (carState.model === 'lcr') {
      // 典藏兰博：高模就绪就只用 GLB；没就绪先拿限定兰博车身顶着，下载完自动重建
      if (!LCR_GLB.ready) buildLambo(g, paintMat, trimMat, glassMat, chromeMat, accent);
    } else if (carState.model === 'lsv') {
      // 典藏兰博 SV：同一套逻辑，模型没到先用限定兰博车身顶着
      if (!LSV_GLB.ready) buildLambo(g, paintMat, trimMat, glassMat, chromeMat, accent);
    } else if (carState.model === 'hr' || carState.model === 'f1') {
      // 幻刃 / SF-26 没有自己的程序化车身：模型没到先用 EVO 概念壳顶着，加载完立刻重建
      if (!thumbModelOf(carState.model).ready) buildEvo(g, paintMat, trimMat, glassMat, chromeMat, accent);
    } else if (carState.model === 't') {
      buildTesla(g, paintMat, trimMat, glassMat, chromeMat, accent);
    } else {
    const STATIONS = [
      { z: -2.02, yb: 0.44, yt: 0.72, hw: 0.78 },
      { z: -1.90, yb: 0.34, yt: 0.84, hw: 0.90 },
      { z: -1.55, yb: 0.30, yt: 0.90, hw: 0.97 },
      { z: -1.18, yb: 0.28, yt: 0.90, hw: 0.94 },
      { z: -0.82, yb: 0.27, yt: 0.86, hw: 0.86 },
      { z: -0.30, yb: 0.26, yt: 0.84, hw: 0.88 },
      { z: 0.35, yb: 0.26, yt: 0.82, hw: 0.90 },
      { z: 0.90, yb: 0.27, yt: 0.79, hw: 0.95 },
      { z: 1.28, yb: 0.28, yt: 0.75, hw: 0.93 },
      { z: 1.68, yb: 0.30, yt: 0.67, hw: 0.86 },
      { z: 1.95, yb: 0.34, yt: 0.57, hw: 0.76 },
      { z: 2.06, yb: 0.40, yt: 0.51, hw: 0.56 }
    ];
    carArchDeck = archDeckLift(STATIONS, carSpec);
    carBodySt = STATIONS;
    const bodyGeo = buildLoft(STATIONS, 64);
    const body = new THREE.Mesh(bodyGeo, bodyPaint(paintMat));
    body.castShadow = true; body.receiveShadow = true;
    g.add(body);

    // ---- 翼子板 / 轮拱（统一由 buildWheelArches 生成，见 buildCar）----

    // 车门下凹（进气槽）
    for (const sx of [-1, 1]) {
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.78), trimMat);
      intake.position.set(sx * 0.885, 0.48, -0.05);
      intake.rotation.z = sx * 0.05;
      g.add(intake);
    }

    // ---- 座舱玻璃：长机盖 + 低平车顶 + 长溜背（跑车比例）----
    const cs = new THREE.Shape();
    cs.moveTo(0.72, 0.80);
    cs.lineTo(0.20, 1.075);
    cs.quadraticCurveTo(0.06, 1.112, -0.10, 1.116);
    cs.lineTo(-0.46, 1.106);
    cs.quadraticCurveTo(-0.68, 1.072, -0.86, 0.952);
    cs.lineTo(-1.26, 0.795);
    cs.lineTo(-1.26, 0.735);
    cs.lineTo(0.72, 0.735);
    const cabinGeo = new THREE.ExtrudeGeometry(cs, {
      depth: 1.61, bevelEnabled: true, bevelThickness: 0.032, bevelSize: 0.038,
      bevelSegments: 5, curveSegments: 20, steps: 1
    });
    cabinGeo.translate(0, 0, -0.805);
    taperCabin(cabinGeo, 0.66, 0.17);
    sculptCabin(cabinGeo, 0.735, 1.116, 0.34, 1.5, 0.45);
    squashCabin(cabinGeo, 0.735, 0.86);
    cabinGeo.rotateY(-Math.PI / 2);
    const cabin = new THREE.Mesh(cabinGeo, glassMat);
    g.add(cabin);

    // 车顶：整舱黑玻璃一体（不再单独贴漆面板，避免面板从玻璃里穿出来）

    // （轮拱由车身截面自然过渡）


    // 底盘外观统一由 buildUnderbody 生成（贴着车壳下沿收进去的暗色托底），
    // 不再在这里摆一排平板：方板比车头车尾还宽，低机位看就是车底吊着一块黑板。

    // ---- 尾翼 ----
    const wingMat = wingPaintMat || paintMat;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.05, 0.30), wingMat);
    wing.position.set(0, 1.13, -1.92);
    wing.rotation.x = 0.09;
    wing.castShadow = true;
    g.add(wing);
    for (const sx of [-1, 1]) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.36), trimMat);
      plate.position.set(sx * 0.725, 1.105, -1.93);
      g.add(plate);
    }
    for (const sx of [-0.46, 0.46]) {
      const sup = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.10), trimMat);
      sup.position.set(sx, 0.99, -1.90);
      g.add(sup);
    }

    // ---- 灯 ----
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff6e0 });
    const headGeo = new THREE.BoxGeometry(0.30, 0.062, 0.06);
    for (const sx of [-0.34, 0.34]) {
      const h = new THREE.Mesh(headGeo, headMat);
      h.position.set(sx, 0.475, 2.035);
      h.rotation.x = -0.12;
      g.add(h);
    }
    brakeMat = new THREE.MeshBasicMaterial({ color: 0xff2b46 });
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.00, 0.065, 0.05), brakeMat);
    tail.position.set(0, 0.575, -2.055);
    g.add(tail);
    const tailBase = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.10, 0.03), trimMat);
    tailBase.position.set(0, 0.575, -2.03);
    g.add(tailBase);
    const tailGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex || makeGlowTexture(), color: 0xff2a4c, transparent: true,
      opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    tailGlow.scale.set(1.3, 0.45, 1);
    tailGlow.position.set(0, 0.575, -2.085);
    g.add(tailGlow);

    // 排气
    for (const sx of [-0.3, 0.3]) {
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.088, 0.15, 12), chromeMat);
      ex.rotation.x = Math.PI / 2;
      ex.position.set(sx, 0.34, -2.02);
      g.add(ex);
    }

    // 后视镜（镜臂 + 漆面镜壳 + 镜片）：压在门肩线外侧，扎进车身
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.026, 0.028), trimMat);
      arm.position.set(sx * 0.79, 0.822, 0.66);
      g.add(arm);
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.075, 0.095), paintMat);
      pod.position.set(sx * 0.942, 0.832, 0.648);
      pod.castShadow = true;
      g.add(pod);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.125, 0.052), chromeMat);
      face.position.set(sx * 0.945, 0.832, 0.598);
      face.rotation.y = Math.PI;
      g.add(face);
    }

    // 车窗立柱 / 腰线饰条：让侧面轮廓不再是一整块黑
    for (const sx of [-1, 1]) {
      const bp = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.23, 0.085), trimMat);
      bp.position.set(sx * 0.556, 0.925, -0.06);
      g.add(bp);
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.032, 1.90), chromeMat);
      belt.position.set(sx * 0.552, 0.782, 0.02);
      g.add(belt);
      // 后翼子板前缘进气口（超跑标志性细节）
      const rearIntake = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.20, 0.30), trimMat);
      rearIntake.position.set(sx * 0.855, 0.735, -0.90);
      rearIntake.rotation.z = sx * 0.06;
      g.add(rearIntake);
      const rearLIP = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.024, 0.26), new THREE.MeshBasicMaterial({ color: accent }));
      rearLIP.position.set(sx * 0.858, 0.828, -0.90);
      g.add(rearLIP);
    }

    // 前保险杠进气格栅 + 拖车钩盖
    const grilleBox = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.20, 0.07), trimMat);
    grilleBox.position.set(0, 0.35, 2.028);
    g.add(grilleBox);
    for (let i = 0; i < 3; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.022, 0.03), new THREE.MeshStandardMaterial({ color: 0x1b1b24, metalness: 0.8, roughness: 0.4 }));
      slat.position.set(0, 0.295 + i * 0.058, 2.055);
      g.add(slat);
    }
    // 机盖散热槽：逐点取车身截面高度贴面，原来是固定 y 的平板，会翘边穿出机盖
    for (const sx of [-0.30, 0.30]) {
      const vent = new THREE.Mesh(bodyPatchGeo(STATIONS, sx, 1.34, 0.135, 0.16, 0.006, 4, 6), trimMat);
      g.add(vent);
    }
    // 前翼子板侧风口
    for (const sx of [-1, 1]) {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.075, 0.24), trimMat);
      pocket.position.set(sx * 0.885, 0.60, 0.78);
      g.add(pocket);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.018, 0.20), new THREE.MeshBasicMaterial({ color: accent }));
      fin.position.set(sx * 0.888, 0.60, 0.78);
      g.add(fin);
    }
    // 车顶鲨鱼鳍天线 + 牌照
    const fin2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.20), trimMat);
    fin2.position.set(0, 1.062, -0.52);
    fin2.rotation.x = 0.28;
    g.add(fin2);
    const drlMat = new THREE.MeshBasicMaterial({ color: 0xd8f4ff });
    for (const sx of [-1, 1]) {
      const drl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.022, 0.03), drlMat);
      drl.position.set(sx * 0.35, 0.545, 2.036);
      g.add(drl);
    }
    }

    // ---- 细节件：后视镜 / 门把手 / 前照灯光柱（所有车型统一）----
    addCarDetails(g, spec, paintMat, trimMat, glassMat, chromeMat, accent);

    // ---- 轮拱 / 翼子板（所有车型统一，避免轮胎穿出车壳）----
    if (carState.model === 'g') {
      const plastic = new THREE.MeshStandardMaterial({
        color: 0x191a20, metalness: 0.28, roughness: 0.78, side: THREE.DoubleSide
      });
      buildWheelArches(g, spec, paintMat, trimMat, null, {
        mat: plastic, lip: plastic,
        rad: spec.wheelR + 0.042, wd: spec.tireW + 0.17, arc: Math.PI * 1.12,
        bulge: 0.078, taper: 0.18, out: 0.052
      });
    } else if ((carState.model !== 'hr' && carState.model !== 'f1') || g.children.length) {
      // 幻刃 / SF-26 用高模时没有程序化车身，轮拱已经在模型里
      buildWheelArches(g, spec, paintMat, trimMat, carArchDeck);
    }

    // ---- 底盘护板：放样车型用贴壳的暗色托底；方盒车型（大 G / 猛禽）用自带的侧板 ----
    if (carBodySt && carBodySt.length > 3) buildUnderbody(g, carBodySt, spec);

    // 底盘接触阴影：外圈大虚影 + 内圈紧实阴影，两层叠出“压在地上”的重量感
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.contactW * 1.34, spec.contactL * 1.22),
      new THREE.MeshBasicMaterial({
        map: carBlobTexture(), transparent: true, opacity: 0.34,
        depthWrite: false
      })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.014;
    halo.userData.groundDecal = true;
    g.add(halo);

    const contact = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.contactW, spec.contactL),
      new THREE.MeshBasicMaterial({
        map: carBlobTexture(), transparent: true, opacity: 0.62,
        depthWrite: false
      })
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.02;
    contact.userData.groundDecal = true;
    g.add(contact);

    // 贴地的深色核心：直接压出一个“车轮压进路面”的暗块
    if (!shadowTex) shadowTex = makeContactShadowTexture();
    const darkCore = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.contactW * 0.66, spec.contactL * 0.82),
      new THREE.MeshBasicMaterial({
        map: shadowTex, color: 0x000000, transparent: true, opacity: 0.9,
        depthWrite: false, blending: THREE.NormalBlending
      })
    );
    darkCore.rotation.x = -Math.PI / 2;
    darkCore.position.y = 0.026;
    darkCore.userData.groundDecal = true;
    darkCore.renderOrder = 5;
    g.add(darkCore);

    // 底盘霓虹（车漆在湿滑路面上的反光池）
    const under = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.glowW * 0.7, spec.glowL * 0.72),
      new THREE.MeshBasicMaterial({
        map: glowTex || makeGlowTexture(), color: colorHex, transparent: true, opacity: 0.1,
        blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    under.rotation.x = -Math.PI / 2;
    under.position.y = 0.05;
    under.userData.groundDecal = true;
    g.add(under);

    // 车底最亮的一层反光，紧贴车体轮廓
    const underCore = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.glowW * 0.42, spec.glowL * 0.46),
      new THREE.MeshBasicMaterial({
        map: glowTex || makeGlowTexture(), color: new THREE.Color(colorHex), transparent: true,
        opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    underCore.rotation.x = -Math.PI / 2;
    underCore.position.y = 0.034;
    underCore.userData.groundDecal = true;
    g.add(underCore);

    // 尾灯光晕在湿地面上的红影：刹车时变亮，让车尾也“压”在路面上
    tailPoolMat = new THREE.MeshBasicMaterial({
      map: glowTex || makeGlowTexture(), color: 0xff2a4c, transparent: true, opacity: 0.2,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    const tailPool = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.6), tailPoolMat);
    tailPool.rotation.x = -Math.PI / 2;
    tailPool.position.set(0, 0.03, -Math.abs(spec.flameZ) - 0.55);
    tailPool.userData.groundDecal = true;
    g.add(tailPool);

    // 前照灯光斑
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(7.4, 10.5),
      new THREE.MeshBasicMaterial({
        map: glowTex || makeGlowTexture(), color: 0xffe6b8, transparent: true, opacity: 0.10,
        blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.06, spec.poolZ);
    pool.userData.groundDecal = true;
    g.add(pool);

    // ---- 轮子 ----
    const evoCar = (carState.model === 'evo' || carState.model === 'hr');
    const tireMat = new THREE.MeshStandardMaterial({ color: evoCar ? 0x111216 : 0x26272f, roughness: 0.9, metalness: 0.06, envMapIntensity: evoCar ? 0.45 : 0.7 });
    const rimToneCfg = rimToneDef();
    const rimMat = new THREE.MeshStandardMaterial({
        color: rimToneCfg.hex, metalness: rimToneCfg.metal, roughness: rimToneCfg.rough,
        envMapIntensity: rimToneCfg.env
      });
    // 典藏车也跟随「轮毂涂装」选择，不再写死颜色
    if (carState.model === 'hr') { rimMat.metalness = Math.max(rimMat.metalness, 0.9); rimMat.roughness = Math.min(rimMat.roughness, 0.2); }
    // EVO：展台和夜赛环境极暗，纯高金属度会整块发黑（像黑轮毂），
    // 压一点金属度、抬环境反射，轮辋才会是「亮银」而不是黑洞。
    // 但抬反射只该给亮色档：熏黑/暗红这类深色档被 6 倍环境反射一照，就又亮回银灰，
    // 选「熏黑」看不出变化 —— 深色档单独压低反射和自发光，让它真的是黑的。
    if (carState.model === 'evo' || carState.model === 'hr') {
      const _rc = new THREE.Color(rimToneCfg.hex);
      const rimDark = (0.2126 * _rc.r + 0.7152 * _rc.g + 0.0722 * _rc.b) < 0.24;
      rimMat.metalness = rimDark ? 0.50 : Math.min(rimMat.metalness, 0.40);
      rimMat.roughness = rimDark ? Math.max(rimMat.roughness, 0.34) : Math.max(rimMat.roughness, 0.16);
      rimMat.envMapIntensity = rimToneCfg.env * (rimDark ? 1.0 : 3.1);
      rimMat.emissive = _rc.clone().multiplyScalar(rimDark ? 0.03 : 0.22);   // 轮拱内极暗，给一点自发光才看得出「亮银」
      rimMat.needsUpdate = true;
    }
    const discMat = new THREE.MeshStandardMaterial({ color: 0x22222c, metalness: 0.85, roughness: 0.5, side: THREE.DoubleSide });
    const R = spec.wheelR, WD0 = spec.tireW, RR = spec.rimR;

    // 卡钳：在「盘面平面」里画（局部 XY 平面、法线 Z），最后把整组转到轮轴 = X，
    // 这样弧段天然与刹车盘同心，只要绕 X 一转就能决定它停在轮子上哪个角度。
    function makeCaliper(rimR, tireW, mat, outX) {
      const outer = new THREE.Group();
      const inner = new THREE.Group();
      // 这套刹车件全部做成「贴在轮辐背后的一层薄片」，深度只占 6mm：
      // 车身侧板一定在轮辐面之内，所以薄片永远压不到车漆；同时薄片也永远在轮辐背面之外，
      // 不会再从辐条缝里"扎"出来 —— 之前那版卡钳有 2~3cm 厚，就是它顶穿轮辐、也是它顶到车身里去的。
      const arc = 1.55;                     // 弧度（约 89°）：跨三四根辐条，缝里看到的是连成一气的夹钳
      const rad = rimR * 0.630;             // 压在刹车盘外缘，正好落在轮辐内圈的孔里
      const wide = rimR * 0.115;            // 卡钳径向厚度
      const edgeMat = mat.clone();
      if (edgeMat.color) edgeMat.color.multiplyScalar(1.45);
      edgeMat.emissive = new THREE.Color(mat.color ? mat.color.getHex() : 0xffffff).multiplyScalar(0.30);
      // 主体：盘面平面上的一段扇形夹钳
      const body = new THREE.Mesh(new THREE.RingGeometry(rad - wide, rad + wide, 30, 1, Math.PI / 2 - arc / 2, arc), mat);
      inner.add(body);
      // 外缘机加工亮边：让薄片有"分层"的立体感
      const edge = new THREE.Mesh(new THREE.RingGeometry(rad + wide * 0.58, rad + wide * 0.96, 30, 1, Math.PI / 2 - arc * 0.47, arc * 0.94), edgeMat);
      edge.position.z = 0.0012;
      inner.add(edge);
      // 跨在盘上的活塞座：只朝外鼓 3mm，藏在辐条背后
      const house = new THREE.Mesh(new THREE.BoxGeometry(rimR * 0.20, rimR * 0.13, 0.0034), mat);
      house.position.set(Math.cos(Math.PI / 2) * rad, rad, 0.0018);
      inner.add(house);
      // 两端收口的小座
      for (const sgn of [-1, 1]) {
        const a2 = Math.PI / 2 + sgn * (arc / 2);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(rimR * 0.055, wide * 1.5, 0.0026), mat);
        cap.position.set(Math.cos(a2) * rad, Math.sin(a2) * rad, 0.0013);
        cap.rotation.z = a2 - Math.PI / 2;
        inner.add(cap);
      }
      inner.rotation.y = Math.PI / 2;       // 盘面平面 → 轮轴 X
      outer.add(inner);
      // 停在大约 10 点方向：真车卡钳基本都在这个方位，且落在轮辐开孔里
      outer.rotation.x = -2.05;   // 停在左下（7~8 点方向）：下方辐条最疏，卡钳露得最完整
      outer.position.x = outX || 0;
      return outer;
    }

    // WDx：这一只轮子的胎宽（前轮收窄时传小一点，其余传默认）
    const makeWheel = (WDx, out, rS) => {
      const wg = new THREE.Group();
      const WD = WDx || WD0;
      const OUT = out >= 0 ? 1 : -1;   // 这一只轮子的“朝外”方向（±x）
      const half = WD / 2;
      const rs = rimStyleDef();
      // 胎体做成开口圆柱：原来圆柱的两个端盖是实心黑盘，把里面的轮辋整个挡住
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(R, R, WD, 28, 1, true), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wg.add(tire);
      // 胎侧橡胶圈：只保留轮辋外圈到胎面这一圈胎壁，中间露出真正的轮辋
      const swRingGeo = new THREE.RingGeometry(RR * 0.996, R * 1.001, 30, 1);
      for (const s2 of [-1, 1]) {
        const swRing = new THREE.Mesh(swRingGeo, tireMat);
        swRing.rotation.y = s2 * Math.PI / 2;
        swRing.position.x = s2 * (half - 0.006);
        wg.add(swRing);
      }

      // 轮内背板（挡泥盘）：以前轮辐开孔后面是空的，直接看到车身红漆 —— 看着就像卡钳/车身「穿模」进来。
      // 只放在朝内那一侧，从车外看进去是一块深色底，卡钳和刹车盘才立得住。
      // 通风盘形状的鼓：外端盖板正对车外，把透进来的车身红漆整片挡掉（原来那张薄圆片还在车身面之内）
      // 盖板位置固定吊在「轮辐背面之后 58mm」：车身侧板无论多宽，都在这层之内，
      // 从辐条缝里看到的永远是这块深色盘，不会再透出车漆（之前按胎宽比例算，窄胎车型就漏了）。
      // 鼓身要做到比胎面还宽：只挡「正面」不够，侧面斜看时视线会从轮内侧那条缝钻进去，
      // 正好打在轮拱里的车身侧板上 —— GT 后轮斜看透色就是这个缝。做满整条胎宽再加一点，轮内才是一个封闭的暗腔。
      const drumL = Math.max(WD * 1.08, 0.12);
      const drumCap = OUT * (half - 0.048);
      const backDrum = new THREE.Mesh(new THREE.CylinderGeometry(RR * 0.995, RR * 0.995, drumL, 30, 1, false), wheelBackMat);
      backDrum.rotation.z = Math.PI / 2;
      backDrum.position.x = drumCap - OUT * drumL / 2;
      wg.add(backDrum);

      // 轮辋筒身（比轮胎略窄，留出胎壁）
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(RR, RR, WD * 0.94, 24, 1, true), innerMat);
      barrel.rotation.z = Math.PI / 2;
      wg.add(barrel);

      // 胎壁圆边（让轮胎不再是平板圆盘）
      const sidewallMat = new THREE.MeshStandardMaterial({ color: 0x24242e, roughness: 0.86, metalness: 0.06 });
      for (const s of [-1, 1]) {
        const sw = new THREE.Mesh(new THREE.TorusGeometry(R * 0.93, 0.028, 6, 26), sidewallMat);
        sw.rotation.y = Math.PI / 2;
        sw.position.x = s * (half - 0.012);
        wg.add(sw);
      }

      // 两侧轮辐（两侧都做，左右轮都朝外）
      // 关键：轮辐 / 轮唇 / 中心盖的外缘全部收在胎面（half）以内，做成内凹的深盘轮心。
      // 之前中心盖凸出胎壁 3.7cm、轮辐凸出 0.9cm，正好从翼子板里"穿"出来，就是轮毂穿模。
      for (const s of [-1, 1]) {
        // 轮辐底板：原来是整块实心圆盘，把轮心整片糊死 —— 刹车盘、卡钳全被它挡在后面，
        // 「红色卡钳」选了也看不见。改成环形底板，中间留出开孔，露出刹车盘和卡钳。
        const face = new THREE.Mesh(new THREE.RingGeometry(RR * 0.775, RR * 0.98, 40, 1), innerMat);
        face.rotation.y = s * Math.PI / 2;
        face.position.x = s * (half - 0.040);
        wg.add(face);

        for (let i = 0; i < rs.n; i++) {
          // 单臂辐条：从轮心长到轮唇，轮心端按 taper 收窄。
          // 旧写法是"整根横跨直径"的长条，5 根会被看成 10 根，三档样式几乎没有差别。
          const L = RR * rs.len;
          const sg = new THREE.BoxGeometry(rs.w, L, RR * rs.th);
          const sp = sg.attributes.position;
          for (let v = 0; v < sp.count; v++) {
            if (sp.getY(v) < 0) { sp.setX(v, sp.getX(v) * rs.taper); sp.setZ(v, sp.getZ(v) * rs.taper); }
          }
          sg.translate(0, L / 2 + 0.008, 0);
          sg.computeVertexNormals();
          const spoke = new THREE.Mesh(sg, rimMat);
          spoke.position.x = s * (half - 0.028);
          spoke.rotation.x = (i / rs.n) * Math.PI * 2;
          // twist：辐条绕自己那根径向轴拧一下（原厂涡轮叶片就是这么旋的）
          if (rs.twist) spoke.rotateY(rs.twist);
          wg.add(spoke);
        }
        // 第二层短叶：错开半个节距、只长到半径一半，凑出原厂那种"密而旋"的双层叶片
        if (rs.second) {
          for (let i = 0; i < rs.second; i++) {
            const L2 = RR * (rs.secondLen || 0.46);
            const sg2 = new THREE.BoxGeometry(rs.w * 0.86, L2, RR * (rs.secondTh || rs.th * 0.7));
            const sp2 = sg2.attributes.position;
            for (let v = 0; v < sp2.count; v++) {
              if (sp2.getY(v) < 0) { sp2.setX(v, sp2.getX(v) * 0.45); sp2.setZ(v, sp2.getZ(v) * 0.45); }
            }
            sg2.translate(0, L2 / 2 + 0.008, 0);
            sg2.computeVertexNormals();
            const spm = new THREE.Mesh(sg2, rimMat);
            spm.position.x = s * (half - 0.034);
            spm.rotation.x = ((i + 0.5) / rs.second) * Math.PI * 2;
            if (rs.twist) spm.rotateY(-rs.twist * 0.8);
            wg.add(spm);
          }
        }

        // 轮辋唇边（亮银），提升金属轮廓
        const lip = new THREE.Mesh(new THREE.TorusGeometry(RR * 0.955, 0.015, 6, 26), rimMat);
        lip.rotation.y = Math.PI / 2;
        lip.position.x = s * (half - 0.018);
        wg.add(lip);

        const hub = new THREE.Mesh(new THREE.CylinderGeometry(RR * 0.22, RR * 0.25, 0.04, 14), rimMat);
        hub.rotation.z = Math.PI / 2;
        hub.position.x = s * (half - 0.032);
        wg.add(hub);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(RR - 0.008, 0.01, 6, 26), new THREE.MeshBasicMaterial({ color: 0x5df3ff }));
        ring.rotation.y = Math.PI / 2;
        ring.position.x = s * (half - 0.030);
        wg.add(ring);
      }
      // 刹车盘
      // 刹车盘收进轮辋内：原来做到和胎面一样宽，会在轮辋正面糊成一大块黑板
      // 刹车盘：做成一片薄盘塞在挡泥盘盖板和轮辐之间（原来是一根和胎面同宽的粗筒，被车身面整个盖住）
      const rotorR = RR * 0.60;
      const rotor = new THREE.Mesh(new THREE.CylinderGeometry(rotorR, rotorR, 0.002, 30), rotorMat);
      rotor.userData.rotor = true;
      rotor.rotation.z = Math.PI / 2;
      rotor.position.x = OUT * (half - 0.045);
      wg.add(rotor);
      // 前轮整体缩一圈（只缩半径的 Y/Z，胎宽由 WDx 单独给），轮心高度由装配处同步下移
      if (rS && Math.abs(rS - 1) > 1e-4) wg.scale.set(1, rS, rS);
      return wg;
    };

    // 车身与车轮分离：车身放进 shell 承受侧倾/俯仰，车轮与地面贴片留在 g 上始终贴地
    const shell = new THREE.Group();
    const decals = [];
    for (const ch of Array.from(g.children)) {
      if (ch.userData.groundDecal) decals.push(ch); else shell.add(ch);
    }
    g.add(shell);
    for (const d of decals) g.add(d);
    carShell = shell;

    // EVO 前轮偏宽：前轴轮距按 +0.035 外扩、胎宽还跟后轮一样，
    // 装上高模的窄前翼子板就"探出"来了。这里前轴内收 12mm、胎宽收到 86%，
    // 后轴保持原样（后轮宽是超跑的正当比例，不动）。
    const frontIn = evoCar && !spec.uniformWidth ? 0.012 : 0;
    // 跑车比例：前轮比后轮小一圈、窄一档（GT / F8 / 兰博 / F12 在 CAR_SPEC 里给了 wheelRF / tireWF，
    // 其余车型没有这两个键，前轮就和后轮一样）。幻刃四轮等宽，使用实测轮距/轴位。
    const RF0 = spec.wheelRF || R, WDF0 = spec.tireWF || WD0, sF0 = RF0 / R;
    const trackF = spec.trackF != null ? spec.trackF : spec.track + 0.035 - frontIn;
    const trackR = spec.trackR != null ? spec.trackR : spec.track + 0.035;
    const wheelPos = [
      [trackF, spec.axleF, true, RF0, WDF0, sF0], [-trackF, spec.axleF, true, RF0, WDF0, sF0],
      [trackR, spec.axleR, false, R, WD0, 1], [-trackR, spec.axleR, false, R, WD0, 1]
    ];
    // 卡钳颜色：改装页「刹车卡钳」单独选（原厂才跟轮毂涂装走），没选就退回轮毂涂装自带的那个色
    const caliperHex = caliperColorFor(rimToneCfg, accent);
    const caliperMat = new THREE.MeshStandardMaterial({ color: caliperHex, metalness: 0.42, roughness: 0.26,
      envMapIntensity: 1.25, emissive: new THREE.Color(caliperHex).multiplyScalar(0.46) });   // 轮拱里极暗，给一点自发光才看得出是红钳
    // 轮内背板：几乎全黑的哑光，四个轮共用一份
    const wheelBackMat = new THREE.MeshStandardMaterial({ color: 0x0a0b10, metalness: 0.10, roughness: 0.92, side: THREE.DoubleSide });
    // 刹车盘：磨砂铸铁灰，比挡泥盘亮一档，才看得出盘面
    const rotorMat = new THREE.MeshStandardMaterial({ color: 0x3a3d47, metalness: 0.62, roughness: 0.44, envMapIntensity: 1.15 });
    // 轮内壁：纯哑光（几乎不反光）——轮辋内壁原来是镜面金属，会把旁边车身整片反射进来，看着像"轮毂漏车漆"
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x0b0c11, metalness: 0.02, roughness: 0.96, envMapIntensity: 0.25, side: THREE.DoubleSide });
    for (const [sx, sz, front, Rw, WDa, sA] of wheelPos) {
      const pivot = new THREE.Group();
      const narrowFront = evoCar && front && !spec.uniformWidth;
      const wheelW = narrowFront ? WDa * 0.86 : WDa;
      // 轮胎下沉 1.2cm：与路面咬合处被“压平”，视觉上真正压在地上
      // 前轮半径更小 → 轮心也随之降低，轮胎照样贴地
      pivot.position.set(sx, Rw - Rw * 0.035, sz);
      const spin = new THREE.Group();
      spin.add(makeWheel(wheelW, sx, sA));
      pivot.add(spin);
      // 卡钳（不随轮子转动）：贴着刹车盘外缘的一段弧形卡钳体，正对 12 点方向、略微前倾。
      // 旧版是塞在轮心的小方块，看着像贴了块砖；现在按刹车盘半径做弧，并有凸棱与桥板，侧看是「夹住盘」的体积。
      const wdThis = wheelW;
      // 卡钳贴在刹车盘外缘：前沿停在轮辐背面之后，永远不会扎穿轮辐
      // 这里的 sx 是轮子的 x 坐标（约 0.9m），不是 ±1：必须取符号再乘偏移。
      // 之前直接乘坐标，卡钳被推到挡泥盘里面，只露出一点点红，看着像卡钳不见了。
      pivot.add(makeCaliper(RR * (sA || 1), wdThis, caliperMat, Math.sign(sx) * (wdThis / 2 - 0.042)));
      pivot.userData.wheel = true;
      g.add(pivot);
      wheels.push({ pivot, spin, front, r: Rw });   // r：该轮实际半径（前轮更小 → 转得更快）
    }

    // 四个轮胎压地暗斑：让轮胎真正“压”在路面上，不飘
    if (!shadowTex) shadowTex = makeContactShadowTexture();
    const shade = new THREE.Group();
    for (const [sx, sz, _fr, Rw2] of wheelPos) {
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
        map: shadowTex, color: 0x000000, transparent: true, opacity: THEME.id === 'ice' ? 0.86 : 0.74,
        depthWrite: false, blending: THREE.NormalBlending
      }));
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(sx * 1.02, 0.019, sz);
      patch.scale.set(Rw2 * 1.85, Rw2 * 2.15, 1);
      patch.renderOrder = 4;
      shade.add(patch);
    }
    g.add(shade);
    carShadow = shade;

    // 车底环境遮蔽暗斑：一块柔和的椭圆暗影压在车身正下方。
    // 它不依赖阴影贴图（阴影贴图无论多快刷新都是离散的），
    // 是"车压在地上"最稳的那一层，高速时车底也不会发亮发飘。
    const belly = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
      map: shadowTex, color: 0x000000, transparent: true, opacity: 0.34,
      depthWrite: false, blending: THREE.NormalBlending
    }));
    belly.rotation.x = -Math.PI / 2;
    belly.position.set(0, 0.014, 0.02);
    bellyShadowBaseW = (spec ? spec.contactW : 3.4) * 0.60;
    bellyShadowBaseL = (spec ? spec.contactL : 5.0) * 0.92;
    belly.scale.set(bellyShadowBaseW, bellyShadowBaseL, 1);
    belly.renderOrder = 3;
    g.add(belly);
    bellyShadow = belly;

    g.userData.playerCar = true;
    // 清掉历史遗留的玩家车体分组：切车型 / 高模加载完成后重建时，旧分组可能还挂在场景根上
    // （会在出生点留下一辆"看不见的旧车"，轮毂卡钳之类的小件飘在车身四周）
    for (const old of scene.children.slice()) {
      if (old !== g && old.isGroup && old.userData && old.userData.playerCar) {
        try { old.parent.remove(old); } catch (e) {}
      }
    }
    carGroup = g;
    if (carState.model === 'evo') attachEvoGLB(g);
    if (carState.model === 'lcr') attachLcrGLB(g);
    if (carState.model === 'lsv') attachLsvGLB(g);
    if (carState.model === 'g') attachG63GLB(g);
    if (carState.model === 'f488') attachF488GLB(g);
    if (carState.model === 'p1') attachP1GLB(g);
    if (carState.model === 'p1gtr') attachP1GTRGLB(g);
    if (carState.model === 'p911') attachP911GLB(g);
    if (carState.model === 'f80') attachF80GLB(g);
    if (carState.model === 'sf90') attachSf90GLB(g);
    if (carState.model === 'hr') attachHuanrenGLB(g);
    if (carState.model === 'f1') attachF1GLB(g);
    // 直接挂到场景根：buildWorld 里 scene.add 被临时重定向到 worldGroup，
    // 车一旦被塞进 worldGroup，下次切图 disposeWorld 会把车的几何和材质一起销毁，整车凭空消失
    THREE.Object3D.prototype.add.call(scene, carGroup);

    // 尾焰
    for (let i = 0; i < 2; i++) {
      const flame = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex || makeGlowTexture(), color: nitroPreset().mist, transparent: true,
        opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      flame.scale.set(1.4, 1.4, 1);
      flame.position.set(i === 0 ? -spec.flameX : spec.flameX, spec.flameY, spec.flameZ);
      g.add(flame);
      boostFlames.push(flame);
    }
    // 弹射氮气：两支向后喷的气柱（外蓝紫 + 内白热）＋ 嘴口白炽光团 + 体积气雾
    nitroJets = [];
    const jetTex = jetTexShared || (jetTexShared = makeJetTexture());
    const mistTex = glowTex || makeGlowTexture();
    const jetZ = Math.abs(spec.flameZ) - 0.04;
    for (let i = 0; i < 2; i++) {
      const grp = new THREE.Group();
      grp.position.set(i === 0 ? -spec.flameX : spec.flameX, spec.flameY, -jetZ);
      grp.rotation.y = (i === 0 ? 1 : -1) * 0.06;

      const outerGeo = new THREE.ConeGeometry(0.175, 1.34, 18, 1, true);
      outerGeo.rotateX(-Math.PI / 2);
      outerGeo.translate(0, 0, -0.5);
      const outer = new THREE.Mesh(outerGeo, new THREE.MeshBasicMaterial({
        map: jetTex, color: nitroPreset().main, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      outer.renderOrder = 6;
      grp.add(outer);

      // 外圈柔焰：比主气柱更宽更暗一层，叠出“火焰有厚度”的体积感
      const softGeo = new THREE.ConeGeometry(0.32, 0.78, 18, 1, true);
      softGeo.rotateX(-Math.PI / 2);
      softGeo.translate(0, 0, -0.39);
      const soft = new THREE.Mesh(softGeo, new THREE.MeshBasicMaterial({
        map: jetTex, color: nitroPreset().mist, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      soft.renderOrder = 5;
      grp.add(soft);

      const coreGeo = new THREE.ConeGeometry(0.078, 0.84, 14, 1, true);
      coreGeo.rotateX(-Math.PI / 2);
      coreGeo.translate(0, 0, -0.42);
      const core = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({
        map: jetTex, color: nitroPreset().core, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      core.position.z = -0.02;
      core.renderOrder = 7;
      grp.add(core);

      // 嘴口白炽光团（径向贴图，不能再用带状贴图，否则会露方形）
      const mouth = new THREE.Sprite(new THREE.SpriteMaterial({
        map: mistTex, color: nitroPreset().mist, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      mouth.scale.set(0.72, 0.72, 1);
      mouth.position.z = -0.01;
      mouth.renderOrder = 8;
      grp.add(mouth);

      // 体积气雾：沿气柱方向两颗柔光，制造“气体扩散”
      const mists = [];
      for (let m = 0; m < 2; m++) {
        const mist = new THREE.Sprite(new THREE.SpriteMaterial({
          map: mistTex, color: nitroPreset().mist, transparent: true, opacity: 0,
          blending: THREE.AdditiveBlending, depthWrite: false
        }));
        mist.position.set(0, m === 0 ? 0 : 0.02, -(0.34 + m * 0.72));
        mist.scale.set(0.6 + m * 0.45, 0.6 + m * 0.45, 1);
        mist.renderOrder = 6;
        grp.add(mist);
        mists.push(mist);
      }

      // 点火冲击环：嘴口一圈向外炸开的冲击波
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.225, 30), new THREE.MeshBasicMaterial({
        map: mistTex, color: nitroPreset().core, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      ring.position.z = -0.04;
      ring.renderOrder = 9;
      grp.add(ring);

      // 点火闪光：嘴口一大团白炽光，只在点火瞬间一闪
      const flare = new THREE.Sprite(new THREE.SpriteMaterial({
        map: mistTex, color: nitroPreset().core, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      flare.scale.set(2.7, 2.7, 1);
      flare.position.z = -0.06;
      flare.renderOrder = 10;
      grp.add(flare);

      grp.visible = false;
      g.add(grp);
      nitroJets.push({ grp, outer, soft, core, mouth, mists, ring, flare });
    }

    // 氮气冷光：弹射时把车尾与身后路面照亮
    carNitroLight = new THREE.PointLight(nitroPreset().light, 0, 5.4, 2);
    carNitroLight.position.set(0, spec.flameY + 0.16, -(Math.abs(spec.flameZ) + 0.5));
    g.add(carNitroLight);

    // 尾翼贴图区域：直接量尾翼材质的网格包围盒（含迎角旋转），换车型 / 换尾翼样式都不用另配参数
    if (wingPaintMat && wingPaintMat.userData && wingPaintMat.userData.liv && wingPaintMat.userData.liv.uniforms) {
      const wu2 = wingPaintMat.userData.liv.uniforms;
      const wbox = new THREE.Box3();
      let wany = false;
      g.updateMatrixWorld(true);
      g.traverse((o) => {
        if (!o.isMesh || !o.geometry || o.material !== wingPaintMat) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        // 从网格一路乘到车身组：尾翼可能挂在带迎角的子组里，只取 o.matrix 会漏掉父级旋转
        const mm = o.matrix.clone();
        let pp = o.parent;
        while (pp && pp !== g) { mm.premultiply(pp.matrix); pp = pp.parent; }
        wbox.union(o.geometry.boundingBox.clone().applyMatrix4(mm));
        wany = true;
      });
      if (wany && !wbox.isEmpty()) {
        wu2.uWingZ0.value = wbox.min.z;
        wu2.uWingZ1.value = wbox.max.z;
        wu2.uWingHw.value = Math.max(0.10, Math.max(Math.abs(wbox.min.x), Math.abs(wbox.max.x)));
      }
    }
    // F8 尾翼：必须挂在车身姿态组上（车模根上的件不进入渲染链），随侧倾俯仰一起动
    if (carState.model === 'f') buildF8Wing(shell);
    addLicensePlates(g);
    // 高模车身由各自的加载逻辑管理（几何还是多副本共享的），只合并程序化的部分。
    // 缩略图要按单个零件算取景框、按零件隐藏光束，画图期间保持零件独立
    if (thumbBusy) { /* 不合并 */ }
    else if (attachedHighBodyInfo().roots) wheels.forEach((w) => batchSiblings(w.pivot));
    else batchSiblings(g);
    carGroup.position.set(carState.pos.x, carState.pos.y || 0, carState.pos.z);
    carGroup.rotation.y = carState.yaw;
    collectHeadParts();
    applyHeadlights();
  }

