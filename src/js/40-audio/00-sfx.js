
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
    auto: !matchMedia('(pointer:coarse)').matches,      // 没选过时：手机默认手动（有喷射键可点），电脑默认自动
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

      // 发动机：声线定义在 05-engine.js
      this.eng = EngineVoice.build(ctx, () => this.noise, this.master);

      this.ready = true;
    },
    update() {
      if (!this.ready) return;
      const t = this.ctx.currentTime, dt = clamp(t - (this._t || t), 0, 0.1);
      this._t = t;
      const V = this.eng, racing = race.state === 'race', grid = race.state === 'countdown';
      const boosting = racing && input.boost && carState.boost > 0 && !carState.boostLock;
      const thr = (racing || grid) && !!input.up;
      EngineVoice.use(V, carState.model);
      const ev = EngineVoice.drive(V, {
        v: Math.abs(carState.vLong), top: PHYS.maxSpeed * ((carSpec && carSpec.perf && carSpec.perf.top) || 1),
        thr: thr ? 1 : 0, free: grid, on: !this.muted && (racing || grid || (race.state === 'finish' && Math.abs(carState.vLong) > 3)),
        boost: boosting, fire: carState.burstT > 0, slide: carState.slide || 0
      }, t, dt);
      const rev = V.e.ev ? clamp(V.rev, 0, 1) : clamp((V.rev - 0.12) / 0.88, 0, 1);
      // 收油、升挡时排气管里没烧完的油气放炮；涡轮车再加一声泄压
      if (racing && this._prevThr && !thr) { if (rev > 0.42) this.crackle(rev); this.blowOff(V); }
      else if (racing && ev.up && thr && rev > 0.5) this.crackle(0.35, 1);
      this._prevThr = thr;
      // 进气层：踩油门才鼓起来，转速越高越亮
      if (this.inGain) {
        const ig = this.muted ? 0
          : V.e.ev ? (thr ? 0.009 + 0.020 * rev : 0.0012)
          : (thr ? 0.012 + 0.026 * rev : 0.0015);
        this.inGain.gain.setTargetAtTime(ig, t, 0.1);
        this.inBP.frequency.setTargetAtTime(
          V.e.ev ? 620 + rev * 1750 + (boosting ? 320 : 0)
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
      const amt = (racing && (carState.drifting || input.hand || carState.slide > 0.2)) ? clamp((slip - 0.12) / 0.34, 0, 1) : 0;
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
    // 回火放炮：几颗短促的带通噪声爆点，响几下、什么音色看车
    crackle(power, most) {
      const pop = EngineVoice.of(carState.model).pop;
      if (!pop) return;
      // 先定好响几下、各在什么时候：排气管的火光（backfire）跟着同一份时间走，静音时照样有火
      const n = Math.min(most || 9, 1 + Math.floor(Math.random() * pop[0])), at = [0.015];
      while (at.length < n) at.push(at[at.length - 1] + 0.045 + Math.random() * 0.07);
      backfire(power, at);
      if (!this.ready || this.muted || !this.noise) return;
      const ctx = this.ctx;
      for (let i = 0; i < n; i++) {
        const st = ctx.currentTime + at[i];
        const src = ctx.createBufferSource();
        src.buffer = this.noise.buffer;
        src.playbackRate.value = 0.6 + Math.random() * 0.7;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
        bp.frequency.value = pop[1] * (0.7 + Math.random() * 0.8); bp.Q.value = 0.8;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, st);
        g.gain.exponentialRampToValueAtTime(0.085 * (0.55 + power) * (0.6 + Math.random() * 0.6), st + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.05 + Math.random() * 0.05);
        src.connect(bp); bp.connect(g); g.connect(this.master);
        src.start(st, Math.random()); src.stop(st + 0.15);
      }
    },
    // 涡轮泄压：猛收油那一声「嘶」
    blowOff(V) {
      if (this.muted || !V.e.turbo || V.spool < 0.45) return;
      const ctx = this.ctx, t = ctx.currentTime, len = 0.16 + V.spool * 0.14;
      const src = ctx.createBufferSource(); src.buffer = this.noise.buffer;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.6;
      bp.frequency.setValueAtTime(V.e.turbo[0] * 0.85, t);
      bp.frequency.exponentialRampToValueAtTime(V.e.turbo[0] * 0.32, t + len);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.min(0.09, V.e.turbo[1] * 3.2) * V.spool, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      src.connect(bp); bp.connect(g); g.connect(this.master);
      src.start(t, Math.random()); src.stop(t + len + 0.02);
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
      this.crackle(0.85);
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
