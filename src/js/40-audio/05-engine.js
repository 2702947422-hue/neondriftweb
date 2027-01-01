  /* =========================================================
     12b. 发动机声浪：每台车一副自己的嗓子
     一个工作循环（曲轴转两圈）里各缸在什么角度点火、左右两排气管轻重差多少，直接算成一条周期波形，
     所以十字曲轴 V8 天生「咕噜」、平面曲轴 V8 发尖、V12 绵密、水平六缸沙哑，不是同一段声音变个调。
       idle / red  怠速与红线转速       gears  挡位数（换挡时转速会掉下来）
       body / bite 排气共鸣的低、中两个峰 [频率, 分贝]
       open        低通开度 [收油, 红线全油门]     drive  失真量     rasp  随点火一股股喷出的气流声
       turbo       涡轮哨音 [最高频率, 音量]       motor  电机声 [满速频率, 音量]     whine  直齿变速箱啸叫
       pop         收油放炮 [最多几响, 音色频率]   vol    响度校准（离线量过，各车听感响度接近）
     ========================================================= */
  const FIRING = {
    v8cross: { at: [0, 90, 180, 270, 360, 450, 540, 630], bank: [0, 1, 1, 0, 1, 0, 0, 1] },
    v8flat: { at: [0, 90, 180, 270, 360, 450, 540, 630], bank: [0, 1, 0, 1, 0, 1, 0, 1] },
    v12: { at: [0, 60, 120, 180, 240, 300, 360, 420, 480, 540, 600, 660], bank: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1] },
    v6: { at: [0, 120, 240, 360, 480, 600], bank: [0, 1, 0, 1, 0, 1] },
    v6odd: { at: [0, 90, 240, 330, 480, 570], bank: [0, 1, 0, 1, 0, 1] },
    flat6: { at: [0, 120, 240, 360, 480, 600], bank: [0, 1, 0, 1, 0, 1] },
    // V10：等间隔 72° 点火，两排交替
    v10: { at: [0, 72, 144, 216, 288, 360, 432, 504, 576, 648], bank: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1] }
  };
  const ENGINES = {
    sports: { fire: 'v6', split: 0.30, idle: 850, red: 7400, gears: 6, body: [210, 5], bite: [760, 4], open: [740, 3650], drive: 1.7, rasp: 0.20, pop: [2, 1500], vol: 1 },
    // G 63：4.0 双涡轮十字曲轴 V8，低沉咕噜、转速不高
    g: { fire: 'v8cross', split: 0.62, idle: 620, red: 6400, gears: 7, body: [100, 11], bite: [380, 6], open: [460, 2350], drive: 2.4, rasp: 0.24, turbo: [2300, 0.010], pop: [3, 700], vol: 0.75 },
    f: { fire: 'v8flat', split: 0.36, idle: 900, red: 8000, gears: 7, body: [300, 5], bite: [960, 5], open: [840, 4050], drive: 1.9, rasp: 0.22, turbo: [4200, 0.010], pop: [2, 1700], vol: 0.72 },
    // 488 Pista：3.9 双涡轮平面曲轴 V8，紧、脆
    f488: { fire: 'v8flat', split: 0.55, idle: 950, red: 8000, gears: 7, body: [380, 7], bite: [1350, 10], open: [910, 4450], drive: 2.1, rasp: 0.32, turbo: [4600, 0.014], pop: [3, 2000], vol: 0.65 },
    // P1：3.8 双涡轮 V8 + 电机，涡轮吸气声盖过排气
    p1: { fire: 'v8flat', split: 0.24, idle: 880, red: 8250, gears: 7, body: [260, 8], bite: [640, 5], open: [670, 3400], drive: 1.8, rasp: 0.18, turbo: [5400, 0.034], motor: [1500, 0.012], pop: [2, 1300], vol: 0.72 },
    // P1 GTR：同一台机器换赛用直通排气，糙、炸、直齿箱啸叫
    p1gtr: { fire: 'v8flat', split: 0.56, idle: 1250, red: 8500, gears: 7, body: [270, 6], bite: [2000, 12], open: [1200, 5800], drive: 2.9, rasp: 0.7, turbo: [5200, 0.022], whine: [1900, 0.04], pop: [5, 2300], vol: 0.63 },
    // 911 GT3 RS：4.0 自吸水平六缸，9000 转，沙哑金属嘶吼
    p911: { fire: 'flat6', split: 0.7, idle: 1000, red: 9000, gears: 7, body: [590, 8], bite: [1850, 13], open: [1100, 6000], drive: 2.0, rasp: 0.40, pop: [3, 1900], vol: 0.73 },
    // F80：3.0 双涡轮 120° V6 + 三电机
    f80: { fire: 'v6', split: 0.20, idle: 1000, red: 9000, gears: 8, body: [400, 7], bite: [1250, 8], open: [840, 4450], drive: 2.0, rasp: 0.22, turbo: [6200, 0.026], motor: [2200, 0.04], pop: [2, 2200], vol: 0.52 },
    // SF90 XX：4.0 双涡轮平面曲轴 V8 + 三电机，比 488 厚
    sf90: { fire: 'v8flat', split: 0.14, idle: 900, red: 8000, gears: 8, body: [165, 11], bite: [600, 7], open: [700, 3300], drive: 2.3, rasp: 0.16, turbo: [4800, 0.012], motor: [1800, 0.055], pop: [3, 1600], vol: 0.5 },
    // M8 GTE：赛用双涡轮 V8，低吼 + 直齿箱啸叫
    m8gte: { fire: 'v8cross', split: 0.48, idle: 1300, red: 7200, gears: 6, body: [145, 9], bite: [720, 10], open: [740, 3500], drive: 3.0, rasp: 0.40, turbo: [3400, 0.012], whine: [1450, 0.036], pop: [5, 1100], vol: 0.54 },
    // RB22：红牛 F1 1.6T 混动 V6，高转哨音 + 涡轮泄压 + 电机高频
    rb22: { fire: 'v6odd', split: 0.20, idle: 3900, red: 12800, gears: 8, body: [470, 5], bite: [1700, 10], open: [1180, 5700], drive: 2.5, rasp: 0.36, turbo: [6900, 0.026], motor: [3000, 0.024], whine: [2400, 0.013], pop: [4, 2500], shift: 0.05, vol: 0.58 },
    // 柯尼塞格：中置双涡轮 V8，浑厚点火间隔 + 高转涡轮哨音与泄压
    koenigsegg: { fire: 'v8cross', split: 0.44, idle: 1500, red: 8200, gears: 7, body: [150, 9], bite: [760, 10], open: [780, 3600], drive: 3.1, rasp: 0.48, turbo: [3100, 0.022], whine: [1500, 0.030], pop: [6, 1050], vol: 0.56 },
    // 野马 GT500：5.2 机械增压 V8，低频厚、增压器啸叫明显、放炮粗
    mustang: { fire: 'v8cross', split: 0.36, idle: 800, red: 7500, gears: 7, body: [120, 10], bite: [640, 9], open: [720, 3300], drive: 3.2, rasp: 0.44, whine: [2400, 0.042], pop: [7, 1000], vol: 0.62 },
    // 牛魔王 Supra：3.0T 直六，点火间隔均匀、涡轮哨音明显，高转顺滑
    supra: { fire: 'v6', split: 0.30, idle: 850, red: 7200, gears: 8, body: [230, 7], bite: [700, 8], open: [760, 3500], drive: 2.4, rasp: 0.24, turbo: [3000, 0.020], pop: [3, 1600], vol: 0.58 },
    // 奥迪 R8：5.2 自吸 V10，72° 等间隔点火，中高转绵密带金属感
    r8: { fire: 'v10', split: 0.34, idle: 950, red: 8500, gears: 7, body: [300, 8], bite: [1300, 10], open: [860, 4550], drive: 2.2, rasp: 0.30, pop: [3, 1850], vol: 0.62 },
    tesla: { ev: true, tones: [[1, 0.50], [2.02, 0.20], [2.98, 0.07]], low: 95, high: 980, hum: 0.34, inv: 0.010, vol: 0.96 },
    cybertruck: { ev: true, tones: [[1, 0.55], [1.51, 0.22], [3.02, 0.08]], low: 70, high: 490, hum: 0.40, inv: 0.006, vol: 1.02 },
    t: { ev: true, tones: [[1, 0.55], [1.51, 0.22], [3.02, 0.08]], low: 80, high: 640, hum: 0.38, inv: 0.007, vol: 1.02 },
    // Aventador：6.5 自吸 V12，厚、宽，单离合换挡顿一下、放炮凶
    l: { fire: 'v12', split: 0.52, idle: 820, red: 8400, gears: 7, body: [125, 12], bite: [520, 8], open: [770, 3850], drive: 2.9, rasp: 0.30, shift: 0.15, pop: [6, 1200], vol: 0.56 },
    // F12：6.3 自吸 V12，前置长歧管，顺滑的高音
    f12: { fire: 'v12', split: 0.05, idle: 900, red: 8700, gears: 7, body: [440, 9], bite: [1550, 9], open: [820, 4200], drive: 1.1, rasp: 0.05, pop: [2, 1800], vol: 0.58 },
    // Revuelto SV：9500 转 V12 + 三电机
    lsv: { fire: 'v12', split: 0.36, idle: 900, red: 9500, gears: 8, body: [230, 9], bite: [900, 10], open: [860, 4600], drive: 3, rasp: 0.32, motor: [2000, 0.04], pop: [4, 1700], vol: 0.26 },
    // ALFA EVO：双涡轮 90° V6，点火间隔不均，粗粝
    evo: { fire: 'v6odd', split: 0.44, idle: 950, red: 8200, gears: 8, body: [190, 6], bite: [780, 10], open: [790, 4050], drive: 2.6, rasp: 0.32, turbo: [4300, 0.016], pop: [4, 1500], vol: 0.6 },
    // 幻刃：赛道自吸 V12，直通排气 + 直齿箱
    hr: { fire: 'v12', split: 0.62, idle: 1100, red: 9200, gears: 6, body: [340, 4], bite: [2050, 13], open: [1030, 5400], drive: 3.0, rasp: 0.62, whine: [1700, 0.034], pop: [5, 2400], vol: 0.47 },
    // SF-26：1.6 涡轮混动 V6，转速最高，哨音和电机声都明显
    f1: { fire: 'v6odd', split: 0.18, idle: 3800, red: 12500, gears: 8, body: [480, 5], bite: [1750, 10], open: [1200, 5650], drive: 2.4, rasp: 0.34, turbo: [6800, 0.024], motor: [2900, 0.022], whine: [2300, 0.012], pop: [4, 2600], shift: 0.05, vol: 0.58 }
  };

  const EngineVoice = {
    waves: new Map(),
    of(model) { return ENGINES[model] || ENGINES.sports; },

    // 点火角度 → 周期波形。第 n 次谐波 = 所有缸在 n 倍角上的矢量和，再乘单个排气脉冲的频谱
    wave(ctx, id, e) {
      const key = ctx.sampleRate + id;
      if (this.waves.has(key) && this.waves.get(key).ctx === ctx) return this.waves.get(key).w;
      const N = 96, re = new Float32Array(N), im = new Float32Array(N), f = FIRING[e.fire], cyl = f.at.length;
      for (let n = 1; n < N; n++) {
        const shape = 1 / (1 + Math.pow(n / (cyl * 1.35), 1.35));
        for (let k = 0; k < cyl; k++) {
          const b = f.bank[k];
          // 两排的管长不同：另一排轻一点、晚到一点；同排各缸也不会一模一样
          const amp = (b ? 1 - e.split : 1) * (1 + 0.07 * Math.sin(k * 2.4 + 0.7));
          const a = n * (f.at[k] + (b ? e.split * 26 : 0)) * Math.PI / 180 / 2;
          re[n] += amp * shape * Math.cos(a);
          im[n] += amp * shape * Math.sin(a);
        }
      }
      const w = ctx.createPeriodicWave(re, im);
      this.waves.set(key, { ctx, w });
      return w;
    },

    build(ctx, noise, dest) {
      const V = { ctx, id: '' };
      const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
      const filt = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
      const osc = (type, to) => { const o = ctx.createOscillator(); o.type = type; o.connect(to); o.start(); return o; };
      const src = noise(ctx);
      V.out = gain(0, dest);
      V.hp = filt('highpass', 38, 0.7, V.out);
      V.lp = filt('lowpass', 900, 0.9, V.hp);
      V.soft = filt('peaking', 2700, 0.9, V.lp); V.soft.gain.value = -4;      // 人耳最敏感的一段压一压，久听不刺
      V.bite = filt('peaking', 900, 1.6, V.soft);
      V.body = filt('peaking', 200, 1.3, V.bite);
      V.shaper = ctx.createWaveShaper();
      const curve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) { const x = i / 1023 * 2 - 1; curve[i] = Math.tanh(x * 2.2 + 0.18) - Math.tanh(0.18); }   // 略不对称，带出偶次泛音
      V.shaper.curve = curve; V.shaper.oversample = '2x'; V.shaper.connect(V.body);
      V.pre = gain(0.5, V.shaper);
      V.a = osc('sine', gain(0.72, V.pre));
      V.b = osc('sine', gain(0.40, V.pre));
      V.b.detune.value = 7;                                                    // 两排气管错开一点点，声音才厚
      // 排气气流：噪声的音量被点火波形推着走，一缸一口气
      V.raspAm = gain(0, V.body);
      V.raspBp = filt('bandpass', 1200, 0.6, V.raspAm); src.connect(V.raspBp);
      V.raspK = gain(0, V.raspAm.gain); V.a.connect(V.raspK);
      // 涡轮、电机、变速箱：不进失真，直接出
      V.turboG = gain(0, dest); V.turbo = osc('sine', V.turboG);
      V.hissG = gain(0, dest); V.hiss = filt('bandpass', 3000, 3, V.hissG); src.connect(V.hiss);
      V.motorG = gain(0, dest); V.motor = osc('triangle', V.motorG); V.motor2 = osc('sine', gain(0.4, V.motorG));
      V.whineG = gain(0, dest); V.whine = osc('triangle', V.whineG);
      // 纯电：几条电机阶次 + 低频机身嗡鸣 + 一丝逆变器高音
      V.evG = gain(0, dest); V.evLp = filt('lowpass', 1800, 0.7, V.evG);
      V.ev = [0, 1, 2].map((i) => { const g = gain(0, V.evLp); return { g, o: osc(i ? 'sine' : 'triangle', g) }; });
      V.humG = gain(0, V.evG); V.hum = osc('sine', V.humG);
      V.invG = gain(0, V.evG); V.inv = osc('sine', V.invG);
      return V;
    },

    use(V, id) {
      if (V.id === id) return;
      const e = this.of(id);
      V.id = id; V.e = e;
      V.gear = 0; V.rev = 0.12; V.cut = 0; V.spool = 0; V.thr = 0; V.drift = 0;
      if (e.ev) return;
      const w = this.wave(V.ctx, ENGINES[id] ? id : 'sports', e);
      V.a.setPeriodicWave(w); V.b.setPeriodicWave(w);
      V.body.frequency.value = e.body[0]; V.body.gain.value = e.body[1];
      V.bite.gain.value = e.bite[1];
      V.raspBp.frequency.value = e.bite[0] * 1.25;
    },

    // s: { v 车速, top 极速, thr 油门 0/1, free 空挡轰油门, on 是否出声, boost, fire, slide }
    drive(V, s, t, dt) {
      const e = V.e, set = (p, v, tau) => p.setTargetAtTime(v, t, tau), x = clamp(s.v / s.top, 0, 1.4);
      const push = (s.boost ? 0.16 : 0) + (s.fire ? 0.14 : 0), ev = {};
      if (e.ev) {
        set(V.out.gain, 0, 0.05); for (const g of [V.turboG, V.hissG, V.motorG, V.whineG]) set(g.gain, 0, 0.05);
        V.rev += ((s.free ? 0.05 : x) - V.rev) * Math.min(1, dt * 14);
        const load = V.thr += (s.thr - V.thr) * Math.min(1, dt * 9);
        const f = e.low + Math.pow(V.rev, 0.86) * (e.high - e.low) + (s.boost ? 40 : 0) + (s.fire ? 70 : 0);
        V.ev.forEach((q, i) => { set(q.o.frequency, f * e.tones[i][0], 0.03); set(q.g.gain, e.tones[i][1] * (0.45 + 0.55 * load), 0.06); });
        set(V.evLp.frequency, 900 + V.rev * 2600, 0.08);
        set(V.hum.frequency, 46 + V.rev * 62, 0.06); set(V.humG.gain, e.hum * (0.4 + 0.6 * load), 0.08);
        set(V.inv.frequency, 3600 + V.rev * 1500, 0.08); set(V.invG.gain, e.inv * load, 0.08);
        set(V.evG.gain, s.on ? 0.115 * e.vol * (0.30 + 0.60 * Math.min(1, V.rev) + 0.30 * load * (1 - V.rev) + push) : 0, 0.06);
        return ev;
      }
      set(V.evG.gain, 0, 0.05);
      // ---- 挡位：每挡的极速按等比排，转速 = 车速 / 本挡极速 ----
      const span = (g) => s.top * 1.02 * Math.pow(0.27, 1 - g / (e.gears - 1));
      if (V.cut > 0) V.cut -= dt;
      else if (V.gear < e.gears - 1 && s.v > span(V.gear) * 0.975) { V.gear++; V.cut = e.shift || 0.09; ev.up = true; }
      else if (V.gear > 0 && s.v < span(V.gear - 1) * 0.80) { V.gear--; V.blip = 0.10; ev.down = true; }
      if (V.blip > 0) V.blip -= dt;
      const idle = e.idle / e.red, over = s.v / span(V.gear);
      let want = over > 1 ? 1 + Math.min(0.05, (over - 1) * 0.2) : over;
      if (V.gear === 0 && s.thr) want = Math.max(want, 0.46);                  // 起步离合半联动 / 轮胎空转
      if (s.free) want = s.thr ? 0.78 : idle;
      if (V.blip > 0) want += 0.08;                                            // 降挡补油
      want = clamp(want + (s.slide || 0) * 0.05 * s.thr, idle, 1.06);          // 漂移时后轮空转，转速浮起来一点
      V.rev += (want - V.rev) * Math.min(1, dt * (want > V.rev ? (s.free ? 7 : 15) : (s.free ? 4 : 19)));
      const r = V.rev, thr = V.thr += (s.thr - V.thr) * Math.min(1, dt * 12);
      const cutK = V.cut > 0 ? 0.42 : 1, load = thr * cutK;
      // 真机转速不会是一条直线：一点随机游走，怠速时更明显
      V.drift = V.drift * 0.86 + (Math.random() - 0.5) * (r < 0.25 ? 22 : 9);
      const fc = r * e.red / 120;
      set(V.a.frequency, fc, 0.016); set(V.b.frequency, fc, 0.016);
      set(V.a.detune, V.drift, 0.03); set(V.b.detune, 7 + V.drift * 0.6, 0.03);
      const lift = clamp(r * 0.75 + load * 0.35, 0, 1);
      set(V.lp.frequency, e.open[0] + (e.open[1] - e.open[0]) * lift * lift + (s.boost ? 380 : 0), 0.05);
      set(V.bite.frequency, e.bite[0] * (0.82 + 0.30 * r), 0.08);
      set(V.pre.gain, e.drive * (0.20 + 0.16 * r + 0.18 * load), 0.05);
      set(V.raspK.gain, e.rasp * (0.25 + 0.75 * r) * (0.35 + 0.65 * load), 0.05);
      const lvl = (0.62 + 0.20 * r + 0.26 * load * (0.5 + 0.5 * r) + push) * cutK;
      set(V.out.gain, s.on ? 0.15 * e.vol * lvl : 0, V.cut > 0 ? 0.012 : 0.045);
      // ---- 涡轮：有惯性，踩住才慢慢吹起来；猛收油时泄压 ----
      const sp = V.spool += ((thr * clamp((r - 0.22) * 1.7, 0, 1)) - V.spool) * Math.min(1, dt * (thr > 0.5 ? 2.6 : 5));
      if (e.turbo) {
        const f = e.turbo[0] * (0.34 + 0.66 * sp), k = s.on ? e.turbo[1] * e.vol * sp : 0;
        set(V.turbo.frequency, f, 0.05); set(V.turboG.gain, k * 0.30, 0.05);
        set(V.hiss.frequency, f * 0.8, 0.05); set(V.hissG.gain, k * 2.2, 0.05);
      } else { set(V.turboG.gain, 0, 0.05); set(V.hissG.gain, 0, 0.05); }
      const mv = Math.min(1.1, x);
      if (e.motor) { set(V.motor.frequency, 120 + e.motor[0] * mv, 0.04); set(V.motor2.frequency, 243 + e.motor[0] * 2.01 * mv, 0.04); }
      set(V.motorG.gain, e.motor && s.on ? e.motor[1] * e.vol * (0.25 + 0.75 * load) * Math.min(1, mv * 2.2) : 0, 0.06);
      if (e.whine) set(V.whine.frequency, 90 + e.whine[0] * Math.min(1.06, over) * (0.55 + 0.45 * V.gear / (e.gears - 1)), 0.02);
      set(V.whineG.gain, e.whine && s.on ? e.whine[1] * e.vol * Math.min(1, x * 2) * (0.5 + 0.5 * load) : 0, 0.05);
      return ev;
    }
  };
