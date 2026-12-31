  /* =========================================================
     主菜单实景的舞台：盐湖上的一块抛光石台
     和主页面背景是同一片湖（60-session/38-menu-lake.js 的 createLake），转到落日那一侧。
       · 台面有真实倒影：隔一帧从水平面以下的镜像机位把人和车画进一张小图，台面着色器再取用；
       · 环境反射由这块画布自己的 WebGL 上下文生成。主画布那份是渲染目标贴图，跨上下文取不到，
         拿来用的话车漆和玻璃什么都反射不出来；
       · 台沿的灯会绕着跑，水面上也有它的光。
     ========================================================= */
  const PAD_R = 3.35, PAD_H = 0.15;          // 台面半径、高出水面多少
  const SHOW_ROT = -0.50;                    // 湖转过的角度：让落日停在画面右侧、车尾上方
  const SHOW_AZ = 0.5;                       // 默认机位方位，取景和站位都按它算
  const REFLECT_LAYER = 1;                   // 会映在台面上的东西都在这一层

  // 人和车要映在台面上；贴地的影子、光斑这类半透明片不用
  function markReflect(root) {
    root.traverse((o) => {
      if (!o.isMesh) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m && !(m.isMeshBasicMaterial && m.transparent)) o.layers.enable(REFLECT_LAYER);
    });
  }

  function buildShowEnv(rnd, lake) {
    const env = new THREE.Scene(), holder = new THREE.Group();
    holder.rotation.y = SHOW_ROT;
    env.add(holder);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: lake.skyU,
      vertexShader: `varying vec3 vDir; ${LAKE_SKY_VERT}
        void main() { vDir = position; gl_Position = skyPos(position); }`,
      fragmentShader: `${LAKE_SKY_GLSL}
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float under = step(d.y, 0.0);
          d.y = abs(d.y);
          vec3 c = lakeSky(d, 0.02);                              // 屏幕颜色，换回线性才能当光照用
          gl_FragColor = vec4(pow(c, vec3(2.2)) * mix(1.25, 0.40, under), 1.0);
        }`
    }));
    dome.frustumCulled = false;
    dome.renderOrder = -30;
    holder.add(dome);
    // 摄影棚的柔光箱：只存在于反射里，在车漆上拉出干净的高光带
    const box = (hex, k, x, y, z, w, h) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    box(0xffffff, 3.4, 1.5, 15, 3, 7, 16);
    box(0xfff0e2, 2.6, 13, 7.5, 9, 3.2, 9);
    box(0xcfe2ff, 1.7, -13, 6, 6, 2.6, 9);
    const pm = new THREE.PMREMGenerator(rnd);
    const tex = pm.fromScene(env, 0.02, 0.1, 100).texture;
    pm.dispose();
    env.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    return tex;
  }

  function buildShowStage(rnd, sc) {
    const lake = createLake(), G = lake.group;
    G.position.y = -PAD_H;
    G.rotation.y = SHOW_ROT;
    lake.uPad.set(0, 0, PAD_R + 0.05);
    lake.uCar.z = 0;
    sc.add(G);
    sc.environment = buildShowEnv(rnd, lake);

    // 主光和补光挂在 rig 上跟着镜头绕，转到车尾也打得到光；落日和夜空的边光属于湖，不动
    const rig = new THREE.Group();
    sc.add(rig);
    const light = (l, x, y, z, to) => {
      l.position.set(x, y, z);
      l.layers.enable(REFLECT_LAYER);
      (to || sc).add(l);
      if (to && l.target) to.add(l.target);
    };
    light(new THREE.HemisphereLight(0xb4c2ea, 0x4a3038, 0.62), 0, 1, 0);
    light(new THREE.DirectionalLight(0xfff4ea, 1.9), 2.6, 5.0, 7.6, rig);      // 主光：正前偏右上方，脸和车头都吃得到
    light(new THREE.DirectionalLight(0xa9c6ff, 0.55), -6.0, 2.6, 4.4, rig);     // 左侧冷补光
    light(new THREE.DirectionalLight(0xff8a4a, 2.6), 1.8, 2.1, -8.0);      // 落日逆光：给人和车勾一道暖边
    light(new THREE.DirectionalLight(0x6fa8ff, 0.9), -7.0, 3.4, -4.0);     // 入夜一侧的冷边

    const rt = new THREE.WebGLRenderTarget(4, 4, { samples: 0 });
    // 让倒影这一遍和屏幕走同一套色调映射与色彩空间：倒影颜色直接对得上，每个材质也不用另编一份着色器
    rt.isXRRenderTarget = true;
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    const mcam = new THREE.PerspectiveCamera();
    mcam.layers.set(REFLECT_LAYER);
    let odd = 0;
    const texM = new THREE.Matrix4(), look = new THREE.Vector3(), size = new THREE.Vector2(), clear = new THREE.Color();

    const padU = Object.assign({ tCrust: { value: lake.tCrust }, tMirror: { value: rt.texture }, uMirror: { value: texM }, uEye: lake.uEye }, lake.skyU);
    const top = new THREE.Mesh(new THREE.CircleGeometry(PAD_R, 128).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: padU, fog: false,
      vertexShader: `uniform mat4 uMirror; varying vec2 vQ; varying vec3 vL; varying vec4 vM;
        void main() {
          vQ = position.xz; vL = position + vec3(0.0, ${PAD_H.toFixed(3)}, 0.0);
          vM = uMirror * modelMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `${LAKE_SKY_GLSL}
        uniform sampler2D tCrust, tMirror; uniform vec3 uEye;
        varying vec2 vQ; varying vec3 vL; varying vec4 vM;
        float line(float d, float w) { float a = fwidth(d); return 1.0 - smoothstep(w, w + a * 1.5, abs(d)); }
        void main() {
          vec3 V = normalize(vL - uEye);
          float r = length(vQ), ndv = clamp(-V.y, 0.0, 1.0);
          float grain = texture2D(tCrust, vQ * 0.9).a - 0.5, vein = texture2D(tCrust, vQ * 0.17 + 0.2).a;

          // 倒影：人和车来自镜像机位那张图，其余是天。石面略有起伏，倒影边缘跟着轻轻化开
          vec2 uv = vM.xy / vM.w + vec2(grain * 0.0030, grain * 0.0075);
          vec2 b = vec2(0.0016, 0.0034);
          vec4 m = texture2D(tMirror, uv) * 0.36 + (texture2D(tMirror, uv + b) + texture2D(tMirror, uv - b)
            + texture2D(tMirror, uv + vec2(b.x, -b.y)) + texture2D(tMirror, uv + vec2(-b.x, b.y))) * 0.16;
          vec3 R = reflect(V, normalize(vec3(grain * 0.012, 1.0, grain * 0.012)));
          vec3 refl = lakeSky(R, 0.012) * 0.80 * (1.0 - m.a) + m.rgb;
          float F = 0.20 + 0.62 * pow(1.0 - ndv, 2.4);

          // 深色石材：细颗粒和几缕浅纹，中间被顶光照亮一些
          vec3 stone = vec3(0.036, 0.036, 0.054) * (1.0 + grain * 0.8) + vec3(0.050, 0.045, 0.062) * smoothstep(0.62, 0.86, vein);
          stone += vec3(0.060, 0.056, 0.066) * exp(-r * r * 0.22);
          vec3 col = stone + refl * F;

          // 台面刻线：一圈细槽和一圈刻度，刻在石头里，只比石面亮一点
          float ang = atan(vQ.y, vQ.x) * 0.15915494;
          float groove = line(r - ${(PAD_R * 0.80).toFixed(3)}, 0.004) * 0.30;
          float cell = abs(fract(ang * 72.0) - 0.5) / 72.0 * 6.2832 * r;
          float major = step(abs(fract(ang * 12.0 + 0.5) - 0.5), 0.05);
          float tick = (1.0 - smoothstep(0.006, 0.006 + fwidth(r) * 1.5, cell)) * step(${(PAD_R * 0.835).toFixed(3)}, r) * step(r, ${(PAD_R * 0.855).toFixed(3)} + major * 0.07);
          col += vec3(0.62, 0.70, 0.86) * (groove + tick * 0.34);

          // 台沿嵌的灯：芯子发白，两侧洇开
          vec3 g = padGlow(vQ, uTime);
          float e = r - ${(PAD_R - 0.10).toFixed(3)};
          col = mix(col, mix(g, vec3(1.0), 0.42) * 1.12, line(e, 0.016));
          col += g * exp(-abs(e) * 9.0) * 0.26;
          col *= 1.0 - 0.5 * smoothstep(${(PAD_R - 0.03).toFixed(3)}, ${PAD_R.toFixed(3)}, r);
          gl_FragColor = vec4(dither(col), 1.0);
        }`
    }));
    top.position.y = PAD_H;
    top.renderOrder = -10;
    G.add(top);
    const side = new THREE.Mesh(new THREE.CylinderGeometry(PAD_R, PAD_R + 0.05, PAD_H, 128, 1, true), new THREE.ShaderMaterial({
      uniforms: lake.skyU, fog: false,
      vertexShader: `varying vec3 vL; void main() { vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `${LAKE_SKY_GLSL}
        varying vec3 vL;
        void main() {
          float y = vL.y / ${PAD_H.toFixed(3)} + 0.5;
          vec3 g = padGlow(vL.xz, uTime);
          vec3 col = vec3(0.030, 0.030, 0.046) + hazeOf(duskOf(normalize(vL.xz))) * 0.10 * y;
          col += g * (exp(-pow((y - 0.30) * 7.0, 2.0)) * 0.85 + 0.10);
          gl_FragColor = vec4(dither(col), 1.0);
        }`
    }));
    side.position.y = PAD_H / 2;
    side.renderOrder = -10;
    G.add(side);

    return {
      follow(az) { rig.rotation.y = az - SHOW_AZ; },
      // 台面倒影 + 整个舞台推进一帧，接着由调用方把场景画到屏幕上
      render(cam) {
        cam.updateMatrixWorld();
        rnd.getDrawingBufferSize(size);
        lake.tick(cam, size.y);
        const w = Math.max(2, size.x >> 1), h = Math.max(2, size.y >> 1);
        if (rt.width !== w || rt.height !== h) { rt.setSize(w, h); odd = 0; }
        if (odd++ % 2 === 0) mirror(cam);
        rnd.render(sc, cam);
      }
    };

    // 取图矩阵和图一起更新，所以隔帧画也不会让倒影错位
    function mirror(cam) {
      cam.getWorldDirection(look);
      mcam.position.set(cam.position.x, -cam.position.y, cam.position.z);
      mcam.up.set(0, -1, 0);
      mcam.lookAt(mcam.position.x + look.x, mcam.position.y - look.y, mcam.position.z + look.z);
      mcam.updateMatrixWorld();
      mcam.projectionMatrix.copy(cam.projectionMatrix);
      mcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
      texM.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
        .multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
      rnd.getClearColor(clear);
      const alpha = rnd.getClearAlpha();
      rnd.setRenderTarget(rt);
      rnd.setClearColor(0x000000, 0);
      rnd.clear();
      rnd.render(sc, mcam);
      rnd.setRenderTarget(null);
      rnd.setClearColor(clear, alpha);
    }
  }
