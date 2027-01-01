# -*- coding: utf-8 -*-
"""十二首节奏向的原创纯音乐（bgm9～bgm20）。每首换一种舞曲节奏型，鼓和贝斯是主角。
写法和 songs.py 一样，只是把铺和弦、走贝斯、过门、混音这些重复活收成了小工具。"""
from synth import *
from songs import cached, variants, play_line


# 节奏优先：鼓整体提上来，旋律和铺底退半步。逐首的音量在各自的 mix 里，这里是统一的倍数
PUNCH = {'kick': 1.0, 'kick2': 1.0, 'snare': 1.45, 'ghost': 1.5, 'hat': 1.7, 'perc': 1.6, 'tom': 1.35, 'fx': 1.0,
         'bass': 0.95, 'sub': 0.95, 'rumble': 0.9, 'acid': 1.0, 'wob': 1.0, 'stab': 1.05, 'brass': 1.05, 'gate': 1.05, 'pad': 0.75}


class Track(Song):
    """音轨用单精度存，混完一轨就释放，一首歌约占 1GB 以内。form 是 [(段名, 小节数), …]。"""

    def __init__(self, bpm, form, swing=0.0):
        super().__init__(bpm, sum(n for _, n in form), swing)
        self.form, at = [], 0
        for name, n in form:
            self.form.append((name, at, n))
            at += n

    def put(self, bus, sig, bar, step=0.0, gain=1.0, human=0.0):
        if bus not in self.bus:
            self.bus[bus] = np.zeros((2, self.n), np.float32)
        super().put(bus, sig, bar, step, gain, human)

    def at(self, *names):
        """这些段落的全部小节。"""
        return [b for name, a, n in self.form if name in names for b in range(a, a + n)]

    def starts(self, name, every=8):
        """这个段落里每隔几小节的起点。"""
        return [b for nm, a, n in self.form if nm == name for b in range(a, a + n, every)]

    # ---- 编曲
    def comp(self, bus, make, prog, bars, hits, gain=0.45, up=0, every=1):
        """和弦：hits 每小节一组 [(起点, 长度), …]，多组就轮着来。"""
        for bar in bars:
            for st, ln in hits[bar % len(hits)]:
                for m in chord(prog[(bar // every) % len(prog)][0]):
                    self.put(bus, make(m + up, round(ln * self.s16, 4)), bar, st, gain)

    def low(self, bus, make, prog, bars, pats, gain=1.0, every=1):
        """贝斯：pats 每小节一组 [(起点, 长度, 离根音几个半音), …]。"""
        for bar in bars:
            root = midi(prog[(bar // every) % len(prog)][1])
            for st, ln, iv in pats[bar % len(pats)]:
                self.put(bus, make(root + iv, round(ln * self.s16, 4)), bar, st, gain)

    def line(self, bus, text, starts, make, gain=1.0, **k):
        assert melody(text)[1] % 16 == 0, (bus, melody(text)[1], text)
        for b in starts:
            play_line(self, bus, text, b, make, gain, **k)

    def arp(self, bus, make, prog, bars, order, gain=0.8, up=12, every=1, accent=4):
        """十六分琶音：order 是和弦音序号，超出就往上翻八度，None 是空拍。"""
        for bar in bars:
            notes = chord(prog[(bar // every) % len(prog)][0])
            for st in range(16):
                i = order[st % len(order)]
                if i is None:
                    continue
                m = notes[i % len(notes)] + 12 * (i // len(notes)) + up
                self.put(bus, make(m), bar, st, gain * (1 if st % accent == 0 else 0.68))

    def roll(self, make, bar, bars=1, bus='snare', top=0.95):
        """军鼓滚奏：越来越密、越来越响。"""
        for j in range(bars):
            left = bars - j
            for st in range(0, 16, 4 if left > 2 else 2 if left == 2 else 1):
                self.put(bus, make(), bar + j, st, top * (0.25 + 0.75 * (j * 16 + st) / (bars * 16)))

    def drop(self, bars, rise=2):
        """落点：之前上升噪声，落下那一拍重击加镲。"""
        for b in bars:
            if b >= rise:
                self.put('fx', riser(rise * 16 * self.s16, 350, 11000), b - rise, 0, 0.75)
            self.put('fx', impact(), b, 0, 0.9)
            self.put('fx', crash(), b, 0, 0.75)

    def toms(self, bars, hits=((8, 52), (10, 52), (11, 48), (12, 48), (14, 43), (15, 43))):
        for b in bars:
            for st, m in hits:
                self.put('tom', tom(m, 0.15, (m - 47) / 10), b, st, 0.7)

    # ---- 混音
    def mix(self, rows, room=(1.8, 4400), echo=(3, 0.36, 5), rel=0.16, drive=0.0, autos=None, filt=None, wide=(), gaps=(), fade=4):
        """rows：{轨: (音量, 让位深度, 混响, 回声)}。
        autos：{轨: 音量曲线}；filt：{轨: (截止频率, 开合曲线)}，0 全闷、1 全开；
        gaps：落点所在小节，前一拍除了效果声全部抽空，落下来才有冲劲。"""
        missing = set(self.bus) ^ set(rows)
        assert not missing, missing
        dry, wet, ec = (np.zeros((2, self.n), np.float32) for _ in range(3))
        hole = np.ones(self.n, np.float32)
        for b in gaps:
            a, e, r = int(self.t(b - 1, 12) * SR), int(self.t(b) * SR), 200
            hole[a:e] = 0
            hole[a - r:a] = np.linspace(1, 0, r)
        for bus, (g, dk, rv, eo) in rows.items():
            x = self.bus.pop(bus) * (g * PUNCH.get(bus, 0.85))
            self.level = getattr(self, 'level', {})
            if dk:
                x = x * self.duck(min(dk * 1.25, 0.85), rel)
            if bus in (filt or {}):
                f, pts = filt[bus]
                o = np.clip(self.auto(pts), 0, 1)
                x = x * o + np.stack([lp(c, f) for c in x]) * (1 - o) * 1.3
            if bus in (autos or {}):
                x = x * self.auto(autos[bus])
            if bus in wide:
                x = widen(x)
            if bus != 'fx':
                x = x * hole
            self.level[bus] = round(20 * float(np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)), 1)
            dry += x
            if rv:
                wet += x * rv
            if eo:
                ec += x * eo
        if drive:
            dry = np.tanh(dry * (1 + drive)) / (1 + drive)
        out = dry + 0.8 * reverb(wet, *room) + 0.8 * pingpong(ec, echo[0] * self.s16, echo[1], echo[2])
        return self, out, dict(fade_bars=fade)


def house_kit(s, bars, k, cl, hh, oh, kick_pat='x...x...x...x...', hat_pat='x-oxx-oxx-oxx-oo'):
    """四踩底鼓 + 二四拍手 + 反拍开镲。"""
    s.kick_at(lambda: k, bars, kick_pat)
    s.pattern('snare', cl, bars, '....x.......x...')
    s.pattern('hat', oh, bars, '..x...x...x...x.', 0.9)
    s.pattern('hat', hh, bars, hat_pat, 0.6, 0.0015)


# ======================================================================
# 9 · 极速霓虹：128 BPM 电子浩室，G 小调
# ======================================================================
def turbo_neon():
    s = Track(128, [('intro', 8), ('verse', 8), ('build', 8), ('drop', 16), ('break', 8), ('build', 8), ('drop', 16), ('out', 8)])
    prog = [('G3 Bb3 D4', 'G1'), ('Eb3 G3 Bb3', 'Eb2'), ('Bb3 D4 F4', 'Bb1'), ('F3 A3 C4', 'F1')]
    ss, bs, pl, ld = cached(supersaw), cached(bass), cached(pluck), cached(lead)
    k, sn, cl = kick(200, 49, 0.25, 0.8, 2.2), variants(lambda: snare(200, 0.12)), variants(clap)
    hh, oh = variants(lambda: hat(0.025, 8000)), variants(lambda: hat(0.13, 7000, -0.2))
    drop, groove = s.at('drop'), s.at('verse', 'drop', 'out')
    house_kit(s, groove, k, cl, hh, oh)
    s.kick_at(lambda: k, s.at('intro') + s.at('build')[:4] + s.at('build')[8:12], 'x...x...x...x...', 0.85)
    s.pattern('hat', hh, s.at('intro')[4:], 'x-o-x-o-x-o-x-oo', 0.6)
    s.pattern('snare', sn, drop, '............x..o' + '....x..o....x.oo', 0.55)
    s.comp('pad', lambda m, g: ss(m, g, cut=1700, a=0.1, d=1.5, s=0.85, r=0.3, voices=5), prog, s.at('intro', 'verse', 'build', 'break'), [[(0, 15.6)]], up=12)
    s.comp('stab', lambda m, g: ss(m, g, cut=1500, env=5200, dec=0.16, a=0.004, d=0.25, s=0.5, r=0.1), prog, drop,
           [[(0, 2), (3, 2), (6, 1.5), (8, 2), (11, 2), (14, 1.5)]], 0.5, up=12)
    s.low('bass', lambda m, g: bs(m, g, cut=300, env=2600, dec=0.1, drive=2.0, q=1.6), prog, groove + s.at('build'),
          [[(2, 1.5, 0), (6, 1.5, 0), (7, .8, 12), (10, 1.5, 0), (14, 1.5, 0), (15, .8, 12)]])
    s.arp('arp', lambda m: pl(m, 0.07, cut=800, env=4800, dec=0.07), prog, s.at('intro', 'verse', 'build', 'out'), [0, 2, 1, 3, 2, 4, None, 2, 0, 2, 1, 3, 5, 4, 3, 2])
    a = 'G5/3 G5/3 Bb5/2 D6/3 C6/3 Bb5/2 | G5/3 G5/3 Bb5/2 Eb6/3 D6/3 Bb5/2 | F5/3 F5/3 Bb5/2 D6/3 C6/3 Bb5/2 | A5/3 C6/3 A5/2 F5/3 G5/3 A5/2'
    b = 'D6/3 D6/3 Bb5/2 G5/3 A5/3 Bb5/2 | Eb6/3 D6/3 Bb5/2 G5/3 Bb5/5 | D6/3 D6/3 F6/2 D6/3 C6/3 Bb5/2 | C6/3 A5/3 F5/2 A5/3 C6/5'
    d0 = s.starts('drop', 4)
    s.line('lead', a, [x for i, x in enumerate(d0) if i % 4 < 2], ld, gate=0.8)
    s.line('lead', b, [x for i, x in enumerate(d0) if i % 4 > 1], ld, gate=0.8)
    s.line('low', a, [x for i, x in enumerate(d0) if i > 3 and i % 4 < 2], ld, gate=0.8, shift=-12)
    s.line('soft', 'r/4 D5/2 G5/2 F5/4 D5/4 | r/4 Bb4/2 G5/2 F5/4 Eb5/4 | r/4 D5/2 F5/2 Bb5/4 F5/4 | C5/4 F5/4 A5/4 G5/4',
           s.starts('verse', 4) + s.starts('break', 4), cached(lambda m, g: bell(m, min(g, .4))))
    for b0 in s.starts('build'):
        s.roll(sn, b0 + 4, 4)
    st = s.starts('drop', 16)
    s.drop(st)
    s.toms([x + 7 for x in s.starts('drop')])
    return s.mix({'kick': (.92, 0, 0, 0), 'snare': (.86, 0, .16, 0), 'hat': (.48, 0, 0, 0), 'tom': (.5, 0, .2, 0), 'bass': (.56, .5, 0, 0),
                  'pad': (.28, .6, .15, 0), 'stab': (.34, .65, .12, 0), 'arp': (.38, .5, .15, .12), 'lead': (.46, .25, .18, .2), 'low': (.24, .25, 0, 0),
                  'soft': (.36, 0, .3, .25), 'fx': (.38, 0, .1, 0)}, gaps=st, wide=('pad', 'stab'),
                 filt={'arp': (900, [(0, 0), (8, .8), (16, .3), (24, 1), (72, 1), (80, .2)]), 'bass': (220, [(0, 1), (16, 1), (16.1, 0), (23, 1), (24, 1), (48, 1), (48.1, 0), (55, 1), (80, 1)])})


# ======================================================================
# 10 · 红线转速：174 BPM 重型鼓打贝斯，E 小调
# ======================================================================
def redline():
    s = Track(174, [('intro', 16), ('drop', 32), ('break', 16), ('drop', 32), ('out', 16)])
    prog = [('E3 G3 B3 D4', 'E1'), ('C3 E3 G3 B3', 'C2'), ('A2 C3 E3 G3', 'A1'), ('B2 D#3 F#3 A3', 'B1')]
    k, sn = kick(220, 55, 0.14, 0.9, 2.6), variants(lambda: snare(215, 0.12, 0.8, 1.0, 0.8))
    gs, hh, rd = variants(lambda: snare(240, 0.045, 0.4, 0.7, 0.2)), variants(lambda: hat(0.022, 8200)), variants(lambda: hat(0.1, 6400, 0.3))
    ss, rs = cached(supersaw), cached(reese)
    drop = s.at('drop')
    s.kick_at(lambda: k, drop + s.at('out')[:8], 'x.........x.....' + 'x..x......x.....')
    s.pattern('snare', sn, drop + s.at('out')[:8], '....x.......x...')
    s.pattern('ghost', gs, drop, '.......o.-.o...-' + '.-.....o.-....o-', 0.8, 0.0015)
    s.pattern('hat', hh, drop + s.at('intro')[8:], 'x-o-x-ooo-o-x-oo', 0.8, 0.0015)
    s.pattern('hat', rd, s.starts('drop', 1)[16:32] + s.starts('drop', 1)[48:], 'x...x...x...x...', 0.8)
    s.comp('pad', lambda m, g: ss(m, g, cut=1500, a=0.3, d=3, s=0.9, r=0.6, voices=5), prog, [b for b in range(s.bars) if b % 2 == 0], [[(0, 31)]], 0.4, up=12, every=2)
    # 一问一答的低音：第一小节长音撕开，第二小节短促连打
    def growl(m, g, rate, hi):
        return wobble(m, g, rate, 170, hi, 3.2, 2.8)
    growl, step = cached(growl), 1 / s.s16
    for bar in drop:
        root = midi(prog[(bar // 2) % 4][1])
        alt = (bar // 8) % 2
        if bar % 2 == 0:
            hits = [(0, 5.5, 0, step / 3, 2600), (6, 3.5, 0, step / 4, 3600), (11, 1.6, 12, step / 2, 3000), (13, 2.6, 0, step / 3, 2200)]
        elif alt:
            hits = [(0, 2.6, 0, step / 3, 3200), (3, 2.6, 0, step / 3, 3800), (6, 1.6, 3, step / 2, 3000), (8, 1.6, 0, step / 2, 2600), (11, 1.6, 12, step / 2, 4200), (14, 1.6, 7, step / 2, 3200)]
        else:
            hits = [(0, 3.6, 0, step / 2, 2800), (6, 3.6, 0, step / 1.5, 3600), (11, 4.4, 0, step / 6, 4200)]
        for st, ln, iv, rate, hi in hits:
            s.put('bass', growl(root + iv, round(ln * s.s16, 4), round(rate, 3), hi), bar, st)
    s.low('sub', lambda m, g: rs(m, g, cut=220), prog, [b for b in s.at('break', 'intro')[4:] if b % 2 == 0], [[(0, 30, 0)]], 0.6, every=2)
    hook = ('B5/3 A5/3 G5/2 E5/8 | r/2 E5/2 G5/2 A5/2 B5/4 D6/4 | C6/3 B5/3 G5/2 E5/8 | r/2 E5/2 G5/2 C6/2 B5/4 G5/4 | '
            'A5/3 G5/3 E5/2 C5/8 | r/2 A4/2 C5/2 E5/2 A5/4 C6/4 | B5/3 A5/3 F#5/2 D#5/8 | r/2 B4/2 D#5/2 F#5/2 A5/4 B5/4')
    d0 = s.starts('drop')
    s.line('lead', hook, [d0[2], d0[3], d0[6], d0[7]], cached(lambda m, g: lead(m, g, cut=5200)), gate=0.8)
    s.line('bell', hook, s.starts('intro')[1:] + s.starts('break') + s.starts('out'), cached(lambda m, g: bell(m, min(g, .3))))
    for b in [s.starts('drop')[0], s.starts('drop')[4]]:
        s.roll(sn, b - 2, 2, top=0.8)
    for b in [x + 7 for x in d0]:
        for st, v in ((8, .5), (10, .7), (11, .5), (13, .7), (14, .9), (15, .8)):
            s.put('snare', sn(), b, st, v * 0.8)
    for b in d0[1:4] + d0[5:]:
        s.put('fx', crash(1.3), b, 0, 0.7)
    s.drop([d0[0], d0[4]], 4)
    return s.mix({'kick': (.96, 0, 0, 0), 'snare': (.98, 0, .14, 0), 'ghost': (.6, 0, .08, 0), 'hat': (.5, 0, 0, 0), 'bass': (.5, .55, .04, 0), 'sub': (.45, 0, 0, 0),
                  'pad': (.24, .6, .2, 0), 'lead': (.4, .2, .24, .22), 'bell': (.36, 0, .34, .25), 'fx': (.38, 0, .12, 0)},
                 room=(2.2, 4600), rel=0.11, wide=('pad',), gaps=[d0[0], d0[4]], autos={'pad': [(0, 1), (15, 1.4), (16, .7), (48, .7), (49, 1.4), (64, .7), (96, .7), (97, 1.3), (112, 1)]}, fade=6)


# ======================================================================
# 11 · 重踏油门：150 BPM 硬派舞曲，A 小调
# ======================================================================
def floor_it():
    s = Track(150, [('intro', 8), ('riff', 8), ('break', 8), ('build', 8), ('drop', 16), ('riff', 8), ('build', 8), ('drop', 16), ('out', 8)])
    prog = [('F3 A3 C4', 'F1'), ('G3 B3 D4', 'G1'), ('A3 C4 E4', 'A1'), ('A3 C4 E4', 'A1'), ('F3 A3 C4', 'F1'), ('G3 B3 D4', 'G1'), ('E3 G3 B3', 'E1'), ('A3 C4 E4', 'A1')]
    ss, ld, hk = cached(supersaw), cached(lead), cached(hardkick)
    cl, sn, hh, oh = variants(clap), variants(lambda: snare(210, 0.13)), variants(lambda: hat(0.022, 8200)), variants(lambda: hat(0.1, 7200, -0.2))
    hard = s.at('riff', 'drop', 'out')
    for bar in hard:                                       # 底鼓尾音跟着根音走，鼓和贝斯是同一个东西
        r = midi(prog[bar % 8][1])
        hits = (0, 4, 8, 12) if bar % 4 != 3 else (0, 4, 8, 10, 12, 14)
        for st in hits:
            s.put('kick', hk(r, round((3.3 if bar % 4 != 3 or st < 8 else 1.7) * s.s16, 4)), bar, st)
            s.kicks.append(s.t(bar, st))
    soft_k = kick(190, 50, 0.22, 0.7, 2.0)
    s.kick_at(lambda: soft_k, s.at('intro') + s.at('build')[:4] + s.at('build')[8:12], 'x...x...x...x...', bus='kick2')
    s.pattern('snare', cl, hard, '....x.......x...')
    s.pattern('hat', oh, hard + s.at('intro')[4:], '..x...x...x...x.', 0.95)
    s.pattern('hat', hh, hard, 'x-oox-oox-oox-oo', 0.55, 0.0015)
    s.low('bass', cached(lambda m, g: bass(m, g, cut=260, env=2200, dec=0.1, drive=2.2)), prog, s.at('riff', 'drop', 'build', 'intro', 'out'),
          [[(2, 1.5, 12), (6, 1.5, 12), (10, 1.5, 12), (14, 1.5, 12)]], 0.9)
    s.comp('pad', lambda m, g: ss(m, g, cut=2100, a=0.05, d=1.5, s=0.85, r=0.3, voices=5), prog, s.at('break', 'build', 'drop'), [[(0, 15.6)]], up=12)
    a = ('A5/4 C6/4 A5/4 G5/2 A5/2 | B5/6 G5/2 D5/4 G5/4 | C6/6 B5/2 A5/4 E5/4 | A5/12 r/4 | '
         'A5/4 C6/4 A5/4 C6/2 D6/2 | B5/6 D6/2 G6/4 D6/4 | E6/6 D6/2 B5/4 G5/4 | A5/12 r/4')
    s.line('lead', a, s.starts('drop'), cached(lambda m, g: ss(m, g, cut=6200, a=0.004, d=0.4, s=0.8, r=0.15, det=0.2)), gate=0.88)
    s.line('top', a, s.starts('drop')[1::2], ld, shift=12)
    s.line('soft', a, s.starts('break') + s.starts('build'), cached(lambda m, g: pluck(m, min(g, .25), cut=1000, env=4200, dec=0.16)))
    riff = 'A5/2 A5/1 r/1 A5/2 E5/2 A5/2 C6/2 B5/2 G5/2 | G5/2 G5/1 r/1 G5/2 D5/2 G5/2 B5/2 D6/2 B5/2 | C6/2 C6/1 r/1 A5/2 E5/2 A5/2 C6/2 E6/2 C6/2 | A5/2 r/2 A5/2 r/2 C6/2 B5/2 A5/2 G5/2'
    riff = riff.replace('A5/2 A5/1 r/1 A5/2 E5/2', 'A5/2 A5/1 r/1 A5/2 F5/2', 1)
    s.line('acid', riff, [s.starts('riff', 4)[i] for i in (0, 2)] + s.starts('intro', 4)[1:], cached(lambda m, g: acid(m - 12, g, 500, 4200, 0.09, 5)), gate=0.8)
    s.line('acid', riff, [s.starts('riff', 4)[i] for i in (1, 3)], cached(lambda m, g: acid(m, g, 700, 5000, 0.1, 4)), gate=0.8)
    for b in s.starts('build'):
        s.roll(sn, b + 4, 4)
    st = s.starts('drop', 16)
    s.drop(st + s.starts('riff'))
    return s.mix({'kick': (.74, 0, .03, 0), 'kick2': (.85, 0, 0, 0), 'snare': (.8, 0, .15, 0), 'hat': (.52, 0, 0, 0), 'bass': (.4, .6, 0, 0), 'pad': (.24, .7, .15, 0),
                  'lead': (.46, .45, .2, .16), 'top': (.15, .3, .2, .2), 'soft': (.42, 0, .25, .25), 'acid': (.44, .35, .1, .12), 'fx': (.36, 0, .1, 0)},
                 gaps=st, wide=('pad',), rel=0.13)


# ======================================================================
# 12 · 夜袭环线：130 BPM 巴西放克，升 C 小调，牛铃 + 过载低音
# ======================================================================
def night_raid():
    s = Track(130, [('intro', 8), ('drop', 16), ('break', 8), ('drop', 16), ('break', 8), ('drop', 16), ('out', 4)])
    prog = [('C#3 E3 G#3', 'C#2'), ('C#3 E3 G#3 B3', 'C#2'), ('A2 C#3 E3 G#3', 'A1'), ('G#2 C3 D#3 F#3', 'G#1')]
    cb, sb, ss = cached(cowbell), cached(sub808), cached(supersaw)
    k, cl, rm = kick(230, 52, 0.17, 0.9, 3.2), variants(lambda: clap(0.09)), variants(rim)
    hh, sh = variants(lambda: hat(0.02, 8400)), variants(shaker)
    drop = s.at('drop')
    s.kick_at(lambda: k, drop, 'x..x..x...x.x...' + 'x..x..x..x..x.x.')         # 放克卡里奥卡的三三二切分
    s.pattern('snare', cl, drop, '...x..x....x..x.' + '...x..x....x.xx.', 0.8)
    s.pattern('perc', rm, drop, 'x.ox.ox.x.ox.oxo', 0.8, 0.001)
    s.pattern('hat', sh, drop + s.at('break'), 'o-x-o-x-o-x-o-x-', 0.8, 0.002)
    s.pattern('hat', hh, drop, '..x...x...x..xxx', 0.7)
    s.kick_at(lambda: k, s.at('break'), 'x.....x.........', 0.7)
    s.low('sub', lambda m, g: sb(m, g, 4.2), prog, drop, [[(0, 2.7, 0), (3, 2.7, 0), (6, 3.5, 0), (10, 1.7, 0), (12, 3.5, 0)], [(0, 2.7, 0), (3, 2.7, 0), (6, 2.7, 0), (9, 2.7, 0), (12, 1.7, 0), (14, 1.7, 12)]])
    s.low('sub', lambda m, g: sb(m, g, 1.8), prog, s.at('break', 'intro', 'out'), [[(0, 14, 0)]], 0.6)
    a = ('C#6/2 r/1 C#6/2 r/1 E6/2 C#6/2 r/1 B5/2 r/1 G#5/2 | C#6/2 r/1 C#6/2 r/1 F#6/2 E6/2 r/1 C#6/2 r/1 B5/2 | '
         'C#6/2 r/1 C#6/2 r/1 E6/2 C#6/2 r/1 A5/2 r/1 E5/2 | D#6/2 r/1 D#6/2 r/1 C6/2 D#6/2 r/1 G#5/2 r/1 C6/2')
    b = ('G#5/1 G#5/1 r/1 G#5/2 r/1 C#6/2 B5/2 r/1 G#5/2 r/1 E5/2 | G#5/1 G#5/1 r/1 B5/2 r/1 C#6/2 E6/2 r/1 C#6/2 r/1 G#5/2 | '
         'A5/1 A5/1 r/1 A5/2 r/1 C#6/2 B5/2 r/1 A5/2 r/1 E5/2 | G#5/1 G#5/1 r/1 G#5/2 r/1 C6/2 D#6/2 r/1 F#6/2 r/1 D#6/2')
    hit = lambda m, g: cb(m, 0.13)
    d0 = s.starts('drop', 4)
    s.line('bell', a, [x for i, x in enumerate(d0) if i % 4 in (0, 1, 3)] + s.starts('intro', 4), hit, human=0.001)
    s.line('bell', b, [x for i, x in enumerate(d0) if i % 4 == 2] + s.starts('break', 4), hit, human=0.001)
    s.line('bell2', a, [x for i, x in enumerate(d0) if i % 4 in (1, 3)], lambda m, g: cb(m - 12, 0.1))
    s.comp('pad', lambda m, g: ss(m, g, cut=900, a=0.2, d=2, s=0.9, r=0.4, voices=5, det=0.22), prog, range(s.bars), [[(0, 15.7)]], 0.5, up=12)
    s.comp('stab', lambda m, g: ss(m, g, cut=900, env=4800, dec=0.1, a=0.003, d=0.15, s=0.35, r=0.07, voices=5), prog, drop[8:16] + drop[24:32] + drop[40:], [[(3, 1.2), (6, 1.2), (11, 1.2), (14, 1.2)]], up=12)
    st = s.starts('drop', 16)
    sn = variants(lambda: snare(220, 0.1))
    for x in st:
        s.roll(sn, x - 1, 1)
    s.drop(st)
    for x in s.starts('drop')[1::2]:
        s.put('fx', crash(), x, 0, 0.7)
    return s.mix({'kick': (.9, 0, 0, 0), 'snare': (.8, 0, .14, 0), 'perc': (.42, 0, .1, .06), 'hat': (.5, 0, 0, 0), 'sub': (.52, .55, 0, 0), 'bell': (.86, .2, .2, .2),
                  'bell2': (.34, .2, 0, 0), 'pad': (.3, .7, .2, 0), 'stab': (.34, .3, .15, .1), 'fx': (.4, 0, .1, 0)}, room=(1.5, 3600), echo=(3, .34, 4), drive=0.3,
                 gaps=st, wide=('pad',), rel=0.13, filt={'bell': (1400, [(0, 0), (7.5, 1), (24, 1), (24.1, .2), (31.5, 1), (48, 1), (48.1, .2), (55.5, 1), (76, .6)])}, fade=2)


# ======================================================================
# 13 · 碎拍街区：132 BPM 大碎拍，D 小调，酸性贝斯 + 风琴切分
# ======================================================================
def breaks_block():
    s = Track(132, [('intro', 8), ('a', 16), ('b', 8), ('break', 8), ('a', 16), ('b', 16), ('out', 8)])
    prog = [('D3 F3 A3 C4', 'D2'), ('D3 F3 A3 C4', 'D2'), ('Bb2 D3 F3 A3', 'Bb1'), ('C3 E3 G3 Bb3', 'C2')]
    prog2 = [('G3 Bb3 D4 F4', 'G1'), ('D3 F3 A3 C4', 'D2'), ('Bb2 D3 F3 A3', 'Bb1'), ('A2 C#3 E3 G3', 'A1')]
    k, sn = kick(200, 52, 0.18, 0.9, 2.4), variants(lambda: snare(195, 0.14, 0.9, 1.0, 0.7))
    gs, hh, oh = variants(lambda: snare(225, 0.05, 0.5, 0.7, 0.2)), variants(lambda: hat(0.03, 7400)), variants(lambda: hat(0.15, 6600, -0.25))
    a, b = s.at('a'), s.at('b')
    beat = a + b + s.at('out')
    s.kick_at(lambda: k, beat, 'x.x.......xx....' + 'x.x....x..x..x..')
    s.pattern('snare', sn, beat, '....x.......x...' + '....x.......x..x')
    s.pattern('ghost', gs, beat, '.......o.o.....o' + '.......o.-..-.o.', 0.9, 0.003)
    s.pattern('hat', hh, beat + s.at('intro')[4:], 'x.x.x.x.x.x.x.xo', 0.9, 0.003)
    s.pattern('hat', oh, b, '..............x.' + '......x.......x.', 0.9)
    s.pattern('perc', variants(shaker), beat, 'o-x-o-x-o-x-o-x-', 0.6, 0.003)
    ac = cached(lambda m, g: acid(m, g, 260, 2400, 0.1, 5.5))
    pats = [[(0, 1.6, 0), (2, 1.6, 0), (5, .9, 12), (6, .9, 10), (8, 1.6, 0), (11, .9, 7), (12, .9, 10), (14, 1.6, 12)],
            [(0, 1.6, 0), (3, .9, 0), (4, .9, 12), (7, .9, 0), (8, 1.6, 3), (10, 1.6, 5), (13, .9, 7), (14, 1.6, 10)]]
    pats2 = [[(0, 1.6, 0), (2, 1.6, 0), (5, .9, 12), (6, .9, 0), (8, 1.6, 0), (11, .9, 7), (12, .9, 0), (14, 1.6, 12)]] * 2
    s.low('acid', ac, prog, [x for x in a + s.at('out') if x % 4 < 2], pats)
    s.low('acid', ac, prog, [x for x in a + s.at('out') if x % 4 > 1], pats2)
    s.low('acid', ac, prog2, b, pats2)
    s.low('sub', cached(lambda m, g: bass(m, g, cut=180, env=300)), prog, a + s.at('intro', 'break', 'out'), [[(0, 7, 0), (8, 7, 0)]], 0.7)
    s.low('sub', cached(lambda m, g: bass(m, g, cut=180, env=300)), prog2, b, [[(0, 7, 0), (8, 7, 0)]], 0.7)
    organ = cached(lambda m, g: pan(sum(osc('sine', hz(m + i), int((g + .03) * SR)) * v for i, v in ((0, 1), (12, .7), (19, .5), (24, .35))) * adsr(g, .004, .2, .7, .03)[:int((g + .03) * SR)] * .35, 0))
    for pr, bars in ((prog, a + s.at('intro', 'out')), (prog2, b)):
        s.comp('organ', organ, pr, bars, [[(3, 1.2), (6, 2), (11, 1.2)], [(3, 1.2), (6, 1.2), (10, 1.2), (14, 1.6)]], 0.6, up=12)
    s.comp('pad', cached(lambda m, g: supersaw(m, g, cut=1400, a=.2, d=2, s=.9, r=.4, voices=5)), prog, s.at('intro', 'break'), [[(0, 15.7)]], up=12)
    s.comp('pad', cached(lambda m, g: supersaw(m, g, cut=2200, a=.1, d=2, s=.9, r=.3, voices=5)), prog2, b, [[(0, 15.7)]], up=12)
    riff = ('D5/2 F5/2 r/2 G5/2 A5/3 G5/1 F5/2 D5/2 | C5/2 D5/2 r/2 F5/2 D5/6 r/2 | '
            'D5/2 F5/2 r/2 G5/2 Bb5/3 A5/1 G5/2 F5/2 | E5/2 G5/2 r/2 C6/2 G5/6 r/2')
    wide = ('G5/4 Bb5/2 D6/4 C6/2 Bb5/4 | A5/4 F5/2 D5/4 F5/2 A5/4 | Bb5/4 D6/2 F6/4 D6/2 Bb5/4 | A5/4 C#6/2 E6/4 C#6/2 A5/4')
    ld = cached(lambda m, g, prev=None: lead(m, g, prev, cut=4800, sub=0.5))
    s.line('lead', riff, [x for x in s.starts('a', 4) if x % 16 in (12, 0, 4)] , ld, mono=True, gate=0.85)
    s.line('lead', wide, s.starts('b', 4), ld, mono=True)
    s.line('bell', riff, s.starts('break', 4), cached(lambda m, g: bell(m, min(g, .3))))
    for x in [v + 7 for v in s.starts('a') + s.starts('b')]:
        for st, v in ((10, .7), (11, .5), (13, .7), (14, .9), (15, .8)):
            s.put('snare', sn(), x, st, v * 0.8)
    st = [s.starts('a', 16)[0], s.starts('a', 16)[1]]
    s.drop(st)
    for x in s.starts('b'):
        s.put('fx', crash(), x, 0, 0.8)
    return s.mix({'kick': (.94, 0, 0, 0), 'snare': (.95, 0, .15, 0), 'ghost': (.62, 0, .06, 0), 'hat': (.5, 0, 0, 0), 'perc': (.34, 0, 0, 0), 'acid': (.44, .3, .03, .04), 'sub': (.34, .4, 0, 0),
                  'organ': (.4, .2, .14, .12), 'pad': (.24, .4, .2, 0), 'lead': (.42, .15, .16, .18), 'bell': (.36, 0, .3, .25), 'fx': (.38, 0, .1, 0)},
                 room=(1.4, 4800), gaps=st, drive=0.15, wide=('pad',), rel=0.12)


# ======================================================================
# 14 · 钢铁节奏：138 BPM 工业风铁克诺，F 小调，酸性十六分推进
# ======================================================================
def steel_pulse():
    s = Track(138, [('intro', 8), ('a', 16), ('b', 16), ('break', 8), ('b', 24), ('out', 8)])
    prog = [('F3 Ab3 C4 Eb4', 'F1')] * 4
    prog2 = [('F3 Ab3 C4 Eb4', 'F1'), ('F3 Ab3 C4 Eb4', 'F1'), ('Db3 F3 Ab3 C4', 'Db2'), ('Eb3 G3 Bb3 Db4', 'Eb2')]
    k, cl = kick(210, 46, 0.26, 1.0, 3.4, 0.024), variants(lambda: clap(0.1))
    hh, oh, rm = variants(lambda: hat(0.02, 8200)), variants(lambda: hat(0.12, 6800, -0.2)), variants(lambda: rim(1400, .025, .4))
    body = s.at('intro', 'a', 'b', 'out')
    s.kick_at(lambda: k, body, 'x...x...x...x...')
    s.pattern('snare', cl, s.at('a')[8:] + s.at('b'), '....x.......x...')
    s.pattern('hat', oh, s.at('a', 'b', 'out'), '..x...x...x...x.')
    s.pattern('hat', hh, s.at('intro')[4:] + s.at('a', 'b', 'break'), 'x-oox-oxx-oox-oo', 0.7, 0.001)
    s.pattern('perc', rm, s.at('a', 'b'), '...x..x...x..x..' + '...x..x...x.x..x', 0.9, 0.001)
    s.pattern('perc', lambda: tom(45, .09, -.4), s.at('b'), '.......x......x.' + '.......x.....x..', 0.7)
    # 底鼓之间滚动的低频，铁克诺的推进感全在这里
    rum = cached(lambda m, g: np.stack([lp(np.tanh(c * 2.5), 190) for c in bass(m, g, cut=150, env=200, drive=2.5)]))
    for pr, bars in ((prog, s.at('intro', 'a', 'out')), (prog2, s.at('b'))):
        s.low('rumble', rum, pr, bars, [[(st, .9, 0) for st in range(16) if st % 4]])
    seq = [(0, 0), (1, 0), (2, 12), (3, 0), (4, 3), (5, 0), (6, 12), (7, 10), (8, 0), (9, 0), (10, 15), (11, 12), (12, 0), (13, 7), (14, 3), (15, 10)]
    seq2 = [(0, 0), (2, 12), (3, 0), (5, 15), (6, 12), (8, 0), (9, 7), (11, 12), (12, 10), (14, 7), (15, 0)]
    n_bars = s.bars
    for bar in s.at('a', 'b', 'break', 'out'):              # 截止频率跟着整首歌慢慢打开
        pos = bar / n_bars
        cut = 180 + 620 * np.sin(np.pi * pos) ** 2 + 120 * (bar % 8) / 7
        for st, iv in (seq2 if bar in s.at('b') and bar % 4 > 1 else seq):
            m = midi('F2') + iv
            if bar in s.at('b') and bar % 4 == 2 and iv in (0, 10):
                m = midi('F2') + (0 if iv == 0 else 7)
            acc = st in (2, 6, 10, 11)
            s.put('acid', acid(m, (1.3 if acc else .8) * s.s16, cut, 3600 if acc else 1700, 0.09, 7.0), bar, st, 1.0 if acc else 0.75)
    stab = cached(lambda m, g: supersaw(m, g, cut=700, env=4200, dec=.09, a=.003, d=.15, s=.25, r=.1, voices=5))
    s.comp('stab', stab, prog, s.at('a'), [[(3, 1.2)], [(3, 1.2), (10, 1.2)]], 0.6, up=12)
    s.comp('stab', stab, prog2, s.at('b'), [[(3, 1.2), (6, 1.2), (11, 1.2)], [(3, 1.2), (6, 1.2), (10, 1.2), (14, 1)]], 0.6, up=12)
    s.comp('pad', cached(lambda m, g: supersaw(m, g, cut=1300, a=.4, d=3, s=.9, r=.6, voices=5)), prog2, s.at('b', 'break'), [[(0, 15.7)]], 0.45, up=12)
    siren = 'F5/6 Eb5/2 C5/8 | r/8 Eb5/4 F5/4 | Ab5/6 F5/2 C5/8 | r/8 Bb5/4 G5/4'
    b0 = s.starts('b', 4)
    s.line('lead', siren, s.starts('break', 4) + b0[2:4] + b0[6:], cached(lambda m, g, prev=None: lead(m, g, prev, cut=3200, kind='square', vib=.25, glide=.09)), mono=True)
    sn = variants(lambda: snare(210, .1))
    st = [s.starts('a', 16)[0], s.starts('b', 32)[0], s.starts('b', 32)[1]]
    for x in st:
        s.roll(sn, x - 2, 2, top=.7)
    s.drop(st)
    for x in s.starts('b')[1:]:
        s.put('fx', crash(), x, 0, 0.6)
    return s.mix({'kick': (1.0, 0, .02, 0), 'snare': (.74, 0, .18, 0), 'hat': (.5, 0, 0, 0), 'perc': (.44, 0, .18, .12), 'rumble': (.55, .5, 0, 0), 'acid': (.46, .25, .06, .08),
                  'stab': (.36, .4, .22, .25), 'pad': (.22, .7, .2, 0), 'lead': (.34, .2, .3, .28), 'fx': (.36, 0, .12, 0)}, room=(2.0, 3600), echo=(3, .45, 6), drive=.2,
                 gaps=st[2:], wide=('pad',), rel=.11)


# ======================================================================
# 15 · 热带弯道：106 BPM 拉丁舞曲，B 小调，登波节奏
# ======================================================================
def tropic_turn():
    s = Track(106, [('intro', 4), ('verse', 8), ('hook', 16), ('verse', 8), ('break', 4), ('hook', 16), ('out', 8)])
    prog = [('B2 D3 F#3 A3', 'B1'), ('G2 B2 D3 F#3', 'G1'), ('D3 F#3 A3', 'D2'), ('A2 C#3 E3', 'A1')]
    k, sn = kick(190, 50, 0.22, 0.7, 2.0), variants(lambda: snare(230, 0.09, 0.8, 0.9, 0.6))
    rm, sh, hh = variants(lambda: rim(1900, .02, -.2)), variants(shaker), variants(lambda: hat(0.025, 8000))
    beat, hook = s.at('verse', 'hook', 'out'), s.at('hook')
    s.kick_at(lambda: k, beat, 'x...x...x...x...')
    s.pattern('snare', sn, beat, '...x..x....x..x.')                          # 登波：三三二
    s.pattern('snare', variants(lambda: clap(.1)), hook, '...x..x....x..x.', 0.6)
    s.pattern('hat', sh, range(s.bars), 'o-x-o-x-o-x-o-x-', 0.8, 0.003)
    s.pattern('hat', hh, hook, 'x.ooo.oox.ooo.oo', 0.7, 0.002)
    s.pattern('perc', rm, beat, 'x..x..x...x.x...', 0.7, 0.002)
    for bar in beat:                                        # 手鼓：高低两只对答
        for st, m, v in ((2, 64, .5), (3, 64, .8), (7, 59, .8), (9, 64, .5), (10, 64, .7), (13, 59, .6), (15, 57, .8)):
            s.put('tom', tom(m, .07, .35 if m == 64 else -.35), bar, st, v * (1 + .1 * rng.normal()), .003)
    s.low('bass', cached(lambda m, g: bass(m, g, cut=300, env=1700, dec=.1, drive=2.0)), prog, beat, [[(0, 2.6, 0), (3, 2.6, 0), (6, 1.6, 0), (8, 2.6, 0), (11, 2.6, 7), (14, 1.6, 12)]])
    s.low('bass', cached(lambda m, g: bass(m, g, cut=300, env=400)), prog, s.at('break'), [[(0, 14, 0)]], .7)
    s.comp('keys', cached(lambda m, g: epiano(m, g, .8)), prog, s.at('intro', 'verse', 'break', 'out'), [[(0, 2.5), (3, 2.5), (6, 2), (8, 2.5), (11, 2.5), (14, 1.6)]], .6, up=12)
    s.comp('brass', cached(lambda m, g: supersaw(m, g, cut=1000, env=4600, dec=.16, a=.01, d=.3, s=.55, r=.1, voices=5, scoop=.5)), prog, hook, [[(0, 2.2), (3, 2.2), (6, 1.4), (11, 2), (14, 1.4)]], .48, up=12)
    a = 'B5/3 A5/3 F#5/2 D5/3 F#5/3 A5/2 | B5/3 D6/3 B5/2 G5/8 | A5/3 F#5/3 D5/2 F#5/3 A5/3 D6/2 | C#6/3 A5/3 E5/2 A5/8'
    b = 'F#6/3 D6/3 B5/2 D6/3 C#6/3 B5/2 | D6/3 B5/3 G5/2 B5/8 | F#6/3 E6/3 D6/2 A5/3 D6/3 F#6/2 | E6/3 C#6/3 A5/2 C#6/8'
    flute = cached(lambda m, g, prev=None: lead(m, g, prev, cut=3800, kind='tri', vib=.22, a=.015, sub=.0) * 1.5)
    h = s.starts('hook', 4)
    s.line('lead', a, [x for i, x in enumerate(h) if i % 4 in (0, 1)], flute, mono=True, gate=.85)
    s.line('lead', b, [x for i, x in enumerate(h) if i % 4 in (2, 3)], flute, mono=True, gate=.85)
    mar = cached(lambda m, g: pluck(m, .05, cut=1600, env=3600, dec=.05, kind='tri', r=.2))
    s.line('mar', a, h, mar)
    s.line('mar', a, s.starts('verse', 4)[1::2] + s.starts('break', 4) + s.starts('out', 4), mar)
    st = s.starts('hook', 16)
    for x in st:
        s.toms([x - 1], ((4, 64), (6, 64), (7, 59), (9, 59), (10, 57), (11, 52)))
    s.drop(st, 1)
    for x in s.starts('hook')[1::2] + s.starts('verse'):
        s.put('fx', crash(), x, 0, .6)
    return s.mix({'kick': (.95, 0, 0, 0), 'snare': (.82, 0, .14, 0), 'hat': (.46, 0, 0, 0), 'perc': (.36, 0, .12, .08), 'tom': (.5, 0, .12, 0), 'bass': (.56, .4, 0, 0),
                  'keys': (.3, .3, .15, .1), 'brass': (.34, .4, .14, .06), 'lead': (.52, .1, .2, .18), 'mar': (.44, 0, .18, .2), 'fx': (.34, 0, .1, 0)}, room=(1.5, 5000), gaps=st, rel=.15, wide=('keys',))


# ======================================================================
# 16 · 双重陷阱：150 BPM 陷阱节拍（半速律动），F 小调
# ======================================================================
def double_trap():
    s = Track(150, [('intro', 8), ('verse', 16), ('drop', 16), ('break', 8), ('verse', 8), ('drop', 24), ('out', 8)])
    prog = [('F3 Ab3 C4', 'F1'), ('Db3 F3 Ab3', 'Db2'), ('Bb2 Db3 F3', 'Bb1'), ('C3 E3 G3 Bb3', 'C2')]
    k, sn, cl = kick(210, 50, 0.16, 0.9, 2.6), variants(lambda: snare(200, 0.16, .8, 1, .8)), variants(clap)
    hh, oh, rm = variants(lambda: hat(0.018, 8400)), variants(lambda: hat(0.14, 7000, -0.2)), variants(lambda: rim(1600, .02, .35))
    drop, beat = s.at('drop'), s.at('verse', 'drop', 'out')
    kp = ['x.....x...x.....', 'x..x......x..x..', 'x.....x...x...x.', 'x..x..x...x.x...']
    s.kick_at(lambda: k, beat, ''.join(kp))
    s.pattern('snare', sn, beat, '........x.......')
    s.pattern('snare', cl, beat, '........x.......' + '........x.....o.', .8)
    s.pattern('perc', rm, beat, '...x......x.....' + '.....x.....x..x.', .8)
    for bar in beat + s.at('intro')[4:]:                    # 踩镲滚奏：固定网格里插三连音和三十二分
        skip = {3: range(12, 16), 1: range(6, 8), 2: range(14, 16)}.get(bar % 4, ())
        for st in range(0, 16):
            if st not in skip:
                s.put('hat', hh(), bar, st, .85 if st % 4 == 0 else .5 if st % 2 == 0 else .36)
        if bar % 4 == 3:
            for i in range(12):
                s.put('hat', hh(), bar, 12 + i / 3, .35 + .04 * i)
        elif bar % 4 == 1:
            for i in range(6):
                s.put('hat', hh(), bar, 6 + i / 3, .5)
        elif bar % 4 == 2:
            for i in range(8):
                s.put('hat', hh(), bar, 14 + i / 4, .4 + .05 * i)
    s.pattern('hat', oh, drop, '..............x.' + '......x.........', .9)
    for bar in beat:                                        # 808 跟着底鼓走，句尾滑到高八度
        r = midi(prog[bar % 4][1])
        hits = [i for i, c in enumerate(kp[bar % 4]) if c == 'x']
        for j, h in enumerate(hits):
            end = hits[j + 1] if j + 1 < len(hits) else 16
            last = bar % 4 == 3 and j == len(hits) - 1
            s.put('sub', sub808(r + (12 if last else 0), (end - h - .2) * s.s16, 4.0, r if last else None), bar, h)
    pad = cached(lambda m, g: supersaw(m, g, cut=1200, a=.15, d=2, s=.9, r=.4, voices=5))
    s.comp('pad', pad, prog, range(s.bars), [[(0, 15.7)]], .5, up=12)
    br = cached(lambda m, g: supersaw(m, g, cut=800, env=5200, dec=.14, a=.008, d=.3, s=.5, r=.12, voices=7, scoop=.8))
    s.comp('brass', br, prog, drop, [[(0, 1.6), (6, 1.6), (10, 1.2), (12, 1.2), (14, 1.2)]], .5)
    s.comp('brass', br, prog, drop, [[(0, 1.6), (6, 1.6), (10, 1.2), (12, 1.2), (14, 1.2)]], .36, up=12)
    bel = 'F5/4 Ab5/4 C6/6 Bb5/2 | Ab5/8 F5/8 | Db6/6 C6/2 Bb5/8 | G5/4 Bb5/4 C6/4 G5/4'
    s.line('bell', bel, s.starts('intro', 4) + s.starts('verse', 4) + s.starts('break', 4) + s.starts('out', 4), cached(lambda m, g: bell(m, min(g, .5))))
    hk = ('F5/2 r/4 F5/2 r/2 F5/2 Ab5/2 G5/2 | F5/2 r/4 Db5/2 r/2 F5/2 Ab5/2 F5/2 | '
          'Bb5/2 r/4 Bb5/2 r/2 Db6/2 C6/2 Bb5/2 | C6/2 r/4 G5/2 r/2 E5/2 G5/2 C6/2')
    s.line('lead', hk, s.starts('drop', 4), cached(lambda m, g: lead(m, g, cut=5400, sub=.5)), gate=.8)
    s.arp('arp', cached(lambda m: pluck(m, .05, cut=900, env=3800, dec=.05)), prog, drop[8:16] + drop[-16:], [0, 1, 2, 3, 4, 3, 2, 1], .7, up=24)
    st = [s.starts('verse', 32)[0]] + [a for n, a, _ in s.form if n == 'drop']
    for x in st[1:]:
        s.roll(sn, x - 2, 2, top=.8)
    s.drop(st)
    return s.mix({'kick': (.95, 0, 0, 0), 'snare': (.98, 0, .16, 0), 'hat': (.52, 0, 0, 0), 'perc': (.4, 0, .16, .12), 'sub': (.52, .35, 0, 0), 'pad': (.26, .5, .2, 0),
                  'brass': (.36, .25, .14, 0), 'bell': (.44, 0, .32, .22), 'lead': (.38, .15, .14, .14), 'arp': (.26, .3, .15, .12), 'fx': (.38, 0, .12, 0)},
                 room=(2.0, 4000), gaps=st, drive=.15, wide=('pad',), rel=.13)


# ======================================================================
# 17 · 极光冲刺：138 BPM 出神舞曲，升 F 小调
# ======================================================================
def aurora_sprint():
    s = Track(138, [('intro', 8), ('verse', 8), ('break', 8), ('build', 8), ('drop', 16), ('verse', 8), ('build', 8), ('drop', 16), ('out', 4)])
    prog = [('F#3 A3 C#4', 'F#1'), ('D3 F#3 A3', 'D2'), ('A3 C#4 E4', 'A1'), ('E3 G#3 B3', 'E1')]
    k, cl, sn = kick(200, 50, 0.21, .8, 2.2), variants(clap), variants(lambda: snare(200, .11))
    hh, oh, rd = variants(lambda: hat(.02, 8300)), variants(lambda: hat(.12, 7200, -.15)), variants(lambda: hat(.09, 6400, .3))
    ss, pl = cached(supersaw), cached(pluck)
    drop, beat = s.at('drop'), s.at('intro', 'verse', 'drop', 'out')
    house_kit(s, beat, k, cl, hh, oh, hat_pat='x-oox-oox-oox-oo')
    s.kick_at(lambda: k, s.at('build')[:4] + s.at('build')[8:12], 'x...x...x...x...', .9)
    s.pattern('hat', rd, drop, 'x...x...x...x...', .6)
    s.low('bass', cached(lambda m, g: bass(m, g, cut=280, env=2200, dec=.07, drive=1.9, r=.03)), prog, beat + s.at('build'),
          [[(1, .8, 0), (2, .9, 0), (3, .8, 12), (5, .8, 0), (6, .9, 0), (7, .8, 12), (9, .8, 0), (10, .9, 0), (11, .8, 12), (13, .8, 0), (14, .9, 0), (15, .8, 12)]])
    s.arp('arp', lambda m: pl(m, .06, cut=700, env=5000, dec=.07), prog, range(s.bars), [0, 2, 3, 5, 2, 3, 5, 6, 3, 5, 2, 3, 5, 3, 2, 1], .8, accent=3)
    s.comp('pad', lambda m, g: ss(m, g, cut=2400, a=.08, d=2, s=.9, r=.35, voices=7), prog, s.at('break', 'build', 'drop'), [[(0, 15.7)]], .45, up=12)
    s.comp('gate', lambda m, g: ss(m, g, cut=4200, a=.003, d=.2, s=.8, r=.03, voices=5), prog, drop + s.at('build')[4:8] + s.at('build')[12:], [[(0, .8), (2, .8), (3, .8), (6, .8), (8, .8), (10, .8), (11, .8), (14, .8)]], .4, up=12)
    a = ('C#6/6 A5/2 F#5/4 A5/4 | D6/6 C#6/2 A5/4 F#5/4 | E6/6 C#6/2 A5/4 C#6/4 | B5/8 G#5/4 B5/4 | '
         'C#6/6 A5/2 F#5/4 C#6/4 | D6/6 E6/2 F#6/4 D6/4 | E6/6 A6/2 E6/4 C#6/4 | B5/6 G#5/2 E5/4 G#5/4')
    d0 = s.starts('drop')
    big = cached(lambda m, g, prev=None: ss(m, g, cut=7000, a=.005, d=.5, s=.85, r=.2, det=.18))
    s.line('lead', a, d0, big)
    s.line('mono', a, d0, cached(lead), mono=True)
    s.line('soft', a, s.starts('break') + s.starts('build'), cached(lambda m, g: bell(m, min(g, .5))))
    for b in s.starts('build'):
        s.roll(sn, b + 4, 4)
    st = [d0[0], d0[2]]
    s.drop(st, 4)
    for x in s.starts('verse') + d0[1::2]:
        s.put('fx', crash(), x, 0, .7)
    return s.mix({'kick': (.93, 0, 0, 0), 'snare': (.84, 0, .16, 0), 'hat': (.48, 0, 0, 0), 'bass': (.52, .3, 0, 0), 'arp': (.36, .4, .2, .16), 'pad': (.24, .7, .18, 0),
                  'gate': (.24, .5, .12, .06), 'lead': (.4, .4, .24, .2), 'mono': (.24, .2, .16, .16), 'soft': (.4, 0, .34, .28), 'fx': (.36, 0, .12, 0)},
                 room=(2.6, 5000), gaps=st, wide=('pad',), rel=.13, filt={'arp': (900, [(0, 0), (8, .7), (16, .4), (32, 1), (80, 1), (84, .3)])}, fade=3)


# ======================================================================
# 18 · 午夜车库：134 BPM 英式车库，C 小调，两步节奏
# ======================================================================
def midnight_garage():
    s = Track(134, [('intro', 8), ('a', 16), ('hook', 16), ('break', 8), ('hook', 24), ('out', 8)], swing=.24)
    prog = [('C3 Eb3 G3 Bb3 D4', 'C2'), ('Ab2 C3 Eb3 G3 Bb3', 'Ab1'), ('F3 Ab3 C4 Eb4 G4', 'F1'), ('G3 B3 D4 F4', 'G1')]
    k, sn = kick(195, 54, .15, .8, 2.2), variants(lambda: snare(220, .09, .7, .9, .7))
    rm, hh, oh, sh = variants(lambda: rim(1800, .018, .25)), variants(lambda: hat(.02, 8200)), variants(lambda: hat(.11, 7000, -.2)), variants(shaker)
    beat, hook = s.at('a', 'hook', 'out'), s.at('hook')
    s.kick_at(lambda: k, beat, 'x.........x.....' + 'x......x..x.....')
    s.pattern('snare', sn, beat, '....x.......x...')
    s.pattern('snare', variants(lambda: clap(.08)), hook, '....x.......x...', .7)
    s.pattern('perc', rm, beat, '...x...x.x.....x' + '.x.x...x.....x.x', .8, .002)
    s.pattern('hat', hh, beat + s.at('intro')[4:], 'x-xxo-xox-xxo-xx', .75, .002)
    s.pattern('hat', oh, beat, '..x...x...x...x.', .7)
    s.pattern('hat', sh, hook, '-o-o-o-o-o-o-o-o', .8, .002)
    org = cached(lambda m, g: bass(m, g, cut=420, env=1500, dec=.06, kind='square', drive=2.2, sub=.9))
    s.low('bass', org, prog, beat, [[(0, 1.5, 0), (3, 1.2, 0), (6, 1.2, 12), (7, 1.2, 7), (10, 2.2, 0), (14, 1.2, 12)], [(0, 1.5, 0), (3, 1.2, 12), (5, 1.2, 0), (7, 1.5, 0), (10, 1.5, 7), (13, 1.2, 0), (15, .8, 12)]])
    wb = cached(lambda m, g: wobble(m, g, 1 / (3 * s.s16), 200, 1800, 2.2, 1.8))
    s.low('wob', wb, prog, hook, [[(0, 2.6, 0), (10, 4.6, 0)], [(7, 2.6, 0), (10, 2.6, 0)]], .8)
    ep = cached(lambda m, g: epiano(m, g, .85))
    s.comp('keys', ep, prog, range(s.bars), [[(0, 1.8), (3, 1.4), (7, 2.6), (13, 1.4)], [(1, 1.4), (4, 1.8), (7, 1.4), (10, 3)]], .55, up=12)
    s.comp('stab', cached(lambda m, g: supersaw(m, g, cut=900, env=4200, dec=.11, a=.003, d=.2, s=.4, r=.08, voices=5)), prog, hook, [[(3, 1.2), (7, 1.6), (13, 1)], [(1, 1), (7, 1.2), (10, 1.6)]], .42, up=12)
    chop = 'r/3 G5/3 Eb5/2 r/2 F5/2 G5/4 | r/3 Bb5/3 G5/2 r/2 Eb5/2 C5/4 | r/3 C6/3 Ab5/2 r/2 G5/2 F5/4 | r/3 D5/3 F5/2 r/2 G5/2 B5/4'
    chop2 = 'Eb6/2 r/1 D6/3 C6/2 r/2 Bb5/2 G5/4 | C6/2 r/1 Bb5/3 G5/2 r/2 Ab5/2 Eb5/4 | Ab5/2 r/1 G5/3 F5/2 r/2 Ab5/2 C6/4 | B5/2 r/1 D6/3 B5/2 r/2 G5/2 F5/4'

    def vox(m, g):                                          # 切片人声的味道：带元音共振的方波
        x = lead(m, g, cut=7000, kind='pulse', vib=.1, sub=.2, r=.06)[0]
        return pan(bp(x, 600, 1100, 1) * 1.3 + bp(x, 1900, 3100, 1) * 1.0 + .25 * x, 0)
    vox = cached(vox)
    h = s.starts('hook', 4)
    s.line('lead', chop, s.starts('a', 4)[2:] + [x for i, x in enumerate(h) if i % 4 in (0, 1)], vox, gate=.75)
    s.line('lead', chop2, [x for i, x in enumerate(h) if i % 4 in (2, 3)], vox, gate=.75)
    s.line('bell', chop, s.starts('intro', 4) + s.starts('break', 4), cached(lambda m, g: bell(m, min(g, .25))))
    st = [s.starts('a', 32)[0], h[0], h[4]]
    for x in st[1:]:
        s.roll(sn, x - 1, 1, top=.7)
    s.drop(st)
    for x in s.starts('hook')[1:]:
        s.put('fx', crash(), x, 0, .55)
    return s.mix({'kick': (.96, 0, 0, 0), 'snare': (.9, 0, .15, 0), 'hat': (.52, 0, 0, 0), 'perc': (.44, 0, .14, .1), 'bass': (.5, .3, 0, 0), 'wob': (.26, .4, .03, 0), 'keys': (.32, .25, .18, .1),
                  'stab': (.3, .3, .16, .12), 'lead': (.56, .1, .22, .22), 'bell': (.38, 0, .3, .25), 'fx': (.34, 0, .1, 0)}, room=(1.6, 4600), gaps=st[1:], wide=('keys',), rel=.12)


# ======================================================================
# 19 · 弹簧底盘：142 BPM 泽西俱乐部，E 小调，五连踢
# ======================================================================
def spring_chassis():
    s = Track(142, [('intro', 8), ('a', 16), ('hook', 16), ('break', 8), ('hook', 24), ('out', 8)])
    prog = [('C3 E3 G3 B3', 'C2'), ('D3 F#3 A3 C4', 'D2'), ('E3 G3 B3 D4', 'E1'), ('B2 D3 F#3 A3', 'B1')]
    k, cl, sn = kick(215, 54, .15, .95, 2.8), variants(lambda: clap(.1)), variants(lambda: snare(220, .1))
    hh, oh, rm = variants(lambda: hat(.02, 8300)), variants(lambda: hat(.11, 7000, -.2)), variants(lambda: rim(1500, .02, .3))
    beat, hook = s.at('a', 'hook', 'out'), s.at('hook')
    s.kick_at(lambda: k, beat, 'x...x...x..x..x.')                              # 泽西俱乐部的招牌五连踢
    s.pattern('snare', cl, beat, '....x.......x...')
    s.pattern('snare', sn, hook, '..............o.' + '.......o......oo', .7)
    s.pattern('hat', hh, beat + s.at('intro')[4:], 'x-o-x-oox-o-x-oo', .75, .0015)
    s.pattern('hat', oh, hook, '..x...x...x...x.', .7)
    s.pattern('perc', rm, beat, '..x..x..x..x..x.', .7, .001)
    for bar in beat:                                        # 弹簧一样的“咔吱”滑音，卡在空拍上
        for st in (6, 13):
            n = int(.11 * SR)
            t = np.arange(n) / SR
            s.put('perc', pan(np.sin(2 * np.pi * np.cumsum(900 + 1500 * np.sin(np.pi * t / .11)) / SR) * np.sin(np.pi * t / .11) ** 2 * .35, .5 if st == 6 else -.5), bar, st, .8)
    s.low('sub', cached(lambda m, g: sub808(m, g, 3.4)), prog, beat, [[(0, 3.4, 0), (4, 3.4, 0), (8, 2.6, 0), (11, 2.6, 0), (14, 1.7, 12)]])
    st_ = cached(lambda m, g: supersaw(m, g, cut=1100, env=5000, dec=.13, a=.004, d=.25, s=.45, r=.08, voices=7))
    s.comp('stab', st_, prog, hook, [[(0, 2), (4, 2), (8, 1.6), (11, 1.6), (14, 1.4)]], .46, up=12)
    s.comp('keys', cached(lambda m, g: epiano(m, g, .8)), prog, s.at('intro', 'a', 'break', 'out'), [[(0, 3.4), (6, 1.5), (8, 2.6), (11, 2.6), (14, 1.6)]], .6, up=12)
    s.comp('pad', cached(lambda m, g: supersaw(m, g, cut=2000, a=.12, d=2, s=.9, r=.35, voices=5)), prog, s.at('hook', 'break'), [[(0, 15.7)]], .42, up=12)
    a = 'E5/2 G5/2 B5/3 A5/1 G5/4 E5/4 | F#5/2 A5/2 D6/3 B5/1 A5/4 F#5/4 | G5/2 B5/2 E6/3 D6/1 B5/4 G5/4 | F#5/2 A5/2 B5/3 A5/1 F#5/4 D5/4'
    b = 'G6/3 E6/3 B5/2 C6/2 r/1 B5/3 G5/2 | F#6/3 D6/3 A5/2 D6/2 r/1 A5/3 F#5/2 | E6/3 B5/3 G5/2 B5/2 r/1 D6/3 E6/2 | F#6/3 D6/3 B5/2 A5/2 r/1 B5/3 D6/2'
    pk = cached(lambda m, g: pluck(m, min(g, .2), cut=1500, env=5600, dec=.14, r=.18))
    h = s.starts('hook', 4)
    s.line('lead', a, [x for i, x in enumerate(h) if i % 4 in (0, 1)] + s.starts('a', 4)[1::2], pk)
    s.line('lead', b, [x for i, x in enumerate(h) if i % 4 in (2, 3)], pk)
    s.line('top', b, h[-2:], cached(lambda m, g: lead(m, g, cut=4600)), gate=.8)
    s.line('bell', a, s.starts('intro', 4) + s.starts('break', 4), cached(lambda m, g: bell(m, min(g, .3))))
    st = [s.starts('a', 32)[0], h[0], h[4]]
    for x in st[1:]:
        s.roll(sn, x - 2, 2, top=.75)
    s.drop(st)
    for x in s.starts('hook')[1:]:
        s.put('fx', crash(), x, 0, .6)
    return s.mix({'kick': (.96, 0, 0, 0), 'snare': (.86, 0, .15, 0), 'hat': (.48, 0, 0, 0), 'perc': (.42, 0, .14, .08), 'sub': (.48, .4, 0, 0), 'stab': (.38, .45, .14, .06), 'keys': (.36, .3, .18, .08),
                  'pad': (.24, .6, .18, 0), 'lead': (.56, .15, .2, .2), 'top': (.26, .15, .15, .15), 'bell': (.4, 0, .3, .25), 'fx': (.36, 0, .1, 0)}, room=(1.7, 4800), gaps=st[1:], wide=('pad', 'keys'), rel=.12)


# ======================================================================
# 20 · 像素狂飙：160 BPM 游戏机电子，D 大调 / B 小调
# ======================================================================
def pixel_rush():
    s = Track(160, [('intro', 8), ('verse', 16), ('hook', 16), ('break', 8), ('verse', 8), ('hook', 32), ('out', 8)])
    v = [('B3 D4 F#4', 'B1'), ('G3 B3 D4', 'G1'), ('D3 F#3 A3', 'D2'), ('A3 C#4 E4', 'A1')]
    h = [('G3 B3 D4', 'G1'), ('A3 C#4 E4', 'A1'), ('F#3 A3 C#4', 'F#1'), ('B3 D4 F#4', 'B1'), ('G3 B3 D4', 'G1'), ('A3 C#4 E4', 'A1'), ('D3 F#3 A3', 'D2'), ('D3 F#3 A3', 'D2')]
    k, sn, cl = kick(210, 54, .15, .9, 2.4), variants(lambda: snare(210, .12, .7, 1, .7)), variants(clap)
    hh, oh = variants(lambda: hat(.02, 8300)), variants(lambda: hat(.1, 7200, -.2))
    ch = cached(chip)
    verse, hook = s.at('verse', 'intro', 'out'), s.at('hook')
    s.kick_at(lambda: k, s.at('verse', 'out'), 'x...x...x...x...')
    s.kick_at(lambda: k, hook, 'x..x..x.x..x..x.' + 'x..x..x.x.x.x.x.')
    s.pattern('snare', sn, s.at('verse', 'hook', 'out'), '....x.......x...' + '....x.......x..o')
    s.pattern('snare', cl, hook, '....x.......x...', .7)
    s.pattern('hat', hh, s.at('verse', 'hook', 'out') + s.at('intro')[4:], 'x-oxx-oxx-oxx-oo', .7, .001)
    s.pattern('hat', oh, hook, '..x...x...x...x.', .8)
    bs = cached(lambda m, g: bass(m, g, cut=500, env=2200, dec=.07, kind='square', drive=2.0, r=.03))
    drive = [[(st, .85, 12 if st % 4 == 2 else 0) for st in range(16)]]
    s.low('bass', bs, v, s.at('verse', 'out') + s.at('intro')[4:], drive)
    s.low('bass', bs, h, hook, [[(0, 1.4, 0), (2, .8, 0), (3, 1.4, 12), (5, .8, 0), (6, 1.4, 0), (8, 1.4, 0), (10, .8, 12), (11, 1.4, 0), (13, .8, 0), (14, 1.6, 12)]])
    order = [0, 1, 2, 3, 4, 3, 2, 1]
    s.arp('arp', lambda m: ch(m, .05, 'pulse', p=.35), v, verse + s.at('break'), order, .8)
    s.arp('arp', lambda m: ch(m, .05, 'pulse', p=-.35), h, hook, [0, 1, 2, 0, 1, 2, 3, 2], .8, up=24)
    s.comp('stab', cached(lambda m, g: supersaw(m, g, cut=1400, env=4800, dec=.13, a=.004, d=.25, s=.5, r=.08, voices=5)), h, hook, [[(0, 2.4), (3, 2.4), (6, 1.6), (8, 2.4), (11, 2.4), (14, 1.6)]], .45, up=12)
    s.comp('pad', cached(lambda m, g: supersaw(m, g, cut=1700, a=.15, d=2, s=.9, r=.35, voices=5)), v, s.at('verse', 'break'), [[(0, 15.7)]], .4, up=12)
    va = 'F#5/4 B5/2 D6/4 C#6/2 B5/4 | D6/4 B5/2 G5/4 A5/2 B5/4 | A5/4 F#5/2 D5/4 F#5/2 A5/4 | C#6/4 A5/2 E5/4 A5/2 C#6/4'
    ho = ('B5/2 D6/2 G6/2 D6/2 B5/4 D6/4 | C#6/2 E6/2 A6/2 E6/2 C#6/4 E6/4 | A5/4 C#6/2 F#6/6 E6/4 | D6/6 C#6/2 B5/8 | '
          'B5/2 D6/2 G6/2 D6/2 B5/4 G6/4 | A6/4 G6/2 E6/6 C#6/4 | F#6/6 E6/2 D6/8 | A5/2 D6/2 F#6/2 A6/2 F#6/4 D6/4')
    sq = cached(lambda m, g, prev=None: chip(m, g, 'square', .18, .05, 0, prev))
    s.line('lead', va, s.starts('verse', 4)[2:], sq, mono=True, gate=.85)
    s.line('lead', ho, s.starts('hook'), sq, mono=True, gate=.88)
    s.line('fat', ho, s.starts('hook')[1:2] + s.starts('hook')[4:], cached(lambda m, g: lead(m, g, cut=5000)), shift=-12, gate=.85)
    s.line('soft', va, s.starts('break', 4) + s.starts('intro', 4), cached(lambda m, g: chip(m, g, 'tri', .15, .1)))
    st = [s.starts('verse', 32)[0]] + [a for n, a, _ in s.form if n == 'hook']
    for x in st[1:]:
        s.roll(sn, x - 2, 2, top=.8)
    s.drop(st)
    for x in s.starts('hook')[1:]:
        s.put('fx', crash(), x, 0, .6)
    s.toms([x + 7 for x in s.starts('hook')], ((8, 55), (9, 55), (10, 52), (11, 52), (12, 48), (13, 48), (14, 43), (15, 43)))
    return s.mix({'kick': (.95, 0, 0, 0), 'snare': (.9, 0, .13, 0), 'hat': (.48, 0, 0, 0), 'tom': (.5, 0, .15, 0), 'bass': (.5, .3, 0, 0), 'arp': (.24, .25, .1, .12), 'stab': (.34, .4, .12, 0),
                  'pad': (.22, .5, .16, 0), 'lead': (.42, .1, .14, .18), 'fat': (.3, .1, .1, .08), 'soft': (.5, 0, .22, .22), 'fx': (.34, 0, .1, 0)}, room=(1.4, 5200), gaps=st[1:], drive=.1, wide=('pad',), rel=.11)


SONGS = {'bgm9': turbo_neon, 'bgm10': redline, 'bgm11': floor_it, 'bgm12': night_raid, 'bgm13': breaks_block, 'bgm14': steel_pulse,
         'bgm15': tropic_turn, 'bgm16': double_trap, 'bgm17': aurora_sprint, 'bgm18': midnight_garage, 'bgm19': spring_chassis, 'bgm20': pixel_rush}
