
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
    // 万里长城：大鼓 + 五声音阶，像点将台上的战鼓
    greatwall: {
      bpm: 108, level: 0.34, root: 57,
      chords: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -2, 2]],
      kick: 'x..xx.x.x..xx.x.', snare: '....x.......x.x.', hat: 'x.xxx.xxx.xxx.xx',
      bass: 'x..x..x.x..x..x.', bassOct: -12, bassLen: 0.2, bassWave: 'sawtooth', bassCut: 420,
      arp: 'x..x.x..x.x.x...', arpOct: 12, arpGain: 0.05, arpWave: 'triangle', arpDecay: 0.3,
      padGain: 0.05, padCut: 1200, padAttack: 0.3, padWave: 'sawtooth',
      kickGain: 0.86, snareGain: 0.26, hatGain: 0.07, snareType: 'wood'
    },
    // 沙漠金字塔：弗里吉亚音阶的半音色彩，手鼓切分
    desert: {
      bpm: 112, level: 0.33, root: 52,
      chords: [[0, 4, 7], [1, 5, 8], [0, 4, 7], [-2, 1, 5]],
      kick: 'x..x..x.x...x...', snare: '....x..x....x..x', hat: 'x.xxx.xxx.xxx.xx',
      bass: 'x..x..x.x..x.x..', bassOct: -12, bassLen: 0.16, bassWave: 'sawtooth', bassCut: 460,
      arp: 'xx.x.xx.x.xxx.x.', arpOct: 12, arpGain: 0.046, arpWave: 'sawtooth', arpDecay: 0.18,
      padGain: 0.042, padCut: 1300, padAttack: 0.2, padWave: 'triangle',
      kickGain: 0.82, snareGain: 0.24, hatGain: 0.09, snareType: 'wood'
    },
    // 热带雨林：木鼓律动 + 水滴一样的短琶音
    rainforest: {
      bpm: 116, level: 0.32, root: 55,
      chords: [[0, 3, 7], [3, 7, 10], [-2, 2, 5], [-5, -2, 2]],
      kick: 'x...x..xx...x...', snare: '..x...x...x..x..', hat: 'x.x.xxx.x.x.xxx.',
      bass: 'x.x...x.x.x..x..', bassOct: -12, bassLen: 0.16, bassWave: 'triangle', bassCut: 420,
      arp: 'x.x..x.xx..x.x.x', arpOct: 24, arpGain: 0.036, arpWave: 'sine', arpDecay: 0.14,
      padGain: 0.05, padCut: 1100, padAttack: 0.4, padWave: 'triangle',
      kickGain: 0.78, snareGain: 0.22, hatGain: 0.08, snareType: 'wood'
    },
    // 侏罗纪公园：低沉重拍 + 铜管一样的长和弦
    jurassic: {
      bpm: 104, level: 0.35, root: 50,
      chords: [[0, 4, 7], [-2, 2, 5], [3, 7, 10], [5, 9, 12]],
      kick: 'x.....x.x...x...', snare: '....x.......x...', hat: 'x...x...x.x.x...',
      bass: 'x...x.x.x...x.x.', bassOct: -12, bassLen: 0.28, bassWave: 'sawtooth', bassCut: 320,
      arp: 'x...x...x.x.x...', arpOct: 12, arpGain: 0.05, arpWave: 'sawtooth', arpDecay: 0.34,
      padGain: 0.07, padCut: 1000, padAttack: 0.24, padWave: 'sawtooth',
      kickGain: 0.92, snareGain: 0.3, hatGain: 0.06, snareType: 'noise'
    },
    // 济州岛：海风一样轻快的大调流行电子
    jeju: {
      bpm: 122, level: 0.32, root: 60,
      chords: [[0, 4, 7], [-5, -1, 2], [-3, 0, 4], [-7, -3, 0]],
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.',
      bass: 'x..x..x.x..x..x.', bassOct: -12, bassLen: 0.15, bassWave: 'triangle', bassCut: 560,
      arp: 'x.xx.xx.x.xx.x.x', arpOct: 12, arpGain: 0.046, arpWave: 'triangle', arpDecay: 0.2,
      padGain: 0.046, padCut: 1700, padAttack: 0.2, padWave: 'triangle',
      kickGain: 0.78, snareGain: 0.24, hatGain: 0.1, snareType: 'noise'
    },
    // 洛杉矶：日落合成器浪潮，滚动低音 + 大反拍
    losangeles: {
      bpm: 106, level: 0.34, root: 57,
      chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
      bass: 'xxxxxxxxxxxxxxxx', bassOct: -12, bassLen: 0.1, bassWave: 'sawtooth', bassCut: 520,
      arp: 'x.x.x.x.x.x.x.x.', arpOct: 12, arpGain: 0.042, arpWave: 'square', arpDecay: 0.2,
      padGain: 0.056, padCut: 1500, padAttack: 0.26, padWave: 'sawtooth',
      kickGain: 0.84, snareGain: 0.32, hatGain: 0.08, snareType: 'noise'
    },
    // 加州 1 号公路：公路摇滚味的中速电子，开阔
    pch: {
      bpm: 118, level: 0.32, root: 55,
      chords: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [-5, -1, 2]],
      kick: 'x..x..x.x..x....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx',
      bass: 'x.x.x.xxx.x.x.x.', bassOct: -12, bassLen: 0.15, bassWave: 'sawtooth', bassCut: 480,
      arp: 'x..x..x..x..x.x.', arpOct: 12, arpGain: 0.046, arpWave: 'triangle', arpDecay: 0.26,
      padGain: 0.05, padCut: 1500, padAttack: 0.3, padWave: 'triangle',
      kickGain: 0.8, snareGain: 0.26, hatGain: 0.09, snareType: 'noise'
    },
    // 江南水乡：宫调五声、琵琶式轮指，轻鼓不抢雨声
    jiangnan: {
      bpm: 96, level: 0.32, root: 62,
      chords: [[0, 4, 7], [-3, 0, 4], [-5, 0, 2], [-5, -1, 2]],
      kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x...x...x...x.x.',
      bass: 'x.....x.x...x...', bassOct: -12, bassLen: 0.3, bassWave: 'sine', bassCut: 420,
      arp: 'x.x.xx.xx.x.x.xx', arpOct: 12, arpGain: 0.05, arpWave: 'triangle', arpDecay: 0.34,
      padGain: 0.05, padCut: 1300, padAttack: 0.5, padWave: 'sine',
      kickGain: 0.6, snareGain: 0.18, hatGain: 0.06, snareType: 'rim'
    },
    // 张家界：空灵长音 + 紧密鼓点，越爬越高
    zhangjiajie: {
      bpm: 120, level: 0.33, root: 54,
      chords: [[0, 3, 7], [-4, 0, 3], [-2, 3, 5], [3, 7, 10]],
      kick: 'x...x...x..xx...', snare: '....x.......x..x', hat: 'x.xxx.xxx.xxx.xx',
      bass: 'x.xx..x.x.xx..x.', bassOct: -12, bassLen: 0.15, bassWave: 'sawtooth', bassCut: 460,
      arp: 'x..x..x.x..x.x..', arpOct: 24, arpGain: 0.036, arpWave: 'sine', arpDecay: 0.36,
      padGain: 0.062, padCut: 1500, padAttack: 0.5, padWave: 'triangle',
      kickGain: 0.8, snareGain: 0.26, hatGain: 0.085, snareType: 'noise'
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

  /* ------- 背景歌曲：从 OSS 的 music/ 目录边下边播，菜单和比赛共用一个播放器 ------- */
  // 加歌：文件传到 OSS 的 music/，本地放一份进项目的 music/，执行 python tools/bgm/render.py --list 登记，再在这里加一行。
  const MUSIC_BASE = 'https://dirtrally.wuxianhuanjing.com/';
  const musicURL = (name) => MUSIC_BASE + name + mediaVersion(name);
  const BGM_LIST = [
    { id: 'bgm1', name: '街区夜话', style: '说唱 R&B', url: musicURL('music/bgm1.m4a') },
    { id: 'bgm2', name: '慢热', style: '灵魂 R&B', url: musicURL('music/bgm2.m4a') },
    { id: 'bgm3', name: '老派节拍', style: '嘻哈', url: musicURL('music/bgm3.m4a') },
    { id: 'bgm4', name: '霓虹公路', style: '合成器浪潮', url: musicURL('music/bgm4.m4a') },
    { id: 'bgm5', name: '午夜高架', style: '漂移放克', url: musicURL('music/bgm5.m4a') },
    { id: 'bgm6', name: '破晓弯道', style: '鼓打贝斯', url: musicURL('music/bgm6.m4a') },
    { id: 'bgm7', name: '海岸落日', style: '浩室放克', url: musicURL('music/bgm7.m4a') },
    { id: 'bgm8', name: '燃烧山道', style: '欧陆节拍', url: musicURL('music/bgm8.m4a') },
    { id: 'bgm9', name: '极速霓虹', style: '电子浩室', url: musicURL('music/bgm9.m4a') },
    { id: 'bgm10', name: '红线转速', style: '重型鼓打贝斯', url: musicURL('music/bgm10.m4a') },
    { id: 'bgm11', name: '重踏油门', style: '硬派舞曲', url: musicURL('music/bgm11.m4a') },
    { id: 'bgm12', name: '夜袭环线', style: '巴西放克', url: musicURL('music/bgm12.m4a') },
    { id: 'bgm13', name: '碎拍街区', style: '大碎拍', url: musicURL('music/bgm13.m4a') },
    { id: 'bgm14', name: '钢铁节奏', style: '铁克诺', url: musicURL('music/bgm14.m4a') },
    { id: 'bgm15', name: '热带弯道', style: '拉丁舞曲', url: musicURL('music/bgm15.m4a') },
    { id: 'bgm16', name: '双重陷阱', style: '陷阱节拍', url: musicURL('music/bgm16.m4a') },
    { id: 'bgm17', name: '极光冲刺', style: '出神舞曲', url: musicURL('music/bgm17.m4a') },
    { id: 'bgm18', name: '午夜车库', style: '英式车库', url: musicURL('music/bgm18.m4a') },
    { id: 'bgm19', name: '弹簧底盘', style: '泽西俱乐部', url: musicURL('music/bgm19.m4a') },
    { id: 'bgm20', name: '像素狂飙', style: '游戏机电子', url: musicURL('music/bgm20.m4a') },
    { id: 'bgm21', name: '全场摇摆', style: 'DJ · 越南鼓', url: musicURL('music/bgm21.m4a') },
    { id: 'bgm22', name: '主舞台', style: 'DJ · 大房间', url: musicURL('music/bgm22.m4a') },
    { id: 'bgm23', name: '弹跳引擎', style: 'DJ · 墨尔本弹跳', url: musicURL('music/bgm23.m4a') },
    { id: 'bgm24', name: '电流过载', style: 'DJ · 电音浩室', url: musicURL('music/bgm24.m4a') },
    { id: 'bgm25', name: '未来弹跳', style: 'DJ · 未来浩室', url: musicURL('music/bgm25.m4a') },
    { id: 'bgm26', name: '深夜低音', style: 'DJ · 拍击浩室', url: musicURL('music/bgm26.m4a') },
    { id: 'bgm27', name: '迷幻隧道', style: 'DJ · 迷幻出神', url: musicURL('music/bgm27.m4a') },
    { id: 'bgm28', name: '举起双手', style: 'DJ · 手摇舞曲', url: musicURL('music/bgm28.m4a') },
    { id: 'bgm29', name: '极限狂欢', style: 'DJ · 快乐硬核', url: musicURL('music/bgm29.m4a') },
    { id: 'bgm30', name: '地下仓库', style: 'DJ · 科技浩室', url: musicURL('music/bgm30.m4a') },
    { id: 'bgm31', name: '重低音炮', style: 'DJ · 贝斯浩室', url: musicURL('music/bgm31.m4a') },
    { id: 'bgm32', name: '热浪慢摇', style: 'DJ · 穆巴通', url: musicURL('music/bgm32.m4a') },
    { id: 'bgm33', name: '草原夜色', style: 'DJ · 南非浩室', url: musicURL('music/bgm33.m4a') },
    { id: 'bgm34', name: '日出主场', style: 'DJ · 大气浩室', url: musicURL('music/bgm34.m4a') },
    { id: 'bgm35', name: '迪斯科滤镜', style: 'DJ · 法式浩室', url: musicURL('music/bgm35.m4a') },
    { id: 'bgm36', name: '九零舞厅', style: 'DJ · 欧陆舞曲', url: musicURL('music/bgm36.m4a') },
    { id: 'bgm37', name: '长安夜驰', style: 'DJ · 国风电音', url: musicURL('music/bgm37.m4a') },
    { id: 'bgm38', name: '午夜摇摆', style: 'DJ · 中文慢摇', url: musicURL('music/bgm38.m4a') },
    { id: 'bgm39', name: '低音风暴', style: 'DJ · 回响贝斯', url: musicURL('music/bgm39.m4a') },
    { id: 'bgm40', name: '终场串烧', style: 'DJ · 混音串烧', url: musicURL('music/bgm40.m4a') },
    { id: 'bgm41', name: '踩到底', style: '人声 DJ · 中文', url: musicURL('music/bgm41.m4a') },
    { id: 'bgm42', name: '霓虹不眠', style: '人声 DJ · 中文', url: musicURL('music/bgm42.m4a') },
    { id: 'bgm43', name: 'Redline Heart', style: '人声 DJ · 英语', url: musicURL('music/bgm43.m4a') },
    { id: 'bgm44', name: '밤을 달려', style: '人声 DJ · 韩语', url: musicURL('music/bgm44.m4a') },
    { id: 'bgm45', name: '真夜中の峠', style: '人声 DJ · 日语', url: musicURL('music/bgm45.m4a') },
    { id: 'bgm46', name: 'Fuego en la Pista', style: '人声 DJ · 西班牙语', url: musicURL('music/bgm46.m4a') }
  ];
  const LS_BGM = 'neondrift.bgm.v1';
  const BgmCfg = {
    song: BGM_LIST[0].id,
    loop: 'list',            // list 列表循环 | one 单曲循环
    race: 'map',             // 比赛中放什么：map 地图配乐 | list 背景歌曲
    load() {
      try {
        const o = JSON.parse(localStorage.getItem(LS_BGM) || '{}') || {};
        if (BGM_LIST.some((s) => s.id === o.song)) this.song = o.song;
        if (o.loop === 'one') this.loop = 'one';
        if (o.race === 'list') this.race = 'list';
      } catch (e) {}
    },
    save() { try { localStorage.setItem(LS_BGM, JSON.stringify({ song: this.song, loop: this.loop, race: this.race })); } catch (e) {} }
  };
  BgmCfg.load();

  const BGM_START_SEC = 3;                         // 起播前先攒几秒，刚开头不容易断
  const BGM_RESUME_SEC = 10;                       // 断流暂停后，攒够这么多秒再接着放，免得放一下停一下
  const BGM_RETRY_MS = [6000, 10000, 20000, 30000]; // 一直没有新数据时，隔多久重新连接
  const BGM_ERROR_MS = [1000, 3000, 6000, 15000, 30000]; // 服务器报错时先快速重试：CDN 回源偶尔失败一下，再取就好
  const MenuBGM = {
    el: null, idx: Math.max(0, BGM_LIST.findIndex((s) => s.id === BgmCfg.song)),
    missing: {},             // OSS 上确实没有的歌，切歌时跳过
    failed: false,           // 一首都没有：改放程序生成的配乐
    want: false, playing: false, starting: false,
    hold: false,             // 网络跟不上，已暂停，等缓冲
    pos: 0, end: 0, dataAt: 0, tries: 0, errAt: 0, token: 0, onChange: null,

    song() { return BGM_LIST[this.idx]; },
    // 现在归不归它出声：菜单里总是，比赛里看设置
    takes(inMenu) { return !this.failed && (inMenu || BgmCfg.race === 'list'); },
    changed() { if (this.onChange) this.onChange(); },

    mount() {
      if (this.el) return this.el;
      // 用 <audio> 直接播网址，不走 fetch：CDN 缓存过的文件不带跨域头，fetch 取不到
      const a = document.createElement('audio');
      a.id = 'menuBgm';
      a.preload = 'auto';
      a.volume = 0;
      a.addEventListener('ended', () => { if (BgmCfg.loop === 'one') { this.playing = false; this.pos = 0; a.currentTime = 0; } else this.step(1); });
      a.addEventListener('waiting', () => this.starve());
      a.addEventListener('playing', () => { this.playing = true; this.tries = 0; this.changed(); });
      a.addEventListener('loadedmetadata', () => { if (this.pos > 0.5) a.currentTime = this.pos; });
      a.addEventListener('error', () => this.fault());
      // 切到后台时主循环会停，缓冲够没够得靠这几个事件来看
      for (const t of ['progress', 'canplay', 'canplaythrough']) a.addEventListener(t, () => this.check());
      window.addEventListener('online', () => { if (this.hold || this.errAt) this.reconnect(); });
      const retry = () => { this.starting = false; };   // 浏览器要等第一次点击才准出声
      document.addEventListener('pointerdown', retry, { passive: true });
      document.addEventListener('keydown', retry);
      document.body.appendChild(a);
      this.el = a;
      this.load(this.idx);
      return a;
    },
    load(i, pos) {
      const a = this.mount();
      this.token++;
      this.idx = i;
      this.pos = pos || 0;
      this.end = 0; this.errAt = 0;
      this.dataAt = performance.now();
      this.playing = this.starting = false;
      if (!pos) { this.hold = false; this.tries = 0; }
      a.src = this.song().url;
      a.load();
      this.changed();
    },
    // 换歌，跳过 OSS 上没有的
    step(dir) {
      const n = BGM_LIST.length;
      for (let k = 1; k <= n; k++) {
        const i = (this.idx + k * dir + n * n) % n;
        if (!this.missing[BGM_LIST[i].id]) { this.pick(i); return; }
      }
      this.failed = true;
      this.changed();
    },
    pick(i) {
      BgmCfg.song = BGM_LIST[i].id;
      BgmCfg.save();
      this.load(i);
      this.start();
    },
    // 从当前位置往后已经缓冲了多少秒
    ahead() {
      const a = this.el, b = a.buffered, t = a.currentTime;
      for (let i = 0; i < b.length; i++) if (b.start(i) <= t + 0.3 && b.end(i) >= t) return b.end(i) - t;
      return 0;
    },
    // 缓冲够不够起播：攒够 sec 秒，或者已经到结尾，或者浏览器自己觉得够了、不再往下取
    enough(sec) {
      const a = this.el, ahead = this.ahead();
      return !a.seeking && a.readyState >= 3 &&
        (ahead >= sec || (a.readyState === 4 && a.networkState === 1) || (a.duration > 0 && a.currentTime + ahead >= a.duration - 0.5));
    },
    // 正放着断流了：主动暂停，记下位置
    starve() {
      const a = this.el;
      if (!this.playing || !this.want || a.seeking || a.ended) return;
      this.pos = a.currentTime;
      this.hold = true;
      this.playing = false;
      this.dataAt = performance.now();
      a.pause();
      this.changed();
    },
    // 每帧和每次有新数据时看一眼：缓冲够了就接着放，太久没数据就重连
    check() {
      const a = this.el, now = performance.now();
      if (!a || this.failed) return;
      const ahead = this.ahead(), end = a.currentTime + ahead;
      if (Math.abs(end - this.end) > 0.05) { this.end = end; this.dataAt = now; }
      if (this.hold && !this.errAt && this.enough(BGM_RESUME_SEC)) {
        this.hold = false;
        this.changed();
      }
      const stuck = this.errAt || (this.want && !this.playing && a.readyState < 3) || this.hold;
      const waits = this.errAt ? BGM_ERROR_MS : BGM_RETRY_MS;
      if (stuck && now - (this.errAt || this.dataAt) > waits[Math.min(this.tries, waits.length - 1)]) {
        this.tries++;
        this.reconnect();
      } else if (this.want && !this.playing) this.start();
    },
    reconnect() {
      const at = this.playing ? this.el.currentTime : this.pos;
      this.hold = true;
      this.load(this.idx, at || 0.01);
    },
    // 加载出错：文件不存在就换下一首；其余都当网络问题，留在这首等恢复
    fault() {
      const a = this.el;
      if (!a.error) return;
      if (this.playing) this.pos = a.currentTime;
      this.playing = false;
      this.hold = true;
      this.errAt = performance.now();
      this.changed();
      const token = this.token;
      // 带上独立参数：CDN 会把刚才 <audio> 取到的 404 缓存 1 秒，那份不带跨域头，紧接着查会被浏览器拦下
      fetch(`${this.song().url}&check=${Date.now()}`, { method: 'HEAD', cache: 'no-store' }).then((r) => {
        if (token !== this.token || (r.status !== 404 && r.status !== 403)) return;
        this.missing[this.song().id] = true;
        this.step(1);
      }).catch(() => {});
    },
    start() {
      const a = this.el;
      if (!a || !this.want || this.hold || this.starting || !a.paused || !this.enough(BGM_START_SEC)) return;
      this.starting = true;
      const token = this.token, p = a.play();
      // 还没有点过页面时浏览器会拒绝，等下一次点击再试
      if (p && p.then) p.then(() => { if (token === this.token) this.starting = false; }, (e) => { if (token === this.token && e.name !== 'NotAllowedError') this.starting = false; });
    },
    tick(menuOn, dt) {
      const a = this.mount();
      this.want = Music.on && !Sfx.muted && AudioCfg.music > 0.001 && this.takes(menuOn);
      // 不归它放时立刻掐断，不能和地图配乐叠在一起
      if (!this.want) {
        if (a.volume !== 0) a.volume = 0;
        if (!a.paused) { this.pos = a.currentTime; a.pause(); }
        if (this.playing) { this.playing = false; this.changed(); }
        return;
      }
      if (this.playing && a.readyState < 3) this.starve();
      this.check();
      const target = Math.min(1, AudioCfg.music * (menuOn ? 0.82 : 0.32));   // 比赛中和引擎声差不多响，不盖过它
      const d = typeof dt === 'number' ? Math.max(0, Math.min(0.05, dt)) : 0.016;
      a.volume = Math.abs(target - a.volume) < 0.004 ? target : a.volume + (target - a.volume) * Math.min(1, d * 3.2);
    },
    // 手动切歌（按键和界面按钮）。比赛里正放地图配乐时，切歌就等于改放背景歌曲
    skip(dir) {
      const a = this.mount(), inMenu = $('menu').classList.contains('on');
      if (this.failed) { toast('背景歌曲暂时放不了'); return; }
      if (!Music.on) Music.on = true;
      if (!inMenu && BgmCfg.race === 'map') { this.setRace('list'); if (dir > 0) { this.start(); toast('♪ ' + this.song().name); return; } }
      a.volume = 0;
      this.step(dir);
      toast('♪ ' + this.song().name);
    },
    choose(i) {
      if (this.missing[BGM_LIST[i].id]) { toast('这首歌暂时放不了'); return; }
      if (!Music.on) Music.on = true;
      if (i !== this.idx || !this.playing) { this.mount().volume = 0; this.pick(i); }
    },
    setRace(v) { BgmCfg.race = v; BgmCfg.save(); this.changed(); },
    setLoop(v) { BgmCfg.loop = v; BgmCfg.save(); this.changed(); }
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
    ctx: null, out: null, track: null, prof: null, bpm: 100, on: true, yielded: false,
    nextT: 0, step: 0, level: 0.14, switchAt: 0, volume: 1,
    // 目标增益 = 曲目基准电平 × 用户音乐音量（关闭时静音）；正在放背景歌曲时让出来
    target() {
      if (this.yielded) return 0.0001;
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
      // 背景歌曲（MenuBGM）和程序生成的配乐只响一个；歌一首都拿不到时，菜单也由程序配乐顶上，不会整片静音
      const inMenu = document.getElementById('menu').classList.contains('on');
      const songs = MenuBGM.takes(inMenu);
      if (songs !== this.yielded) {
        this.yielded = songs;
        this.applyGain(null, songs ? 0.05 : 0.35);
      }
      Surf.tick(!inMenu && ["coast", "jeju", "pch"].includes(carState.track));
      Breeze.tick(!inMenu && ["akina", "akina2", "greatwall", "rainforest", "zhangjiajie"].includes(carState.track));
      if (songs) { this.setTrack(carState.track); return; }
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
