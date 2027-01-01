  // 人物（档案展台 / 形象编辑 / 车旁站位）：蒙皮模型 —— 骨骼 + 待机动画
  // 每个实例都从缓存的 glb 二进制重新 parse 一份（骨架、权重各算各的，比 clone 蒙皮更稳）
  const FIG_SKIN = {
    // Tripo 出品的新女角色：模型高 1.00 单位、面朝 +X（所以转 -90°）、自带 12k 面 + 2048² 贴图
    girl: { url: mediaURL('girl2.glb'), buf: null, loading: false, failed: false, scale: 2.00 / 1.00, rotY: -Math.PI / 2,
      liftY: 0.05,
      // 模型自带骨骼动画：wait 待机循环，每隔一段时间接一次 look_around 张望，交叉淡入淡出
      anim: { idle: 'wait.001', look: 'look_around.001', lookAfter: 11, blend: 0.6 },
      suits: { race: mediaURL('girl_race.jpg'), leather: mediaURL('girl_leather.jpg') },
      mat: { rough: 0.70, env: 0.78, tint: [1, 1, 1] } },
    // 新男角色高 1.00、面朝 +X；8K 原图已压到 2K，骨骼保留 Mixamo 命名但无剪辑动画
    boy: { url: mediaURL('boy.glb'), buf: null, loading: false, failed: false, scale: 2.02 / 1.00, rotY: -Math.PI / 2, liftY: 0,
      // 男装整套烘焙贴图：同一张 UV 图集按骨骼部位重新上色（西装版型保留），外部 JPG 必须 flipY=false
      suits: { tux: mediaURL('boy_tux.jpg'), race: mediaURL('boy_race.jpg'), leather: mediaURL('boy_leather.jpg'),
        tactical: mediaURL('boy_tactical.jpg'), neon: mediaURL('boy_neon.jpg') },
      suitMat: {
        orig: { rough: 0.52, env: 0.86, coat: 0.16 },
        tux: { rough: 0.56, env: 0.94, coat: 0.34 },
        race: { rough: 0.44, env: 1.02, coat: 0.52 },
        leather: { rough: 0.28, env: 1.18, coat: 0.92 },
        tactical: { rough: 0.84, env: 0.62, coat: 0.04 },
        neon: { rough: 0.40, env: 1.12, coat: 0.62 }
      },
      mat: { rough: 0.52, env: 0.86, tint: [1, 1, 1] } },
  };
  function loadFigSkin(key) {
    const S = FIG_SKIN[key];
    if (!S || S.buf || S.loading || S.failed || !THREE.GLTFLoader) return;
    S.loading = true;
    loadMedia(S.url).then((buf) => {
      S.buf = buf; S.loading = false;
      try { figSig = ''; queueShowSync(); } catch (e) {}
    }).catch(() => {
      S.loading = false;
      // 失败再给一次机会（网络抖动 / 首屏抢占带宽），第二次失败才真正放弃
      if (!S.retried) { S.retried = true; setTimeout(() => loadFigSkin(key), 2500); return; }
      S.failed = true;
    });
  }
  // 只取当前性别的模型；切换性别时展台（syncShowFig）会再取另一个
  // 女角色整套烘焙贴图换装：外部 JPG 必须和 GLB 内嵌贴图一样 flipY=false，否则上下颠倒
  const girlSuitTexCache = {};
  function currentGirlSuit() {
    try { return (typeof lookState !== 'undefined' && lookState.girlSuit) || 'orig'; } catch (e) { return 'orig'; }
  }
  function loadMediaTexture(url, onLoad, onError) {
    fetchMedia(url).then(({ buf }) => {
      const blob = URL.createObjectURL(new Blob([buf], { type: 'image/jpeg' }));
      const free = (next) => (t) => { URL.revokeObjectURL(blob); next(t); };
      new THREE.TextureLoader().load(blob, free(onLoad), undefined, free(onError));
    }, onError);
  }
  function loadGirlSuitTex(id, cb) {
    if (id === 'orig') { cb(null); return; }
    const url = FIG_SKIN.girl.suits && FIG_SKIN.girl.suits[id];
    if (!url) { cb(null); return; }
    if (girlSuitTexCache[id]) { cb(girlSuitTexCache[id]); return; }
    loadMediaTexture(url, (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8;
      girlSuitTexCache[id] = t; cb(t);
    }, () => cb(null));
  }
  function applyGirlSuit(root, id) {
    if (!root) return;
    id = id || currentGirlSuit();
    loadGirlSuitTex(id, (tex) => {
      root.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (!m || !m.map) return;
          if (!m.userData.__girlOrigMap) m.userData.__girlOrigMap = m.map;
          if (id === 'orig') {
            if (m.map !== m.userData.__girlOrigMap) { m.map = m.userData.__girlOrigMap; m.needsUpdate = true; }
          } else if (tex && m.map !== tex) {
            m.map = tex; m.needsUpdate = true;
          }
        });
      });
    });
  }
  // 男角色整套烘焙贴图换装：同一张 UV 图集重新上色，西装版型不变，只换面料/配色与材质观感
  const boySuitTexCache = {};
  function currentBoySuit() {
    try {
      const v = (typeof lookState !== 'undefined' && lookState.boySuit) || 'race';
      return (v === 'orig' || !(FIG_SKIN.boy.suits && FIG_SKIN.boy.suits[v])) ? 'race' : v;
    } catch (e) { return 'race'; }
  }
  function loadBoySuitTex(id, cb) {
    if (id === 'orig') { cb(null); return; }
    const url = FIG_SKIN.boy.suits && FIG_SKIN.boy.suits[id];
    if (!url) { cb(null); return; }
    if (boySuitTexCache[id]) { cb(boySuitTexCache[id]); return; }
    loadMediaTexture(url, (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8;
      boySuitTexCache[id] = t; cb(t);
    }, () => cb(null));
  }
  function applyBoySuit(root, id) {
    if (!root) return;
    id = id || currentBoySuit();
    if (id === 'orig' || !(FIG_SKIN.boy.suits && FIG_SKIN.boy.suits[id])) id = 'race';   // 原版西装已下线，orig 请求回退默认套装
    const SM = (FIG_SKIN.boy.suitMat && FIG_SKIN.boy.suitMat[id]) || (FIG_SKIN.boy.suitMat && FIG_SKIN.boy.suitMat.orig) || null;
    loadBoySuitTex(id, (tex) => {
      root.traverse((o) => {
        if (!o.isMesh && !o.isSkinnedMesh) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (!m || !m.map) return;
          if (!m.userData.__boyOrigMap) m.userData.__boyOrigMap = m.map;
          if (id === 'orig') {
            if (m.map !== m.userData.__boyOrigMap) { m.map = m.userData.__boyOrigMap; m.needsUpdate = true; }
          } else if (tex && m.map !== tex) {
            m.map = tex; m.needsUpdate = true;
          }
          // 皮衣/赛车服/礼服的面料观感：清漆与粗糙度随套装走
          if (SM && m.isMeshPhysicalMaterial) {
            m.roughness = SM.rough; m.envMapIntensity = SM.env;
            m.clearcoat = SM.coat; m.clearcoatRoughness = id === 'leather' ? 0.10 : 0.30;
            m.needsUpdate = true;
          } else if (SM && m.isMeshStandardMaterial) {
            m.roughness = SM.rough; m.envMapIntensity = SM.env; m.needsUpdate = true;
          }
        });
      });
    });
  }
  // 新男模只带骨骼、没有动画剪辑：在绑定姿势上叠加很小的程序化动作。
  // 每帧都从原始局部旋转重新乘偏移，避免长时间运行后误差累积或动作“越跑越歪”。
  function createBoyIdleCtl(g) {
    let mesh = null;
    g.traverse((o) => { if (!mesh && o.isSkinnedMesh) mesh = o; });
    const pool = (mesh && mesh.skeleton && mesh.skeleton.bones) || [];
    const norm = (s) => String(s || '').replace(/[^a-z0-9]/gi, '').toLowerCase();
    const want = {
      spine: 'Spine', chest: 'Spine2', neck: 'Neck', head: 'Head',
      armR: 'RightArm', foreR: 'RightForeArm', handR: 'RightHand'
    };
    const bones = {};
    Object.keys(want).forEach((k) => {
      const target = 'mixamorig' + want[k].toLowerCase();
      let o = pool.find((b) => norm(b.name) === target);
      if (!o) o = g.getObjectByName('mixamorig:' + want[k]) || g.getObjectByName('mixamorig' + want[k]);
      if (o) bones[k] = { o, q: o.quaternion.clone() };
    });
    if (!bones.head || !bones.chest) return null;
    const e = new THREE.Euler(), q = new THREE.Quaternion();
    const setRot = (k, x, y, z) => {
      const b = bones[k]; if (!b) return;
      e.set(x || 0, y || 0, z || 0, 'XYZ');
      q.setFromEuler(e);
      b.o.quaternion.copy(b.q).multiply(q);
    };
    const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const sampleKeys = (time, keys) => {
      if (time <= keys[0][0]) return keys[0][1];
      for (let i = 0; i < keys.length - 1; i++) {
        const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
        if (time >= t0 && time <= t1) return v0 + (v1 - v0) * smooth((time - t0) / (t1 - t0));
      }
      return keys[keys.length - 1][1];
    };
    // 13 秒一轮：先向右看、回正，再向左看；末尾做一次双点头。关键帧之间平滑过渡并停留。
    const YAW_KEYS = [
      [0.0, 0.0], [1.2, 0.0], [2.2, -0.30], [3.7, -0.30], [4.8, 0.0],
      [5.8, 0.0], [6.8, 0.27], [8.2, 0.27], [9.3, 0.0], [13.0, 0.0]
    ];
    const NOD_KEYS = [
      [0.0, 0.0], [9.7, 0.0], [10.05, 0.150], [10.25, 0.018],
      [10.48, 0.128], [10.72, 0.0], [13.0, 0.0]
    ];
    let last = null, t = 0;
    return (now) => {
      const dt = last == null ? 0 : Math.min(0.05, Math.max(0, now - last));
      last = now; t += dt;
      const br = Math.sin(t * 1.45);
      const cyc = t % 13;
      const lookY = sampleKeys(cyc, YAW_KEYS);
      const nodX = sampleKeys(cyc, NOD_KEYS);
      const idleY = 0.026 * Math.sin(t * 0.42) + 0.012 * Math.sin(t * 0.83 + 1.4);
      const tiltZ = 0.018 * Math.sin(t * 0.58) + lookY * 0.075;
      // 手臂始终回到绑定姿势，彻底取消旧版定时挥手。
      setRot('armR', 0, 0, 0);
      setRot('foreR', 0, 0, 0);
      setRot('handR', 0, 0, 0);
      setRot('spine', 0.006 * br, lookY * 0.035, 0);
      setRot('chest', 0.010 * br + nodX * 0.10, lookY * 0.080, 0);
      setRot('neck', -0.004 * br + nodX * 0.20, lookY * 0.28, tiltZ * 0.25);
      setRot('head', 0.008 * br + nodX * 0.78, lookY * 0.72 + idleY, tiltZ);
    };
  }
  function makeSkinFigure(key) {
    const root = new THREE.Group();
    root.userData[key] = true;          // girl / boy 标记，站位与镜头沿用原来的判断
    root.userData.petals = false;
    const S = FIG_SKIN[key];
    if (!S || !S.buf) return root;
    new THREE.GLTFLoader().parse(S.buf, '', (gltf) => {
      const g = gltf.scene;
      g.scale.setScalar(S.scale);
      g.position.y = 0;
      if (S.rotY) g.rotation.y = S.rotY;   // 模型自带朝向 → 游戏里的正面（+Z）
      g.traverse((o) => {
        if (!o.isMesh && !o.isSkinnedMesh) return;
        o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
        const m = o.material;
        if (m) {
          if (S.mat) {
            // 自带烘焙贴图的模型：按贴图原色走，只压一点粗糙度和环境反射，别把肤色/布料洗白
            m.envMapIntensity = S.mat.env; m.roughness = S.mat.rough; m.metalness = 0.0;
            if (m.color && S.mat.tint) m.color.setRGB(S.mat.tint[0], S.mat.tint[1], S.mat.tint[2]);
          } else {
            m.envMapIntensity = 0.46; m.roughness = 0.86; m.metalness = 0.0;
            if (m.color) m.color.setRGB(0.90, 0.90, 0.92);
          }
          if (m.map) { try { m.map.anisotropy = 8; } catch (e) {} }
          // 衣服是单层薄壳：袖子一转就露出背面，看上去像"破洞 / 黑块"。
          // 双面渲染后里面也是布料，不再有黑窟窿。
          m.side = THREE.DoubleSide;
        }
      });
      // 播放模型自带动画。实测这版剪辑的髋部没有平移/上下浮（wait 全程根骨位移恒定），
      // 脚不会离地，因此不剥轨道；wait 循环待机，偶尔接一次 look_around 再淡回。
      if (S.anim && gltf.animations && gltf.animations.length) {
        try {
          const findClip = (nm) => gltf.animations.find((x) => x.name === nm);
          const idleClip = findClip(S.anim.idle) || gltf.animations[0];
          const lookClip = S.anim.look ? findClip(S.anim.look) : null;
          const mx = new THREE.AnimationMixer(g);
          const idleAct = mx.clipAction(idleClip);
          idleAct.play();
          mx.setTime(0.9);                 // 首帧直接落在自然站姿，避免开场闪一下 T-pose
          mx.update(0);
          const blend = S.anim.blend || 0.6, lookAfter = S.anim.lookAfter || 11;
          let mode = 'idle', timer = 0, lookAct = null;
          // t 是展台循环的秒级时间；每实例各自记 last，切人/暂停后首帧 dt=0 不跳变
          const ctl = (t) => {
            const dt = ctl.last == null ? 0 : Math.min(0.05, Math.max(0, t - ctl.last));
            ctl.last = t;
            timer += dt;
            if (lookClip) {
              if (mode === 'idle' && timer > lookAfter) {
                mode = 'look'; timer = 0;
                lookAct = mx.clipAction(lookClip);
                lookAct.reset().setLoop(THREE.LoopOnce, 1);
                lookAct.clampWhenFinished = true;
                idleAct.fadeOut(blend);
                lookAct.reset().fadeIn(blend).play();
              } else if (mode === 'look' && lookAct && timer > lookClip.duration - blend) {
                mode = 'idle'; timer = 0;
                lookAct.fadeOut(blend);
                idleAct.reset().fadeIn(blend).play();
              }
            }
            mx.update(dt);
          };
          root.userData.animCtl = ctl;
          root.userData.mixer = mx;
          root.userData.clips = { idle: idleClip, look: lookClip };
        } catch (e) {}
      }
      if (key === 'boy' && !root.userData.animCtl) {
        try { root.userData.animCtl = createBoyIdleCtl(g); } catch (e) {}
      }
      if (S.liftY) g.position.y = S.liftY;   // 停在这个姿势后脚会陷进地面 5cm，抬回来
      // 必须先把 g 挂到 root 再换装：套装贴图命中缓存时 apply*Suit 是同步回调，
      // 若在 root.add(g) 之前 traverse，会找不到任何网格，切性别/点完成/车辆同步触发重建后
      // 人物就退回 GLB 自带原贴图，表现为“点套装没反应、选了又变回去”。
      root.add(g);
      if (key === 'girl') applyGirlSuit(root, currentGirlSuit());
      if (key === 'boy') applyBoySuit(root, currentBoySuit());
      root.userData.ownGeo = true;
      // 动画由上面的 animCtl 在展台循环里驱动（figIdle 调用）；没有 animCtl 的模型才走程序化呼吸。
      root.userData.skinRoot = g;
      root.userData.rig = null;
    }, () => {});
    return root;
  }
  function buildGirlFigure() { return makeSkinFigure('girl'); }
  function buildBoyFigure() { return makeSkinFigure('boy'); }

