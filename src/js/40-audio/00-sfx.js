
  /* =========================================================
     12. 音频
     ========================================================= */
  // 音量设置：音乐 / 音效 各自独立，存本地，跨场次沿用
  const AUDIO_KEY = 'neondrift.audio.v2';
  const AudioCfg = {
    music: 1, sfx: 1,
    load() {
      try {
        const raw = localStorage.getItem(AUDIO_KEY);
        if (!raw) return;
        const o = JSON.parse(raw);
        if (typeof o.music === 'number') this.music = clamp(o.music, 0, 1);
        if (typeof o.sfx === 'number') this.sfx = clamp(o.sfx, 0, 1);
      } catch (e) { /* 忽略损坏的本地配置 */ }
    },
    save() {
      try { localStorage.setItem(AUDIO_KEY, JSON.stringify({ music: this.music, sfx: this.sfx })); } catch (e) {}
    }
  };
  // 漂移喷射触发方式：自动（漂移结束 0.1 秒自动喷）/ 手动（按前进键才喷），存本地
  const BURST_KEY = 'neondrift.burst.v1';
  const BurstCfg = {
    auto: true,
    load() {
      try {
        const raw = localStorage.getItem(BURST_KEY);
        if (!raw) return;
        const o = JSON.parse(raw);
        if (typeof o.auto === 'boolean') this.auto = o.auto;
      } catch (e) { /* 忽略损坏的本地配置 */ }
    },
    save() {
      try { localStorage.setItem(BURST_KEY, JSON.stringify({ auto: this.auto })); } catch (e) {}
    }
  };

  // 圈数：3 圈 / 5 圈，存本地
  const LAPS_KEY = 'neondrift.laps.v1';
  const LapsCfg = {
    n: 3,
    load() {
      try {
        const raw = localStorage.getItem(LAPS_KEY);
        if (!raw) return;
        const o = JSON.parse(raw);
        if (o && (o.n === 3 || o.n === 5)) this.n = o.n;
      } catch (e) { /* 忽略损坏的本地配置 */ }
    },
    save() {
      try { localStorage.setItem(LAPS_KEY, JSON.stringify({ n: this.n })); } catch (e) {}
    }
  };

  const Sfx = {
    ready: false, muted: false, volume: 1,
    init() {
      if (this.ready) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.volume = AudioCfg.sfx;
      this.master.gain.value = this.muted ? 0 : 0.55 * this.volume;
      // 总线压限：引擎、胎噪、氮气同时炸开时不至于糊成一片，也避免削顶失真
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 15;
      comp.ratio.value = 3.6; comp.attack.value = 0.005; comp.release.value = 0.22;
      this.comp = comp;
      this.master.connect(comp); comp.connect(ctx.destination);

      // 引擎
      this.engGain = ctx.createGain();
      this.engGain.gain.value = 0;
      this.engGain.connect(this.master);
      this.filter = ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 700;
      this.filter.Q.value = 6;
      this.filter.connect(this.engGain);

      // 滤波之后先过一级软削波（做出排气的颗粒感），再走点火脉冲，再落音量
      this.engShape = ctx.createWaveShaper();
      const engCurve = new Float32Array(512);
      for (let i = 0; i < 512; i++) {
        const x = (i / 511) * 2 - 1;
        engCurve[i] = Math.tanh(x * 1.8) * 0.95;
      }
      this.engShape.curve = engCurve; this.engShape.oversample = '2x';
      // 点火脉冲：用音频速率的方波去上下搓音量，缸一个接一个爆的那股"咕噜"就从这来
      this.engPulse = ctx.createGain(); this.engPulse.gain.value = 0.60;
      this.engPulse.connect(this.engGain);
      this.filter.disconnect();
      this.filter.connect(this.engShape);
      this.engShape.connect(this.engPulse);

      this.osc1 = ctx.createOscillator(); this.osc1.type = 'sawtooth'; this.osc1.frequency.value = 70;
      this.osc2 = ctx.createOscillator(); this.osc2.type = 'square'; this.osc2.frequency.value = 35;
      const g2 = ctx.createGain(); g2.gain.value = 0.42;
      this.osc2.connect(g2); g2.connect(this.filter);
      // 同级失谐的第二条锯齿：两条锯齿微微叉开，声音才厚，不然是一片电子嗡
      this.osc3 = ctx.createOscillator(); this.osc3.type = 'sawtooth'; this.osc3.frequency.value = 70.6;
      const g3 = ctx.createGain(); g3.gain.value = 0.55;
      this.osc3.connect(g3); g3.connect(this.filter);
      // 次低音：给排气的"胸腔厚度"
      this.sub = ctx.createOscillator(); this.sub.type = 'sine'; this.sub.frequency.value = 35;
      const gs = ctx.createGain(); gs.gain.value = 0.62;
      this.sub.connect(gs); gs.connect(this.filter);
      this.osc1.connect(this.filter);
      this.osc1.start(); this.osc2.start(); this.osc3.start(); this.sub.start();
      this.pOsc = ctx.createOscillator(); this.pOsc.type = 'square'; this.pOsc.frequency.value = 35;
      this.pDepth = ctx.createGain(); this.pDepth.gain.value = 0.34;
      this.pOsc.connect(this.pDepth); this.pDepth.connect(this.engPulse.gain); this.pOsc.start();

      // 噪声（胎噪 / 风噪）
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.noise = ctx.createBufferSource();
      this.noise.buffer = buf; this.noise.loop = true;
      this.nFilter = ctx.createBiquadFilter();
      this.nFilter.type = 'bandpass'; this.nFilter.frequency.value = 2100; this.nFilter.Q.value = 1.1;
      this.nGain = ctx.createGain(); this.nGain.gain.value = 0;
      this.nFilter.connect(this.nGain);
      this.nGain.connect(this.master);
      // ===== 漂移胎噪：三层叠出来，不再是一条干巴巴的沙沙声 =====
      // ① 胎皮撕扯（宽带噪声，糙的那个"嘶"）
      this.skidHP = ctx.createBiquadFilter(); this.skidHP.type = 'highpass';
      this.skidHP.frequency.value = 320; this.skidHP.Q.value = 0.7;
      this.skidBody = ctx.createGain(); this.skidBody.gain.value = 0.5;
      // ② 尖叫共鸣（窄带 + 颤音）：真轮胎那种"叽——"的调子，滑得越狠越亮
      this.skidBP = ctx.createBiquadFilter(); this.skidBP.type = 'bandpass';
      this.skidBP.frequency.value = 1180; this.skidBP.Q.value = 6.5;
      this.squealGain = ctx.createGain(); this.squealGain.gain.value = 0;
      // ③ 低频搓地（车重压在轮胎上的"嗡"）
      this.skidLP = ctx.createBiquadFilter(); this.skidLP.type = 'lowpass';
      this.skidLP.frequency.value = 260; this.skidLP.Q.value = 0.9;
      this.rumbleGain = ctx.createGain(); this.rumbleGain.gain.value = 0.6;
      this.noise.connect(this.skidHP); this.skidHP.connect(this.skidBody); this.skidBody.connect(this.nGain);
      this.noise.connect(this.skidBP); this.skidBP.connect(this.squealGain); this.squealGain.connect(this.nGain);
      this.noise.connect(this.skidLP); this.skidLP.connect(this.rumbleGain); this.rumbleGain.connect(this.nGain);
      // 尖叫的音高层：三角波打底，跟窄带噪声拧在同一个频率，才有"料"而不是漏气声
      this.skidTone = ctx.createOscillator(); this.skidTone.type = 'triangle';
      this.skidTone.frequency.value = 1180;
      this.toneGain = ctx.createGain(); this.toneGain.gain.value = 0;
      this.skidTone.connect(this.toneGain); this.toneGain.connect(this.nGain);
      this.skidTone.start();
      // 颤音：轮胎不是匀速尖叫，6Hz 上下抖一点才有"咬地又打滑"的活感
      this.skidVib = ctx.createOscillator(); this.skidVib.type = 'sine'; this.skidVib.frequency.value = 6.2;
      this.skidVibGain = ctx.createGain(); this.skidVibGain.gain.value = 12;
      this.skidVib.connect(this.skidVibGain);
      this.skidVibGain.connect(this.skidTone.detune);
      this.skidVib.start();
      this.nFilter.gain.value = 1;
      this.noise.start();
      // 进气嘶声：踩油门才有的一层"吸"的气流，加速的推背感一半靠它
      this.inBP = ctx.createBiquadFilter(); this.inBP.type = 'bandpass';
      this.inBP.frequency.value = 520; this.inBP.Q.value = 0.65;
      this.inGain = ctx.createGain(); this.inGain.gain.value = 0;
      this.noise.connect(this.inBP); this.inBP.connect(this.inGain);
      this.inGain.connect(this.master);

      // ===== 性能车（限定 / 典藏）专属声浪链路 =====
      // 六个谐波振荡器：基频、同级失谐、八度、五度、低八度方波、五倍泛音
      const P = this.pro = {};
      P.body = ctx.createGain(); P.body.gain.value = 0.9;
      P.shaper = ctx.createWaveShaper();
      const curve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) {
        const x = (i / 1023) * 2 - 1;
        curve[i] = Math.tanh(x * 2.05) * 0.94;   // 2.7 太硬，泛音发炸；2.05 更接近大排量的圆润咆哮
      }
      P.shaper.curve = curve; P.shaper.oversample = '2x';
      P.pre = ctx.createGain(); P.pre.gain.value = 0.5;
      // 胸腔厚度：120Hz 低架抬一点，大排量的"轰"从这里来
      P.lowShelf = ctx.createBiquadFilter(); P.lowShelf.type = 'lowshelf';
      P.lowShelf.frequency.value = 130; P.lowShelf.gain.value = 4.5;
      // 中频推头下移到 760Hz：以前的 1.5kHz 推得多，人耳对这个频段最敏感，就是"尖"的主因
      P.peaking = ctx.createBiquadFilter(); P.peaking.type = 'peaking';
      P.peaking.frequency.value = 760; P.peaking.Q.value = 1.1; P.peaking.gain.value = 3.6;
      // 2.6kHz 再压一把，把锯齿泛音的毛刺削掉
      P.deharsh = ctx.createBiquadFilter(); P.deharsh.type = 'peaking';
      P.deharsh.frequency.value = 2600; P.deharsh.Q.value = 0.9; P.deharsh.gain.value = -4.5;
      P.lp = ctx.createBiquadFilter(); P.lp.type = 'lowpass'; P.lp.Q.value = 1.4; P.lp.frequency.value = 900;
      P.hp = ctx.createBiquadFilter(); P.hp.type = 'highpass'; P.hp.frequency.value = 34;
      P.out = ctx.createGain(); P.out.gain.value = 0; P.out.connect(this.master);
      P.body.connect(P.pre); P.pre.connect(P.shaper); P.shaper.connect(P.lowShelf);
      P.lowShelf.connect(P.peaking); P.peaking.connect(P.deharsh);
      P.deharsh.connect(P.lp); P.lp.connect(P.hp); P.hp.connect(P.out);
      P.oscs = [];
      // V12 的性格是「十二个缸、点密、但声音厚而不尖」：
      // 低频占主导（半频方波 + 基频双路失谐），中频给到 2/3 次谐波，
      // 高的机械质感只留一点点正弦，够味但不刺耳
      const ORDERS = [
        { mul: 0.50, type: 'square', gain: 0.34, det: 0, pan: 0 },
        { mul: 1.00, type: 'sawtooth', gain: 0.36, det: 0, pan: 0 },
        { mul: 1.00, type: 'sawtooth', gain: 0.26, det: 8, pan: -0.22 },
        { mul: 2.00, type: 'sawtooth', gain: 0.17, det: -6, pan: 0.22 },
        { mul: 3.00, type: 'sawtooth', gain: 0.10, det: 4, pan: 0 },
        { mul: 6.02, type: 'sine', gain: 0.024, det: -6, pan: 0 }
      ];
      for (const o of ORDERS) {
        const osc = ctx.createOscillator();
        osc.type = o.type; osc.frequency.value = 62 * o.mul; osc.detune.value = o.det;
        const g = ctx.createGain(); g.gain.value = o.gain;
        if (ctx.createStereoPanner) {
          const pn = ctx.createStereoPanner(); pn.pan.value = o.pan;
          osc.connect(g); g.connect(pn); pn.connect(P.body);
        } else { osc.connect(g); g.connect(P.body); }
        osc.start();
        P.oscs.push({ osc, gain: g, mul: o.mul, base: o.gain });
      }
      // 高转嘶吼层：带通的高频锯齿，只有拉高转才推上来
      P.screamBP = ctx.createBiquadFilter(); P.screamBP.type = 'bandpass';
      P.screamBP.frequency.value = 1550; P.screamBP.Q.value = 0.75;   // 原来是 3.2k 的口哨感，压到 1.5k 变成撕扯感
      P.screamGain = ctx.createGain(); P.screamGain.gain.value = 0;
      P.screamBP.connect(P.screamGain); P.screamGain.connect(P.body);
      P.screamOsc = ctx.createOscillator(); P.screamOsc.type = 'sawtooth';
      P.screamOsc.frequency.value = 300;
      P.screamOsc.connect(P.screamBP); P.screamOsc.start();
      // 转速抖动：给所有谐波加一点抖动，听上去"活着"
      P.wob = ctx.createOscillator(); P.wob.type = 'sine'; P.wob.frequency.value = 15;
      P.wobGain = ctx.createGain(); P.wobGain.gain.value = 4;
      P.wob.connect(P.wobGain);
      for (const o of P.oscs) P.wobGain.connect(o.osc.detune);
      P.wob.start();

      // ===== 电车（特斯拉 Roadster / Cybertruck）专属电机声浪链路 =====
      // 没有点火脉冲、没有排气放炮：减速器带着电机基频连续升降，高次正弦是逆变器啸叫，
      // 低频正弦只给一点扭矩厚度。低次和高次分两条母线，避免低通把逆变器声一起闷掉。
      const E = this.ev = {};
      E.lowBus = ctx.createGain(); E.lowBus.gain.value = 0.9;
      E.lp = ctx.createBiquadFilter(); E.lp.type = 'lowpass'; E.lp.Q.value = 0.7; E.lp.frequency.value = 1500;
      E.lowBus.connect(E.lp); E.lp.connect(E.out = ctx.createGain());
      E.hiBus = ctx.createGain(); E.hiBus.gain.value = 0.5;
      E.hp = ctx.createBiquadFilter(); E.hp.type = 'highpass'; E.hp.frequency.value = 620;
      E.hiBus.connect(E.hp); E.hp.connect(E.out);
      E.out.gain.value = 0; E.out.connect(this.master);
      E.oscs = [];
      const E_ORDERS = [
        { mul: 0.50, type: 'sine',     gain: 0.22, bus: 'low', det: 0 },
        { mul: 1.00, type: 'triangle', gain: 0.30, bus: 'low', det: 0 },
        { mul: 1.00, type: 'sine',     gain: 0.15, bus: 'low', det: 7 },
        { mul: 3.02, type: 'sine',     gain: 0.070, bus: 'hi', det: 0 },
        { mul: 5.96, type: 'sine',     gain: 0.038, bus: 'hi', det: -5 },
        { mul: 9.04, type: 'sine',     gain: 0.013, bus: 'hi', det: 4 }
      ];
      for (const o of E_ORDERS) {
        const osc = ctx.createOscillator();
        osc.type = o.type; osc.frequency.value = 96 * o.mul; osc.detune.value = o.det;
        const g = ctx.createGain(); g.gain.value = o.gain;
        osc.connect(g); g.connect(o.bus === 'hi' ? E.hiBus : E.lowBus);
        osc.start();
        E.oscs.push({ osc, gain: g, mul: o.mul, base: o.gain });
      }
      // 负载抖动：油门越深、转速越高，频率轻微颤动越明显，避免纯正弦的"电子蜂鸣器"感
      E.wob = ctx.createOscillator(); E.wob.type = 'sine'; E.wob.frequency.value = 11;
      E.wobGain = ctx.createGain(); E.wobGain.gain.value = 1.2;
      E.wob.connect(E.wobGain);
      for (const o of E.oscs) E.wobGain.connect(o.osc.detune);
      E.wob.start();

      this.ready = true;
    },
    update() {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      const spd = Math.abs(carState.vLong);
      const rpm = clamp(spd / 62, 0, 1);
      const boosting = race.state === 'race' && input.boost && carState.boost > 0 && !carState.boostLock;
      const firing = carState.burstT > 0;
      const racing = race.state === 'race';
      const thr = racing && !!input.up;
      // 油门瞬态：踩下去那一下转速先蹿一截，松油门再落回来 —— 有这一下才有"轰"的反馈
      const flareTgt = thr ? Math.min(1, rpm + (rpm < 0.3 ? 0.18 : 0.07)) : rpm;
      if (this._flare == null) this._flare = rpm;
      this._flare += (flareTgt - this._flare) * (thr ? 0.17 : 0.075);
      const rev = this._flare;
      this._rev = rev;
      const proCar = carState.model === 'l' || carState.model === 'f12' || carState.model === 'evo' || carState.model === 'hr' || carState.model === 'f' || carState.model === 'm8gte';
      const evCar = carState.model === 'tesla' || carState.model === 'cybertruck';
      if (proCar) {
        this.engGain.gain.setTargetAtTime(0, t, 0.06);
        if (this.ev) this.ev.out.gain.setTargetAtTime(0, t, 0.08);
        this.updatePro(rpm, boosting, firing);
      } else if (evCar) {
        this.engGain.gain.setTargetAtTime(0, t, 0.06);
        if (this.pro) this.pro.out.gain.setTargetAtTime(0, t, 0.08);
        this.updateEV(rpm, boosting, firing, thr);
      } else {
        if (this.pro) this.pro.out.gain.setTargetAtTime(0, t, 0.08);
        if (this.ev) this.ev.out.gain.setTargetAtTime(0, t, 0.08);
        const base = 50;
        const span = 152;
        const f1 = base + rev * span + (boosting ? 24 : 0) + (firing ? 38 : 0);
        this.osc1.frequency.setTargetAtTime(f1, t, 0.05);
        this.osc3.frequency.setTargetAtTime(f1 * 1.0075, t, 0.05);
        this.osc2.frequency.setTargetAtTime(f1 * 0.5, t, 0.05);
        this.sub.frequency.setTargetAtTime(f1 * 0.5, t, 0.06);
        this.pOsc.frequency.setTargetAtTime(f1 * 0.5, t, 0.05);
        this.pDepth.gain.setTargetAtTime(0.26 + rev * 0.16, t, 0.1);
        this.filter.frequency.setTargetAtTime(360 + rev * 2100 + (boosting ? 420 : 0), t, 0.08);
        this.filter.Q.setTargetAtTime(3.2 + rev * 1.6, t, 0.12);
        const vol = this.muted ? 0 : 0.052 + rev * 0.088 + (boosting ? 0.05 : 0) + (firing ? 0.042 : 0);
        this.engGain.gain.setTargetAtTime(vol, t, 0.09);
      }
      // 进气/气流层：油车是吸气声，电车做成随车速拉起的高频气流
      if (this.inGain) {
        const ig = this.muted ? 0
          : evCar ? (thr ? 0.009 + 0.020 * rev : 0.0012)
          : (thr ? 0.012 + 0.026 * rev : 0.0015);
        this.inGain.gain.setTargetAtTime(ig, t, 0.1);
        this.inBP.frequency.setTargetAtTime(
          evCar ? 620 + rev * 1750 + (boosting ? 320 : 0)
                : 380 + rev * 900 + (boosting ? 260 : 0), t, 0.12);
      }
      this.updateSkid(t);
    },
    // 漂移胎噪：按滑移量分三档性格 —— 轻微滑是低频搓地，真侧滑才推上尖叫
    updateSkid(t) {
      if (!this.skidBP) return;
      const racing = race.state === 'race';
      const slip = carState.slip || 0;
      const sp = Math.abs(carState.vLong);
      // 0.12 以下基本没声，0.46 以上拉满：临界区做得宽一点，声音才是"渐入"不是"开关"
      const amt = (racing && (carState.drifting || input.hand)) ? clamp((slip - 0.12) / 0.34, 0, 1) : 0;
      const spdK = clamp(sp / 48, 0, 1);
      const lvl = this.muted ? 0 : (0.045 + 0.055 * spdK) * Math.pow(amt, 0.85);
      this.nGain.gain.setTargetAtTime(lvl, t, 0.07);
      if (lvl > 0.0005 || amt > 0.001) {
        // 速度越快尖叫越亮：低速漂移是闷着搓，高速才尖得起来
        const f = 1040 + spdK * 760 + amt * 150;
        this.skidBP.frequency.setTargetAtTime(f, t, 0.1);
        this.skidTone.frequency.setTargetAtTime(f * 0.996, t, 0.1);
        this.skidVibGain.gain.setTargetAtTime(10 + amt * 26, t, 0.15);
        this.skidVib.frequency.setTargetAtTime(5.6 + amt * 2.4, t, 0.2);
        this.skidBody.gain.setTargetAtTime(0.42 + amt * 0.16, t, 0.12);
        this.rumbleGain.gain.setTargetAtTime(0.34 + amt * 0.46, t, 0.12);
        this.squealGain.gain.setTargetAtTime(amt * amt * 1.15, t, 0.09);
        this.toneGain.gain.setTargetAtTime(amt * amt * 0.40, t, 0.1);
      }
      // 起漂瞬间补一声短促尖叫，让"甩出去"那一下有反馈
      if (this._skidPrevAmt < 0.22 && amt > 0.5) this.skidChirp(amt, spdK);
      this._skidPrevAmt = amt;
    },
    // 起漂尖叫：一声 0.18s 的窄带噪声，频率从高往下滑，像轮胎第一次撕地
    skidChirp(amt, spdK) {
      if (!this.ready || this.muted || !this.noise) return;
      const ctx = this.ctx, t0 = ctx.currentTime + 0.005;
      const src = ctx.createBufferSource();
      src.buffer = this.noise.buffer; src.loop = true;
      src.playbackRate.value = 0.95 + Math.random() * 0.1;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 5.2;
      bp.frequency.setValueAtTime(1500 + spdK * 500, t0);
      bp.frequency.exponentialRampToValueAtTime(880 + spdK * 260, t0 + 0.18);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.042 * (0.5 + amt), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      src.connect(bp); bp.connect(g); g.connect(this.master);
      src.start(t0); src.stop(t0 + 0.24);
    },
    // 性能车声浪：转速决定基频与谐波配比，油门/氮气决定"开度"，松油门回火放炮
    updatePro(rpm, boosting, firing) {
      const P = this.pro;
      if (!P) return;
      const t = this.ctx.currentTime;
      const racing = race.state === 'race';
      const thr = racing && input.up ? 1 : 0;
      const isEvo = carState.model === 'evo' || carState.model === 'hr';
      // M8 GTE 是 4.0L 双涡轮 V8：缸数少、点疏，音高整体比 V12 低一档，靠低频厚度和涡轮推气
      const isV8 = carState.model === 'm8gte';
      // EVO 是顶级车：转速抬得更快、红线更高（响应更"尖"），其余性能车沿用原来的曲线
      const rev = Math.pow(clamp(this._rev != null ? this._rev : rpm, 0, 1), isEvo ? 0.74 : isV8 ? 0.86 : 0.82);
      // 基频整体下移：怠速 68Hz、红线约 404Hz。V12 的"高"来自点密和泛音，
      // 不是把基频推到 600Hz（那是电子蜂鸣的味道）。EVO 怠速 74Hz、红线 452Hz；M8 怠速 56Hz、红线 324Hz
      let f1 = (isV8 ? 56 : isEvo ? 74 : 68) + rev * (isV8 ? 268 : isEvo ? 378 : 336);
      if (thr && rpm < 0.12) f1 += 20;
      if (boosting) f1 += 34;
      if (firing) f1 += 58;
      for (const o of P.oscs) o.osc.frequency.setTargetAtTime(f1 * o.mul, t, 0.045);
      P.screamOsc.frequency.setTargetAtTime(f1 * 2.02, t, 0.05);
      const open = clamp(rev * 1.12 + thr * 0.06, 0, 1);
      // 低通收敛到 3.4kHz 上限：以前开到 8.8kHz，锯齿的高次泛音全出来了，又亮又尖
      P.lp.frequency.setTargetAtTime(760 + open * 2250 + (boosting ? 620 : 0), t, 0.07);
      P.peaking.frequency.setTargetAtTime(600 + open * 620, t, 0.1);
      P.lowShelf.gain.setTargetAtTime((isEvo ? 4.2 : 3.4) + open * (isEvo ? 3.0 : 2.6), t, 0.12);
      P.pre.gain.setTargetAtTime(0.42 + open * 0.38 + (boosting ? 0.16 : 0), t, 0.08);
      // 撕扯层只在真正拉满转速时薄薄一层
      // EVO 的撕扯层再厚一点、抖动再明显一点：高级车的"毛边感"就在这里
      P.screamGain.gain.setTargetAtTime(this.muted || !racing ? 0
        : open * open * (isEvo ? 0.044 : 0.030) + (boosting ? (isEvo ? 0.018 : 0.012) : 0), t, 0.08);
      P.wobGain.gain.setTargetAtTime((isEvo ? 4.5 : 3) + open * (isEvo ? 11 : 8), t, 0.12);
      for (const o of P.oscs) {
        const hi = o.mul >= 2;
        // 低次（半频 / 基频 / 二三次）随油门加厚，高次只微微抬，氮气也不再额外加亮
        const k = hi ? 0.5 + 0.42 * open : 0.62 + 0.6 * open;
        o.gain.gain.setTargetAtTime(o.base * k, t, 0.09);
      }
      const vol = racing ? (isEvo ? 0.058 : 0.050) + open * (isEvo ? 0.082 : 0.074)
        + (boosting ? (isEvo ? 0.034 : 0.028) : 0) + (firing ? 0.026 : 0) : 0;
      P.out.gain.setTargetAtTime(this.muted ? 0 : vol, t, 0.1);
      if (this._prevThr === 1 && thr === 0 && rev > 0.42 && racing) this.crackle(open);
      this._prevThr = thr;
    },
    // 电车声浪：单挡减速比，转速（车速）连续升降；油门给负载、松电门保留回收弱啸叫
    updateEV(rpm, boosting, firing, thr) {
      const E = this.ev;
      if (!E) return;
      const t = this.ctx.currentTime;
      const racing = race.state === 'race';
      const truck = carState.model === 'cybertruck';
      // 皮卡电机转速上限低、声线厚；Roadster 高转更尖
      const rev = Math.pow(clamp(this._rev != null ? this._rev : rpm, 0, 1), truck ? 0.92 : 0.8);
      const f1 = (truck ? 70 : 96) + rev * (truck ? 420 : 640)
        + (thr && rpm < 0.12 ? (truck ? 12 : 20) : 0)
        + (boosting ? (truck ? 24 : 40) : 0)
        + (firing ? 28 : 0);
      for (const o of E.oscs) o.osc.frequency.setTargetAtTime(f1 * o.mul, t, 0.05);
      // 低次母线：油门越深低通越开，电机的"劲"随转速出来
      E.lp.frequency.setTargetAtTime(820 + rev * 2500 + (boosting ? 480 : 0), t, 0.08);
      E.hp.frequency.setTargetAtTime(560 + rev * 520, t, 0.12);
      E.hiBus.gain.setTargetAtTime(0.30 + rev * 0.85 + (boosting ? 0.18 : 0), t, 0.1);
      E.wobGain.gain.setTargetAtTime(thr ? 1.6 + rev * 5.5 : 0.8 + rev * 1.2, t, 0.12);
      for (const o of E.oscs) {
        const k = o.bus === 'hi'
          ? 0.55 + rev * 0.75
          : 0.62 + rev * 0.55 * (thr ? 1 : 0.7);
        o.gain.gain.setTargetAtTime(o.base * k, t, 0.09);
      }
      // 音量分三态：踩油门的负载声、高转松电门的能量回收拖音、低速几乎静音的待机
      let vol = 0;
      if (racing && !this.muted) {
        if (thr) vol = (truck ? 0.030 : 0.036) + rev * (truck ? 0.050 : 0.064)
          + (boosting ? 0.022 : 0) + (firing ? 0.016 : 0);
        else if (rev > 0.30) vol = 0.010 + rev * 0.018;
        else vol = 0.0035;
      }
      E.out.gain.setTargetAtTime(vol, t, 0.09);
    },
    // 回火放炮：几颗短促的带通噪声爆点
    crackle(power) {
      if (!this.ready || this.muted || !this.noise) return;
      const ctx = this.ctx, t0 = ctx.currentTime + 0.015;
      const n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const st = t0 + i * (0.045 + Math.random() * 0.055);
        const src = ctx.createBufferSource();
        src.buffer = this.noise.buffer;
        src.playbackRate.value = 0.6 + Math.random() * 0.7;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
        bp.frequency.value = 1200 + Math.random() * 2800; bp.Q.value = 0.85;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, st);
        g.gain.exponentialRampToValueAtTime(0.085 * (0.55 + power), st + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.05 + Math.random() * 0.05);
        src.connect(bp); bp.connect(g); g.connect(this.master);
        src.start(st); src.stop(st + 0.15);
      }
    },
    toggle() {
      this.muted = !this.muted;
      if (this.ready) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.55 * this.volume, this.ctx.currentTime, 0.05);
    },
    // 音效音量（0~1）：引擎、胎噪、倒计时、氮气、撞击等全部走这条总线
    setVolume(v) {
      this.volume = clamp(v, 0, 1);
      if (this.ready) {
        this.master.gain.cancelScheduledValues(this.ctx.currentTime);
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.55 * this.volume, this.ctx.currentTime, 0.06);
      }
      return this.volume;
    },
    blip(freq, dur, gain, type, delay) {
      if (!this.ready || this.muted) return;
      const fq = Number.isFinite(freq) ? freq : 880;
      const du = Number.isFinite(dur) ? dur : 0.1;
      const gn = Number.isFinite(gain) && gain > 0 ? gain : 0.16;
      const ctx = this.ctx, t = ctx.currentTime + (Number.isFinite(delay) ? delay : 0);
      const o = ctx.createOscillator();
      o.type = type || 'square';
      o.frequency.setValueAtTime(fq, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gn, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + du);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + du + 0.03);
    },
    countBeep(kind) {
      if (kind === 'go') {
        // 发车：低→高双音 + 高频尾音
        this.blip(660, 0.16, 0.2, 'square', 0);
        this.blip(990, 0.16, 0.16, 'square', 0.045);
        this.blip(1480, 0.5, 0.13, 'triangle', 0.09);
      } else {
        this.blip(392, 0.13, 0.17, 'square', 0);
        this.blip(196, 0.16, 0.1, 'sine', 0);
      }
    },
    // 氮气喷射：高压气流嘶声 + 由高到低的啸叫
    nitro(power) {
      if (!this.ready || this.muted) return;
      const ctx = this.ctx, t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noise.buffer;
      src.loop = true;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 900;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.Q.value = 0.8;
      bp.frequency.setValueAtTime(5600, t);
      bp.frequency.exponentialRampToValueAtTime(2100, t + 0.6);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22 * (power || 1), t + 0.035);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.78);
      src.connect(hp); hp.connect(bp); bp.connect(g); g.connect(this.master);
      src.start(t); src.stop(t + 0.82);

      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(2050, t);
      o.frequency.exponentialRampToValueAtTime(520, t + 0.44);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.0001, t);
      og.gain.exponentialRampToValueAtTime(0.05, t + 0.05);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.52);
      o.connect(og); og.connect(this.master);
      o.start(t); o.stop(t + 0.56);
      if (carState.model === 'l' || carState.model === 'f12' || carState.model === 'evo' || carState.model === 'hr') this.crackle(0.85);
    },
    whoosh(power) {
      if (!this.ready || this.muted) return;
      const ctx = this.ctx, t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noise.buffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.Q.value = 1.3;
      bp.frequency.setValueAtTime(380, t);
      bp.frequency.exponentialRampToValueAtTime(2900, t + 0.18);
      bp.frequency.exponentialRampToValueAtTime(900, t + 0.55);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.2 * power, t + 0.045);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      src.connect(bp); bp.connect(g); g.connect(this.master);
      src.start(t); src.stop(t + 0.62);
    },
    // 烟花爆响：低频噪声 + 快速下扫
    fireworkBoom(delay, gain) {
      if (!this.ready || this.muted) return;
      const ctx = this.ctx, t = ctx.currentTime + (delay || 0);
      const src = ctx.createBufferSource();
      src.buffer = this.noise.buffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1900, t);
      lp.frequency.exponentialRampToValueAtTime(180, t + 0.38);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain || 0.2, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      src.connect(lp); lp.connect(g); g.connect(this.master);
      src.start(t); src.stop(t + 0.65);
    },
    // 冲线胜利号角
    victory() {
      if (!this.ready || this.muted) return;
      const seq = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      seq.forEach((f, i) => {
        this.blip(f, 0.26, 0.17, 'triangle', i * 0.085);
        this.blip(f * 2, 0.18, 0.045, 'sine', i * 0.085);
      });
      [1046.5, 1318.51, 1567.98].forEach((f, i) => {
        this.blip(f, 1.2, 0.085, 'sine', 0.52 + i * 0.012);
      });
      this.blip(261.63, 1.3, 0.09, 'sawtooth', 0.52);
      this.fireworkBoom(0.06, 0.28);
      this.fireworkBoom(0.34, 0.2);
      this.fireworkBoom(0.62, 0.24);
    }
  };
