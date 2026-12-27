  // 法拉利 F12berlinetta（限定）：前置 V12 长车头 GT
  // 长机盖 + 座舱靠后 + 溜背短尾 + 宽后肩；车门导流槽、四圆尾灯、鸭尾、四出排气
  function buildF12(g, paintMat, trimMat, glassMat, chromeMat, accent) {
    const ST0 = [
      { z: -2.24, yb: 0.400, yt: 0.750, hw: 0.800 },
      { z: -2.10, yb: 0.330, yt: 0.820, hw: 0.905 },
      { z: -1.72, yb: 0.270, yt: 0.868, hw: 0.975 },
      { z: -1.26, yb: 0.240, yt: 0.885, hw: 0.975 },
      { z: -0.72, yb: 0.230, yt: 0.868, hw: 0.935 },
      { z: -0.16, yb: 0.230, yt: 0.848, hw: 0.915 },
      { z: 0.42, yb: 0.230, yt: 0.822, hw: 0.925 },
      { z: 0.98, yb: 0.240, yt: 0.788, hw: 0.955 },
      { z: 1.46, yb: 0.250, yt: 0.738, hw: 0.965 },
      { z: 1.86, yb: 0.270, yt: 0.658, hw: 0.930 },
      { z: 2.12, yb: 0.270, yt: 0.585, hw: 0.860 },
      { z: 2.28, yb: 0.285, yt: 0.540, hw: 0.740 },
      { z: 2.36, yb: 0.300, yt: 0.500, hw: 0.600 }
    ];
    carArchDeck = archDeckLift(ST0, carSpec);
    const ST = smoothStations(ST0, 52);
    carBodySt = ST;
    const body = new THREE.Mesh(buildLoft(ST, 72), bodyPaint(paintMat));
    body.castShadow = true; body.receiveShadow = true;
    g.add(body);

    // 车身曲面取点：灯组 / 饰条 / 进气口都贴到真实曲面上，不悬空也不埋进车壳
    const stAt = (z) => {
      let i = 0;
      while (i < ST.length - 2 && ST[i + 1].z < z) i++;
      const a = ST[i], b = ST[i + 1];
      const t = Math.min(1, Math.max(0, (z - a.z) / ((b.z - a.z) || 1)));
      return { yb: a.yb + (b.yb - a.yb) * t, yt: a.yt + (b.yt - a.yt) * t, hw: a.hw + (b.hw - a.hw) * t };
    };
    const surfY = (z, x) => {
      const st = stAt(z);
      let lo = (st.yb + st.yt) / 2, hi = st.yt + 0.02;
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        if (surfHalfWidth(ST, z, mid) > Math.abs(x)) lo = mid; else hi = mid;
      }
      return (lo + hi) / 2;
    };
    const surfTilt = (z, x) => Math.atan2(surfY(z, x + 0.03) - surfY(z, x - 0.03), 0.06);
    const sideX = (z, y) => surfHalfWidth(ST, z, y);

    // 座舱：座舱靠后、前挡大倾角、溜背一路滑到尾厢
    const cs = new THREE.Shape();
    cs.moveTo(0.56, 0.820);
    cs.lineTo(0.02, 1.105);
    cs.quadraticCurveTo(-0.12, 1.160, -0.32, 1.165);
    cs.lineTo(-0.68, 1.135);
    cs.quadraticCurveTo(-1.12, 1.050, -1.52, 0.925);
    cs.lineTo(-1.80, 0.850);
    cs.lineTo(-1.80, 0.775);
    cs.lineTo(0.56, 0.775);
    const cabinGeo = new THREE.ExtrudeGeometry(cs, {
      depth: 1.48, bevelEnabled: true, bevelThickness: 0.072, bevelSize: 0.058,
      bevelSegments: 11, curveSegments: 30, steps: 1
    });
    cabinGeo.translate(0, 0, -0.74);
    taperCabin(cabinGeo, 0.64, 0.16);
    squashCabin(cabinGeo, 0.775, 0.94);
    domeCabin(cabinGeo, 0.80, 1.19, 0.300);
    cabinGeo.rotateY(-Math.PI / 2);
    const cabin = new THREE.Mesh(cabinGeo, glassMat);
    cabin.castShadow = true;
    g.add(cabin);

    // 顶棚：做成座舱玻璃的"同心外壳"——同样的收肩曲线、同样的圆角，只是整套尺寸外扩 1cm。
    // 这样顶棚每一处都紧贴玻璃、又永远压不出穿模，侧窗到车顶是一条连续的圆弧肩线
    const rs = new THREE.Shape();
    // 顶棚上缘严格跟着座舱顶线走（只比玻璃高一点点），所以侧视里它就是车顶轮廓本身，
    // 不会像一块"贴"在玻璃上的小板子；下缘埋进玻璃里，露出的一条就是圆滚滚的肩线
    rs.moveTo(0.16, 1.006);
    rs.quadraticCurveTo(0.02, 1.104, -0.34, 1.176);
    rs.lineTo(-0.66, 1.146);
    rs.quadraticCurveTo(-0.92, 1.104, -1.06, 1.036);
    rs.lineTo(-1.10, 0.998);
    rs.lineTo(0.16, 0.998);
    const roofGeo = new THREE.ExtrudeGeometry(rs, {
      depth: 1.50, bevelEnabled: true, bevelThickness: 0.074, bevelSize: 0.022,
      bevelSegments: 14, curveSegments: 30, steps: 1
    });
    roofGeo.translate(0, 0, -0.75);
    taperCabin(roofGeo, 0.64, 0.16);
    squashCabin(roofGeo, 0.775, 0.94);
    domeCabin(roofGeo, 0.80, 1.19, 0.300);
    roofGeo.translate(0, 0.042, 0);   // 整体抬高，顶棚顶面永远压在玻璃顶面之上
    roofGeo.rotateY(-Math.PI / 2);
    const roof = new THREE.Mesh(roofGeo, paintMat);
    roof.castShadow = true;
    g.add(roof);

    const ventMat = new THREE.MeshStandardMaterial({ color: 0x05060a, metalness: 0.72, roughness: 0.46 });
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x14141c, metalness: 0.6, roughness: 0.36, envMapIntensity: 1.1 });
    const accentMat = new THREE.MeshBasicMaterial({ color: accent });

    // 贴曲面取点生成的面片：机盖槽 / 导流口 / 灯组都严丝合缝贴在车壳上，不悬空也不穿模
    const surfPatch = (cx, cz, hw, hl, lift, nx, nz, taper) => {
      const pos = [], idx = [];
      for (let j = 0; j <= nz; j++) {
        const t = j / nz;
        const z = cz - hl + 2 * hl * t;
        const w = hw * (taper ? 0.5 + 0.5 * t : 1);
        const c = cx + (taper ? taper * t : 0);
        for (let i = 0; i <= nx; i++) {
          const x = c - w + (2 * w * i) / nx;
          pos.push(x, surfY(z, x) + lift, z);
        }
      }
      for (let j = 0; j < nz; j++) {
        for (let i = 0; i < nx; i++) {
          const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return geo;
    };

    // 机盖双散热槽 + 前翼子板导流口
    for (const sx of [-1, 1]) {
      g.add(new THREE.Mesh(surfPatch(sx * 0.27, 1.02, 0.10, 0.20, 0.018, 3, 6), ventMat));
    }

    // 车门导流槽（F12 标志性凹槽）+ 后翼子板进气口 + 侧裙 + 后视镜
    for (const sx of [-1, 1]) {
      const scZ = -0.34, scY = 0.60;
      const scX = sideX(scZ, scY) - 0.012;
      const scYaw = sx * Math.atan2(sideX(scZ + 0.4, scY) - sideX(scZ - 0.4, scY), 0.8);
      const scallop = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.13, 1.02), ventMat);
      scallop.position.set(sx * (scX - 0.008), scY, scZ);
      scallop.rotation.y = scYaw;
      g.add(scallop);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.02, 1.0), accentMat);
      lip.position.set(sx * (scX + 0.002), scY + 0.082, scZ);
      lip.rotation.y = scYaw;
      g.add(lip);
      const rz = -1.04, ry = 0.655;
      const rX = sideX(rz, ry) - 0.014;
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.30), ventMat);
      intake.position.set(sx * rX, ry, rz);
      intake.rotation.y = sx * Math.atan2(sideX(rz + 0.15, ry) - sideX(rz - 0.15, ry), 0.3);
      g.add(intake);
      const skX = sideX(0.0, 0.30) + 0.012;
      const sk = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 2.46), trimMat);
      sk.position.set(sx * skX, 0.185, -0.02);
      g.add(sk);
      const mz = 0.44, mx = 0.84;
      const my = surfY(mz, mx);
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.035), trimMat);
      stalk.position.set(sx * (mx + 0.05), my + 0.035, mz);
      g.add(stalk);
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.075, 0.105), paintMat);
      pod.position.set(sx * (mx + 0.19), my + 0.055, mz - 0.02);
      pod.castShadow = true;
      g.add(pod);
    }

    // 前脸：大中央进气 + 两侧进气 + 碳纤维前唇 + 贴地封板
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.125, 0.08), ventMat);
    grille.position.set(0, 0.398, 2.33);
    g.add(grille);
    // 前角风刀：两侧各两片，让车头更战斗
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        const can = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.014, 0.24), carbonMat);
        can.position.set(sx * (0.80 - k * 0.03), 0.34 + k * 0.085, 2.13 - k * 0.05);
        can.rotation.set(0.12, sx * 0.34, sx * 0.22);
        g.add(can);
      }
    }

    // 前大灯：顺着前翼子板向后掠的细长灯组（深色灯腔 + 亮面灯罩 + 外侧日行灯细条）
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff6e0 });
    const drlMat = new THREE.MeshBasicMaterial({ color: 0xd8f4ff });
    const lampMat = new THREE.MeshStandardMaterial({ color: 0x0a0d15, metalness: 0.65, roughness: 0.22 });
    for (const sx of [-1, 1]) {
      const hz = 1.92, hx = 0.76;
      g.add(new THREE.Mesh(surfPatch(sx * hx, hz, 0.088, 0.20, 0.003, 4, 8, -sx * 0.05), lampMat));
      g.add(new THREE.Mesh(surfPatch(sx * hx, hz, 0.068, 0.175, 0.011, 4, 8, -sx * 0.05), headMat));
      // 细横向光带：沿灯组中部横着拉一条，贴在灯组上方，比竖条更像是日行灯的光刃
      g.add(new THREE.Mesh(surfPatch(sx * hx, hz, 0.096, 0.017, 0.015, 10, 2, -sx * 0.05), drlMat));
    }

    // 尾部：四圆尾灯 + 格栅 + 扩散器 + 四出排气 + 鸭尾
    brakeMat = new THREE.MeshBasicMaterial({ color: 0xff2b46 });
    for (const sx of [-0.62, -0.33, 0.33, 0.62]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.018, 8, 20), chromeMat);
      ring.position.set(sx, 0.600, -2.245);
      g.add(ring);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.069, 0.069, 0.06, 18), brakeMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(sx, 0.600, -2.25);
      g.add(lens);
    }
    const rearMesh = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.14, 0.05), trimMat);
    rearMesh.position.set(0, 0.585, -2.235);
    g.add(rearMesh);
    for (const sx of [-0.42, -0.24, 0.24, 0.42]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.066, 0.14, 14), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(sx, 0.445, -2.23);
      g.add(pipe);
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.05, 12), ventMat);
      hole.rotation.x = Math.PI / 2;
      hole.position.set(sx, 0.445, -2.285);
      g.add(hole);
    }
    const duck = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.035, 0.20), wingPaintMat || paintMat);
    duck.position.set(0, 0.775, -2.16);
    duck.rotation.x = 0.10;
    g.add(duck);
    const rearGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex || makeGlowTexture(), color: 0xff2a4c, transparent: true,
      opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    rearGlow.scale.set(1.8, 0.55, 1);
    rearGlow.position.set(0, 0.60, -2.34);
    g.add(rearGlow);
  }

  // 大 G：方盒型硬派越野（圆灯、黑色轮眉、外挂备胎、车顶行李架）
  function buildTruck(g, paintMat, trimMat, glassMat, chromeMat, accent) {
    const paintV = bodyPaint(paintMat);
    const put = (geo, mat, x, y, z, rx, ry) => {
      let mm = mat;
      if (mat === paintMat && geo.parameters && geo.parameters.height !== undefined) {
        shadeBoxGeo(geo);
        mm = paintV;
      }
      const m = new THREE.Mesh(geo, mm);
      m.position.set(x, y, z);
      if (rx) m.rotation.x = rx;
      if (ry) m.rotation.y = ry;
      m.castShadow = true; m.receiveShadow = true;
      g.add(m);
      return m;
    };
    const B = (w, h, d, mat, x, y, z, rx, ry) => put(new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry);
    // 黑色塑料件（保险杠 / 中网底 / 防擦条 / 铰链 / 行李轨）：真黑，不用被漆色带亮的 trimMat
    const darkM = new THREE.MeshStandardMaterial({ color: 0x0c0d12, metalness: 0.30, roughness: 0.70 });
    const meshM = new THREE.MeshStandardMaterial({ color: 0x1a1d24, metalness: 0.55, roughness: 0.52 });
    const bowlM = new THREE.MeshStandardMaterial({ color: 0xa9b8c9, metalness: 0.82, roughness: 0.30 });

    // 车身：下箱体 + 腰线 + 前脸 + 机盖 + 座舱 + 车顶
    // 下箱体不再是一整块：轮胎顶在 0.983，原来 0.55~1.23 的箱子把半个轮胎包在里面。
    // 现在拆成「轮胎高度以下只在轮拱之间的三段」+「轮胎顶以上整条」，前后轮位置留出真正的轮拱开口。
    B(1.96, 0.22, 4.40, paintMat, 0, 1.12, 0);      // 腰身（轮胎顶以上，整条）
    B(1.96, 0.46, 1.76, paintMat, 0, 0.78, 0);      // 前后轮之间
    B(1.96, 0.46, 0.18, paintMat, 0, 0.78, 2.11);   // 车头下唇（轮拱之前）
    B(1.96, 0.46, 0.18, paintMat, 0, 0.78, -2.11);  // 车尾下唇（轮拱之后）
    // 底盘侧板：补上箱底 0.55 到大梁之间的空洞，低角度看过去不再透光
    B(1.98, 0.22, 1.72, paintMat, 0, 0.44, 0);
    B(2.00, 0.11, 4.44, trimMat, 0, 1.235, 0);
    B(1.94, 0.22, 1.30, paintMat, 0, 1.35, 1.55);
    B(1.80, 0.05, 1.24, paintMat, 0, 1.475, 1.57);
    B(1.90, 0.56, 3.46, paintMat, 0, 1.51, -0.33);
    B(1.96, 0.07, 3.48, paintMat, 0, 1.815, -0.33);
    B(1.94, 0.58, 0.05, paintMat, 0, 1.512, -2.088);
    // 机盖：参考图是一整块干净的白漆，只有正中一道很浅的隆起，没有散热槽
    B(0.60, 0.016, 1.10, paintMat, 0, 1.505, 1.58);

    // 玻璃（G 系高腰线、扁长侧窗）
    B(1.74, 0.300, 0.05, glassMat, 0, 1.646, 1.392, -0.06);
    B(1.58, 0.30, 0.05, glassMat, 0, 1.535, -2.070);
    for (const sx of [-1, 1]) {
      B(0.05, 0.315, 0.86, glassMat, sx * 0.952, 1.598, 0.86);
      B(0.05, 0.315, 0.86, glassMat, sx * 0.952, 1.598, -0.06);
      B(0.05, 0.285, 0.84, glassMat, sx * 0.952, 1.604, -1.28);
    }

    // 车顶：白顶本色 + 两侧一道细黑行李轨 + 前后收边（参考图没有横杆也没有射灯排）
    for (const sx of [-1, 1]) B(0.055, 0.048, 3.40, darkM, sx * 0.905, 1.872, -0.33);
    B(1.86, 0.045, 0.060, darkM, 0, 1.800, 1.372);
    B(1.84, 0.045, 0.060, darkM, 0, 1.874, -1.98);

    // 车门缝（前后门分缝，强化方块车轮廓）
    for (const sx of [-1, 1]) {
      B(0.016, 0.44, 0.014, trimMat, sx * 0.986, 0.99, 0.36);
      B(0.016, 0.44, 0.014, trimMat, sx * 0.986, 0.99, -0.28);
      B(0.016, 0.30, 0.014, trimMat, sx * 0.986, 0.99, -0.84);
      // 车门黑色防擦条（G 系侧身那条横贯的塑料条）
      B(0.022, 0.055, 1.90, darkM, sx * 0.989, 1.075, 0.02);
      // 外露门铰链：前后门各一对
      B(0.052, 0.105, 0.055, darkM, sx * 0.998, 1.300, 0.960);
      B(0.052, 0.105, 0.055, darkM, sx * 0.998, 0.960, 0.960);
      B(0.052, 0.105, 0.055, darkM, sx * 0.998, 1.300, -0.300);
      B(0.052, 0.105, 0.055, darkM, sx * 0.998, 0.960, -0.300);
      // 油箱盖（单侧）
      if (sx === 1) B(0.02, 0.16, 0.16, chromeMat, sx * 0.99, 1.12, -1.62);
    }

    // 黑色轮眉统一由 buildWheelArches 生成（buildCar 内），这里只留侧踏板
    for (const sx of [-1, 1]) B(0.16, 0.05, 1.72, trimMat, sx * 1.02, 0.325, 0);

    /* ---- 前脸：按参考图重做（镀铬框竖瀑中网 + 中央三叉星 + 双圆灯 + 白包围配黑下唇）---- */
    const headMat = new THREE.MeshBasicMaterial({ color: 0xf4ecd6 });
    const amberMat = new THREE.MeshBasicMaterial({ color: 0xffb03a });
    // 灯罩玻璃：深色镜面，有反光但不发白
    const lensM = new THREE.MeshStandardMaterial({ color: 0x0e1622, metalness: 0.94, roughness: 0.07, envMapIntensity: 1.2 });

    // 中网：镀铬外框 + 内凹黑底 + 9 条竖瀑镀铬条（比之前更宽、更薄、更浅）
    B(1.24, 0.024, 0.048, chromeMat, 0, 1.492, 2.220);
    B(1.24, 0.024, 0.048, chromeMat, 0, 1.208, 2.220);
    for (const sx of [-1, 1]) B(0.024, 0.306, 0.048, chromeMat, sx * 0.608, 1.350, 2.220);
    B(1.17, 0.258, 0.030, meshM, 0, 1.350, 2.203);
    for (let i = 0; i < 9; i++) B(0.020, 0.236, 0.038, chromeMat, -0.400 + i * 0.100, 1.350, 2.220);
    // 中央三叉星：暗底盘 + 细环 + 三根辐条 + 小轴心（不再像靶心）
    put(new THREE.TorusGeometry(0.101, 0.0135, 10, 36), chromeMat, 0, 1.350, 2.238);
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 2 + i * (Math.PI * 2 / 3);
      const sp = B(0.020, 0.101, 0.014, chromeMat, Math.cos(a) * 0.050, 1.350 + Math.sin(a) * 0.050, 2.236);
      sp.rotation.z = a - Math.PI / 2;
    }
    put(new THREE.SphereGeometry(0.023, 12, 10), chromeMat, 0, 1.350, 2.246);

    // 圆灯：方形灯座 + 镀铬圈 + 深色玻璃灯罩 + 内投影镜组（一个亮点，不是同心环）
    for (const sx of [-1, 1]) {
      B(0.338, 0.338, 0.026, darkM, sx * 0.780, 1.350, 2.206);
      put(new THREE.TorusGeometry(0.142, 0.018, 10, 32), chromeMat, sx * 0.780, 1.350, 2.224);
      // 灯面：整片亮灯片（参考图是清亮灯罩），关灯时被 applyHeadlights 压成暗灰
      const lampFace = put(new THREE.CylinderGeometry(0.132, 0.132, 0.022, 30), headMat, sx * 0.780, 1.350, 2.222, Math.PI / 2);
      lampFace.castShadow = false;
      // 中间透镜组：深色投影镜 + 一圈细镀铬
      put(new THREE.TorusGeometry(0.058, 0.008, 8, 26), chromeMat, sx * 0.780, 1.350, 2.236);
      const core = put(new THREE.CylinderGeometry(0.050, 0.050, 0.012, 20), lensM, sx * 0.780, 1.350, 2.238, Math.PI / 2);
      core.castShadow = false;
    }
    // 翼子板顶上的转向灯（参考图里灯上面那对小灯）
    for (const sx of [-1, 1]) {
      B(0.118, 0.048, 0.150, darkM, sx * 0.845, 1.487, 1.960);
      B(0.080, 0.024, 0.108, amberMat, sx * 0.845, 1.508, 1.960);
    }
    // 前风挡雨刷（两把）
    for (const sx of [-1, 1]) {
      const wb = B(0.58, 0.020, 0.026, darkM, sx * 0.27, 1.342, 1.428);
      wb.rotation.z = 0.04;
    }
    // 前包围：上半段跟车身同色（参考图是白包围），下半段落黑
    B(1.98, 0.300, 0.262, paintMat, 0, 0.940, 2.238);
    B(1.96, 0.306, 0.246, darkM, 0, 0.648, 2.232);
    B(1.90, 0.126, 0.250, darkM, 0, 0.445, 2.228);
    // 左右方口进气（黑网格 + 一道隔条）
    for (const sx of [-1, 1]) {
      B(0.520, 0.168, 0.020, meshM, sx * 0.578, 0.652, 2.356);
      B(0.520, 0.018, 0.026, darkM, sx * 0.578, 0.652, 2.364);
    }
    // 中央下方进气格栅（牌照位在它上面的黑段上）
    B(0.420, 0.088, 0.020, meshM, 0, 0.445, 2.352);
    for (let i = -1; i <= 1; i++) B(0.400, 0.013, 0.026, darkM, 0, 0.445 + i * 0.030, 2.358);

    // 尾灯（竖条）+ 后保险杠 + 外挂备胎 + 排气
    brakeMat = new THREE.MeshBasicMaterial({ color: 0xff2b46 });
    for (const sx of [-1, 1]) {
      B(0.19, 0.48, 0.05, chromeMat, sx * 0.86, 1.06, -2.225);
      B(0.13, 0.42, 0.09, brakeMat, sx * 0.86, 1.06, -2.245);
      const tg = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex || makeGlowTexture(), color: 0xff2a4c, transparent: true,
        opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      tg.scale.set(0.7, 1.0, 1);
      tg.position.set(sx * 0.86, 1.06, -2.33);
      g.add(tg);
    }
    B(1.98, 0.38, 0.26, trimMat, 0, 0.66, -2.26);
    B(1.90, 0.26, 0.24, trimMat, 0, 0.36, -2.25);
    const spare = put(new THREE.CylinderGeometry(0.365, 0.365, 0.15, 24), trimMat, 0, 1.10, -2.30, Math.PI / 2);
    spare.castShadow = false;
    const spareRing = put(new THREE.TorusGeometry(0.365, 0.032, 8, 24), paintMat, 0, 1.10, -2.24);
    spareRing.castShadow = false;
    put(new THREE.CylinderGeometry(0.255, 0.255, 0.04, 20), paintMat, 0, 1.10, -2.385, Math.PI / 2);
    put(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 12), chromeMat, 0, 1.10, -2.40, Math.PI / 2);
    put(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 10), chromeMat, 0.66, 0.56, -2.26, Math.PI / 2);

    // 后视镜 + 门把手
    for (const sx of [-1, 1]) {
      B(0.10, 0.05, 0.05, trimMat, sx * 0.99, 1.44, 1.34);
      B(0.13, 0.13, 0.07, trimMat, sx * 1.06, 1.48, 1.32);
      B(0.05, 0.05, 0.13, chromeMat, sx * 0.985, 1.16, 0.55);
      B(0.05, 0.05, 0.13, chromeMat, sx * 0.985, 1.16, -0.42);
    }
  }
  // 猛禽皮卡：高坐姿、双排座舱、开放货斗、黑色宽轮眉、车顶射灯
  function buildRaptor(g, paintMat, trimMat, glassMat, chromeMat, accent) {
    const paintV = bodyPaint(paintMat);
    const B = (w, h, d, mat, x, y, z, rx) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      let mm = mat;
      if (mat === paintMat) { shadeBoxGeo(geo); mm = paintV; }
      const m = new THREE.Mesh(geo, mm);
      m.position.set(x, y, z);
      if (rx) m.rotation.x = rx;
      m.castShadow = true; m.receiveShadow = true;
      g.add(m);
      return m;
    };
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0b0c11, roughness: 0.86, metalness: 0.22 });
    const accentMat = new THREE.MeshStandardMaterial({ color: accent, metalness: 0.45, roughness: 0.38 });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff4dc });
    const amberMat = new THREE.MeshBasicMaterial({ color: 0xffb03a });
    brakeMat = new THREE.MeshBasicMaterial({ color: 0xff4055 });

    // 车身主体 / 下护板
    // 和大 G 同一个问题：一整块下箱体把轮胎上半圈包在里面。
    // 拆成「轮胎顶以上整条」+「轮拱之间的中段」+「前后下唇」，前后轮留出开口。
    B(2.02, 0.23, 5.00, paintMat, 0, 1.155, 0);     // 腰身（轮胎顶 1.022 以上，整条）
    B(2.02, 0.33, 2.08, paintMat, 0, 0.875, 0.03);  // 前后轮之间
    B(2.02, 0.33, 0.25, paintMat, 0, 0.875, 2.375); // 车头下唇
    B(2.02, 0.33, 0.31, paintMat, 0, 0.875, -2.345);// 车尾下唇
    // 护板收窄到轮距内侧，原来 2.08 宽会从轮胎侧面戳出来
    B(1.50, 0.20, 4.80, darkMat, 0, 0.73, 0);
    // 底盘侧板：补上箱底 0.71 与大梁之间的空洞
    B(2.03, 0.24, 2.02, paintMat, 0, 0.59, 0.03);

    // 机盖 + 进气凸起 + 中网 + 前保险杠
    B(1.98, 0.26, 1.34, paintMat, 0, 1.42, 1.88);
    B(0.94, 0.10, 0.72, paintMat, 0, 1.57, 2.02);
    B(0.66, 0.06, 0.045, darkMat, 0, 1.575, 2.38);
    for (const sx of [-0.66, 0.66]) B(0.09, 0.05, 1.10, trimMat, sx, 1.575, 1.92);
    B(1.70, 0.36, 0.10, darkMat, 0, 1.20, 2.56);
    for (let i = 0; i < 3; i++) B(1.56, 0.05, 0.05, chromeMat, 0, 1.08 + i * 0.11, 2.61);
    B(2.04, 0.30, 0.32, trimMat, 0, 0.88, 2.62);
    B(2.00, 0.36, 0.30, trimMat, 0, 0.56, 2.60);
    B(1.44, 0.09, 0.26, chromeMat, 0, 0.68, 2.64);
    for (const sx of [-0.64, 0.64]) B(0.16, 0.15, 0.10, accentMat, sx, 0.86, 2.70);

    // 车灯：横条 + 竖条 C 形
    for (const sx of [-1, 1]) {
      B(0.42, 0.085, 0.07, headMat, sx * 0.62, 1.25, 2.60);
      B(0.085, 0.26, 0.07, headMat, sx * 0.86, 1.16, 2.60);
      B(0.09, 0.05, 0.06, amberMat, sx * 0.86, 1.315, 2.60);
    }

    // 双排座舱：A/B/C 柱 + 侧窗 + 风挡 + 车顶
    B(1.86, 0.09, 1.42, paintMat, 0, 1.955, -0.15);
    B(1.80, 0.06, 0.90, glassMat, 0, 1.64, 0.87, 0.77);
    B(1.76, 0.05, 0.07, glassMat, 0, 1.70, -1.02);
    for (const sx of [-1, 1]) {
      B(0.075, 0.075, 0.92, paintMat, sx * 0.882, 1.64, 0.86, 0.77);   // A 柱
      B(0.07, 0.58, 0.10, paintMat, sx * 0.938, 1.63, -0.16);          // B 柱
      B(0.08, 0.58, 0.13, paintMat, sx * 0.925, 1.63, -0.96);          // C 柱
      B(0.045, 0.54, 1.04, glassMat, sx * 0.944, 1.63, 0.38);          // 前门玻璃
      B(0.045, 0.52, 0.70, glassMat, sx * 0.944, 1.62, -0.62);         // 后门玻璃
      B(0.05, 0.045, 1.94, chromeMat, sx * 0.948, 1.345, -0.02);       // 窗沿饰条
      B(0.03, 0.44, 0.012, trimMat, sx * 1.012, 1.02, 0.62);           // 前门缝
      B(0.03, 0.44, 0.012, trimMat, sx * 1.012, 1.02, -0.44);          // 后门缝
      B(0.05, 0.05, 0.15, chromeMat, sx * 1.014, 1.13, 0.30);          // 前门把手
      B(0.05, 0.05, 0.15, chromeMat, sx * 1.014, 1.13, -0.62);         // 后门把手
    }

    // 货斗
    const bedMat = new THREE.MeshStandardMaterial({ color: 0x3d414c, roughness: 0.9, metalness: 0.25 });
    const bedRail = new THREE.MeshStandardMaterial({ color: 0x5f6675, roughness: 0.6, metalness: 0.55 });
    B(1.86, 0.54, 0.10, paintMat, 0, 1.54, -0.99);
    B(1.88, 0.08, 1.82, bedMat, 0, 1.30, -1.90);
    for (let i = -1; i <= 1; i++) B(0.06, 0.03, 1.76, bedRail, i * 0.56, 1.335, -1.90);
    for (const sx of [-1, 1]) {
      B(0.14, 0.50, 1.86, paintMat, sx * 0.93, 1.53, -1.90);
      B(0.09, 0.07, 1.82, trimMat, sx * 0.93, 1.81, -1.90);
    }
    B(1.90, 0.50, 0.14, paintMat, 0, 1.53, -2.72);
    B(0.46, 0.09, 0.06, chromeMat, 0, 1.55, -2.80);
    B(2.04, 0.28, 0.30, trimMat, 0, 0.90, -2.74);
    B(1.98, 0.34, 0.28, trimMat, 0, 0.59, -2.72);

    // 黑色宽轮眉统一由 buildWheelArches 生成，这里只留侧踏板
    // 侧踏板缩短，端头正好停在前轮拱开口之前
    for (const sx of [-1, 1]) B(0.19, 0.06, 1.86, trimMat, sx * 1.03, 0.45, 0.10);

    // 尾灯（竖条）+ 双排气
    for (const sx of [-1, 1]) {
      B(0.16, 0.42, 0.05, trimMat, sx * 0.90, 1.53, -2.80);
      B(0.11, 0.36, 0.07, brakeMat, sx * 0.90, 1.53, -2.82);
      B(0.10, 0.07, 0.06, new THREE.MeshBasicMaterial({ color: 0xf2f6ff }), sx * 0.90, 1.33, -2.83);
      const tg = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex || makeGlowTexture(), color: 0xff2a4c, transparent: true,
        opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      tg.scale.set(0.7, 1.0, 1);
      tg.position.set(sx * 0.90, 1.53, -2.90);
      g.add(tg);
    }
    for (const sx of [-0.72, 0.72]) {
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.16, 12), chromeMat);
      ex.rotation.x = Math.PI / 2;
      ex.position.set(sx, 0.76, -2.84);
      g.add(ex);
    }

    // 后视镜 + 门把手
    for (const sx of [-1, 1]) {
      B(0.13, 0.05, 0.05, trimMat, sx * 1.00, 1.43, 1.04);
      B(0.15, 0.15, 0.09, trimMat, sx * 1.085, 1.46, 1.02);
    }

    // 车顶射灯排
    B(1.58, 0.08, 0.10, trimMat, 0, 2.05, 0.44);
    for (const sx of [-0.55, 0, 0.55]) B(0.30, 0.12, 0.14, trimMat, sx, 2.09, 0.48);
    for (const sx of [-0.55, 0, 0.55]) B(0.22, 0.08, 0.04, headMat, sx, 2.09, 0.56);
    // 货斗防滚架
    B(0.08, 0.34, 0.08, trimMat, -0.86, 1.98, -1.10);
    B(0.08, 0.34, 0.08, trimMat, 0.86, 1.98, -1.10);
    B(1.80, 0.07, 0.07, trimMat, 0, 2.14, -1.10);
  }

  // 特斯拉 Model 3：极简平滑车身、无中网、全景玻璃顶
  function buildTesla(g, paintMat, trimMat, glassMat, chromeMat, accent) {
    // MODEL 3（Highland）：长机盖几乎水平、腰线偏高、车身厚、后肩饱满、尾部直立、头尾都短促
    // 实车 L4720 / W1848 / H1441 / 轴距2875 → 本作 4.75 长、1.89 宽、腰线 0.86、车顶 1.23
    const ST0 = [
      { z: -2.36, yb: 0.470, yt: 0.808, hw: 0.640 },
      { z: -2.33, yb: 0.412, yt: 0.856, hw: 0.776 },
      { z: -2.28, yb: 0.360, yt: 0.872, hw: 0.844 },
      { z: -2.16, yb: 0.320, yt: 0.879, hw: 0.892 },
      { z: -2.00, yb: 0.300, yt: 0.878, hw: 0.920 },
      { z: -1.70, yb: 0.288, yt: 0.873, hw: 0.936 },
      { z: -1.20, yb: 0.278, yt: 0.869, hw: 0.944 },
      { z: -0.62, yb: 0.272, yt: 0.866, hw: 0.946 },
      { z: -0.05, yb: 0.268, yt: 0.864, hw: 0.944 },
      { z: 0.52, yb: 0.270, yt: 0.860, hw: 0.938 },
      { z: 1.04, yb: 0.278, yt: 0.852, hw: 0.928 },
      { z: 1.46, yb: 0.292, yt: 0.838, hw: 0.914 },
      { z: 1.80, yb: 0.310, yt: 0.812, hw: 0.898 },
      { z: 2.06, yb: 0.334, yt: 0.772, hw: 0.868 },
      { z: 2.18, yb: 0.346, yt: 0.749, hw: 0.846 },
      { z: 2.28, yb: 0.370, yt: 0.716, hw: 0.804 },
      { z: 2.36, yb: 0.400, yt: 0.682, hw: 0.746 },
      { z: 2.41, yb: 0.438, yt: 0.652, hw: 0.660 }
    ];
    carArchDeck = archDeckLift(ST0, carSpec);
    const ST = smoothStations(ST0, 56);
    const paintP = paintPlain(paintMat);
    carBodySt = ST;
    const body = new THREE.Mesh(buildLoft(ST, 76, TESLA_PROFILE), bodyPaint(paintMat));
    body.castShadow = true; body.receiveShadow = true;
    g.add(body);
    // 机盖双折线：直接在放样顶点上顶起两道 1cm 的脊，法线自然带出棱角高光，
    // 比贴一条亮片干净（贴片会被车漆反射打成白纸片）
    {
      const rp = body.geometry.attributes.position;
      for (let i = 0; i < rp.count; i++) {
        const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i);
        if (z < 1.00 || z > 2.06 || y < 0.62) continue;
        const ax = Math.abs(x);
        if (ax < 0.14 || ax > 0.66) continue;
        const fz = Math.min(1, Math.min((z - 1.00) / 0.26, (2.06 - z) / 0.16));
        const fy = Math.min(1, (y - 0.62) / 0.14);
        const d = (ax - 0.352) / 0.055;
        const lift = 0.0105 * fz * fy * Math.exp(-d * d);
        if (lift > 0.0002) rp.setY(i, y + lift);
      }
      rp.needsUpdate = true;
      body.geometry.computeVertexNormals();
    }
    const sy = (z, x) => bodySurfY(ST, z, x, TESLA_PROFILE);

    // 壳体外表面：给定 (x, y) 反求最外侧的 z（车头/车尾），
    // 头尾灯这类"贴在脸上的灯"靠它精确落在曲面上，不会浮空也不会陷进去
    const shellZ = (x, y, forward) => {
      const tip = forward ? ST[ST.length - 1].z : ST[0].z;
      const dir = forward ? -1 : 1;
      const ax = Math.abs(x);
      let pz = tip;
      let phw = surfHalfWidth(ST, pz, y, TESLA_PROFILE);
      for (let k = 1; k <= 100; k++) {
        const z = tip + dir * (k / 100) * 2.6;
        const hwv = surfHalfWidth(ST, z, y, TESLA_PROFILE);
        if (hwv >= ax) {
          const t = (ax - phw) / Math.max(1e-4, hwv - phw);
          return pz + (z - pz) * Math.min(1, Math.max(0, t));
        }
        pz = z; phw = hwv;
      }
      return pz;
    };
    // 贴着车头/车尾曲面的一块"面片"（灯腔、灯带、进气口都用它）
    const facePatch = (x0, x1, y0, y1, lift, nx, ny, forward) => {
      const pos = [], idx = [];
      const dir = forward ? 1 : -1;
      for (let j = 0; j <= ny; j++) {
        for (let i = 0; i <= nx; i++) {
          let x = x0 + (x1 - x0) * (i / nx);
          let y = y0 + (y1 - y0) * (j / ny);
          let z = shellZ(x, y, forward);
          // 横向：|x| 一旦超过该断面在该高度的半宽，shellZ 会退到车头尖点，
          // 于是面片在转角处长出一块竖着的“鳍”；这里把它拉回壳内。
          let hwv = surfHalfWidth(ST, z, y, TESLA_PROFILE);
          if (Math.abs(x) > hwv - 0.006) {
            x = Math.max(0.02, hwv - 0.012) * (x < 0 ? -1 : 1);
            z = shellZ(x, y, forward);
            hwv = surfHalfWidth(ST, z, y, TESLA_PROFILE);
            if (Math.abs(x) > hwv - 0.006) x = Math.max(0.02, hwv - 0.012) * (x < 0 ? -1 : 1);
          }
          // 纵向：y 高过该处顶面时同样会浮在机盖上面
          const topY = bodySurfY(ST, z, x, TESLA_PROFILE);
          if (y > topY - 0.006) {
            y = topY - 0.008;
            z = shellZ(x, y, forward);
          }
          pos.push(x, y, z + dir * lift);
        }
      }
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          const p = j * (nx + 1) + i, q = p + 1, r = p + nx + 1, s2 = r + 1;
          idx.push(p, q, r, q, s2, r);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return geo;
    };

    // 一体式玻璃穹顶：前挡 → 车顶 → 后挡 → 尾厢一条连续弧线
    const cs = new THREE.Shape();
    cs.moveTo(1.255, 0.842);
    cs.quadraticCurveTo(1.100, 1.048, 0.690, 1.198);
    cs.quadraticCurveTo(0.320, 1.266, 0.000, 1.270);
    cs.quadraticCurveTo(-0.490, 1.266, -0.940, 1.148);
    cs.quadraticCurveTo(-1.390, 1.008, -1.700, 0.876);
    cs.lineTo(-1.700, 0.772);
    cs.lineTo(1.255, 0.762);
    const cabGeo = new THREE.ExtrudeGeometry(cs, {
      depth: 1.68, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.028,
      bevelSegments: 6, curveSegments: 36, steps: 1
    });
    cabGeo.translate(0, 0, -0.84);
    taperCabin(cabGeo, 0.74, 0.155);
    sculptCabin(cabGeo, 0.752, 1.270, 0.252, 1.45, 0.42);
    squashCabin(cabGeo, 0.752, 0.945);
    cabGeo.rotateY(-Math.PI / 2);
    const cab = new THREE.Mesh(cabGeo, glassMat);
    cab.castShadow = true;
    g.add(cab);

    // 腰线、门把手、侧摄像头、肩线折线、侧裙
    for (const sx of [-1, 1]) {
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.018, 2.30), chromeMat);
      belt.position.set(sx * 0.806, 0.866, 0.02);
      g.add(belt);
      const bp = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.255, 0.065), trimMat);
      bp.position.set(sx * 0.700, 0.995, -0.300);
      g.add(bp);
      for (const zz of [0.44, -0.62]) {
        const hd = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.022, 0.235), chromeMat);
        hd.position.set(sx * 0.836, 0.814, zz);
        g.add(hd);
      }
      const camPod = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.082, 0.050), trimMat);
      camPod.position.set(sx * 0.826, 0.908, 0.720);
      g.add(camPod);
      const crease = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.026, 2.32), paintP);
      crease.position.set(sx * 0.948, 0.654, 0.02);
      g.add(crease);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.078, 1.90), trimMat);
      blade.position.set(sx * 0.930, 0.330, -0.08);
      g.add(blade);
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.042, 0.155), trimMat);
      vent.position.set(sx * 0.906, 0.700, 1.30);
      vent.rotation.z = sx * 0.10;
      g.add(vent);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.018, 0.022), trimMat);
      arm.position.set(sx * 0.812, 0.880, 0.885);
      g.add(arm);
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.046, 0.072), trimMat);
      pod.position.set(sx * 0.882, 0.894, 0.880);
      pod.rotation.y = sx * 0.10;
      g.add(pod);
      const podGlass = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.034, 0.058), chromeMat);
      podGlass.position.set(sx * 0.926, 0.894, 0.880);
      podGlass.rotation.y = sx * 0.10;
      g.add(podGlass);
    }

    // ---------------- 前脸 ----------------
    const headMat = new THREE.MeshBasicMaterial({ color: 0xf2f8ff, side: THREE.DoubleSide });
    const socketMat = new THREE.MeshStandardMaterial({
      color: 0x080b12, metalness: 0.5, roughness: 0.55, envMapIntensity: 0.6, side: THREE.DoubleSide
    });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0x0e131e, metalness: 0.60, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05,
      envMapIntensity: 1.15, side: THREE.DoubleSide
    });
    const trimP = trimMat.clone ? trimMat.clone() : trimMat;
    trimP.side = THREE.DoubleSide;
    for (const sx of [-1, 1]) {
      // 灯腔：压在机盖前缘与翼子板转角上的整块深色底座
      g.add(new THREE.Mesh(facePatch(sx * 0.320, sx * 0.655, 0.586, 0.652, 0.004, 9, 5, true), socketMat));
      // 灯罩：比灯腔小一圈，带清漆的烟熏玻璃
      g.add(new THREE.Mesh(facePatch(sx * 0.342, sx * 0.638, 0.595, 0.643, 0.009, 9, 5, true), lensMat));
      // 日行灯：贴着灯罩上沿的一条细光带，从内眼角挑到翼子板
      g.add(new THREE.Mesh(facePatch(sx * 0.348, sx * 0.632, 0.626, 0.639, 0.014, 10, 2, true), headMat));
    }
    // 无中网前脸：下方一道窄进气口 + 两侧导流槽，全部贴面
    g.add(new THREE.Mesh(facePatch(-0.470, 0.470, 0.446, 0.502, 0.005, 14, 3, true), socketMat));
    g.add(new THREE.Mesh(facePatch(-0.430, 0.430, 0.466, 0.478, 0.011, 14, 1, true), trimP));
    // 转角导流槽在车头正面会突到保险杠轮廓外面，直接不做
    // 前唇：贴着地面收进去的黑色下唇，不加任何"风刀"
    const lip = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.026, 0.22), trimP);
    lip.position.set(0, 0.376, 2.210);
    lip.rotation.x = -0.03;
    g.add(lip);
    // 机盖前缘锁缝
    const frunk = new THREE.Mesh(bodyPatchGeo(ST, 0, 2.020, 0.560, 0.006, 0.004, 10, 1, TESLA_PROFILE), trimP);
    g.add(frunk);
    // 机盖双折线：用极窄的暗色折痕表现钣金棱线。
    // （凸起的亮条会被车漆反射打成一条白纸片，看着很假，所以改走暗色折痕的路子）
    // 机盖双折线见上面放样顶点的双脊位移，这里不再贴亮/暗条

    // ---------------- 尾部 ----------------
    // 尾灯用顶点色做渐变：底色仍交给刹车逻辑改（暗红 / 亮粉），顶点色只负责「中央最亮 → 两侧收暗」
    // 尾灯：顶点色直接写「中央亮红 → 两侧深红」的渐变，材质底色只当亮度开关（白=踩刹车全亮）
    brakeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, vertexColors: true });
    brakeMat.userData.grad = true;
    const tailGrad = (mesh, spanX) => {
      const geo = mesh.geometry;
      const pa = geo.attributes.position;
      const col = new Float32Array(pa.count * 3);
      for (let i = 0; i < pa.count; i++) {
        const t = Math.min(1, Math.abs(pa.getX(i)) / (spanX || 0.84));
        const e = t * t;
        // 中央 1.52/0.24/0.28（过 ACES 压回是干净亮红，不再冲成白粉）→ 两侧 0.50/0.032/0.060
        col[i * 3] = 1.52 - 1.02 * e;
        col[i * 3 + 1] = 0.24 - 0.208 * e;
        col[i * 3 + 2] = 0.28 - 0.22 * e;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      return mesh;
    };
    // 贯穿式尾灯：一整条贴在尾箱下沿的红光，往两侧包角
    g.add(new THREE.Mesh(facePatch(-0.868, 0.868, 0.756, 0.828, 0.028, 16, 4, false), socketMat));
    g.add(tailGrad(new THREE.Mesh(facePatch(-0.846, 0.846, 0.762, 0.820, 0.046, 26, 3, false), brakeMat), 0.846));
    for (const sx of [-1, 1]) {
      // 外侧竖着的包角短光条
      g.add(tailGrad(new THREE.Mesh(facePatch(sx * 0.778, sx * 0.844, 0.704, 0.814, 0.040, 4, 8, false), brakeMat), 0.844));
      // 后保反光片
      g.add(new THREE.Mesh(facePatch(sx * 0.520, sx * 0.660, 0.470, 0.492, 0.010, 4, 1, false), brakeMat));
    }
    // 尾箱上的小鸭尾唇（走尾翼涂装，尾翼贴图也会落在它上面）
    const lipSpoiler = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.018, 0.100), wingPaintMat || paintMat);
    lipSpoiler.position.set(0, 0.876, -2.288);
    lipSpoiler.rotation.x = -0.11;
    g.add(lipSpoiler);
    // 后保 + 扩散器 + 竖鳍
    const valance = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.16, 0.07), trimP);
    valance.position.set(0, 0.340, -2.250);
    g.add(valance);
    const diff = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.078, 0.18), trimP);
    diff.position.set(0, 0.322, -2.230);
    g.add(diff);
    for (let k = -2; k <= 2; k++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.062, 0.17), trimP);
      fin.position.set(k * 0.212, 0.306, -2.242);
      g.add(fin);
    }
    const tailGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex || makeGlowTexture(), color: 0xff2a4c, transparent: true,
      opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    tailGlow.scale.set(1.26, 0.30, 1);
    tailGlow.position.set(0, 0.792, -2.400);
    g.add(tailGlow);

    // 充电口（左后翼子板）
    const port = new THREE.Mesh(new THREE.BoxGeometry(0.090, 0.064, 0.012), trimP);
    port.position.set(-0.806, 0.748, -1.760);
    port.rotation.y = Math.PI / 2;
    g.add(port);
  }
