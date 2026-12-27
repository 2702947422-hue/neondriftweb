
  /* =========================================================
     12a-2. 胜利烟花（屏幕空间粒子，盖在 UI 之上，不挡点击）
     ========================================================= */
  const Fireworks = {
    on: false, cv: null, cx: null, parts: [], rockets: [],
    w: 0, h: 0, dpr: 1, timer: 0,
    COLORS: ['#5df3ff', '#ff3fa4', '#ffc857', '#9b6bff', '#7dffb0', '#ff7a45', '#ffffff'],
    init() {
      if (this.cv) return;
      this.cv = document.getElementById('fw');
      if (!this.cv) return;
      this.cx = this.cv.getContext('2d');
      this.resize();
      window.addEventListener('resize', () => this.resize());
    },
    resize() {
      if (!this.cv) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      this.w = window.innerWidth; this.h = window.innerHeight;
      this.cv.width = Math.floor(this.w * this.dpr);
      this.cv.height = Math.floor(this.h * this.dpr);
      this.cx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.clr = null;
    },
    start() {
      this.init();
      if (!this.cv) return;
      this.parts.length = 0; this.rockets.length = 0;
      this.timer = 0.08;
      this.safe = false;
      this.on = true;
      this.clr = null;
      this.cx.clearRect(0, 0, this.w, this.h);
      this.cv.classList.add('on');
      // 冲线瞬间三连发
      this.launch(0.50, 0.26, 0);
      this.launch(0.24, 0.34, 0.22);
      this.launch(0.76, 0.31, 0.42);
    },
    stop() {
      this.on = false;
      this.parts.length = 0;
      this.rockets.length = 0;
      if (this.cx) this.cx.clearRect(0, 0, this.w, this.h);
      this.clr = null;
      if (this.cv) this.cv.classList.remove('on');
    },
    launch(nx, ny, delay) {
      this.rockets.push({
        x: nx * this.w, y: this.h * 1.03,
        ty: ny * this.h,
        vy: -(this.h * 0.66 + Math.random() * this.h * 0.14),
        t: -(delay || 0),
        color: this.COLORS[(Math.random() * this.COLORS.length) | 0]
      });
    },
    burst(x, y, color) {
      const n = 46 + ((Math.random() * 24) | 0);
      const two = Math.random() < 0.4;
      const c2 = this.COLORS[(Math.random() * this.COLORS.length) | 0];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.14;
        const sp = 70 + Math.random() * 200;
        const life = 0.85 + Math.random() * 0.85;
        this.parts.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp * 0.84,
          life, max: life,
          size: 1.1 + Math.random() * 1.9,
          color: two && i % 2 ? c2 : color,
          tw: Math.random() < 0.34
        });
      }
      this.parts.push({
        x, y, vx: 0, vy: 0, life: 0.2, max: 0.2,
        size: 30, color: '#ffffff', tw: false, flash: true
      });
    },
    update(dt) {
      if (!this.on || !this.cx) return;
      // 持续补发
      this.timer -= dt;
      if (this.timer <= 0 && this.parts.length < 520) {
        this.timer = 0.5 + Math.random() * 0.55;
        let nx, ny;
        if (this.safe) {
          // 成绩单弹出后只在两侧与上方放，不糊住面板文字
          nx = Math.random() < 0.5 ? 0.06 + Math.random() * 0.15 : 0.79 + Math.random() * 0.15;
          ny = 0.14 + Math.random() * 0.42;
        } else {
          nx = 0.12 + Math.random() * 0.76;
          ny = 0.08 + Math.random() * 0.3;
        }
        this.launch(nx, ny, 0);
      }
      const cx = this.cx;
      // 只擦上一帧真正画过的那块：全屏 clearRect 每帧要抹掉几百万像素，
      // 推演时叠加在 WebGL 和结算面板上就是明显的掉帧
      if (this.clr) cx.clearRect(this.clr[0], this.clr[1], this.clr[2], this.clr[3]);
      cx.globalCompositeOperation = 'lighter';

      // 礼花弹上升 + 到顶爆开
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const r = this.rockets[i];
        r.t += dt;
        if (r.t < 0) continue;
        r.y += r.vy * dt;
        r.vy += 215 * dt;
        cx.globalAlpha = 1;
        cx.fillStyle = r.color;
        cx.beginPath(); cx.arc(r.x, r.y, 2.4, 0, Math.PI * 2); cx.fill();
        cx.globalAlpha = 0.4;
        cx.strokeStyle = r.color;
        cx.lineWidth = 1.4;
        cx.beginPath(); cx.moveTo(r.x, r.y); cx.lineTo(r.x, r.y + 15); cx.stroke();
        cx.globalAlpha = 1;
        if (r.vy > -40 || r.y <= r.ty) {
          this.burst(r.x, r.y, r.color);
          Sfx.fireworkBoom(0, 0.14 + Math.random() * 0.08);
          this.rockets.splice(i, 1);
        }
      }

      // 火花
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i];
        p.life -= dt;
        if (p.life <= 0) { this.parts.splice(i, 1); continue; }
        if (!p.flash) {
          p.vy += 125 * dt;
          const damp = Math.exp(-1.1 * dt);
          p.vx *= damp; p.vy *= damp;
          p.x += p.vx * dt; p.y += p.vy * dt;
        }
        const k = p.life / p.max;
        let a = p.flash ? k : Math.min(1, k * 1.25);
        if (p.tw) a *= 0.35 + 0.65 * Math.abs(Math.sin(p.life * 34));
        a = Math.max(0, Math.min(1, a));
        cx.fillStyle = p.color;
        if (p.flash) {
          // 爆开瞬间的闪光：一帧内的柔光球，不拖尾
          cx.globalAlpha = Math.min(1, a * 0.5);
          cx.beginPath();
          cx.arc(p.x, p.y, p.size * Math.max(0.2, k), 0, Math.PI * 2);
          cx.fill();
        } else {
          // 彗尾：一段短线跟着速度方向，天然有轨迹又不会留下静影
          const tx = p.x - p.vx * 0.035;
          const ty = p.y - p.vy * 0.035;
          cx.strokeStyle = p.color;
          cx.globalAlpha = a * 0.6;
          cx.lineWidth = Math.max(0.7, p.size * (0.32 + k * 0.45));
          cx.lineCap = 'round';
          cx.beginPath();
          cx.moveTo(tx, ty);
          cx.lineTo(p.x, p.y);
          cx.stroke();
          // 外圈柔光 + 火星核心
          cx.globalAlpha = a * 0.18;
          cx.beginPath();
          cx.arc(p.x, p.y, p.size * 2.1 * (0.35 + k * 0.65), 0, Math.PI * 2);
          cx.fill();
          cx.globalAlpha = a;
          cx.beginPath();
          cx.arc(p.x, p.y, Math.max(0.7, p.size * (0.36 + k * 0.6)), 0, Math.PI * 2);
          cx.fill();
        }
      }
      cx.globalAlpha = 1;
      cx.globalCompositeOperation = 'source-over';
      // 记录本帧实际画到的范围，下一帧只清这块
      let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
      for (let i = 0; i < this.parts.length; i++) {
        const p = this.parts[i];
        const rr = p.flash ? p.size + 2 : p.size * 2.4 + 9;
        if (p.x - rr < bx0) bx0 = p.x - rr;
        if (p.x + rr > bx1) bx1 = p.x + rr;
        if (p.y - rr < by0) by0 = p.y - rr;
        if (p.y + rr > by1) by1 = p.y + rr;
      }
      for (let i = 0; i < this.rockets.length; i++) {
        const r = this.rockets[i];
        if (r.x - 8 < bx0) bx0 = r.x - 8;
        if (r.x + 8 > bx1) bx1 = r.x + 8;
        if (r.y - 8 < by0) by0 = r.y - 8;
        if (r.y + 24 > by1) by1 = r.y + 24;
      }
      this.clr = bx1 > bx0 ? [bx0 - 6, by0 - 6, bx1 - bx0 + 12, by1 - by0 + 12] : null;
    }
  };
