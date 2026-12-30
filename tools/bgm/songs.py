# -*- coding: utf-8 -*-
"""五首原创纯音乐。每个函数返回母带前的 2×N 混音和 Song 对象。
音符写法见 synth.melody：'A5/6' = A5 持续 6 个 16 分音符，r 是休止。"""
from synth import *


def cached(fn):
    """同样的参数只合成一次；鼓点另外随机挑几份，免得机关枪似的完全一样。"""
    memo = {}

    def call(*a, **k):
        key = (a, tuple(sorted(k.items())))
        if key not in memo:
            memo[key] = fn(*a, **k)
        return memo[key]
    return call


def variants(make, count=5):
    pool = [make() for _ in range(count)]
    return lambda: pool[rng.integers(count)]


def play_line(s, bus, text, bar, make, gain=1.0, gate=0.92, shift=0, mono=False, human=0.0):
    notes, _ = melody(text)
    prev = end = None
    for at, length, m in notes:
        m += shift
        g = max(0.04, length * s.s16 * gate)
        if mono:
            sig = make(m, g, prev if end is not None and at - end < 0.5 else None)
        else:
            sig = make(m, g)
        s.put(bus, sig, bar + int(at // 16), at % 16, gain, human)
        prev, end = m, at + length


# ======================================================================
# 背景歌曲 4 · 霓虹公路：112 BPM 合成器浪潮，A 小调
# ======================================================================
def neon_highway():
    s = Song(112, 72)
    k, sn, cl = kick(170, 46, 0.26), variants(lambda: snare(185, 0.17)), variants(clap)
    hh, oh = variants(lambda: hat(0.03)), variants(lambda: hat(0.16, 7000, -0.2))
    ss, pl, bs = cached(supersaw), cached(pluck), cached(bass)
    verse = [('A3 C4 E4 B4', 'A1'), ('F3 A3 C4 G4', 'F1'), ('C4 E4 G4 D5', 'C2'), ('G3 B3 D4 A4', 'G1')]
    chorus = [('F3 A3 C4 E4', 'F1'), ('G3 B3 D4 G4', 'G1'), ('E3 G3 B3 D4', 'E1'), ('A3 C4 E4 G4', 'A1'),
              ('F3 A3 C4 E4', 'F1'), ('G3 B3 D4 A4', 'G1'), ('A3 C4 E4 B4', 'A1'), ('A3 C4 E4 A4', 'A1')]
    plan = ['v'] * 24 + ['c'] * 16 + ['v'] * 8 + ['c'] * 16 + ['v'] * 8
    start = {'v': 0, 'c': 24}
    for bar, sec in enumerate(plan):
        prog = verse if sec == 'v' else chorus
        names, root = prog[((bar - start['c']) if sec == 'c' else bar) % len(prog)]
        notes, r = chord(names), midi(root)
        full = 8 <= bar < 40 or 48 <= bar < 68
        for i, m in enumerate(notes):
            s.put('pad', ss(m, 15.6 * s.s16, cut=1500 if sec == 'v' else 2300, a=0.18, d=1.5, s=0.85, r=0.5, voices=5), bar, 0, 0.5)
        arp = notes + [notes[1] + 12, notes[0] + 12]
        order = [0, 2, 1, 3, 2, 4, 3, 5, 4, 2, 3, 1, 2, 0, 3, 2]
        for st in range(16):
            v = 0.95 if st % 4 == 0 else 0.62
            s.put('arp', pl(arp[order[st]] + 12, 0.1, cut=700, env=4200, dec=0.10), bar, st, v)
        if full:
            for st in range(0, 16, 2):
                oct_ = 12 if st in (6, 14) else 0
                s.put('bass', bs(r + oct_, 1.7 * s.s16, cut=240, env=1700, dec=0.13), bar, st, 1.0 if st % 4 == 0 else 0.86)
            if sec == 'c':
                for m in notes:
                    for st, ln in ((0, 5), (6, 5), (12, 3.6)):
                        s.put('stab', ss(m + 12, ln * s.s16 * 0.8, cut=1600, env=3800, dec=0.22, a=0.005, d=0.3, s=0.5, r=0.2), bar, st, 0.5)
        elif bar >= 4:
            s.put('bass', bs(r, 15 * s.s16, cut=220, env=300, dec=0.5), bar, 0, 0.75)
    body = list(range(8, 40)) + list(range(48, 68))
    s.kick_at(lambda: k, body, 'x...x...x...x...')
    s.kick_at(lambda: k, range(4, 8), 'x.......x.......', 0.8)
    s.pattern('snare', sn, body, '....x.......x...')
    s.pattern('snare', cl, list(range(24, 40)) + list(range(48, 64)), '....x.......x...', 0.7)
    s.pattern('hat', hh, body, 'x-o-x-o-x-o-x-oo', 0.8, 0.002)
    s.pattern('hat', oh, list(range(24, 40)) + list(range(48, 64)), '..x...x...x...x.', 0.75)
    for b in (15, 23, 39, 55, 63):
        for st, m in ((8, 50), (10, 50), (11, 47), (12, 45), (14, 41)):
            s.put('tom', tom(m, 0.2, (m - 46) / 12), b, st, 0.75)
    for b in (8, 24, 32, 48, 56, 64):
        s.put('fx', crash(), b, 0, 0.8)
    for b in (22, 46):
        s.put('fx', riser(32 * s.s16), b, 0, 0.75)
    for b in (24, 48):
        s.put('fx', impact(), b, 0, 0.8)

    ld = cached(lead)
    a = ('A5/6 G5/2 F5/4 E5/4 | D5/6 E5/2 D5/4 B4/4 | G5/6 E5/2 D5/4 B4/4 | C5/12 B4/2 C5/2 | '
         'A5/6 G5/2 F5/4 A5/4 | B5/6 A5/2 G5/4 D5/4 | E5/10 D5/2 C5/2 B4/2 | A4/14 r/2')
    b = ('A5/6 G5/2 F5/4 E5/4 | D5/6 E5/2 D5/4 G5/4 | B5/6 G5/2 E5/4 D5/4 | E5/12 G5/2 A5/2 | '
         'C6/6 B5/2 A5/4 F5/4 | B5/6 A5/2 G5/4 D5/4 | E5/6 G5/2 A5/8 | A5/14 r/2')
    for bar, text in ((24, a), (32, b), (48, a), (56, b)):
        play_line(s, 'lead', text, bar, ld, mono=True)
    # 第二遍副歌加低三度 / 六度和声
    har = ('C5/6 B4/2 A4/4 G4/4 | B4/6 C5/2 B4/4 G4/4 | B4/6 B4/2 G4/4 G4/4 | A4/12 G4/2 A4/2 | '
           'C5/6 C5/2 A4/4 C5/4 | D5/6 D5/2 B4/4 B4/4 | C5/10 B4/2 A4/2 G4/2 | E4/14 r/2')
    play_line(s, 'harm', har, 48, ld, mono=True)
    har2 = ('C5/6 B4/2 A4/4 G4/4 | B4/6 C5/2 B4/4 B4/4 | D5/6 B4/2 G4/4 G4/4 | C5/12 C5/2 C5/2 | '
            'E5/6 D5/2 C5/4 A4/4 | D5/6 D5/2 B4/4 B4/4 | C5/6 B4/2 C5/8 | E5/14 r/2')
    play_line(s, 'harm', har2, 56, ld, mono=True)
    # 主歌：钟音小句，留出空隙
    hook = 'r/4 E5/2 G5/2 A5/6 G5/2 | A5/4 E5/4 C5/8 | r/4 E5/2 G5/2 B5/6 G5/2 | D5/4 B4/4 A4/8'
    for bar in (8, 12, 16, 20, 40, 44, 64):
        play_line(s, 'bell', hook, bar, cached(lambda m, g: bell(m, min(g, 0.5))), 0.9)

    d, dl = s.duck(0.55, 0.2), s.duck(0.25, 0.12)
    B = s.bus
    pad = widen(B['pad']) * d * s.auto([(0, 0.6), (8, 1), (40, 1.25), (47, 1.25), (48, 1), (72, 0.8)])
    ab = B['arp'] * d * s.auto([(0, 0.25), (8, 1), (24, 0.7), (40, 0.95), (48, 0.7), (64, 1), (72, 0.5)])
    ab = np.stack([lp(c, 7500) for c in ab])
    ld_ = B['lead'] + 0.42 * widen(B['harm'])
    dry = (0.87 * B['kick'] + 0.96 * B['snare'] + 0.44 * B['hat'] + 0.6 * B['tom'] + 0.50 * B['bass'] * d
           + 0.34 * pad + 0.40 * ab + 0.24 * B['stab'] * d + 0.50 * ld_ * dl + 0.32 * B['bell'] + 0.39 * B['fx'])
    wet = reverb(0.30 * B['snare'] + 0.35 * B['tom'] + 0.15 * pad + 0.16 * ab + 0.22 * ld_ + 0.34 * B['bell'] + 0.14 * B['stab'] * d + 0.12 * B['fx'], 2.3)
    echo = pingpong(0.2 * ld_ + 0.22 * B['bell'] + 0.12 * ab, 3 * s.s16)
    return s, dry + 0.8 * wet + 0.85 * echo, dict(fade_bars=4)


# ======================================================================
# 背景歌曲 5 · 午夜高架：132 BPM 漂移放克，升 F 小调，牛铃主奏
# ======================================================================
def midnight_overpass():
    s = Song(132, 80)
    k = kick(210, 50, 0.2, 0.8, 2.6)
    sn, cl = variants(lambda: snare(210, 0.11, 0.5, 1.1, 0.7)), variants(lambda: clap(0.1))
    hh, oh = variants(lambda: hat(0.022, 8000)), variants(lambda: hat(0.12, 7200, -0.25))
    cb, sb, ss = cached(cowbell), cached(sub808), cached(supersaw)
    roots = [midi('F#1'), midi('F#1'), midi('D1') + 12, midi('C#1') + 12]
    pads = ['F#3 A3 C#4', 'F#3 A3 C#4 E4', 'D3 F#3 A3 C#4', 'C#3 F3 G#3 B3']
    riff = ('F#5/3 F#5/3 E5/2 F#5/3 A5/3 F#5/2 | F#5/3 F#5/3 E5/2 C#5/3 E5/3 E5/2 | '
            'A5/3 A5/3 B5/2 A5/3 F#5/3 D5/2 | G#5/3 G#5/3 F#5/2 F5/3 G#5/3 C#6/2')
    riff2 = ('C#6/3 C#6/3 B5/2 A5/3 B5/3 A5/2 | F#5/3 A5/3 B5/2 C#6/3 E6/3 C#6/2 | '
             'D6/3 D6/3 C#6/2 A5/3 F#5/3 A5/2 | G#5/3 B5/3 G#5/2 F5/3 G#5/3 F5/2')
    drops = list(range(8, 24)) + list(range(32, 48)) + list(range(56, 76))
    quiet = [b for b in range(80) if b not in drops]
    for bar in range(0, 80, 4):
        line = riff2 if bar in (16, 20, 40, 44, 64, 68) else riff
        play_line(s, 'bell', line, bar, lambda m, g: cb(m, 0.15), 1.0, human=0.002)
        if 40 <= bar < 48 or 60 <= bar < 76:
            play_line(s, 'bell2', line, bar, lambda m, g: cb(m - 12, 0.1), 0.8)
    for bar in range(80):
        i = bar % 4
        for m in chord(pads[i]):
            s.put('pad', ss(m, 15.7 * s.s16, cut=900, a=0.25, d=2, s=0.9, r=0.4, voices=5, det=0.22), bar, 0, 0.5)
        if bar in drops:
            r = roots[i]
            fill = bar % 8 == 7
            for st, ln, up in ((0, 5.5, 0), (6, 3.6, 0), (10, 3.6, 0), (14, 1.8, 12 if fill else 0)):
                s.put('sub', sb(r + up, ln * s.s16), bar, st, 1.0)
        elif bar >= 4:
            s.put('sub', sb(roots[i], 14 * s.s16, drive=1.6), bar, 0, 0.6)
    s.kick_at(lambda: k, drops, 'x...x...x...x..o' + 'x...x...x...x.x.')
    s.kick_at(lambda: k, [b for b in quiet if 48 <= b < 56], 'x.......x.......', 0.7)
    s.pattern('snare', cl, drops, '....x.......x...')
    s.pattern('snare', sn, drops, '....x.......x...' + '....x.......x..o', 0.8)
    s.pattern('hat', hh, drops, 'x-oxx-o-x-oxx-ox' + 'x-o-x-oxx-oxxxxx', 0.8, 0.002)
    s.pattern('hat', oh, drops, '..x...x...x...x.', 0.85)
    s.pattern('hat', hh, [b for b in quiet if b >= 4], 'x...x...x...x...', 0.5)
    for b in (7, 31, 55):
        for st in range(8, 16):
            s.put('snare', sn(), b, st, 0.35 + 0.08 * (st - 8))
        s.put('fx', riser(32 * s.s16, 300, 11000), b - 1, 0, 0.9)
    for b in (8, 32, 56):
        s.put('fx', impact(), b, 0, 1.0)
    for b in (8, 16, 32, 40, 56, 64, 72):
        s.put('fx', crash(), b, 0, 0.75)
    # 间奏的冷色长音
    solo = 'C#5/8 A4/8 | F#4/12 G#4/4 | A4/8 F#4/8 | G#4/16'
    for bar in (24, 28, 48, 52):
        play_line(s, 'lead', solo, bar, cached(lead), mono=True)

    d = s.duck(0.75, 0.17)
    B = s.bus
    cow = B['bell'] + 0.0
    cut = s.auto([(0, 0), (7.9, 1), (8, 1), (24, 1), (24.1, 0.35), (31.9, 1), (48, 1), (48.1, 0.3), (55.9, 1), (76, 1), (80, 0.2)])
    dark = np.stack([lp(c, 1500) for c in cow])
    cow = cow * cut + dark * (1 - cut) * 1.3
    low = np.stack([np.tanh(c) for c in B['sub'] * 1.2]) * d
    pad = widen(B['pad']) * d * s.auto([(0, 1.3), (8, 0.8), (24, 1.4), (32, 0.8), (48, 1.4), (56, 0.8), (76, 1.2)])
    dry = (0.83 * B['kick'] + 0.75 * B['snare'] + 0.46 * B['hat'] + 0.50 * low + 0.56 * cow * s.duck(0.25, 0.1)
           + 0.24 * B['bell2'] + 0.34 * pad + 0.38 * B['lead'] + 0.47 * B['fx'])
    dry = np.tanh(dry * 1.25) / 1.25
    wet = reverb(0.18 * B['snare'] + 0.24 * cow + 0.22 * pad + 0.32 * B['lead'] + 0.12 * B['fx'], 1.9, 3400)
    echo = pingpong(0.24 * cow + 0.26 * B['lead'], 3 * s.s16, 0.38, 5, 2600)
    return s, dry + 0.75 * wet + 0.75 * echo, dict(fade_bars=3)


# ======================================================================
# 背景歌曲 6 · 破晓弯道：172 BPM 流动鼓打贝斯，D 小调
# ======================================================================
def dawn_corner():
    s = Song(172, 104)
    k, sn = kick(200, 54, 0.15, 0.7, 1.8), variants(lambda: snare(205, 0.12, 0.8, 1.0, 0.6))
    gs = variants(lambda: snare(230, 0.05, 0.4, 0.7, 0.2))
    hh, rd = variants(lambda: hat(0.025, 7800)), variants(lambda: hat(0.11, 6200, 0.3))
    ep, rs, ss, bl = cached(epiano), cached(reese), cached(supersaw), cached(bell)
    prog = [('Bb2 F3 A3 D4', 'Bb1'), ('C3 G3 A3 E4', 'C2'), ('A2 G3 C4 E4', 'A1'), ('D3 A3 C4 F4', 'D2')]
    prog2 = [('G2 F3 Bb3 D4', 'G1'), ('A2 G3 C4 E4', 'A1'), ('Bb2 F3 A3 D4', 'Bb1'), ('C3 G3 Bb3 E4', 'C2')]
    drop = list(range(16, 48)) + list(range(64, 96))
    for bar in range(104):
        half = bar // 2                                    # 和弦两小节一换，听起来是半速的舒展
        block = prog2 if 32 <= bar < 48 or 80 <= bar < 96 else prog
        names, root = block[half % 4]
        notes = chord(names)
        if bar % 2 == 0:
            for m in notes[1:] + [notes[1] + 12]:
                s.put('pad', ss(m + 12, 31 * s.s16, cut=1900, a=0.5, d=3, s=0.9, r=0.9, voices=5), bar, 0, 0.4)
            for j, m in enumerate(notes):
                s.put('keys', ep(m + (12 if m < 50 else 0), 11 * s.s16, 0.8, p=(j - 1.5) * 0.25), bar, j * 0.12, 0.8)
                s.put('keys', ep(m + (12 if m < 50 else 0), 5 * s.s16, 0.55, p=(j - 1.5) * 0.25), bar, 14 + j * 0.1, 0.7)
        else:
            for j, m in enumerate(notes[1:]):
                s.put('keys', ep(m + 12, 5 * s.s16, 0.5, p=(j - 1) * 0.35), bar, 6 + j * 2, 0.6)
        if bar in drop:
            r = midi(root)
            if bar % 2 == 0:
                s.put('bass', rs(r, 9.5 * s.s16), bar, 0)
                s.put('bass', rs(r, 4.5 * s.s16), bar, 11)
            else:
                s.put('bass', rs(r, 6.5 * s.s16), bar, 0)
                s.put('bass', rs(r + 7 if half % 4 != 1 else r - 5, 3.5 * s.s16), bar, 8)
                s.put('bass', rs(r + 12, 2.5 * s.s16), bar, 13, 0.8)
        elif 8 <= bar:
            if bar % 2 == 0:
                s.put('bass', rs(midi(root), 30 * s.s16, cut=200), bar, 0, 0.5)
    s.kick_at(lambda: k, drop, 'x.........x.....' + 'x.x.......x.....')
    s.pattern('snare', sn, drop, '....x.......x...')
    s.pattern('ghost', gs, drop, '.......o.-.....-' + '.-.....o.-....o-', 0.8, 0.002)
    s.pattern('hat', hh, drop, 'x-o-x-ooo-o-x-o-', 0.85, 0.0015)
    s.pattern('hat', rd, list(range(32, 48)) + list(range(64, 96)), 'x...x...x...x...', 0.8)
    s.pattern('hat', hh, range(8, 16), 'x.-.o.-.x.-.o.-.', 0.6)
    s.pattern('hat', hh, range(56, 64), 'x.-.o.-.x.-.o.-.', 0.6)
    for b in (15, 31, 47, 63, 79):
        for st, v in ((8, .5), (10, .6), (11, .45), (12, .8), (13, .6), (14, .9), (15, .8)):
            s.put('snare', sn(), b, st, v * 0.8)
    for b in (16, 32, 64, 80, 96):
        s.put('fx', crash(1.4), b, 0, 0.8)
    for b in (12, 60):
        s.put('fx', riser(64 * s.s16, 300, 9000), b, 0, 0.7)
    for b in (16, 64):
        s.put('fx', impact(), b, 0, 0.9)
    # 旋律用两小节一句的长线条
    one = ('D5/6 F5/6 A5/4 | G5/6 F5/2 E5/4 C5/4 | E5/6 G5/6 C6/4 | A5/12 G5/4 | '
           'G5/6 E5/6 C5/4 | E5/6 D5/2 C5/4 A4/4 | A4/6 D5/6 F5/4 | E5/8 D5/8')
    two = ('Bb5/6 A5/2 F5/4 D5/4 | F5/12 G5/4 | G5/6 E5/2 C5/4 E5/4 | A5/12 G5/4 | '
           'F5/6 A5/2 D6/4 C6/4 | A5/12 F5/4 | G5/6 Bb5/2 C6/4 E6/4 | D6/10 C6/6')
    soft = cached(lambda m, g, prev=None: lead(m, g, prev, cut=2600, kind='square', vib=0.2, a=0.02, sub=0.15))
    for bar in (24, 48, 56, 64, 72):
        play_line(s, 'bell', one, bar, lambda m, g: bl(m, 0.25), 0.9)
    for bar in (32, 40, 80, 88):
        play_line(s, 'lead', two, bar, soft, mono=True)
    for bar in (64, 72):
        play_line(s, 'lead', one, bar, soft, 0.85, mono=True)

    d = s.duck(0.6, 0.13)
    B = s.bus
    pad = widen(np.stack([hp(c, 220) for c in B['pad']])) * d * s.auto([(0, 0.4), (16, 1), (48, 1.3), (64, 1), (96, 1), (104, 0.8)])
    drums = compress(0.78 * B['kick'] + 0.96 * B['snare'] + 0.59 * B['ghost'] + 0.48 * B['hat'], -12, 3, 0.01, 0.08)
    dry = (drums + 0.48 * B['bass'] * d + 0.30 * pad + 0.50 * B['keys'] * s.duck(0.3, 0.13) + 0.32 * B['bell'] + 0.40 * B['lead'] + 0.39 * B['fx'])
    wet = reverb(0.15 * B['snare'] + 0.1 * B['ghost'] + 0.2 * pad + 0.22 * B['keys'] + 0.34 * B['bell'] + 0.28 * B['lead'] + 0.14 * B['fx'], 2.8, 4800)
    echo = pingpong(0.2 * B['bell'] + 0.2 * B['lead'] + 0.07 * B['keys'], 6 * s.s16)
    return s, dry + 0.85 * wet + 0.85 * echo, dict(fade_bars=6)


# ======================================================================
# 背景歌曲 7 · 海岸落日：120 BPM 浩室放克，F 小调，切分和弦 + 跳跃贝斯
# ======================================================================
def coast_sunset():
    s = Song(120, 72, swing=0.14)
    k, cl = kick(180, 50, 0.22, 0.6, 1.8), variants(clap)
    hh, oh = variants(lambda: hat(0.026, 7800)), variants(lambda: hat(0.13, 6800, -0.2))
    sh = variants(lambda: hat(0.05, 9500, 0.45))
    ss, ep, bs, pl = cached(supersaw), cached(epiano), cached(bass), cached(pluck)
    prog = [('Db3 F3 Ab3 C4 Eb4', 'Db2'), ('Eb3 G3 Bb3 C4 F4', 'Eb2'), ('C3 Eb3 G3 Bb3 D4', 'C2'), ('F3 Ab3 C4 Eb4 G4', 'F1')]
    prog2 = [('Db3 F3 Ab3 C4 Eb4', 'Db2'), ('Bb2 Db3 F3 Ab3 C4', 'Bb1'), ('C3 E3 G3 Bb3 Db4', 'C2'), ('F3 Ab3 C4 Eb4 G4', 'F1')]
    groove = [(0, 1.6, 0), (3, 0.8, 12), (4, 1.4, 0), (7, 0.8, 7), (8, 1.0, 12), (10, 1.6, 0), (13, 0.8, 10), (14, 1.6, 12)]
    main = list(range(8, 40)) + list(range(48, 68))
    hooks = list(range(24, 40)) + list(range(48, 64))
    for bar in range(72):
        names, root = (prog2 if bar in hooks and bar % 8 >= 4 else prog)[bar % 4]
        notes, r = chord(names), midi(root)
        stabs = ((0, 2.4), (3, 1.4), (6, 2.6), (10, 1.4), (12, 3.2)) if bar % 2 == 0 else ((0, 2.4), (3, 1.4), (6, 2.6), (9, 1.2), (11, 1.4), (14, 1.8))
        for m in notes[1:]:
            for st, ln in stabs:
                s.put('stab', ss(m + 12, ln * s.s16 * 0.8, cut=1500, env=3600, dec=0.14, a=0.004, d=0.25, s=0.55, r=0.1, voices=5), bar, st, 0.45)
        for j, m in enumerate(notes):
            s.put('keys', ep(m, 7 * s.s16, 0.75, p=(j - 2) * 0.2), bar, 0, 0.6)
            s.put('keys', ep(m, 4 * s.s16, 0.55, p=(j - 2) * 0.2), bar, 10, 0.5)
        if bar in main:
            for st, ln, up in groove:
                s.put('bass', bs(r + up, ln * s.s16, cut=280, env=2600, dec=0.08, q=1.8, drive=1.8), bar, st, 1.0 if up == 0 else 0.78)
        elif bar >= 40:
            s.put('bass', bs(r, 14 * s.s16, cut=240, env=300, dec=0.6), bar, 0, 0.7)
        if bar in hooks:
            top = [notes[2] + 24, notes[3] + 24]
            for m in top:
                s.put('str', ss(m, 15.5 * s.s16, cut=5200, a=0.12, d=2, s=0.9, r=0.35, voices=5, det=0.12), bar, 0, 0.4)
    s.kick_at(lambda: k, main, 'x...x...x...x...')
    s.kick_at(lambda: k, range(4, 8), 'x...x...x...x...', 0.75)
    s.pattern('snare', cl, main, '....x.......x...')
    s.pattern('hat', oh, main, '..x...x...x...x.', 0.9)
    s.pattern('hat', hh, main, 'x--ox--ox--ox-oo', 0.7, 0.002)
    s.pattern('hat', sh, hooks, 'xoxoxoxoxoxoxoxo', 0.45, 0.002)
    s.pattern('hat', hh, range(44, 48), 'x-o-x-o-x-o-x-o-', 0.6)
    for b in (23, 47):
        for st in range(0, 16):
            s.put('snare', cl(), b, st, 0.12 + 0.045 * st)
        s.put('fx', riser(32 * s.s16), b - 1, 0, 0.8)
    for b in (8, 24, 32, 48, 56, 64):
        s.put('fx', crash(), b, 0, 0.7)
    # 主奏带一点人声似的共振
    def talk(m, g, prev=None):
        x = lead(m, g, prev, cut=6000, vib=0.2, a=0.012, sub=0.5)
        n = x.shape[1]
        f1 = 420 + 420 * np.sin(np.pi * np.clip(np.arange(n) / (0.32 * SR), 0, 1))
        mono = x[0]
        v = mono - sweep_lp(mono, f1 * 0.7, 0.7) * 0.55
        return pan((sweep_lp(v, f1 * 3.1, 3.2) + 0.5 * bp(mono, 2200, 3200, 1)) * 0.8, 0)
    talk = cached(talk)
    verse = ('r/6 C5/2 Eb5/3 F5/3 Eb5/2 | G5/4 F5/2 Eb5/4 C5/6 | r/6 Bb4/2 C5/3 Eb5/3 G5/2 | F5/6 Eb5/2 C5/8')
    hook = ('F5/3 F5/3 Ab5/4 G5/2 F5/4 | G5/3 G5/3 Bb5/4 G5/2 F5/4 | Eb5/3 Eb5/3 G5/4 F5/2 Eb5/4 | F5/3 Eb5/3 C5/8 r/2 | '
            'F5/3 F5/3 Ab5/4 C6/2 Ab5/4 | Bb5/3 Ab5/3 F5/4 Ab5/2 F5/4 | G5/3 E5/3 C5/4 E5/2 G5/4 | F5/12 r/4')
    for bar in (16, 20, 40, 44):
        play_line(s, 'lead', verse, bar, talk, 0.85, mono=True)
    for bar in (24, 32, 48, 56):
        play_line(s, 'lead', hook, bar, talk, mono=True)
    for bar in list(range(8, 24)) + list(range(48, 68)):
        notes = chord(prog[bar % 4][0])
        for st, i in ((2, 3), (5, 4), (8, 2), (11, 3), (13, 4), (15, 1)):
            s.put('clav', pl(notes[i] + 12, 0.06, cut=500, env=5200, dec=0.045, kind='pulse', r=0.08, q=2.2, p=0.45 if st % 2 else -0.45), bar, st, 0.7)

    d = s.duck(0.72, 0.21)
    B = s.bus
    # 开头和间奏把和弦闷住，再慢慢打开
    o = s.auto([(0, 0), (8, 0.55), (16, 0.75), (24, 1), (40, 1), (40.1, 0.15), (48, 1), (68, 1), (72, 0.3)])
    dull = np.stack([lp(c, 750) for c in B['stab']])
    stab = (B['stab'] * o + dull * (1 - o) * 1.4) * d
    dry = (0.83 * B['kick'] + 0.90 * B['snare'] + 0.49 * B['hat'] + 0.48 * B['bass'] * s.duck(0.45, 0.14) + 0.40 * widen(stab)
           + 0.24 * B['keys'] * d + 0.13 * B['str'] * d + 0.62 * B['lead'] + 0.26 * B['clav'] + 0.36 * B['fx'])
    wet = reverb(0.2 * B['snare'] + 0.14 * stab + 0.14 * B['str'] + 0.22 * B['lead'] + 0.12 * B['clav'] + 0.1 * B['keys'] + 0.1 * B['fx'], 1.7, 5200)
    echo = pingpong(0.24 * B['lead'] + 0.14 * B['clav'], 3 * s.s16, 0.36, 5)
    return s, dry + 0.75 * wet + 0.8 * echo, dict(fade_bars=4)


# ======================================================================
# 背景歌曲 8 · 燃烧山道：154 BPM 欧陆节拍，E 小调
# ======================================================================
def burning_pass():
    s = Song(154, 96)
    k, sn = kick(200, 52, 0.17, 0.9, 2.0), variants(lambda: snare(200, 0.13, 0.7, 1.0, 0.6))
    cl, hh, oh = variants(clap), variants(lambda: hat(0.024, 8000)), variants(lambda: hat(0.11, 7000, -0.15))
    ss, bs, pl = cached(supersaw), cached(bass), cached(pluck)
    riffp = [('E3 G3 B3', 'E1'), ('C3 E3 G3', 'C2'), ('D3 F#3 A3', 'D2'), ('E3 G3 B3', 'E1'),
             ('A3 C4 E4', 'A1'), ('C3 E3 G3', 'C2'), ('D3 F#3 A3', 'D2'), ('B2 D#3 F#3 A3', 'B1')]
    verse = [('E3 G3 B3', 'E1'), ('E3 G3 B3', 'E1'), ('C3 E3 G3', 'C2'), ('D3 F#3 A3', 'D2'),
             ('E3 G3 B3', 'E1'), ('G3 B3 D4', 'G1'), ('A3 C4 E4', 'A1'), ('B2 D#3 F#3 A3', 'B1')]
    chorus = [('C3 E3 G3', 'C2'), ('D3 F#3 A3', 'D2'), ('B2 D3 F#3', 'B1'), ('E3 G3 B3', 'E1'),
              ('C3 E3 G3', 'C2'), ('D3 F#3 A3', 'D2'), ('E3 G3 B3', 'E1'), ('E3 G3 B3', 'E1')]
    # 8 小节一段：前奏 / 引子句 / 主歌 / 副歌
    form = ['intro', 'riff', 'verse', 'verse', 'build', 'chorus', 'chorus', 'riff', 'build', 'chorus', 'chorus', 'riff']
    table_ = {'intro': riffp, 'riff': riffp, 'verse': verse, 'build': verse, 'chorus': chorus}
    riff = ('E5/2 G5/2 B5/2 G5/2 E5/2 B5/2 A5/2 G5/2 | G5/2 E5/2 C5/2 E5/2 G5/4 A5/2 B5/2 | A5/2 F#5/2 D5/2 F#5/2 A5/2 D6/2 C6/2 A5/2 | B5/6 G5/2 E5/8 | '
            'C6/2 A5/2 E5/2 A5/2 C6/4 B5/2 A5/2 | G5/2 E5/2 C5/2 E5/2 G5/4 E5/2 G5/2 | F#5/2 A5/2 D6/2 A5/2 F#5/2 A5/2 G5/2 F#5/2 | D#5/4 F#5/4 A5/4 B5/4')
    song = ('G5/6 E5/2 C5/4 E5/4 | F#5/6 A5/2 F#5/4 D5/4 | D5/4 F#5/4 B5/6 A5/2 | G5/12 F#5/2 G5/2 | '
            'E5/4 G5/4 C6/6 B5/2 | A5/6 F#5/2 D5/4 A5/4 | B5/12 A5/2 G5/2 | E5/14 r/2')
    song2 = ('G5/6 E5/2 C5/4 E5/4 | F#5/6 A5/2 F#5/4 D5/4 | D5/4 F#5/4 B5/6 A5/2 | G5/12 A5/2 B5/2 | '
             'C6/6 B5/2 G5/4 C6/4 | D6/6 C6/2 A5/4 D6/4 | E6/12 D6/2 B5/2 | E6/14 r/2')
    calm = ('r/4 B4/4 E5/4 F#5/4 | G5/6 F#5/2 E5/4 B4/4 | r/4 C5/4 E5/4 G5/4 | F#5/6 E5/2 D5/8 | '
            'r/4 E5/4 G5/4 A5/4 | B5/6 A5/2 G5/4 D5/4 | C5/4 E5/4 A5/4 G5/4 | F#5/8 D#5/8')
    ld = cached(lambda m, g, prev=None: lead(m, g, prev, cut=5200, vib=0.2))
    brass = cached(lambda m, g: supersaw(m, g, cut=900, env=5200, dec=0.18, a=0.012, d=0.3, s=0.6, r=0.12, voices=5, scoop=0.6))
    n_ch = 0
    for sec, name in enumerate(form):
        b0 = sec * 8
        for j in range(8):
            bar = b0 + j
            names, root = table_[name][j]
            notes, r = chord(names), midi(root)
            for m in notes:
                s.put('pad', ss(m + 12, 15.6 * s.s16, cut=2000, a=0.06, d=1.2, s=0.85, r=0.25, voices=5), bar, 0, 0.42)
            if name != 'intro' or j >= 4:
                for st in range(16):                       # 欧陆节拍的标志：根音在正拍，八度在反拍来回跳
                    if st % 4 == 0:
                        continue
                    up = 12 if st % 4 == 2 else 0
                    s.put('bass', bs(r + up, 0.85 * s.s16, cut=320, env=2300, dec=0.07, r=0.03), bar, st, 1.0 if up else 0.8)
            if name in ('riff', 'chorus'):
                for st, ln in ((0, 2.4), (3, 2.4), (6, 1.6), (10, 1.4), (12, 3)):
                    for m in notes:
                        s.put('brass', brass(m + 12, ln * s.s16 * 0.8), bar, st, 0.42)
            if name in ('verse', 'build', 'chorus'):
                for st in range(16):
                    seq = notes[:3] + [notes[0] + 12]
                    s.put('arp', pl(seq[[0, 1, 2, 3, 2, 1, 2, 3][st % 8]] + 24, 0.05, cut=900, env=4200, dec=0.05, r=0.1, p=0.4 if st % 2 else -0.4), bar, st, 0.9 if st % 4 == 0 else 0.55)
        if name == 'riff' or name == 'intro':
            play_line(s, 'lead', riff, b0, ld, mono=False, gate=0.85)
        elif name == 'chorus':
            play_line(s, 'lead', song2 if n_ch % 2 else song, b0, ld, mono=True)
            if n_ch >= 2:
                play_line(s, 'high', song2 if n_ch % 2 else song, b0, ld, mono=True, shift=12)
            n_ch += 1
        else:
            play_line(s, 'soft', calm, b0, cached(lambda m, g, prev=None: lead(m, g, prev, cut=2400, kind='square', a=0.015, sub=0.2)), mono=True)
        s.put('fx', crash(), b0, 0, 0.8 if sec else 0.4)
    body = [b for b in range(4, 96) if form[b // 8] != 'build']
    build = [b for b in range(96) if form[b // 8] == 'build']
    s.kick_at(lambda: k, body + build, 'x...x...x...x...')
    s.pattern('snare', sn, body, '....x.......x...')
    s.pattern('snare', cl, body, '....x.......x...', 0.6)
    s.pattern('hat', oh, body + build, '..x...x...x...x.')
    s.pattern('hat', hh, body, 'x-ooxo-ox-ooxo-o', 0.6, 0.0015)
    for b in build[4:8] + build[12:16]:                    # 副歌前的军鼓渐强
        p = (b % 8) - 4
        for st in range(0, 16, 4 if p == 0 else 2 if p < 3 else 1):
            s.put('snare', sn(), b, st, 0.3 + 0.13 * p + 0.012 * st)
    for b in (38, 70):
        s.put('fx', riser(32 * s.s16, 400, 11000), b, 0, 0.8)
    for b in (8, 40, 72):
        s.put('fx', impact(), b, 0, 0.8)
    for b in (15, 31, 55, 63, 87):
        for st, m in ((8, 53), (9, 53), (10, 50), (11, 50), (12, 46), (13, 46), (14, 41)):
            s.put('tom', tom(m, 0.13, (m - 47) / 12), b, st, 0.6)

    d = s.duck(0.6, 0.14)
    B = s.bus
    pad = widen(B['pad']) * d
    ld_ = B['lead'] + 0.28 * B['high']
    dry = (0.83 * B['kick'] + 0.81 * B['snare'] + 0.44 * B['hat'] + 0.5 * B['tom'] + 0.48 * B['bass'] * s.duck(0.3, 0.08) + 0.26 * pad
           + 0.32 * B['brass'] * d + 0.22 * B['arp'] * d + 0.50 * ld_ * s.duck(0.2, 0.08) + 0.44 * B['soft'] + 0.36 * B['fx'])
    wet = reverb(0.18 * B['snare'] + 0.22 * B['tom'] + 0.12 * pad + 0.12 * B['brass'] + 0.12 * B['arp'] + 0.2 * ld_ + 0.26 * B['soft'] + 0.1 * B['fx'], 1.8, 4600)
    echo = pingpong(0.2 * ld_ + 0.22 * B['soft'] + 0.08 * B['arp'], 3 * s.s16, 0.36, 5)
    return s, dry + 0.75 * wet + 0.8 * echo, dict(fade_bars=4)


SONGS = {'bgm4': neon_highway, 'bgm5': midnight_overpass, 'bgm6': dawn_corner, 'bgm7': coast_sunset, 'bgm8': burning_pass}
