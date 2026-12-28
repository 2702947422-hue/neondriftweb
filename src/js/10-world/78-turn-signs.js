  /* =========================================================
     急弯标志：全部地图共用一套规则，走线改了会自动跟着变
     ---------------------------------------------------------
     每个急弯从入弯前约 100 米开始提示，一直到出弯：
       · 路边预告牌（100 米、50 米各一块，画着弯的形状）
       · 路面转向箭头（入弯前 75 / 50 / 25 米）
       · 弯道外侧的箭头牌，从入弯前一点连续排到出弯
     连续弯之间放不下就只立一块、写实际距离；挨得太近（不到 26 米）的不立，箭头牌照样排满。
     各图在 build() 末尾调 TurnSigns.build({...})：
       bg 底色  fg 箭头色  line 边框色  back 牌背与立柱颜色  lit 自发光（夜景图用，箭头会流动）
       off 离路边多远，可以是 (i, side)=>米   lift 牌子要垫高多少，(i, side)=>米，返回 null 就按地形算
       skip(i, side) 不能立牌的地方   tight [[起, 止], …] 隧道一类窄地方：牌子缩小、往里收
       narrow [离路边多远, 缩放] 窄地方的预告牌高，洞壁往里弯的图用它再收一点
     路边的灯、火盆会挡牌子：建完用 TurnSigns.avoid([{x, z, r}, …]) 报一下位置，立牌时会挪开；r 是粗细，细杆不用写。
     side：+1 为行车方向右侧，-1 为左侧。
     ========================================================= */
  const TurnSigns = (function () {
    const N = N_SAMPLES, WARN = [100, 50], PAINT = [75, 50, 25], LEAD = 12;
    const at = (i) => samples[((i % N) + N) % N];
    let bends = [], placed = [], posts = [], used = [];

    // 急弯：转过 45° 以上，并且半径够小或者转角够大。同方向、隔不到 15 米的两段算一个弯
    function find() {
      const ds = trackLength / N, turn = samples.map((_, i) => {
        const a = at(i - 3).t, b = at(i + 3).t;
        return Math.asin(clamp(a.x * b.z - a.z * b.x, -1, 1)) / (6 * ds);        // 正 = 右弯，值是曲率
      });
      let from = 0;
      while (from < N && Math.abs(turn[from]) > 1 / 110) from++;
      const runs = [];
      for (let k = 0, cur = null; k < N; k++) {
        const c = turn[(from + k) % N], dir = Math.sign(c);
        if (Math.abs(c) <= 1 / 110) { cur = null; continue; }
        const last = runs[runs.length - 1];
        if (!cur || cur.dir !== dir) {
          if (last && last.dir === dir && (from + k - last.i1) * ds < 15) cur = last;
          else runs.push(cur = { i0: from + k, i1: from + k, dir, deg: 0, r: 1e9 });
        }
        cur.i1 = from + k;
        cur.deg += Math.abs(c) * ds * 180 / Math.PI;
        cur.r = Math.min(cur.r, 1 / Math.abs(c));
      }
      const out = runs.filter((b) => b.deg >= 45 && (b.r <= 62 || b.deg >= 65));
      // room：上一个急弯出弯到这个弯入弯有多少米，预告只能放在这一段里
      out.forEach((b, k) => { const p = out[(k + out.length - 1) % out.length]; b.room = ((b.i0 - p.i1 + N * 2) % N || N) * ds; });
      return out;
    }

    /* ---------------- 牌面 ---------------- */
    const css = (c) => typeof c === 'string' ? c : '#' + c.toString(16).padStart(6, '0');
    function chevronTex(o, dir) {
      const t = kitCanvas(256, 160, (x) => {
        x.fillStyle = css(o.bg); x.fillRect(0, 0, 256, 160);
        x.strokeStyle = css(o.fg); x.lineWidth = 27; x.lineJoin = 'miter';
        for (const q of [-64, 64, 192, 320]) { x.beginPath(); x.moveTo(q - 20 * dir, 24); x.lineTo(q + 28 * dir, 80); x.lineTo(q - 20 * dir, 136); x.stroke(); }
        x.fillStyle = css(o.line || o.fg); x.fillRect(0, 0, 256, 9); x.fillRect(0, 151, 256, 9);
      });
      if (o.lit) parkAnim.push({ tick: (s) => { t.offset.x = -dir * ((s * 0.9) % 1); } });
      return t;
    }
    // 弯的形状：掉头弯画回形箭头，其余画折角箭头。画布按右弯画，左弯镜像
    function glyph(x, cx, cy, s, dir, hairpin) {
      x.save(); x.translate(cx, cy); x.scale(dir * s, s);
      x.lineJoin = 'miter'; x.lineCap = 'butt';
      x.beginPath();
      if (hairpin) { x.moveTo(-26, 46); x.lineTo(-26, -8); x.arc(0, -8, 26, Math.PI, 0); x.lineTo(26, 12); }
      else { x.moveTo(-22, 46); x.lineTo(-22, -2); x.quadraticCurveTo(-22, -22, -2, -22); x.lineTo(10, -22); }
      x.stroke();
      x.beginPath();
      if (hairpin) { x.moveTo(3, 10); x.lineTo(49, 10); x.lineTo(26, 42); } else { x.moveTo(8, -46); x.lineTo(44, -22); x.lineTo(8, 2); }
      x.fill();
      x.restore();
    }
    const warnTex = (o, b, m) => kitCanvas(256, 320, (x) => {
      x.fillStyle = css(o.bg); x.fillRect(0, 0, 256, 320);
      x.strokeStyle = css(o.line || o.fg); x.lineWidth = 12; x.strokeRect(8, 8, 240, 304);
      x.strokeStyle = x.fillStyle = css(o.fg); x.lineWidth = 17;
      glyph(x, 128, 122, 1.75, b.dir, b.deg > 130);
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 68px "Bahnschrift","Segoe UI",sans-serif';
      x.fillText(m + 'm', 128, 264);
    });

    /* ---------------- 摆放 ---------------- */
    const inTight = (o, i) => (o.tight || []).some(([a, b]) => { const k = ((i % N) + N) % N; return k >= a && k <= b; });
    // 弯道外侧 / 内侧的一个牌位；压到别的路、飞跃坡、机关或场景要求避开的地方返回 null
    function spot(o, i, side, warn) {
      const k = ((i % N) + N) % N, s = samples[k], tight = inTight(o, k);
      if (o.skip && o.skip(k, side)) return null;
      const slim = tight && warn && o.narrow;
      const off = HALF_W + (slim ? slim[0] : tight ? 2 : typeof o.off === 'function' ? o.off(k, side) : (o.off || 3.4));
      const x = s.p.x + s.left.x * off * side, z = s.p.z + s.left.z * off * side;
      // 灯杆就在牌子跟前（往来车方向 6 米内、左右 1.6 米内）会挡住牌面
      if (posts.some((q) => { const dx = q.x - x, dz = q.z - z, r = q.r || 0, f = -(dx * s.t.x + dz * s.t.z); return f > -0.8 - r && f < 6 + r && Math.abs(dx * s.left.x + dz * s.left.z) < 1.6 + r; })) return null;
      // 牌子之间也别互相挡：箭头牌隔开 4.6 米，预告牌更高更宽，隔开 8 米
      if (used.some((q) => Math.abs(q.y - s.p.y) < 4 && Math.hypot(q.x - x, q.z - z) < (warn || q.warn ? 8 : 4.6))) return null;
      // 高低错开的上下两层路互不影响，同一高度的才算压路
      for (let j = 0; j < N; j += 2) {
        const gap = Math.min((j - k + N) % N, (k - j + N) % N), p = samples[j].p;
        if (gap > 8 && Math.abs(p.y - s.p.y) < 6 && Math.hypot(p.x - x, p.z - z) < HALF_W + 2.6) return null;
      }
      const set = o.lift ? o.lift(k, side) : null, lift = set != null ? set : s.span ? 0 : clamp(KIT.h(x, z) - s.by, 0, 2.5);
      const lean = warn ? 0.12 : 0.5;        // 正对来车，再往弯心偏一点
      return { i: k, side, x, y: s.p.y + lift, z, warn, s: slim ? slim[1] : tight ? 0.72 : 1, ry: Math.atan2(-s.t.x - s.left.x * side * lean, -s.t.z - s.left.z * side * lean) };
    }

    function build(o) {
      const ds = trackLength / N, chev = { '1': [], '-1': [] }, warns = new Map(), wAll = [], paint = { '1': [], '-1': [] };
      const step = (m) => Math.max(1, Math.round(m / ds));
      bends = find(); placed = []; used = [];
      for (const b of bends) {
        const out = -b.dir, lead = step(Math.min(LEAD, b.room * 0.4)), len = b.i1 - b.i0 + lead;
        // 均匀排开，最后一块正好在出弯点
        const n = Math.ceil(len * ds / clamp(b.r * 0.32, 7, 13));
        for (let k = 0; k <= n; k++) {
          const i = Math.round(b.i0 - lead + len * k / n);
          let p = null;
          for (const d of [0, -1, 1, -2]) if (!p) p = spot(o, i + d, out);
          if (p) { chev[b.dir].push(p); used.push(p); }
        }
      }
      // 箭头牌全排好再立预告牌，免得插到上一个弯的箭头牌跟前
      for (const b of bends) {
        const out = -b.dir;
        // 两个弯挨得近，放不下 50 米牌的，就按剩下的距离立一块
        const far = WARN.filter((m) => m < b.room - 8), near = Math.floor((b.room - 6) / 10) * 10;
        for (const m of far.length ? far : near >= 20 ? [near] : []) {
          // 外侧立不下就换到内侧，再不行前后挪几米
          let p = null;
          for (const d of [0, 1, -1, 2, -2, 3, 4]) if (!p) p = spot(o, b.i0 - step(m) + d, out, true) || spot(o, b.i0 - step(m) + d, -out, true);
          if (!p) continue;
          const key = b.dir + '|' + (b.deg > 130) + '|' + m;
          if (!warns.has(key)) warns.set(key, { tex: warnTex(o, b, m), list: [] });
          warns.get(key).list.push(p); wAll.push(p); used.push(p);
        }
        for (const m of PAINT) if (m < b.room - 6) {
          const i = ((b.i0 - step(m)) % N + N) % N;
          const busy = (THEME.pads || []).some(([p, lane]) => Math.abs(p + 1 - i) < 5 && Math.abs(lane * HALF_W) < 4.4) || (THEME.jumps || []).some(([top, , run]) => i > top - run - 4 && i < top + 5) || i < 8 || i > N - 5;
          if (!busy) paint[b.dir].push(i);
        }
      }

      const face = (tex) => o.lit ? new THREE.MeshBasicMaterial({ map: tex }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.32 });
      const back = o.back || 0x30343a, metal = kitMat({ roughness: 0.7 });
      // 立柱往下多伸一截，扎进坡地里
      const frame = (w, h, y) => kitMerge([kp(kBox(w + 0.14, h + 0.14, 0.12), back, 0, y, 0), ...[-1, 1].map((sd) => kp(kBox(0.13, y + 1.2, 0.13), back, sd * w * 0.32, y / 2 - 0.6, -0.06))]);
      const put = (w, h, y, tex, list) => {
        const g = new THREE.PlaneGeometry(w, h); g.translate(0, y, 0.08);
        kitInst(g, face(tex), list, { receive: false });
      };
      for (const dir of [1, -1]) if (chev[dir].length) put(2.7, 1.7, 2.05, chevronTex(o, dir), chev[dir]);
      kitInst(frame(2.7, 1.7, 2.05), metal, chev[1].concat(chev[-1]));
      warns.forEach((w) => put(2.5, 3.1, 3.3, w.tex, w.list));
      kitInst(frame(2.5, 3.1, 3.3), metal, wAll);
      arrows(o, paint);
      posts = [];
      placed = chev[1].concat(chev[-1]).map((p) => Object.assign(p, { kind: 'chevron' })).concat(wAll.map((p) => Object.assign(p, { kind: 'warn' })));
    }

    // 路面箭头：宽 3.4 米、长约 8 米，拉长一点，坐在车里看才不是扁的
    function arrows(o, paint) {
      for (const dir of [1, -1]) {
        if (!paint[dir].length) continue;
        const out = TrackFun.fresh(), n = Math.max(2, Math.round(8 / (trackLength / N)));
        for (const i of paint[dir]) {
          const u0 = out.uv.length;
          TrackFun.patch(out, i, n, -1.7, 1.7, 0.034);
          for (let k = 0; k <= n; k++) out.uv[u0 + k * 4 + 1] = out.uv[u0 + k * 4 + 3] = k / n;
        }
        const tex = kitCanvas(128, 256, (x) => {
          x.strokeStyle = x.fillStyle = css(o.paint || '#ffd23c'); x.lineWidth = 17;
          x.scale(1, 2); glyph(x, 64, 64, 1.2, dir, false);
        });
        TrackFun.patchMesh(out, TrackFun.decal(tex, { opacity: 0.92 }));
      }
    }

    return {
      build,
      avoid(list) { posts = posts.concat(list); },
      // 横跨赛道的门、拱：两条腿离路中心 off 米
      avoidGate(i, off, r) { const s = at(i); for (const sd of [-1, 1]) posts.push({ x: s.p.x + s.left.x * off * sd, z: s.p.z + s.left.z * off * sd, r }); },
      get bends() { return bends; }, get placed() { return placed; }
    };
  })();
