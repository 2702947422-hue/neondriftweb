  /* =========================================================
     道具赛（二）：箱子、香蕉皮、导弹、水泡、护盾的模型
     ========================================================= */
  const ItemModels = (function () {
    let kit = null;

    // 边缘发亮、中间透明的球壳：护盾和水泡共用
    const shellMat = (color, base) => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color(color) }, uBase: { value: base }, uK: { value: 1 } },
      vertexShader: `
        varying vec3 vN; varying vec3 vV;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform vec3 uColor; uniform float uBase; uniform float uK;
        varying vec3 vN; varying vec3 vV;
        void main(){
          float d = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);
          float spec = pow(clamp(dot(normalize(vN), normalize(vec3(-0.45, 0.75, 0.5))), 0.0, 1.0), 26.0);
          gl_FragColor = vec4(uColor * (uBase + pow(1.0 - d, 2.4)) + vec3(spec * 0.8), 1.0) * uK;
        }`
    });

    function boxTexture() {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 128, 128);
      g.addColorStop(0, '#39d8ff'); g.addColorStop(0.5, '#7a6bff'); g.addColorStop(1, '#ff4fae');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      x.strokeStyle = '#ffffff'; x.lineWidth = 9; x.strokeRect(6, 6, 116, 116);
      x.fillStyle = '#ffffff'; x.font = '900 92px "Arial Black", Arial, sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.shadowColor = 'rgba(20,0,60,.75)'; x.shadowBlur = 10;
      x.fillText('?', 64, 70);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }

    function build() {
      // 香蕉皮：四瓣摊开，中间一截把
      const peel = [];
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + 0.4;
        peel.push(kp(kTor(0.52, 0.15, 6, 8, 1.9), i % 2 ? 0xffd93b : 0xf7c51e, Math.sin(a) * 0.5, 0.02, Math.cos(a) * 0.5, 0, a - Math.PI / 2, 0, 1, 1, 1.5));
      }
      peel.push(kp(kCyl(0.09, 0.16, 0.5, 6), 0x7a5a18, 0, 0.68, 0));
      const rocket = [
        kp(kCyl(0.24, 0.24, 1.3, 12), 0xf2f5ff, 0, 0, 0, Math.PI / 2),
        kp(kCone(0.24, 0.55, 12), 0xff3049, 0, 0, 0.92, Math.PI / 2),
        kp(kCyl(0.255, 0.255, 0.2, 12), 0xff3049, 0, 0, 0.28, Math.PI / 2),
        kp(kBox(0.95, 0.05, 0.36), 0xff3049, 0, 0, -0.5), kp(kBox(0.05, 0.95, 0.36), 0xff3049, 0, 0, -0.5)
      ];
      const lit = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide });
      // 夜图里也要一眼看见：按自身颜色补一点自发光
      lit.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.45;');
      };
      return {
        box: new THREE.BoxGeometry(1.55, 1.55, 1.55),
        boxMat: new THREE.MeshBasicMaterial({ map: boxTexture(), transparent: true, opacity: 0.92, toneMapped: false }),
        ring: new THREE.RingGeometry(0.85, 1.25, 28).rotateX(-Math.PI / 2),
        ringMat: new THREE.MeshBasicMaterial({ color: 0x8adfff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
        ball: new THREE.SphereGeometry(1, 28, 20),
        peel: kitMerge(peel), rocket: kitMerge(rocket), lit,
        flame: new THREE.SpriteMaterial({ map: glowTex, color: 0xffa040, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })
      };
    }
    const get = () => kit || (kit = build());

    return {
      boxes(n) {
        const k = get(), g = new THREE.Group();
        g.cubes = new THREE.InstancedMesh(k.box, k.boxMat, n);
        g.rings = new THREE.InstancedMesh(k.ring, k.ringMat, n);
        for (const m of [g.cubes, g.rings]) { m.frustumCulled = false; g.add(m); }
        return g;
      },
      banana: () => new THREE.Mesh(get().peel, get().lit),
      missile() {
        const m = new THREE.Mesh(get().rocket, get().lit), f = new THREE.Sprite(get().flame);
        f.position.z = -1; f.scale.set(1.5, 1.5, 1);
        m.add(f);
        return m;
      },
      // 每个球壳一份材质：各自淡入淡出
      shell(kind) {
        const m = new THREE.Mesh(get().ball, kind === 'shield' ? shellMat(0x35ffc9, 0.05) : shellMat(0x4fc3ff, 0.16));
        m.renderOrder = 4;
        return m;
      },
      beam() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24 * 3), 3));
        const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xff5f8a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        l.frustumCulled = false;
        return l;
      },
      drop(o) {
        if (o.parent) o.parent.remove(o);
        o.traverse((n) => {
          if (n.isInstancedMesh) n.dispose();
          if (n.isLine) n.geometry.dispose();
          if (n.material && (n.material.isShaderMaterial || n.isLine)) n.material.dispose();
        });
      }
    };
  })();
