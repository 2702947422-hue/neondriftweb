  /* =========================================================
     月球基地：环形山 / 穹顶温室 / 火箭发射台 / 地球升起
     ========================================================= */
  MAP_KIT.moon = (function () {
    function road() {
      const lines = (x, a, b) => {
        x.fillStyle = a; x.fillRect(12, 0, 5, 512); x.fillRect(239, 0, 5, 512);
        x.fillStyle = b; for (let i = 0; i < 512; i += 128) { x.beginPath(); x.moveTo(116, i + 80); x.lineTo(128, i + 62); x.lineTo(140, i + 80); x.lineTo(140, i + 90); x.lineTo(128, i + 72); x.lineTo(116, i + 90); x.fill(); }
      };
      const tex = kitRoadTex(kitCanvas(256, 512, (x) => {
        x.fillStyle = '#4c5058'; x.fillRect(0, 0, 256, 512);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) {
          x.fillStyle = kitPick(Math.random, ['#51555e', '#4a4e56', '#555a63', '#474b53']); x.fillRect(c * 128 + 2, r * 128 + 2, 124, 124);
          x.fillStyle = 'rgba(20,22,28,.8)';
          for (const [a, b] of [[10, 10], [114, 10], [10, 114], [114, 114]]) { x.beginPath(); x.arc(c * 128 + a, r * 128 + b, 2.6, 0, 6.3); x.fill(); }
        }
        x.strokeStyle = 'rgba(14,16,22,.85)'; x.lineWidth = 3;
        for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(0, i * 128); x.lineTo(256, i * 128); x.stroke(); }
        x.beginPath(); x.moveTo(128, 0); x.lineTo(128, 512); x.stroke();
        kitSpeckle(x, 256, 512, 2600, ['rgba(255,255,255,.05)', 'rgba(0,0,0,.09)'], 1, 2.4);
        kitBlots(x, 256, 512, 20, '176,174,168', 0.2, 12, 50);       // 月尘
        lines(x, '#9ff4ff', 'rgba(255,190,120,.9)');
      }), 34);
      const em = kitRoadTex(kitCanvas(256, 512, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 256, 512); lines(x, '#2fd8f0', '#8a4a18'); }), 34);
      return new THREE.MeshStandardMaterial({ map: tex, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 1.1, roughness: 0.82, metalness: 0.15, envMapIntensity: 0.4 });
    }

    function gate(g) {
      const W = HALF_W + 3, p = [], h = [];
      for (const sx of [-1, 1]) {
        p.push(kp(kBox(2.2, 1.2, 3.4), 0x8b919c, sx * W, 0.6, 0), kp(kBox(1.3, 11, 1.8), 0xd8dce4, sx * W, 6, 0), kp(kBox(1.5, 0.5, 2.0), 0xe07a2a, sx * W, 3, 0), kp(kBox(1.5, 0.5, 2.0), 0xe07a2a, sx * W, 9.8, 0));
        p.push(kp(kCyl(0.05, 0.05, 4, 5), 0xb0b6c0, sx * W, 13.4, 0), kp(kDome(1.3, 12, 5), 0xb8bec8, sx * (W + 0.1), 11.5, 0));
        h.push(kp(kBox(0.14, 8, 0.3), 0x7df4ff, sx * (W - 0.72), 6, 0), kp(kSph(0.2, 8, 6), 0xff5a4a, sx * W, 15.4, 0));
      }
      p.push(kp(kBox(W * 2, 3.7, 1.1), 0x1c2230, 0, 9.3, 0), kp(kBox(W * 2 + 1, 0.5, 1.7), 0xd8dce4, 0, 11.3, 0), kp(kBox(W * 2 + 1, 0.4, 1.6), 0xd8dce4, 0, 7.35, 0));
      h.push(kp(kBox(W * 2 - 2, 0.12, 0.3), 0x7df4ff, 0, 7.1, 0));
      g.add(kitMesh(p, kitMat({ roughness: 0.45, metalness: 0.4 }), true), kitMesh(h, kitGlowMat()));
      kitGateSign(g, kitSign('月 球 基 地', 'LUNAR BASE · START', { bg: '#0b1220', fg: '#dffaff', line: '#4fd8ee', sub: '#ffb676' }), W * 1.72, 3.1, 9.35, 0.6);
    }

    function earth() {
      const N = 256, tex = kitCanvas(N * 2, N, (x) => {
        const img = x.createImageData(N * 2, N), fb = (a, b, c) => {
          let v = 0, k = 1;
          for (let o = 0; o < 4; o++) { const f = 1.7 * Math.pow(1.95, o); v += k * Math.sin(a * f + 1.3 * o + 1.6 * Math.sin(b * f * 0.8 + o)) * Math.cos(c * f + 2.1 * o + 1.2 * Math.sin(a * f * 0.7)); k *= 0.56; }
          return v;
        };
        for (let j = 0; j < N; j++) for (let i = 0; i < N * 2; i++) {
          const la = (j / N - 0.5) * Math.PI, lo = (i / N) * Math.PI, X = Math.cos(la) * Math.cos(lo), Z = Math.cos(la) * Math.sin(lo), Y = Math.sin(la), q = (j * N * 2 + i) * 4;
          const v = fb(X, Y, Z), cl = kitStep(0.18, 0.75, fb(X * 1.8 + 4, Y * 3.2, Z * 1.8 + 1)), ice = kitStep(0.86, 0.95, Math.abs(Y));
          let c = v > 0.22 ? (v > 0.75 ? [150, 128, 84] : [66, 122, 62]) : [18, 62 + 60 * kitStep(-0.3, 0.22, v), 140 + 50 * kitStep(-0.3, 0.22, v)];
          for (let k = 0; k < 3; k++) img.data[q + k] = c[k] + (246 - c[k]) * Math.min(1, cl * 0.92 + ice);
          img.data[q + 3] = 255;
        }
        x.putImageData(img, 0, 0);
      });
      const g = new THREE.Group();
      const ball = new THREE.Mesh(kSph(92, 48, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, metalness: 0, fog: false, emissive: 0x16305a, emissiveIntensity: 0.5 }));
      g.add(ball);
      const halo = kitGlow(0x5aa8ff, 330, 0.55, 0, 0, 0, g);
      halo.material.fog = false;
      halo.renderOrder = -1;
      g.position.set(-300, 205, -820);
      g.rotation.z = 0.4;
      scene.add(g);
      parkAnim.push({ nodes: [ball], tick: (t) => { ball.rotation.y = t * 0.012; } });
    }

    /* ---------- 基地设施 ---------- */
    const mWhite = () => kitMat({ roughness: 0.5, metalness: 0.25 });
    function domes(site) {
      const p = [], glow = [], glass = [], frame = [];
      [[0, 0, 13], [-18, 6, 7.5], [17, 8, 8.5], [6, -17, 6.5]].forEach(([x, z, r], k) => {
        p.push(kp(kCyl(r + 0.7, r + 1.1, 1.8, 28), 0xcfd4dc, x, 0.9, z), kp(kTor(r + 0.4, 0.3, 6, 28), 0xe07a2a, x, 1.9, z, Math.PI / 2));
        const geo = new THREE.IcosahedronGeometry(r, 2), P = geo.attributes.position, seen = new Set();
        for (let i = 0; i < P.count; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
          const A = new THREE.Vector3().fromBufferAttribute(P, i + a), B = new THREE.Vector3().fromBufferAttribute(P, i + b);
          if (A.y < -0.2 || B.y < -0.2) continue;
          const key = [A, B].map((v) => v.toArray().map((n) => n.toFixed(1)).join()).sort().join('|');
          if (seen.has(key)) continue;
          seen.add(key);
          const d = B.clone().sub(A), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), M = A.add(B).multiplyScalar(0.5);
          frame.push({ geo: kCyl(0.11, 0.11, l, 5), color: 0xe8ecf2, m: new THREE.Matrix4().compose(new THREE.Vector3(x + M.x, 1.8 + M.y, z + M.z), q, new THREE.Vector3(1, 1, 1)) });
        }
        glass.push(kp(kDome(r - 0.1, 24, 10), 0xffffff, x, 1.8, z));
        // 温室里的植物和灯
        for (let i = 0; i < r * 2.4; i++) {
          const a = i * 2.4, q = r * 0.78 * Math.sqrt((i + 0.5) / (r * 2.4)), h = 1.2 + (i * 7 % 5) * 0.5;
          p.push(kp(kCyl(0.14, 0.2, h, 5), 0x6a5238, x + Math.cos(a) * q, 1.8 + h / 2, z + Math.sin(a) * q), kp(kIco(0.9 + (i % 3) * 0.3, 1), [0x3f9a4a, 0x5cb84e, 0x2f8058][i % 3], x + Math.cos(a) * q, 2.2 + h, z + Math.sin(a) * q));
        }
        glow.push(kp(kCyl(r * 0.94, r * 0.94, 0.1, 24), 0x2f5a3a, x, 1.85, z), kp(kSph(0.5, 8, 6), 0xffe9b0, x, r * 0.86, z));
      });
      for (const [x1, z1, x2, z2] of [[0, 0, -18, 6], [0, 0, 17, 8], [0, 0, 6, -17]]) {
        const l = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1);
        p.push(kp(kCyl(1.7, 1.7, l, 14), 0xdfe3ea, (x1 + x2) / 2, 1.9, (z1 + z2) / 2, Math.PI / 2, 0, -a));
        for (let k = 1; k < 8; k++) p.push(kp(kTor(1.75, 0.14, 5, 14), 0x8b929e, x1 + (x2 - x1) * k / 8, 1.9, z1 + (z2 - z1) * k / 8, 0, a));
      }
      p.push(kp(kBox(5, 4.4, 4), 0xdfe3ea, 0, 2.2, 14), kp(kBox(3, 3.2, 0.3), 0x39424f, 0, 1.7, 16.1), kp(kBox(5.4, 0.4, 4.4), 0xe07a2a, 0, 4.6, 14));
      const g = new THREE.Group();
      g.add(kitMesh(p, mWhite(), true), kitMesh(frame, mWhite()), kitMesh(glow, kitGlowMat()));
      const gl = kitMesh(glass, new THREE.MeshStandardMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.5, side: THREE.DoubleSide, depthWrite: false }));
      gl.renderOrder = 4;
      g.add(gl);
      kitGlow(0xc8ffd8, 30, 0.22, 0, 7, 0, g);
      kitAt(g, site);
    }
    function rocket(site) {
      const w = 0xf2f4f8, o = 0xe8662a, p = [], glow = [];
      const prof = [[0, 38], [0.9, 36], [2.2, 32], [3.0, 27], [3.2, 22], [3.2, 6], [2.6, 4.6]].map((q) => new THREE.Vector2(q[0], q[1])).reverse();
      p.push(kp(new THREE.LatheGeometry(prof, 22), (x, y) => (y > 31 ? o : (y > 19 && y < 20.4) || (y > 7 && y < 8) ? 0x23344e : w)));
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.78; p.push(kp(kBox(0.4, 8, 4), o, Math.sin(a) * 4.2, 6.4, Math.cos(a) * 4.2, 0.12, a, 0, 1, 1, 1), kp(kCyl(1.0, 1.4, 12, 12), w, Math.sin(a + 0.78) * 4.2, 9.6, Math.cos(a + 0.78) * 4.2), kp(kCone(1.0, 2.4, 12), o, Math.sin(a + 0.78) * 4.2, 16.8, Math.cos(a + 0.78) * 4.2), kp(kCone(1.4, 2.2, 12), 0x3a404a, Math.sin(a + 0.78) * 4.2, 2.8, Math.cos(a + 0.78) * 4.2)); }
      p.push(kp(kCyl(11, 12, 1.4, 8), 0x8d939d, 0, 0.7, 0), kp(kTor(9, 0.28, 5, 40), 0xe8b030, 0, 1.45, 0, Math.PI / 2));
      for (let k = 0; k < 11; k++) {                         // 发射塔架
        const y = 2 + k * 3;
        for (const [x, z] of [[-9, -1.5], [-9, 1.5], [-6.4, -1.5], [-6.4, 1.5]]) p.push(kp(kBox(0.28, 3, 0.28), 0xb8432c, x, y, z));
        p.push(kp(kBox(3, 0.2, 3.3), 0x8a3626, -7.7, y + 1.5, 0), kp(kBox(0.18, 3.8, 0.18), 0x8a3626, -7.7, y, 1.5, 0, 0, k % 2 ? 0.75 : -0.75));
      }
      p.push(kp(kBox(4, 1.2, 1.6), 0xb8432c, -5, 26, 0), kp(kBox(4, 0.9, 1.3), 0xb8432c, -5, 14, 0));
      for (let k = 0; k < 3; k++) glow.push(kp(kSph(0.75, 10, 8), 0x9fe8ff, 0, 24 + k * 2.6, 2.9 - k * 0.22, 0, 0, 0, 1, 1, 0.5));
      const g = new THREE.Group();
      g.add(kitMesh(p, mWhite(), true), kitMesh(glow, kitGlowMat()));
      const l = kitGlow(0xff4a3a, 7, 0.9, -7.7, 35.6, 0, g);
      parkAnim.push({ tick: (t) => { l.material.opacity = 0.1 + 0.9 * Math.pow(Math.max(0, Math.sin(t * 2.6)), 3); } });
      kitAt(g, site);
      g.updateMatrixWorld(true);
      kitParticles(Math.random, { n: 60, base: site.y, y: [1.4, 13], speed: 1.6, sway: 0.9, size: 5, grow: 1.6, color: 0xdfe6f0, opacity: 0.16, at: { x: site.x, z: site.z, r: 7 } });
    }
    function solar(site) {
      const tex = kitCanvas(128, 128, (x) => { x.fillStyle = '#16306e'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#2350a8'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) x.fillRect(i * 32 + 2, j * 32 + 2, 28, 28); x.strokeStyle = 'rgba(200,220,255,.5)'; for (let i = 0; i < 16; i++) { x.beginPath(); x.moveTo(i * 8, 0); x.lineTo(i * 8, 128); x.stroke(); } });
      tex.repeat.set(3, 1.6);
      const list = [], cs = Math.cos(site.ry), sn = Math.sin(site.ry);
      for (let r = -1; r <= 1; r++) for (let c = -1; c <= 1; c++) { const x = c * 12, z = r * 8.5; list.push({ x: site.x + x * cs + z * sn, z: site.z - x * sn + z * cs, y: site.y, ry: site.ry }); }
      const pan = kBox(10.4, 0.2, 5.4); pan.rotateX(0.62); pan.translate(0, 3.4, 0);
      kitInst(pan, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.18, metalness: 0.6 }), list, { shadow: true });
      kitInst(kitMerge([kp(kCyl(0.22, 0.3, 3.4, 7), 0xb8bec8, 0, 1.6, 0), kp(kBox(10.7, 0.16, 5.7), 0xd4d8e0, 0, 3.26, -0.06, 0.62)]), mWhite(), list, { shadow: true });
    }
    function dish(site) {
      const g = new THREE.Group(), head = new THREE.Group(), prof = [];
      for (let k = 0; k <= 10; k++) prof.push(new THREE.Vector2(k * 0.9, k * k * 0.036));
      g.add(kitMesh([kp(kCyl(4.4, 5, 2.6, 8), 0xc8cdd6, 0, 1.3, 0), kp(kCyl(1.3, 1.9, 6, 10), 0xe4e8ee, 0, 5.4, 0), kp(kBox(3, 2.2, 0.3), 0x39424f, 0, 1.4, 4.4)], mWhite(), true));
      const pm = mWhite(); pm.side = THREE.DoubleSide;
      const d = [kp(new THREE.LatheGeometry(prof, 28), 0xeef1f6), kp(kCyl(0.1, 0.1, 6, 5), 0x8b929e, 0, 3, 0), kp(kSph(0.55, 8, 6), 0xe07a2a, 0, 6, 0)];
      for (let k = 0; k < 3; k++) d.push(kp(kCyl(0.07, 0.07, 7.6, 4), 0x8b929e, Math.cos(k * 2.09) * 3.1, 4.2, Math.sin(k * 2.09) * 3.1, -Math.sin(k * 2.09) * 0.95, 0, Math.cos(k * 2.09) * 0.95));
      const bowl = kitMesh(d, pm, true);
      bowl.rotation.x = 0.85; bowl.position.set(0, 0.6, 0.6);
      head.add(bowl); head.position.y = 9;
      g.add(head);
      parkAnim.push({ nodes: [head], tick: (t) => { head.rotation.y = Math.sin(t * 0.13) * 2.2; } });
      kitAt(g, site);
    }
    function monolith(site) {
      const g = new THREE.Group(), m = new THREE.Mesh(kBox(5.4, 12.2, 1.4), new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.08, metalness: 0.7 }));
      m.position.y = 6; m.castShadow = true;
      g.add(m);
      const r = kitMesh([kp(kTor(8, 0.14, 5, 60), 0x9fc8ff, 0, 0.1, 0, Math.PI / 2)], kitGlowMat());
      g.add(r);
      kitGlow(0x7fa8ff, 26, 0.3, 0, 6.5, -1.4, g);
      kitAt(g, site);
    }
    function lander(site) {         // 登月舱和国旗位：插的是游戏队旗
      const p = [kp(kCyl(2.6, 2.6, 2.2, 8), 0xd8a63a, 0, 3, 0), kp(kBox(3.4, 2.8, 3.2), 0xc6ccd6, 0, 5.4, 0), kp(kBox(1.6, 1.2, 0.2), 0x202833, 0, 5.8, 1.65), kp(kCone(1.1, 1.2, 10), 0x4a4f58, 0, 1.5, 0), kp(kCyl(0.7, 0.7, 0.6, 10), 0x8b929e, 0, 7.1, 0), kp(kDome(0.9, 10, 5), 0xe4e8ee, 1.1, 7.0, -0.8, 0.6)];
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.785; p.push(kp(kCyl(0.13, 0.13, 4.8, 6), 0xd8a63a, Math.sin(a) * 3.4, 2, Math.cos(a) * 3.4, -Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6), kp(kCyl(0.8, 0.8, 0.2, 12), 0xd8a63a, Math.sin(a) * 4.7, 0.1, Math.cos(a) * 4.7)); }
      p.push(kp(kCyl(0.06, 0.06, 6, 5), 0xe4e8ee, 7, 3, 2));
      const g = new THREE.Group();
      g.add(kitMesh(p, kitMat({ roughness: 0.35, metalness: 0.6 }), true));
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.2), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8, map: kitCanvas(256, 160, (x) => {
        const q = x.createLinearGradient(0, 0, 256, 160); q.addColorStop(0, '#ff2e88'); q.addColorStop(1, '#23c8ff'); x.fillStyle = q; x.fillRect(0, 0, 256, 160);
        x.fillStyle = '#fff'; x.font = 'italic bold 84px "Bahnschrift","Segoe UI",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ND', 128, 84);
      }) }));
      fl.position.set(8.8, 4.9, 2);
      g.add(fl);
      kitAt(g, site);
    }
    function astronautGeo() {
      const w = 0xf4f6fa, p = [kp(new THREE.CapsuleGeometry(0.42, 0.5, 4, 10), w, 0, 1.35, 0), kp(kSph(0.42, 12, 9), w, 0, 2.15, 0), kp(kSph(0.34, 12, 8), 0xe8a030, 0, 2.17, 0.14), kp(kBox(0.72, 0.95, 0.4), 0xc2c8d2, 0, 1.45, -0.45), kp(kBox(0.5, 0.26, 0.12), 0xe0502a, 0, 1.45, 0.42)];
      for (const s of [-1, 1]) p.push(kp(new THREE.CapsuleGeometry(0.17, 0.55, 3, 8), w, s * 0.22, 0.45, 0, s * 0.35), kp(new THREE.CapsuleGeometry(0.14, 0.5, 3, 8), w, s * 0.62, 1.6, 0.12, -0.5, 0, s * 1.0), kp(kBox(0.26, 0.16, 0.44), 0x6a707c, s * 0.22, 0.06, s * -0.14 + 0.06));
      return kitMerge(p);
    }
    function rover() {
      const g = new THREE.Group(), p = [kp(kBox(2.4, 0.4, 4.2), 0xd8dce4, 0, 1.0, 0), kp(kBox(2.0, 1.1, 1.6), 0xe8ecf2, 0, 1.7, 0.8), kp(kBox(1.7, 0.6, 0.1), 0x1c2632, 0, 1.85, 1.64), kp(kBox(2.2, 0.14, 1.9), 0x2350a8, 0, 2.0, -1.2, -0.2), kp(kCyl(0.05, 0.05, 1.8, 5), 0x8b929e, 0.8, 3, 0.6), kp(kDome(0.5, 10, 5), 0xe07a2a, 0.8, 3.8, 0.6, 0.8)];
      for (const x of [-1.4, 1.4]) for (const z of [-1.5, 0, 1.5]) p.push(kp(kCyl(0.55, 0.55, 0.42, 12), 0x3c424c, x, 0.55, z, 0, 0, Math.PI / 2));
      g.add(kitMesh(p, mWhite(), true));
      kitGlow(0xdff4ff, 2.6, 0.8, 0.7, 1.4, 1.9, g); kitGlow(0xdff4ff, 2.6, 0.8, -0.7, 1.4, 1.9, g);
      return g;
    }
    function ufo() {
      const g = new THREE.Group(), hull = new THREE.LatheGeometry([[0, -0.9], [1.6, -0.8], [5.6, 0], [5.8, 0.25], [2.6, 1.1], [0, 1.3]].map((q) => new THREE.Vector2(q[0], q[1])), 30);
      g.add(kitMesh([kp(hull, 0xb6bfcc)], kitMat({ metalness: 0.8, roughness: 0.25 })));
      const lamp = new THREE.Group(), l = [];
      for (let k = 0; k < 12; k++) l.push(kp(kSph(0.3, 8, 6), [0x7dff9a, 0xff6ac8, 0x6ae0ff][k % 3], Math.cos(k * 0.5236) * 4.8, -0.24, Math.sin(k * 0.5236) * 4.8));
      lamp.add(kitMesh(l, kitGlowMat()));
      g.add(lamp);
      const d = new THREE.Mesh(kDome(2.2, 18, 8), new THREE.MeshStandardMaterial({ color: 0x9affc8, transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.3, depthWrite: false }));
      d.position.y = 1; g.add(d);
      g.add(kitMesh([kp(kSph(0.7, 10, 8), 0x7ed858, 0, 1.7, 0, 0, 0, 0, 1, 1.25, 1), kp(kSph(0.18, 6, 5), 0x0a0a0a, 0.3, 1.9, 0.56), kp(kSph(0.18, 6, 5), 0x0a0a0a, -0.3, 1.9, 0.56)], kitMat()));
      const bt = kitRayTex(), beam = new THREE.Group();
      for (const r of [0, Math.PI / 2]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(13, 23), new THREE.MeshBasicMaterial({ map: bt, color: 0x7dffb0, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); b.rotation.y = r; beam.add(b); }
      beam.position.y = -12; g.add(beam);
      // 沿着赛道前方巡航，像是在跟着比赛看
      scene.add(g);
      parkAnim.push({ nodes: [g, lamp], tick: (t) => {
        const f = ((t * 9) / trackLength * N_SAMPLES) % N_SAMPLES, i = Math.floor(f), a = samples[i], b = samples[(i + 1) % N_SAMPLES], k = f - i, o = 26 + 9 * Math.sin(t * 0.21);
        g.position.set(a.p.x + (b.p.x - a.p.x) * k + a.left.x * o, a.p.y + (b.p.y - a.p.y) * k + 23 + Math.sin(t * 1.1) * 1.6, a.p.z + (b.p.z - a.p.z) * k + a.left.z * o);
        g.rotation.set(Math.sin(t * 0.9) * 0.1, 0, Math.cos(t * 0.7) * 0.12);
        lamp.rotation.y = t * 1.6;
      } });
    }
    function station() {            // 远空的环形空间站
      const g = new THREE.Group(), p = [kp(kTor(26, 2.4, 10, 60), 0xd4dae4, 0, 0, 0), kp(kCyl(4, 4, 12, 16), 0xb8c0cc, 0, 0, 0, Math.PI / 2)], l = [];
      for (let k = 0; k < 4; k++) p.push(kp(kCyl(0.9, 0.9, 24, 8), 0xa8b0bc, Math.cos(k * 1.571) * 13, Math.sin(k * 1.571) * 13, 0, 0, 0, k * 1.571 + 1.571));
      for (const s of [-1, 1]) p.push(kp(kBox(9, 0.3, 26), 0x2a4a94, 0, 0, s * 22));
      for (let k = 0; k < 36; k++) l.push(kp(kBox(0.7, 0.7, 0.3), 0xffe6b0, Math.cos(k * 0.1745) * 26, Math.sin(k * 0.1745) * 26, 2.35));
      const m = kitMat({ roughness: 0.5, metalness: 0.4, fog: false }), spin = new THREE.Group();
      spin.add(kitMesh(p, m), kitMesh(l, kitGlowMat({ fog: false })));
      g.add(spin);
      g.position.set(330, 210, -260); g.rotation.set(0.4, -0.9, 0.2);
      scene.add(g);
      parkAnim.push({ nodes: [spin], tick: (t) => { spin.rotation.z = t * 0.08; } });
    }

    function build() {
      const rnd = kitBegin(20264), ringWin = kitWin(846, 878);      // 光圈串在飞跃坡后面，正好从中间飞过去
      const S = [[domes, 27, 6, 0.035, 1], [rocket, 15, 8, 0.145, 1], [solar, 19, 5, 0.265, 1], [dish, 11, 7, 0.36, 1], [monolith, 10, 8, 0.55, 1], [domes, 27, 8, 0.655, -1], [lander, 11, 5, 0.47, -1], [rocket, 15, 10, 0.80, 1], [solar, 19, 5, 0.965, -1], [dish, 11, 6, 0.90, 1]]
        .map(([fn, r, gap, at, sd]) => ({ fn, site: kitSite(r, gap, at, sd) }));

      // 环形山：碗底 + 外翻的坑沿
      const cr = [];
      for (let k = 0; cr.length < 110 && k < 2600; k++) {
        const big = cr.length < 26, r = big ? 20 + rnd() * 34 : 7 + rnd() * 12, s = samples[(rnd() * N_SAMPLES) | 0], o = (24 + r * 1.25 + rnd() * (big ? 190 : 60)) * (rnd() < 0.5 ? 1 : -1);
        const x = s.p.x + s.left.x * o, z = s.p.z + s.left.z * o;
        if (trackDist2D(x, z) < 24 + r * 1.25 || KIT.keep.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + r) || cr.some((c) => Math.hypot(c.x - x, c.z - z) < (c.r + r) * 0.9)) continue;
        cr.push({ x, z, r });
      }
      const crater = (x, z) => {
        let h = 0;
        for (const c of cr) {
          const u = Math.hypot(c.x - x, c.z - z) / c.r;
          if (u < 1) h += c.r * (-0.2 + 0.36 * u * u * u); else if (u < 1.7) h += c.r * 0.16 * Math.pow((1.7 - u) / 0.7, 2);
        }
        return h;
      };
      kitTerrain({
        flat: 20, ramp: 46, tile: 16,
        h: (x, z, d, b) => b + 0.4 + kitNoise(x * 1.1, z * 1.1) * 1.8 + crater(x, z) + kitStep(150, 460, d) * (22 + 74 * Math.pow(Math.abs(kitNoise(x * 0.42 + 11, z * 0.42)), 1.3)),
        color: (x, z, y, b) => { const n = kitNoise(x * 2.2 + 7, z * 2.2); return y - b < -2 ? 0x74767c : n > 0.3 ? 0x9a9a9c : n < -0.35 ? 0x7e8086 : 0x8c8d91; },
        mat: kitMat({
          roughness: 1, metalness: 0, envMapIntensity: 0.25, map: kitCanvas(512, 512, (x) => {
            x.fillStyle = '#d0d0d2'; x.fillRect(0, 0, 512, 512);
            kitSpeckle(x, 512, 512, 5200, ['rgba(255,255,255,.14)', 'rgba(30,32,40,.14)'], 1, 3);
            kitBlots(x, 512, 512, 20, '70,72,82', 0.22, 24, 90);
            for (let i = 0; i < 46; i++) {                    // 小弹坑：暗底加一道受光的弧
              const r = 3 + Math.random() * Math.random() * 26, px = r + Math.random() * (512 - r * 2), py = r + Math.random() * (512 - r * 2);
              x.fillStyle = 'rgba(48,50,60,.36)'; x.beginPath(); x.arc(px, py, r, 0, 6.3); x.fill();
              x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = Math.max(1, r * 0.16); x.beginPath(); x.arc(px, py, r, 0.4, 2.7); x.stroke();
              x.strokeStyle = 'rgba(20,22,30,.45)'; x.beginPath(); x.arc(px, py, r, 3.5, 5.9); x.stroke();
            }
          })
        })
      });
      earth(); station(); ufo();
      S.forEach(({ fn, site }) => site && fn(site));

      // 加速环：最长的直道上一串霓虹圈
      const rings = [], n = 7;
      for (let k = 0; k <= n; k++) { const s = samples[ringWin.i0 + Math.round(ringWin.seg * k / n)]; rings.push({ x: s.p.x, z: s.p.z, y: s.by + 1.5, ry: kitYaw(s), tint: k % 2 ? 0xffa050 : 0x5df3ff }); }
      kitInst(kTor(HALF_W + 3.8, 0.24, 7, 60), new THREE.MeshBasicMaterial({ color: 0xffffff }), rings, { receive: false });
      kitInst(kTor(HALF_W + 4.4, 0.5, 7, 48), kitMat({ vertexColors: false, color: 0x5a616e, metalness: 0.6, roughness: 0.35 }), rings.map((r) => ({ ...r, tint: null })));

      // 路灯柱
      const lamps = kitRoadside(36, HALF_W + 3.6, false);
      kitInst(kitMerge([kp(kCyl(0.5, 0.7, 0.5, 8), 0x8b929e, 0, 0.25, 0), kp(kCyl(0.14, 0.2, 5, 7), 0xd4d8e0, 0, 2.7, 0), kp(kBox(0.5, 0.3, 1.8), 0xe4e8ee, 0, 5.3, 0.6)]), mWhite(), lamps);
      kitInst(kBox(0.36, 0.1, 1.5), new THREE.MeshBasicMaterial({ color: 0xc8f8ff }), lamps.map((p) => ({ ...p, y: p.y + 5.1, x: p.x + Math.sin(p.ry) * 0.6, z: p.z + Math.cos(p.ry) * 0.6 })), { receive: false });
      lamps.forEach((p, k) => k % 2 || kitGlow(0x7de8ff, 5, 0.4, p.x + Math.sin(p.ry) * 0.6, p.y + 4.9, p.z + Math.cos(p.ry) * 0.6));

      const rockMat = kitMat({ vertexColors: false, roughness: 1, metalness: 0, flatShading: true, envMapIntensity: 0.25 });
      kitInst(kIco(1, 1), rockMat, kitSpots(rnd, 420, HALF_W + 4, 110, 1).map((p) => { const s = 0.25 + Math.pow(rnd(), 3) * 3.6; return { ...p, sx: s, sy: s * 0.72, sz: s * 1.15, tint: kitPick(rnd, [0x8c8d91, 0x77797f, 0x9d9da0]) }; }).filter((p) => trackDist2D(p.x, p.z) > HALF_W + 3 + p.sx), { shadow: true });
      // 发光晶簇
      const cry = [];
      for (let k = 0; k < 6; k++) { const a = k * 1.05, t = k ? 0.4 : 0, h = k ? 1.6 + (k % 3) * 0.5 : 3.4; cry.push(kp(kCyl(0.34, 0.4, h, 6), (x, y) => (y > h * 0.7 ? 0xffffff : 0x9098a8), Math.sin(a) * t * 1.6, h / 2, Math.cos(a) * t * 1.6, Math.cos(a) * t, 0, -Math.sin(a) * t), kp(kCone(0.34, 0.6, 6), 0xffffff, Math.sin(a) * t * (1.6 + h * 0.55), h * (k ? 0.92 : 1) + 0.28, Math.cos(a) * t * (1.6 + h * 0.55), Math.cos(a) * t, 0, -Math.sin(a) * t)); }
      const cs = kitSpots(rnd, 60, HALF_W + 5.5, 50, 1).map((p) => ({ ...p, s: 0.7 + rnd() * 1.1, tint: kitPick(rnd, [0x58d8ff, 0xb48aff, 0x6affd0]) }));
      kitInst(kitMerge(cry), kitMat({ roughness: 0.15, metalness: 0.2, emissive: 0x204060, emissiveIntensity: 0.9 }), cs);
      cs.forEach((p, k) => k % 2 || kitGlow(p.tint, 6 * p.s, 0.3, p.x, p.y + 1.6 * p.s, p.z));

      // 低重力蹦跳的宇航员
      const as = kitSpots(rnd, 34, HALF_W + 4.4, 30, 1).map((p) => { const s = nearestDir(p.x, p.z); return { ...p, ry: s + (rnd() - 0.5) * 0.9, s: 1.15 }; });
      kitInst(astronautGeo(), kitMove(kitMat({ roughness: 0.6 }), 'astro', 'float aj = abs( sin( uT * 0.95 + ph ) ); transformed.y += aj * ( 1.4 + 1.1 * fract( ph * 0.37 ) );'), as);
      S.filter((q) => q.site && q.fn === domes).forEach(({ site }) => kitOrbit(rover(), { x: site.x, z: site.z, y: site.y - 0.12, r: site.r - 0.6, rate: 0.12 }));
      kitParticles(rnd, { n: 500, rel: true, y: [0.1, 9], speed: 0.12, sway: 0.7, size: 0.13, color: 0xe8ecf4, opacity: 0.6, spread: 34 });

      // 流星
      const mt = kitCanvas(256, 16, (x) => { const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, '#fff'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 8); x.lineTo(250, 3); x.lineTo(256, 8); x.lineTo(250, 13); x.fill(); });
      const met = new THREE.Mesh(new THREE.PlaneGeometry(130, 3.4), new THREE.MeshBasicMaterial({ map: mt, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      scene.add(met);
      parkAnim.push({ nodes: [met], tick: (t) => {
        const k = Math.floor(t / 7), u = (t % 7) / 1.3, a = k * 2.4;
        met.material.opacity = u < 1 ? Math.sin(u * Math.PI) : 0;
        met.position.set(Math.cos(a) * 760, 380 - u * 130, Math.sin(a) * 760);
        met.lookAt(0, met.position.y, 0);
        met.rotateZ(-0.5); met.translateX(u * 260 - 130);
      } });
      // 收集物：能量电池
      const cellG = kitMerge([kp(kCyl(0.3, 0.3, 0.86, 10), 0x7df4ff), kp(kCyl(0.38, 0.38, 0.16, 10), 0xffffff, 0, 0.5, 0), kp(kCyl(0.38, 0.38, 0.16, 10), 0xffffff, 0, -0.5, 0), kp(kTor(0.62, 0.05, 5, 20), 0xffa050, 0, 0, 0, 1.2)]);
      TrackFun.build({ pad: 0x5df3ff, ramp: 0xffa040, side: 0x767d89, pier: 0x9aa1ad, geo: cellG, geoMat: kitGlowMat() });
    }
    // 朝向最近一段路，宇航员都在看比赛
    function nearestDir(x, z) {
      let b = null, d = 1e9;
      for (let i = 0; i < N_SAMPLES; i += 5) { const p = samples[i].p, q = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (q < d) { d = q; b = p; } }
      return Math.atan2(b.x - x, b.z - z);
    }

    function preview(x, W, H, rnd) {
      for (let i = 0; i < 90; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.25 + rnd() * 0.75) + ')'; const s = rnd() * 1.8 + 0.4; x.fillRect(rnd() * W, rnd() * H * 0.7, s, s); }
      const ex = W * 0.74, ey = H * 0.3, r = H * 0.2;
      let g = x.createRadialGradient(ex, ey, r * 0.8, ex, ey, r * 1.7); g.addColorStop(0, 'rgba(90,170,255,.55)'); g.addColorStop(1, 'rgba(90,170,255,0)'); x.fillStyle = g; x.fillRect(ex - r * 2, ey - r * 2, r * 4, r * 4);
      x.save(); x.beginPath(); x.arc(ex, ey, r, 0, 6.3); x.clip();
      x.fillStyle = '#1f62b8'; x.fillRect(ex - r, ey - r, r * 2, r * 2);
      x.fillStyle = '#4f9a54'; for (const [a, b, c, d] of [[-0.4, -0.3, 0.42, 0.3], [0.35, 0.25, 0.36, 0.46], [-0.3, 0.6, 0.3, 0.2]]) { x.beginPath(); x.ellipse(ex + a * r, ey + b * r, c * r, d * r, 0.5, 0, 6.3); x.fill(); }
      x.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 7; i++) { x.beginPath(); x.ellipse(ex + (rnd() - 0.5) * r * 1.6, ey + (rnd() - 0.5) * r * 1.8, r * 0.42, r * 0.07, -0.2, 0, 6.3); x.fill(); }
      g = x.createLinearGradient(ex - r, ey, ex + r, ey + r); g.addColorStop(0.45, 'rgba(2,4,12,0)'); g.addColorStop(1, 'rgba(2,4,12,.85)'); x.fillStyle = g; x.fillRect(ex - r, ey - r, r * 2, r * 2);
      x.restore();
      x.fillStyle = '#85878d'; x.beginPath(); x.moveTo(0, H); for (let px = 0; px <= W; px += 8) x.lineTo(px, H * 0.78 - Math.abs(Math.sin(px * 0.021)) * 12); x.lineTo(W, H); x.fill();
      for (let i = 0; i < 9; i++) { const px = rnd() * W, py = H * 0.84 + rnd() * H * 0.14, q = 6 + rnd() * 15; x.fillStyle = 'rgba(56,58,66,.8)'; x.beginPath(); x.ellipse(px, py, q, q * 0.3, 0, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(230,232,238,.7)'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(px, py + 1, q, q * 0.3, 0, 0.2, 2.9); x.stroke(); }
      const dx = W * 0.26, dy = H * 0.8, R = H * 0.2;
      x.fillStyle = 'rgba(120,230,255,.35)'; x.beginPath(); x.arc(dx, dy, R, Math.PI, 0); x.fill();
      x.strokeStyle = 'rgba(235,245,255,.9)'; x.lineWidth = 1.6; x.stroke();
      for (const k of [0.35, 0.7]) { x.beginPath(); x.ellipse(dx, dy, R * k, R, 0, Math.PI, 0); x.stroke(); }
      x.beginPath(); x.moveTo(dx - R * 0.86, dy - R * 0.5); x.lineTo(dx + R * 0.86, dy - R * 0.5); x.stroke();
      x.fillStyle = '#eef1f6'; const qx = W * 0.48; x.beginPath(); x.moveTo(qx, H * 0.4); x.quadraticCurveTo(qx + 9, H * 0.52, qx + 7, H * 0.8); x.lineTo(qx - 7, H * 0.8); x.quadraticCurveTo(qx - 9, H * 0.52, qx, H * 0.4); x.fill();
      x.fillStyle = '#e8662a'; x.beginPath(); x.moveTo(qx - 7, H * 0.68); x.lineTo(qx - 15, H * 0.82); x.lineTo(qx + 15, H * 0.82); x.lineTo(qx + 7, H * 0.68); x.fill();
    }

    return {
      road, gate, build, preview, curbW: 1.0,
      curb: () => kitCurbMat(['#e8ecf2', '#e07a2a'], 2.6, { roughness: 0.5, metalness: 0.2 }),
      rail: { rail: 0xc8ced8, metal: 0.6, rough: 0.3, post: 0x7c838f, postH: 0.95, bars: [[0.68, 0.2], [0.36, 0.1]], glow: 0x5df3ff }
    };
  })();
