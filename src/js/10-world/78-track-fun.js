  /* =========================================================
     赛道机关：加速带 / 飞跃坡 / 跨线桥
     ---------------------------------------------------------
     位置全写在 TRACK_DEFS 的 spans / jumps / pads 里（采样序号 0~900），
     样子由各图的 build() 末尾调 TrackFun.build({...}) 决定：
       pad 加速带颜色  ramp 坡面箭头颜色  side 坡侧与桥身颜色  pier 桥墩颜色
     跑起来由 stepCar 每个物理步调 tick()；落地由 stepAir 调 land()。
     ========================================================= */
  const TrackFun = (function () {
    const PAD_W = 4.6, PAD_LEN = 3;
    let pads = [];

    // 贴着路面的一块：i0 起、长 n 格，横向 a ~ b 米
    function patch(out, i0, n, a, b, y) {
      const v0 = out.pos.length / 3;
      for (let k = 0; k <= n; k++) {
        const s = samples[(i0 + k + N_SAMPLES) % N_SAMPLES];
        for (const [o, u] of [[a, 0], [b, 1]]) {
          out.pos.push(s.p.x + s.left.x * o, s.p.y + y, s.p.z + s.left.z * o);
          out.uv.push(u, k * trackLength / N_SAMPLES / 4.5);
        }
        if (k) { const q = v0 + k * 2 - 2; out.idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
    }
    function patchMesh(out, mat) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2));
      g.setIndex(out.idx);
      const m = new THREE.Mesh(g, mat);
      m.renderOrder = 2;
      scene.add(m);
    }
    const fresh = () => ({ pos: [], uv: [], idx: [] });
    // 朝前的箭头，贴图纵向循环，滚起来就是在往前跑
    const chevron = (bg, fg) => {
      const t = kitCanvas(128, 128, (x) => {
        x.clearRect(0, 0, 128, 128);
        x.fillStyle = bg; x.fillRect(0, 0, 128, 128);
        x.strokeStyle = fg; x.lineWidth = 17; x.lineJoin = 'miter';
        for (const y of [-64, 0, 64, 128]) { x.beginPath(); x.moveTo(12, y + 50); x.lineTo(64, y + 12); x.lineTo(116, y + 50); x.stroke(); }
        x.fillStyle = fg; x.fillRect(0, 0, 5, 128); x.fillRect(123, 0, 5, 128);
      });
      return t;
    };
    const decal = (map, o) => new THREE.MeshBasicMaterial(Object.assign({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, o));

    function buildPads(o) {
      const css = '#' + o.pad.toString(16).padStart(6, '0'), out = fresh(), tex = chevron('rgba(8,10,18,.62)', css);
      pads = (THEME.pads || []).map(([i, lane]) => ({ i, lat: lane * HALF_W, cd: 0 }));
      for (const p of pads) patch(out, p.i, PAD_LEN, p.lat - PAD_W / 2, p.lat + PAD_W / 2, 0.035);
      patchMesh(out, decal(tex));
      parkAnim.push({ tick: (t) => { tex.offset.y = -(t * 1.6) % 1; } });
    }

    function buildJumps(o) {
      const list = THEME.jumps || [];
      if (!list.length) return;
      const out = fresh(), css = '#' + o.ramp.toString(16).padStart(6, '0'), W = HALF_W + 1.64;
      const side = kitMat({ vertexColors: false, color: o.side, roughness: 0.8, side: THREE.DoubleSide });
      const posts = [], lamps = [];
      for (const [top, h, run] of list) {
        patch(out, top - run + 1, run - 1, -HALF_W + 0.3, HALF_W - 0.3, 0.03);
        // 坡侧挡板与坡顶断面
        for (const s of [-1, 1]) kitSweep([[s * W, 0.02], [s * (W + 0.35), -h - 1.2]], top - run, run, side);
        const a = samples[top], g = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, h + 0.6), side);
        g.position.set(a.p.x + a.t.x * 0.06, a.p.y - h / 2 - 0.32, a.p.z + a.t.z * 0.06);
        g.rotation.y = kitYaw(a);
        scene.add(g);
        for (const k of [0, run]) for (const s of [-1, 1]) {
          const q = samples[(top - k + N_SAMPLES) % N_SAMPLES], x = q.p.x + q.left.x * s * (HALF_W + 2.5), z = q.p.z + q.left.z * s * (HALF_W + 2.5);
          posts.push({ x, y: q.p.y - 1.2, z, ry: kitYaw(q) }); lamps.push({ x, y: q.p.y + 3.4, z });
        }
      }
      const uv = out.uv;
      for (let i = 0; i < uv.length; i += 2) uv[i] = uv[i] * 3;       // 横向排三列箭头
      patchMesh(out, decal(chevron('rgba(0,0,0,0)', css), { opacity: 0.8 }));
      TurnSigns.avoid(posts.map((p) => ({ x: p.x, z: p.z, r: 0.3 })));
      kitInst(kitMerge([kp(kCyl(0.16, 0.2, 4.6, 6), 0x3a3a40, 0, 2.3, 0), kp(kBox(0.24, 1.5, 0.9), o.ramp, 0, 3.6, 0)]), kitMat({ roughness: 0.6 }), posts);
      kitInst(kSph(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: o.ramp }), lamps, { receive: false });
    }

    // 桥：箱梁贴着路面走，桥墩落到地形上；下面有路、或底下是空的（浮岛之间）不立墩
    function buildSpans(o) {
      const deck = kitMat({ vertexColors: false, color: o.side, roughness: 0.75, side: THREE.DoubleSide }), W = HALF_W + 2.3, piers = [], caps = [];
      for (const [a, b, , own] of THEME.spans || []) {
        if (own) continue;       // 第四项写 'own'：桥身由该图自己搭
        const m = kitSweep([[-W, -0.03], [-W, -0.8], [-W + 2.6, -1.5], [W - 2.6, -1.5], [W, -0.8], [W, -0.03]], a - 1, b - a + 2, deck);
        m.castShadow = true;
        const n = Math.max(1, Math.round((b - a) * trackLength / N_SAMPLES / 17));
        for (let k = 1; k < n; k++) {
          const i = a + Math.round((b - a) * k / n), s = samples[i];
          for (const sd of [-1, 1]) {
            const x = s.p.x + s.left.x * sd * (HALF_W - 1.4), z = s.p.z + s.left.z * sd * (HALF_W - 1.4), y = KIT.h(x, z) - 1.5, top = s.p.y - 1.3;
            if (top - y < 2.4 || top - y > 150 || kitLocate(x, z).d < HALF_W + 3.4) continue;
            piers.push({ x, y, z, ry: kitYaw(s), sx: 1, sy: top - y, sz: 1 });
          }
          if (kitLocate(s.p.x, s.p.z).d > HALF_W + 9 && s.p.y - KIT.h(s.p.x, s.p.z) < 150) caps.push({ x: s.p.x, y: s.p.y - 1.9, z: s.p.z, ry: kitYaw(s) });
        }
      }
      const col = kCyl(0.85, 1.05, 1, 10); col.translate(0, 0.5, 0);
      kitInst(col, kitMat({ vertexColors: false, color: o.pier, roughness: 0.85 }), piers, { shadow: true });
      kitInst(kBox(HALF_W * 2 + 1, 0.9, 2.2), kitMat({ vertexColors: false, color: o.pier, roughness: 0.85 }), caps);
    }

    return {
      fresh, patch, patchMesh, decal,        // 贴路面的画法，急弯箭头也用
      // 物理和机关只认数据，画面由各图传颜色进来
      build(o) {
        pads = [];
        buildSpans(o); buildJumps(o); buildPads(o);
      },
      reset() { for (const p of pads) p.cd = 0; },
      tick(dt, c, lat) {
        for (const p of pads) {
          if (p.cd > 0) { p.cd -= dt; continue; }
          const k = (c.idx - p.i + N_SAMPLES) % N_SAMPLES;
          if (k > PAD_LEN || c.airH > 0.6 || Math.abs(lat - p.lat) > PAD_W / 2 + 0.5 || c.vLong < 3) continue;
          p.cd = 1.5;
          const f = forwardOf(c.yaw);
          c.burstDur = 0.7; c.burstT = Math.max(c.burstT, 0.7);
          c.vel.x += f.x * 4; c.vel.z += f.z * 4;
          bump(0.35);
          Sfx.whoosh(0.9);
          Sfx.blip(280, 0.2, 0.1, 'sawtooth', 0);
          Sfx.blip(560, 0.16, 0.08, 'square', 0.05);
        }
      },
      land(c, t, drop) {
        const gain = Math.round(clamp(t * 9, 3, 16));
        c.boost = clamp(c.boost + gain, 0, 100);
        bump(clamp(drop / 34, 0.12, 0.5));
        Sfx.blip(82, 0.2, 0.2, 'sine', 0);
        const f = forwardOf(c.yaw), r = rightOf(c.yaw);
        for (let i = 0; i < 8; i++) {
          const s = i % 2 ? 1 : -1, b = i < 4 ? 1.3 : -1.3;
          emitSmoke(c.pos.x + f.x * b + r.x * s, c.pos.y + 0.15, c.pos.z + f.z * b + r.z * s, 0.9);
        }
        if (t > 0.5) toast('腾空 ' + t.toFixed(1) + 's' + (ItemRace.on ? '' : ' · 氮气 +' + gain));
      }
    };
  })();
