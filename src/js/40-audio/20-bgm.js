
  /* =========================================================
     12b. 生成式背景音乐（按地图环境切换风格）
     ========================================================= */
  const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const MUSIC = {
    // 主菜单：霓虹夜场，慢四拍 + 半音阶琶音 + 宽 pad，松弛但不冷场
    menu: {
      bpm: 92, level: 0.30, root: 55,
      chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
      kick: 'x.......x.......', snare: '....x.......x...', hat: 'x...x...x...x..x',
      bass: 'x...x...x...x...', bassOct: -12, bassLen: 0.4, bassWave: 'triangle', bassCut: 380,
      arp: 'x..x.x..x..x.x..', arpOct: 12, arpGain: 0.048, arpWave: 'triangle', arpDecay: 0.4,
      padGain: 0.062, padCut: 1150, padAttack: 0.62, padWave: 'sawtooth',
      kickGain: 0.52, snareGain: 0.15, hatGain: 0.055, snareType: 'rim'
    },
    // 天空之城：悠闲自在，大调五声、稀疏鼓点、长音 pad 与竖琴式琶音，像在云上飘
    skycity: {
      bpm: 78, level: 0.30, root: 57,
      chords: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [7, 11, 14]],
      kick: 'x.......x.......', snare: '........x.......', hat: '....x.......x...',
      bass: 'x.......x.......', bassOct: -12, bassLen: 0.8, bassWave: 'triangle', bassCut: 260,
      arp: 'x...x...x...x..x', arpOct: 12, arpGain: 0.062, arpWave: 'sine', arpDecay: 0.62,
      padGain: 0.085, padCut: 1250, padAttack: 1.05, padWave: 'sine',
      kickGain: 0.34, snareGain: 0.12, hatGain: 0.038, snareType: 'rim'
    },
    // 霓虹湾：合成波，四拍底鼓 + 琶音，夜赛速度感
    neon: {
      bpm: 104, level: 0.33, root: 57,
      chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.',
      bass: 'x.x.x.x.x.x.x.x.', bassOct: -12, bassLen: 0.2, bassWave: 'sawtooth', bassCut: 430,
      arp: 'x.xxx.x.x.xxx.x.', arpOct: 12, arpGain: 0.03, arpWave: 'triangle', arpDecay: 0.15,
      padGain: 0.045, padCut: 1300, padAttack: 0.45, padWave: 'sawtooth',
      kickGain: 0.8, snareGain: 0.3, hatGain: 0.1, snareType: 'noise'
    },
    // 赛车场：硬派电子，密集贝斯与镲片，紧绷的竞技感
    circuit: {
      bpm: 132, level: 0.31, root: 52,
      chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x.x...x...x.x.',
      bass: 'x.xxx.xxx.xxx.xx', bassOct: -12, bassLen: 0.11, bassWave: 'square', bassCut: 560,
      arp: '..x...x...x...x.', arpOct: 12, arpGain: 0.035, arpWave: 'square', arpDecay: 0.11,
      padGain: 0.03, padCut: 900, padAttack: 0.08, padWave: 'square',
      kickGain: 0.95, snareGain: 0.28, hatGain: 0.11, snareType: 'noise'
    },
    // 海上大桥：抒情电影感，宽 pad + 稀疏钢琴点
    bridge: {
      bpm: 84, level: 0.33, root: 50,
      chords: [[0, 4, 7], [-3, 0, 3], [-5, -1, 2], [-7, -3, 0]],
      kick: 'x.......x.......', snare: '........x.......', hat: '....x.......x...',
      bass: 'x.......x.......', bassOct: -12, bassLen: 0.7, bassWave: 'triangle', bassCut: 300,
      arp: 'x...x..x..x..x..', arpOct: 12, arpGain: 0.04, arpWave: 'sine', arpDecay: 0.55,
      padGain: 0.078, padCut: 900, padAttack: 0.9, padWave: 'sawtooth',
      kickGain: 0.42, snareGain: 0.16, hatGain: 0.05, snareType: 'rim'
    },
    // 游乐场：轻快蹦跳，木琴旋律 + 木鱼，欢乐童心
    park: {
      bpm: 118, level: 0.34, root: 60,
      chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]],
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx',
      bass: 'x.x.x.x.x.x.x.x.', bassOct: -12, bassLen: 0.14, bassWave: 'triangle', bassCut: 320,
      arp: 'x.xxx.x.x.xxx.x.', arpOct: 12, arpGain: 0.075, arpWave: 'triangle', arpDecay: 0.24,
      padGain: 0.04, padCut: 1500, padAttack: 0.2, padWave: 'triangle',
      kickGain: 0.78, snareGain: 0.26, hatGain: 0.075, snareType: 'wood'
    },
    // 冰雪世界：圣诞铃铛曲，高音铃声 + 雪橇铃，冷冽又温暖
    ice: {
      bpm: 106, level: 0.34, root: 62,
      chords: [[0, 4, 7], [-3, 0, 4], [-5, -1, 2], [-7, -3, 0]],
      kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
      bass: 'x...x...x...x..x', bassOct: -12, bassLen: 0.3, bassWave: 'triangle', bassCut: 300,
      arp: 'x.xxx.xxx.xxx.xx', arpOct: 24, arpGain: 0.07, arpWave: 'sine', arpDecay: 0.5,
      padGain: 0.052, padCut: 1400, padAttack: 0.35, padWave: 'triangle',
      kickGain: 0.55, snareGain: 0.2, hatGain: 0.115, snareType: 'rim'
    },
    // 古城襄垣：五声音阶的古筝式琶音 + 沉稳鼓点，古风里带速度
    xiangyuan: {
      bpm: 100, level: 0.33, root: 57,
      chords: [[0, 3, 7], [-2, 2, 7], [3, 7, 10], [-4, 0, 5]],
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
      bass: 'x...x..x.x..x...', bassOct: -12, bassLen: 0.24, bassWave: 'triangle', bassCut: 340,
      arp: 'x.x.x.xxx.x.x.x.', arpOct: 12, arpGain: 0.05, arpWave: 'triangle', arpDecay: 0.32,
      padGain: 0.052, padCut: 1150, padAttack: 0.4, padWave: 'sawtooth',
      kickGain: 0.72, snareGain: 0.24, hatGain: 0.075, snareType: 'wood'
    },
    // 黄金海岸：热带摇滚电子，四拍重鼓 + 明亮琶音，海风一样开阔
    coast: {
      bpm: 124, level: 0.32, root: 59,
      chords: [[0, 4, 7], [-3, 0, 4], [-5, -1, 2], [2, 5, 9]],
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx',
      bass: 'x.xxx.x.x.xxx.x.', bassOct: -12, bassLen: 0.13, bassWave: 'sawtooth', bassCut: 500,
      arp: 'x.xxx.x.x.xxx.x.', arpOct: 12, arpGain: 0.045, arpWave: 'square', arpDecay: 0.16,
      padGain: 0.038, padCut: 1600, padAttack: 0.16, padWave: 'triangle',
      kickGain: 0.82, snareGain: 0.27, hatGain: 0.095, snareType: 'noise'
    },
    // 秋名山：山道夜跑，126 BPM 的紧促电子 + 走位感强的低音线，压着发卡弯的节奏
    akina: {
      bpm: 126, level: 0.33, root: 57,
      chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
      bass: 'x.xxx.x.x.xxx.x.', bassOct: -12, bassLen: 0.12, bassWave: 'sawtooth', bassCut: 540,
      arp: 'x..x..x.x..x..x.', arpOct: 12, arpGain: 0.042, arpWave: 'triangle', arpDecay: 0.2,
      padGain: 0.048, padCut: 1180, padAttack: 0.46, padWave: 'sawtooth',
      kickGain: 0.86, snareGain: 0.28, hatGain: 0.1, snareType: 'noise'
    },
    // 夜樱山：都节音阶的拨弦高音 + 四拍重鼓，夜里的祭典一路敲上山
    akina2: {
      bpm: 132, level: 0.32, root: 52,
      chords: [[0, 5, 7], [1, 5, 8], [-4, 0, 5], [-2, 1, 5]],
      kick: 'x...x...x...x.x.', snare: '....x..x....x...', hat: '..x...x...x...x.',
      bass: 'x..x..x.x..x..x.', bassOct: -12, bassLen: 0.14, bassWave: 'sawtooth', bassCut: 460,
      arp: 'x.xx..x.x.x..xx.', arpOct: 24, arpGain: 0.046, arpWave: 'triangle', arpDecay: 0.32,
      padGain: 0.05, padCut: 1050, padAttack: 0.5, padWave: 'triangle',
      kickGain: 0.88, snareGain: 0.24, hatGain: 0.07, snareType: 'wood'
    },
    // 海底世界：慢速深潜，长 pad 像水压，高音点缀像气泡
    ocean: {
      bpm: 88, level: 0.32, root: 53,
      chords: [[0, 3, 7], [5, 8, 12], [-4, 0, 3], [-2, 3, 7]],
      kick: 'x.......x..x....', snare: '........x.......', hat: '....x.......x...',
      bass: 'x.....x.x.......', bassOct: -12, bassLen: 0.7, bassWave: 'sine', bassCut: 240,
      arp: 'x..x..x...x..x..', arpOct: 24, arpGain: 0.05, arpWave: 'sine', arpDecay: 0.7,
      padGain: 0.09, padCut: 760, padAttack: 1.1, padWave: 'sawtooth',
      kickGain: 0.46, snareGain: 0.13, hatGain: 0.035, snareType: 'rim'
    },
    // 废旧工厂：工业电子，方波低音顶着密集军鼓，像机器还在转
    factory: {
      bpm: 128, level: 0.31, root: 50,
      chords: [[0, 3, 7], [0, 3, 8], [-2, 1, 5], [-4, 0, 3]],
      kick: 'x..x..x.x..x..x.', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.x.x.',
      bass: 'x.xx.xx.x.xx.xx.', bassOct: -12, bassLen: 0.1, bassWave: 'square', bassCut: 480,
      arp: '..x.....x.x.....', arpOct: 0, arpGain: 0.04, arpWave: 'square', arpDecay: 0.09,
      padGain: 0.034, padCut: 700, padAttack: 0.1, padWave: 'sawtooth',
      kickGain: 0.98, snareGain: 0.32, hatGain: 0.085, snareType: 'noise'
    },
    // 熔岩火山：弗里几亚调式 + 三连感底鼓，压迫感往前推
    volcano: {
      bpm: 138, level: 0.32, root: 52,
      chords: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [-2, 1, 5]],
      kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: '..x...x...x...x.',
      bass: 'x.xxx.xxx.xxx.xx', bassOct: -12, bassLen: 0.12, bassWave: 'sawtooth', bassCut: 420,
      arp: 'x..x..x..x..x.x.', arpOct: 12, arpGain: 0.036, arpWave: 'sawtooth', arpDecay: 0.14,
      padGain: 0.05, padCut: 820, padAttack: 0.3, padWave: 'sawtooth',
      kickGain: 1.0, snareGain: 0.3, hatGain: 0.09, snareType: 'noise'
    },
    // 月球基地：空旷的太空合成器，琶音不停、鼓很轻
    moon: {
      bpm: 112, level: 0.32, root: 54,
      chords: [[0, 4, 7], [-5, -1, 2], [-3, 0, 4], [2, 5, 9]],
      kick: 'x.......x.......', snare: '....x.......x...', hat: '..x...x...x...x.',
      bass: 'x..x..x.x..x..x.', bassOct: -12, bassLen: 0.22, bassWave: 'triangle', bassCut: 380,
      arp: 'xxxxxxxxxxxxxxxx', arpOct: 12, arpGain: 0.026, arpWave: 'triangle', arpDecay: 0.22,
      padGain: 0.07, padCut: 1000, padAttack: 0.9, padWave: 'sawtooth',
      kickGain: 0.62, snareGain: 0.16, hatGain: 0.06, snareType: 'rim'
    },
    // 糖果王国：高八度木琴 + 弹跳低音，甜得发脆
    candy: {
      bpm: 126, level: 0.33, root: 60,
      chords: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [-5, -1, 2]],
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.',
      bass: 'x..x..x.x..x..x.', bassOct: -12, bassLen: 0.13, bassWave: 'triangle', bassCut: 360,
      arp: 'x.x.xx.xx.x.xx.x', arpOct: 24, arpGain: 0.05, arpWave: 'triangle', arpDecay: 0.18,
      padGain: 0.036, padCut: 1700, padAttack: 0.16, padWave: 'triangle',
      kickGain: 0.74, snareGain: 0.24, hatGain: 0.075, snareType: 'wood'
    }
  };

  /* ------- 海浪环境声：程序化生成（不占素材），仅在黄金海岸播放 ------- */
  const Surf = {
    node: null, foam: null, gain: null, on: false,
    build(ctx) {
      if (this.node) return;
      const L = 12;                       // 12 秒一循环：各周期都能整除，接缝无声
      const sr = ctx.sampleRate;
      const buf = ctx.createBuffer(1, Math.floor(sr * L), sr);
      const d = buf.getChannelData(0);
      let brown = 0, peak = 0.0001;
      for (let i = 0; i < d.length; i++) {
        const t = i / sr;
        const a1 = Math.pow(Math.max(0, Math.sin((Math.PI * 2 * t) / 6)), 2.2);
        const a2 = Math.pow(Math.max(0, Math.sin((Math.PI * 2 * t) / 12 + 1.9)), 2.6);
        const a3 = Math.pow(Math.max(0, Math.sin((Math.PI * 2 * t) / 4 + 0.7)), 3.0);
        const env = Math.min(1.15, 0.18 + 0.60 * a1 + 0.48 * a2 + 0.24 * a3);
        const w = Math.random() * 2 - 1;
        brown = (brown + 0.05 * w) * 0.996;
        const v = (brown * 1.6 + w * 0.5) * env;
        d[i] = v;
        if (Math.abs(v) > peak) peak = Math.abs(v);
      }
      const norm = 0.85 / peak;
      for (let i = 0; i < d.length; i++) d[i] *= norm;
      this.node = ctx.createBufferSource();
      this.node.buffer = buf; this.node.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass"; lp.frequency.value = 780; lp.Q.value = 0.5;
      const gBody = ctx.createGain(); gBody.gain.value = 0.9;
      this.foam = ctx.createBufferSource();
      this.foam.buffer = buf; this.foam.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.value = 3100; bp.Q.value = 0.6;
      const gFoam = ctx.createGain(); gFoam.gain.value = 0.5;
      this.gain = ctx.createGain();
      this.gain.gain.value = 0.0001;
      this.node.connect(lp); lp.connect(gBody); gBody.connect(this.gain);
      this.foam.connect(bp); bp.connect(gFoam); gFoam.connect(this.gain);
      this.gain.connect(Sfx.master);
      this.node.start(0);
      this.foam.start(0, 0.63);
    },
    // active: 只有在黄金海岸且不在主菜单时为 true
    tick(active) {
      if (!Sfx.ready || !Sfx.ctx) return;
      this.build(Sfx.ctx);
      if (!this.gain) return;
      if (active === this.on) return;
      this.on = active;
      const t = Sfx.ctx.currentTime;
      this.gain.gain.cancelScheduledValues(t);
      this.gain.gain.setTargetAtTime(active ? 0.34 : 0.0001, t, active ? 1.6 : 0.8);
    }
  };

  /* ------- 主菜单独立 BGM：英文说唱 R&B 独立音轨（与赛道程序化音乐互斥） ------- */
  // 主菜单音轨：随页面一起发布的同源静态文件（原来的外链 mp4 跨域请求会被 Chrome ORB 拦掉，
  // net::ERR_BLOCKED_BY_ORB → 主页面彻底没声，这就是主页背景音乐不响的根因）。
  // 线上入口路径是 /app/app_xxx（没有扩展名，也不是目录），相对路径会算错，这里按目录算法拼。
  function menuBgmUrl(name) {
    const p = (location.pathname || '/');
    const dir = /\.[a-z0-9]+$/i.test(p) ? p.replace(/[^\/]*$/, '') : p.replace(/\/?$/, '/');
    return dir + name + mediaVersion(name);
  }
  // 主菜单三首曲子轮播：播完一首接下一首，播到末尾再回到第一首
  // 音轨统一按「背景歌曲N」命名，方便以后替换/增删：
  //   背景歌曲1 = 128 BPM 说唱 R&B 原曲（808 + 四拍鼓、男声英文 rap + 女声 R&B 副歌、鼓组 drop），120 秒
  //   背景歌曲2 = 84 BPM 慵懒 soulful R&B，180 秒
  //   背景歌曲3 = 90 BPM boom-bap，227 秒
  // 三首都进轮播；想临时停某首，直接把它的文件名从下面数组里删掉即可
  // 线上文件名用 ASCII（bgm1/bgm2）：对象存储对中文名对象上传会失败，本地文件仍叫「背景歌曲N.m4a」
  const MENU_BGM_LIST = [menuBgmUrl('bgm1.m4a'), menuBgmUrl('bgm2.m4a'), menuBgmUrl('bgm3.m4a')];
  const MENU_BGM_SRC = MENU_BGM_LIST[0];
  const MenuBGM = {
    el: null, tried: false, triedAt: 0, failed: false, ok: false, born: 0, idx: 0, bad: {},
    blobTried: false, blobBusy: false, strikes: 0,
    // 独立音轨是否真的能出声：解码/源出错，或 5 秒内都没拿到可播数据，都算不可用
    owns() { return !this.failed; },
    // 加载看门狗：一直拿不到可播数据就先改用 blob 加载（绕开服务器把 m4a 报成 audio/mpeg 的 MIME 问题），
    // 还不行就判定这条独立音轨不可用，让程序化 BGM 接管——绝不再出现「两条音轨都不响」的静音
    watchdog() {
      const a = this.el;
      if (!a) return;
      // 有可播数据就算可用：不依赖 canplay/loadeddata 是否被派发（某些环境这两个事件不触发）
      if (a.readyState >= 3) this.ok = true;
      if (this.ok) { this.failed = false; return; }
      if (this.failed) return;
      // play() 挂起超过 3 秒还停着：把启动权让出来，下一帧重新尝试
      if (this.tried && a.paused && performance.now() - (this.triedAt || 0) > 3000) this.tried = false;
      if (!this.born) return;
      if (this.blobBusy) { this.born = performance.now(); return; }   // 还在取文件，别急着判失败
      const waited = performance.now() - this.born;
      if (!this.blobTried) {
        if (waited > 1500) this.tryBlob();
        return;
      }
      if (waited > 12000) {
        // 这首实在放不出来：先换下一首；连着两首都放不出，就判定整条独立音轨不可用
        this.bad[this.idx] = true;
        this.strikes = (this.strikes || 0) + 1;
        const alive = MENU_BGM_LIST.filter((u, i) => !this.bad[i]);
        if (this.strikes >= 2 || !alive.length) { this.failed = true; return; }
        this.step(1, true);
      }
    },
    tryBlob() {
      if (this.blobTried || this.blobBusy) return;
      const a = this.el; if (!a) return;
      this.blobTried = true; this.blobBusy = true;
      const url = this.srcAt();
      fetch(url, { cache: 'force-cache' })
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error('http ' + r.status))))
        .then((b) => {
          const blob = new Blob([b], { type: 'audio/mp4' });
          if (this.blobUrl) { try { URL.revokeObjectURL(this.blobUrl); } catch (e) {} }
          this.blobUrl = URL.createObjectURL(blob);
          a.src = this.blobUrl;
          a.load();
          this.born = performance.now();
          this.blobBusy = false;
          this.tried = false;
        })
        .catch(() => {
          this.blobBusy = false;
          // 取不到二进制（极端网络/权限）：退回让浏览器直连原始地址再试一次
          const a2 = this.el; if (!a2) return;
          try { a2.src = url; a2.load(); this.born = performance.now(); this.tried = false; } catch (e) {}
        });
    },
    mount() {
      if (this.el) return this.el;
      // 这条主菜单音轨其实是 mp4 容器（元数据 video/mp4），用 <audio> 跨域加载会被 Chrome 的
      // ORB（opaque response blocking）直接拦掉：net::ERR_BLOCKED_BY_ORB → 主页没声。
      // 改用一个不可见的 <video> 播同一条音轨，video/mp4 与元素类型匹配，不再被拦。
      const a = document.createElement('audio');
      a.id = 'menuBgm';
      a.loop = false;          // 三首轮播：单曲不循环，靠 ended 切下一首
      a.preload = 'auto';
      a.volume = 0;
      a.muted = false;
      a.setAttribute('playsinline', '');
      a.setAttribute('disablepictureinpicture', '');
      a.setAttribute('aria-hidden', 'true');
      a.tabIndex = -1;
      a.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
      a.addEventListener('error', () => {
        // 切 src / load() 打断上一次加载时会派发一次空 error，不能算这首歌失败
        if (!a.error) return;
        if (performance.now() - this.born < 900) return;
        this.bad[this.idx] = true;
        this.ok = false;
        const alive = MENU_BGM_LIST.filter((u, i) => !this.bad[i]);
        if (!alive.length) { this.failed = true; return; }   // 全挂了才放弃独立音轨
        this.step(1, true);
      });
      a.addEventListener('ended', () => { this.step(1, true); });
      a.addEventListener('canplay', () => { this.ok = true; });
      a.addEventListener('loadeddata', () => { this.ok = true; });
      this.born = performance.now();
      document.addEventListener('pointerdown', () => { this.tried = false; }, { passive: true });
      document.addEventListener('keydown', () => { this.tried = false; });
      document.body.appendChild(a);
      this.el = a;
      // 主动走一次 blob 加载：服务器把 M4A 报成 audio/mpeg，Chrome/Safari 都会因此拒绝解码，
      // 这条路径失败时 tryBlob 会自动退回上面的直连地址
      this.tryBlob();
      return a;
    },
    srcAt() { return MENU_BGM_LIST[this.idx] || MENU_BGM_LIST[0]; },
    // 切到下一首（跳过加载失败的曲子），autoPlay 用于接续播放
    step(dir, autoPlay) {
      const a = this.el; if (!a) return;
      const n = MENU_BGM_LIST.length;
      let hit = -1;
      for (let k = 1; k <= n; k++) {
        const i = ((this.idx + k * (dir || 1)) % n + n) % n;
        if (this.bad[i]) continue;
        hit = i; break;
      }
      if (hit < 0) { this.failed = true; return; }
      this.idx = hit;
      this.blobTried = false; this.blobBusy = false;
      this.born = performance.now();
      this.tryBlob();
      // 只有确实在出声时才自动接续；否则把启动权交回 tick（回到菜单时再播）
      if (autoPlay && a.volume > 0.004) {
        this.tried = true;
        const p = a.play();
        if (p && p.catch) p.catch(() => { this.tried = false; });
      } else {
        this.tried = false;
      }
    },
    start() {
      const a = this.mount();
      if (!a.paused || this.tried) return;
      this.tried = true;
      this.triedAt = performance.now();
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
    },
    tick(menuOn, dt) {
      const a = this.mount();
      this.watchdog();
      const want = menuOn && Music.on && this.owns() && AudioCfg.music > 0.001;
      // 离开主菜单（开赛 / 暂停）立刻掐断这条音轨：以前是慢慢淡到 0 再暂停，
      // 开赛头半秒会和赛道 BGM 叠在一起，听起来就是两首曲子打架
      if (!want) {
        if (a.volume !== 0) a.volume = 0;
        if (!a.paused) { try { a.pause(); } catch (e) {} }
        this.tried = false;
        return;
      }
      const target = Math.min(1, AudioCfg.music * 0.82);
      const d = typeof dt === 'number' ? Math.max(0, Math.min(0.05, dt)) : 0.016;
      a.volume += (target - a.volume) * Math.min(1, d * 3.2);
      if (Math.abs(a.volume - target) < 0.004) a.volume = target;
      this.start();
    }
  };

  /* ------- 山风 + 虫鸣：程序化生成，只在秋名山和夜樱山播放 ------- */
  const Breeze = {
    node: null, gain: null, on: false,
    build(ctx) {
      if (this.node) return;
      const L = 8;                        // 8 秒一循环，周期都能整除，接缝无声
      const sr = ctx.sampleRate;
      const buf = ctx.createBuffer(1, Math.floor(sr * L), sr);
      const d = buf.getChannelData(0);
      let brown = 0, peak = 0.0001;
      for (let i = 0; i < d.length; i++) {
        const t = i / sr;
        const w = Math.random() * 2 - 1;
        brown = (brown + 0.022 * w) * 0.997;
        // 山谷风：慢起慢落，中间夹一阵
        const env = 0.30 + 0.26 * (0.5 + 0.5 * Math.sin((Math.PI * 2 * t) / L - 1.2))
          + 0.14 * (0.5 + 0.5 * Math.sin((Math.PI * 2 * t * 3) / L + 0.7));
        let v = brown * 1.35 * env;
        // 树叶沙沙：一阵风过来才响
        const gust = Math.max(0, Math.sin((Math.PI * 2 * t) / L + 0.35));
        v += (Math.random() * 2 - 1) * 0.055 * gust * gust;
        d[i] = v;
        if (Math.abs(v) > peak) peak = Math.abs(v);
      }
      // 虫鸣：两组频率交错，8 秒里正好铺满
      const chirp = (freq, start, count, gap, amp) => {
        const len = 0.048;
        for (let c = 0; c < count; c++) {
          const t0 = start + c * gap;
          for (let k = 0; k < Math.floor(len * sr); k++) {
            const idx = Math.floor((t0 + k / sr) * sr) % d.length;
            const env = Math.sin((Math.PI * k) / Math.floor(len * sr));
            d[idx] += Math.sin((Math.PI * 2 * freq * k) / sr) * env * amp;
          }
        }
      };
      chirp(4300, 0.4, 16, 0.5, 0.055);
      chirp(5120, 0.9, 10, 0.8, 0.035);
      const norm = 0.82 / peak;
      for (let i = 0; i < d.length; i++) d[i] *= norm;

      this.node = ctx.createBufferSource();
      this.node.buffer = buf; this.node.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.4;
      this.gain = ctx.createGain();
      this.gain.gain.value = 0.0001;
      this.node.connect(lp); lp.connect(this.gain); this.gain.connect(Sfx.master);
      this.node.start(0);
    },
    tick(active) {
      if (!Sfx.ready || !Sfx.ctx) return;
      this.build(Sfx.ctx);
      if (!this.gain) return;
      if (active === this.on) return;
      this.on = active;
      const t = Sfx.ctx.currentTime;
      this.gain.gain.cancelScheduledValues(t);
      this.gain.gain.setTargetAtTime(active ? 0.30 : 0.0001, t, active ? 1.4 : 0.6);
    }
  };

  const Music = {
    ctx: null, out: null, track: null, prof: null, bpm: 100, on: true, menuMode: false,
    nextT: 0, step: 0, level: 0.14, switchAt: 0, volume: 1,
    // 目标增益 = 曲目基准电平 × 用户音乐音量（关闭时静音）；主菜单交给 MenuBGM 播放
    target() {
      if (this.menuMode && !MenuBGM.failed) return 0.0001;
      return this.on ? this.level * this.volume : 0.0001;
    },
    applyGain(tc, smooth) {
      if (!this.ctx || !this.out) return;
      const t = tc == null ? this.ctx.currentTime : tc;
      this.out.gain.cancelScheduledValues(t);
      this.out.gain.setTargetAtTime(this.target(), t, smooth || 0.15);
    },
    setVolume(v) {
      this.volume = clamp(v, 0, 1);
      this.applyGain(null, 0.08);
      return this.volume;
    },
    toggleMusic() {
      this.on = !this.on;
      this.applyGain(null, 0.15);
      return this.on;
    },
    init() {
      if (this.ctx || !Sfx.ready) return;
      const ctx = Sfx.ctx;
      this.ctx = ctx;
      this.out = ctx.createGain();
      this.out.gain.value = 0.0001;
      this.out.connect(Sfx.master);
      this.nextT = ctx.currentTime + 0.1;
      this.level = (this.prof && this.prof.level) || 0.14;
      this.volume = AudioCfg.music;
      this.out.gain.setTargetAtTime(this.target(), ctx.currentTime, 0.8);
    },
    setTrack(id) {
      if (id === this.track) return;
      this.track = id;
      this.prof = MUSIC[id] || MUSIC.neon;
      this.bpm = this.prof.bpm;
      this.level = this.prof.level;
      this.step = 0;
      if (this.ctx) {
        const t = this.ctx.currentTime;
        this.out.gain.cancelScheduledValues(t);
        this.out.gain.setTargetAtTime(0.0001, t, 0.12);
        this.switchAt = t + 0.42;
        this.out.gain.setTargetAtTime(this.target(), this.switchAt, 0.35);
        this.nextT = Math.max(this.nextT, this.switchAt);
      }
    },
    update() {
      if (!Sfx.ready) return;
      this.init();
      if (!this.ctx) return;
      // 主菜单优先交给 MenuBGM 独立音轨；它不可用（源失效/被拦/迟迟无数据）时回落到程序化菜单曲，
      // 避免主页面整片静音（原来这里直接 return，程序化曲目不再排程 → 主页没声）。
      const inMenu = document.getElementById('menu').classList.contains('on');
      const bgmOwns = inMenu && MenuBGM.owns();
      if (inMenu !== this.menuMode) {
        this.menuMode = inMenu;
        this.applyGain(null, 0.35);
      }
      Surf.tick(!inMenu && carState.track === "coast");
      Breeze.tick(!inMenu && (carState.track === "akina" || carState.track === "akina2"));
      if (bgmOwns) { this.setTrack(carState.track); return; }
      this.setTrack(inMenu ? 'menu' : carState.track);
      const ctx = this.ctx;
      const dt16 = 60 / this.bpm / 4;
      if (this.nextT < ctx.currentTime - 0.25) this.nextT = ctx.currentTime + 0.02;
      let guard = 0;
      while (this.nextT < ctx.currentTime + 0.2 && guard++ < 32) {
        if (this.nextT >= this.switchAt) this.playStep(this.step, this.nextT);
        this.nextT += dt16;
        this.step = (this.step + 1) % 64;
      }
    },
    // ---- 音色 ----
    env(t, peak, atk, dec) {
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t + atk + dec);
      return g;
    },
    kick(t, p) {
      const ctx = this.ctx;
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(46, t + 0.13);
      const g = this.env(t, p.kickGain * 0.5, 0.004, 0.2);
      o.connect(g); g.connect(this.out);
      o.start(t); o.stop(t + 0.24);
    },
    noiseHit(t, gain, hp, dec, q) {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = Sfx.noise.buffer;
      src.playbackRate.value = 1;
      const f = ctx.createBiquadFilter();
      f.type = hp > 3000 ? 'highpass' : 'bandpass';
      f.frequency.value = hp; if (q) f.Q.value = q;
      const g = this.env(t, gain, 0.003, dec);
      src.connect(f); f.connect(g); g.connect(this.out);
      src.start(t, Math.random() * 1.2); src.stop(t + dec + 0.06);
    },
    snare(t, p) {
      if (p.snareType === 'rim') this.noiseHit(t, p.snareGain * 0.7, 2100, 0.06, 3);
      else if (p.snareType === 'wood') this.noiseHit(t, p.snareGain * 0.8, 1700, 0.07, 4.5);
      else this.noiseHit(t, p.snareGain, 1500, 0.13, 1.2);
    },
    hat(t, p) { this.noiseHit(t, p.hatGain, 7800, 0.045); },
    tone(t, midi, type, cut, gain, atk, dec) {
      const ctx = this.ctx;
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = midiHz(midi);
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = cut;
      const g = this.env(t, gain, atk, dec);
      o.connect(f); f.connect(g); g.connect(this.out);
      o.start(t); o.stop(t + atk + dec + 0.05);
    },
    bass(t, midi, p) {
      this.tone(t, midi, p.bassWave, p.bassCut, 0.26, 0.008, p.bassLen);
    },
    pad(t, chord, p, dur) {
      chord.forEach((semi, i) => {
        const ctx = this.ctx;
        const o = ctx.createOscillator();
        o.type = p.padWave;
        o.frequency.value = midiHz(p.root + semi);
        o.detune.value = (i % 2 ? 6 : -6);
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = p.padCut;
        const g = ctx.createGain();
        const peak = p.padGain / chord.length;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(peak, t + p.padAttack);
        g.gain.linearRampToValueAtTime(peak * 0.7, t + dur * 0.8);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(f); f.connect(g); g.connect(this.out);
        o.start(t); o.stop(t + dur + 0.05);
      });
    },
    playStep(i, t) {
      const p = this.prof;
      if (!p) return;
      const s16 = i % 16;
      const bar = (i / 16) | 0;
      const chord = p.chords[bar % p.chords.length];
      if (p.kick[s16] === 'x') this.kick(t, p);
      if (p.snare[s16] === 'x') this.snare(t, p);
      if (p.hat[s16] === 'x') this.hat(t, p);
      if (p.bass[s16] === 'x') this.bass(t, p.root + chord[0] + p.bassOct, p);
      if (p.arp && p.arp[s16] === 'x') {
        const n = chord[(s16 + bar) % chord.length] + p.arpOct;
        this.tone(t, p.root + n, p.arpWave, 3200, p.arpGain, 0.006, p.arpDecay);
      }
      if (s16 === 0) this.pad(t, chord, p, (60 / p.bpm) * 4 * 0.98);
    }
  };
