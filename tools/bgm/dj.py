# -*- coding: utf-8 -*-
"""二十首原创 DJ 舞曲（bgm21～bgm40）。和 beats.py 的区别：都按 DJ 现场的走法编——
前奏只有鼓、蓄力段鼓点越来越密、落点前掐断喊一声“嘿”，再加搓碟、警笛、人声切片。"""
from beats import *
from synth import pan                       # beats 里有同名局部函数，这里明确用合成器的

CLUB = {'kick': (.92, 0, 0, 0), 'kick2': (.85, 0, 0, 0), 'snare': (.84, 0, .15, 0), 'ghost': (.5, 0, .08, 0), 'hat': (.48, 0, 0, 0), 'perc': (.42, 0, .12, .06), 'tom': (.52, 0, .18, 0),
        'bass': (.54, .5, 0, 0), 'sub': (.48, .45, 0, 0), 'wob': (.48, .5, .03, 0), 'acid': (.42, .35, .08, .1), 'pad': (.27, .65, .18, 0), 'stab': (.35, .55, .14, .05),
        'keys': (.36, .4, .16, .08), 'arp': (.34, .45, .16, .14), 'lead': (.46, .3, .18, .18), 'top': (.18, .3, .2, .2), 'low': (.24, .3, 0, 0), 'soft': (.4, .1, .3, .25),
        'vox': (.46, .25, .2, .22), 'shout': (.78, 0, .2, .12), 'scr': (.6, 0, .06, .08), 'fx': (.38, 0, .1, 0)}
FORM = [('intro', 8), ('break', 8), ('build', 8), ('drop', 16), ('mid', 8), ('build', 8), ('drop', 16), ('out', 8)]
FOUR = 'x...x...x...x...'
OFF = [[(2, 1.6, 0), (6, 1.6, 0), (10, 1.6, 0), (14, 1.6, 0)]]


class Set(Track):
    def __init__(self, bpm, form=FORM, swing=0.0):
        super().__init__(bpm, form, swing)
        self.hit = [a for n, a, _ in self.form if n == 'drop']          # 每个落点
        self.up = [(a, n) for nm, a, n in self.form if nm == 'build']
        d = [s_ for s_ in ([b for b in range(a, a + n)] for nm, a, n in self.form if nm == 'drop')]
        self.d1, self.d2 = d[0], d[-1]
        self.hats = variants(lambda: hat(.022, 8200)), variants(lambda: hat(.12, 7100, -.2))
        self.sn, self.cl = variants(lambda: snare(205, .12)), variants(clap)
        self.hey = variants(shout, 3)

    def half(self, which, part):
        """落段的前 8 或后 8 小节起点。"""
        return [d[0] + part * 8 for d in which if len(d) > part * 8]

    def climb(self, k, wail=True, hey=True):
        """蓄力：四踩 → 八分 → 十六分，军鼓滚奏，最后一拍掐掉只剩人声。"""
        for a, n in self.up:
            q = n // 4
            self.kick_at(lambda: k, range(a, a + 2 * q), FOUR, .9)
            self.kick_at(lambda: k, range(a + 2 * q, a + 3 * q), 'x.x.x.x.x.x.x.x.', .75)
            self.kick_at(lambda: k, range(a + 3 * q, a + n), 'xoxoxoxoxoxoxoxo', .6)
            self.pattern('snare', self.cl, range(a, a + 2 * q), '....x.......x...', .8)
            self.roll(self.sn, a + n // 2, n // 2, top=.85)
            if wail:
                self.put('fx', siren(2 * 16 * self.s16 - 4 * self.s16, 500, 1300, 1 / (4 * self.s16)), a + n - 2, 0, .5)
            if hey:
                self.put('fx', self.hey(), a + n - 1, 12, 1.5)
        self.drop(self.hit, 4)

    def cheer(self, bars, pat='....x.......x...', gain=.9):
        self.pattern('shout', self.hey, bars, pat, gain)

    def scratches(self, bars, step=8):
        """小节后半段搓一串。"""
        a = scratch([(1, .22), (1, -.2), (.5, .15), (.5, -.15), (1, .25), (1.5, -.2), (1.5, .3), (1, -.3)], self.s16)
        b = scratch([(2, .3), (1, -.25), (1, .25), (.5, -.12), (.5, .12), (.5, -.12), (.5, .12), (2, -.28)], self.s16)
        for i, x in enumerate(bars):
            self.put('scr', (a, b)[i % 2], x, step)

    def ends(self, *names, every=8):
        """段落里每隔几小节的最后一小节，用来放过门。"""
        return [b + every - 1 for nm in names for b in self.starts(nm, every)]

    def done(self, over=None, **k):
        rows = {**{b: CLUB[b] for b in self.bus if b in CLUB}, **(over or {})}
        k.setdefault('gaps', self.hit)
        k.setdefault('wide', [b for b in ('pad', 'stab', 'keys') if b in rows])
        k.setdefault('rel', .14)
        return self.mix(rows, **k)


def layer(*parts):
    """几个音色叠在一起，长短不一就补空白。"""
    out = np.zeros((2, max(x.shape[1] for x in parts)))
    for x in parts:
        out[:, :x.shape[1]] += x
    return out


def saw(cut=6000, r=.15, **k):
    return cached(lambda m, g: supersaw(m, g, cut=cut, a=.004, d=.4, s=.8, r=r, **k))


def stabs(cut=1200, env=5000, dec=.13, voices=5, **k):
    return cached(lambda m, g: supersaw(m, g, cut=cut, env=env, dec=dec, a=.004, d=.25, s=.45, r=.08, voices=voices, **k))


def pads(cut=1900):
    return cached(lambda m, g: supersaw(m, g, cut=cut, a=.1, d=2, s=.88, r=.35, voices=5))


def lows(cut=280, env=2300, dec=.09, drive=2.0, **k):
    return cached(lambda m, g: bass(m, g, cut=cut, env=env, dec=dec, drive=drive, **k))


def bells(top=.35):
    return cached(lambda m, g: bell(m, min(g, top)))


def plucks(cut=1100, env=5000, dec=.11, top=.2):
    return cached(lambda m, g: pluck(m, min(g, top), cut=cut, env=env, dec=dec))


def talk(vowel='a', **k):
    return cached(lambda m, g: vox(m, g, vowel, **k))


# ---- 21 · 全场摇摆：138 BPM 越南鼓，A 小调。反拍滚动贝斯 + 滑音主奏
def vina_sway():
    s = Set(138)
    p = [('A3 C4 E4', 'A1'), ('F3 A3 C4', 'F1'), ('G3 B3 D4', 'G1'), ('E3 G3 B3', 'E1')]
    k, (hh, oh), drop = kick(215, 52, .2, 1.0, 3.0), s.hats, s.at('drop')
    beat = s.at('intro', 'drop', 'out')
    house_kit(s, beat, k, s.cl, hh, oh, hat_pat='x-oxx-oxx-oxx-oo')
    s.pattern('perc', variants(lambda: rim(1500, .02, .3)), drop, 'x..x..x.x..x.xx.', .8, .001)
    for b in drop + s.at('intro')[4:]:                          # 高低对答的木鼓，越南鼓的味道
        for st, m in ((3, 62), (6, 57), (7, 62), (11, 62), (14, 57), (15, 55)):
            s.put('tom', tom(m, .07, .3 if m > 60 else -.3), b, st, .6)
    s.low('bass', lows(300, 3000, .07, 2.6), p, drop + s.at('out'), [[(2, .9, 0), (3, .9, 0), (6, .9, 0), (7, .9, 12), (10, .9, 0), (11, .9, 0), (14, .9, 12), (15, .9, 0)]])
    s.low('bass', lows(240, 500), p, s.at('break', 'mid', 'build'), [[(0, 15, 0)]], .6)
    a = 'A5/2 A5/2 E5/2 A5/2 C6/3 B5/3 A5/2 | A5/2 A5/2 F5/2 A5/2 C6/3 D6/3 C6/2 | B5/2 B5/2 G5/2 B5/2 D6/3 C6/3 B5/2 | B5/2 G5/2 E5/2 G5/2 B5/4 r/4'
    b = 'E6/3 D6/3 C6/2 A5/3 C6/3 A5/2 | F5/2 A5/2 C6/2 F6/2 C6/4 A5/4 | D6/3 C6/3 B5/2 G5/3 B5/3 D6/2 | E6/4 D6/2 B5/2 G5/4 E5/4'
    hook = cached(lambda m, g, prev=None: lead(m, g, prev, cut=6000, glide=.07, a=.004))
    st = s.starts('drop', 4)
    s.line('lead', a, [x for i, x in enumerate(st) if i % 4 != 2], hook, mono=True, gate=.85)
    s.line('lead', b, [x for i, x in enumerate(st) if i % 4 == 2], hook, mono=True, gate=.85)
    s.line('top', a + ' | ' + b, s.half([s.d2], 0), saw(5200), shift=-12, gate=.7)
    s.line('soft', b, s.starts('break', 4) + s.starts('mid', 4), bells())
    s.line('soft', a, s.starts('build', 4), plucks())
    s.comp('pad', pads(), p, s.at('break', 'mid', 'build'), [[(0, 15.6)]], up=12)
    s.comp('stab', stabs(1400), p, drop, [[(0, 1.4), (3, 1.4), (6, 1.4), (11, 1.4), (14, 1.2)]], .42, up=12)
    s.cheer(s.d1[8:] + s.d2, '..............x.')
    s.scratches(s.ends('intro', 'drop'))
    s.climb(k)
    return s.done(rel=.11)


# ---- 22 · 主舞台：128 BPM 大房间，F 小调。旋律在间奏，落点只剩鼓和单音
def main_stage():
    s = Set(128)
    p = [('F3 Ab3 C4', 'F1'), ('Db3 F3 Ab3', 'Db2'), ('Ab3 C4 Eb4', 'Ab1'), ('Eb3 G3 Bb3', 'Eb2')]
    k, (hh, oh), drop = kick(200, 49, .25, .9, 2.4), s.hats, s.at('drop')
    hk = cached(lambda m, g: hardkick(m, g, 2.6, 330))
    for b in drop:                                              # 底鼓拖着 F 音的长尾巴，自己就是贝斯
        for st in (0, 4, 8, 12) if b % 8 != 7 else (0, 4, 8, 10, 12, 14):
            s.put('kick', hk(midi('F1'), round((3.5 if b % 8 != 7 or st < 8 else 1.7) * s.s16, 4)), b, st, .85)
            s.kicks.append(s.t(b, st))
    house_kit(s, s.at('intro', 'out'), k, s.cl, hh, oh)
    s.pattern('snare', s.cl, s.d1[8:] + s.d2, '....x.......x...')
    s.pattern('hat', oh, s.d1[8:] + s.d2, '..x...x...x...x.', .8)
    s.toms([x + 3 for x in s.starts('drop', 4)])
    a = ('C6/6 Bb5/2 Ab5/4 F5/4 | Ab5/6 Bb5/2 Ab5/4 F5/4 | C6/6 Db6/2 C6/4 Ab5/4 | Bb5/6 Ab5/2 G5/4 Eb5/4 | '
         'C6/6 Eb6/2 F6/4 C6/4 | Db6/6 C6/2 Ab5/4 F5/4 | Eb6/6 C6/2 Ab5/4 C6/4 | Bb5/8 G5/4 Bb5/4')
    r = 'F5/3 F5/3 F5/2 C6/3 Ab5/3 F5/2 | F5/3 F5/3 F5/2 Eb5/3 F5/3 Ab5/2 | F5/3 F5/3 F5/2 C6/3 Db6/3 C6/2 | Ab5/2 Ab5/2 G5/2 G5/2 F5/4 r/4'
    s.line('soft', a, s.starts('break') + s.starts('mid'), cached(lambda m, g: piano(m, g)))
    s.line('top', a, s.starts('mid') + s.starts('build'), saw(5200), gate=.9)
    s.comp('pad', pads(2200), p, s.at('break', 'mid', 'build'), [[(0, 15.6)]], up=12)
    s.low('sub', lows(200, 300), p, s.at('break', 'mid', 'build'), [[(0, 15, 0)]], .7)
    riff = cached(lambda m, g: layer(pluck(m, min(g, .16), cut=1500, env=6500, dec=.1, kind='square'), .6 * pluck(m - 12, min(g, .16), cut=900, env=5000, dec=.1)))
    s.line('lead', r, s.starts('drop', 4), riff, gate=.75)
    s.line('low', r, s.half([s.d1, s.d2], 1) + [s.d2[0], s.d2[12]], saw(4200), shift=-12, gate=.7)
    s.cheer(s.d2, '....x.......x...', .8)
    s.climb(k)
    return s.done({'kick': (.84, 0, .05, 0), 'lead': (.6, .3, .22, .2), 'top': (.24, .3, .2, .2), 'low': (.3, .4, .08, 0)}, room=(2.6, 4200))


# ---- 23 · 弹跳引擎：128 BPM 墨尔本弹跳，G 小调。反拍金属“咚”
def bounce_engine():
    s = Set(128)
    p = [('G3 Bb3 D4', 'G1'), ('Eb3 G3 Bb3', 'Eb2'), ('F3 A3 C4', 'F1'), ('D3 F#3 A3', 'D2')]
    k, (hh, oh), drop = kick(210, 50, .22, .9, 2.6), s.hats, s.at('drop')
    house_kit(s, s.at('intro', 'drop', 'out'), k, s.cl, hh, oh)
    dk = cached(lambda m, g: donk(m, g))
    s.low('bass', dk, p, drop + s.at('out') + s.at('intro')[4:], [[(2, 1.5, 12), (6, 1.5, 12), (10, 1.5, 12), (14, 1.5, 12)], [(2, 1.5, 12), (6, 1, 12), (7, 1, 24), (10, 1.5, 12), (13, 1, 12), (14, 1.5, 24)]])
    s.low('sub', lows(200, 300), p, s.at('drop', 'break', 'mid', 'build'), [[(2, 1.8, 0), (6, 1.8, 0), (10, 1.8, 0), (14, 1.8, 0)]], .8)
    a = 'r/2 G5/1 G5/1 r/2 G5/2 r/2 Bb5/2 r/2 D6/2 | r/2 G5/1 G5/1 r/2 G5/2 r/2 Eb6/2 r/2 D6/2 | r/2 A5/1 A5/1 r/2 A5/2 r/2 C6/2 r/2 F6/2 | r/2 F#5/1 F#5/1 r/2 A5/2 D6/2 C6/2 A5/2 F#5/2'
    c = 'D6/4 Bb5/4 G5/4 A5/2 Bb5/2 | Bb5/6 G5/2 Eb5/4 G5/4 | C6/4 A5/4 F5/4 G5/2 A5/2 | A5/6 F#5/2 D5/4 F#5/4'
    horn = cached(lambda m, g: supersaw(m, g, cut=1600, env=5200, dec=.12, a=.004, d=.25, s=.6, r=.06, voices=5, scoop=1.2))
    s.line('lead', a, s.starts('drop', 4), horn, gate=.85)
    s.line('low', a, s.half([s.d1, s.d2], 1) + [s.d2[0], s.d2[4]], horn, shift=-12, gate=.85)
    s.line('soft', c, s.starts('break', 4) + s.starts('mid', 4), plucks(900, 3800, .16, .3))
    s.line('vox', c, s.starts('mid', 4) + s.starts('build', 4)[2:], talk('o'))
    s.comp('pad', pads(), p, s.at('break', 'mid', 'build'), [[(0, 15.6)]], up=12)
    s.comp('stab', stabs(), p, s.d2, [[(0, 1.3), (4, 1.3), (8, 1.3), (12, 1.3)]], .36, up=12)
    s.cheer(drop, '....x.......x...' + '....x.......x.x.', .75)
    s.scratches(s.ends('drop', 'intro'))
    s.climb(k)
    return s.done({'bass': (.62, .25, .06, .04), 'lead': (.68, .15, .14, .1), 'low': (.36, .25, .05, 0)}, rel=.12)


# ---- 24 · 电流过载：128 BPM 电音浩室，D 小调。锯齿重低音和方波对吼
def overload():
    s = Set(128)
    p = [('D3 F3 A3', 'D2'), ('D3 F3 A3', 'D2'), ('Bb2 D3 F3', 'Bb1'), ('C3 E3 G3', 'C2')]
    k, (hh, oh), drop = kick(205, 50, .22, 1.0, 3.0), s.hats, s.at('drop')
    house_kit(s, s.at('intro', 'drop', 'out'), k, s.sn, hh, oh, 'x...x...x...x...' * 3 + 'x...x...x.x.x.xx')
    s.pattern('ghost', variants(lambda: snare(240, .05, .4, .7, .2)), drop, '.......o.-....o-', .8)
    u = 1 / s.s16
    gr = cached(lambda m, g, rate, hi, ph: wobble(m, g, rate, 180, hi, 3.6, 3.4, phase=ph))
    for b in drop + s.at('intro')[4:]:
        r = midi(p[b % 4][1])
        if b % 2 == 0:
            hits = [(0, 1.5, 0, u / 3, 3000, .5), (2, 1.5, 0, u / 3, 2400, .5), (4, 1.5, 12, u / 2, 3600, .2), (6, 2.6, 0, u / 2, 3400, 0), (10, 1.5, 0, u / 3, 2600, .5), (12, 3.4, 0, u / 2, 4200, .2)]
        else:
            hits = [(0, 1.5, 0, u / 3, 3000, .5), (3, 1.5, 0, u / 3, 3400, .5), (6, 1.5, 3, u / 3, 2800, .5), (8, 1.5, 0, u / 2, 3600, .2), (10, 5.2, 0, u / 1.5, 4600, 0)]
        for st, ln, iv, rate, hi, ph in hits:
            s.put('wob', gr(r + iv, round(ln * s.s16, 4), round(rate, 3), hi, ph), b, st)
    a = 'D6/2 r/1 D6/1 r/2 C6/2 D6/2 F6/2 E6/2 C6/2 | D6/2 r/1 D6/1 r/2 A5/2 C6/2 D6/2 A5/4 | D6/2 r/1 D6/1 r/2 Bb5/2 D6/2 F6/2 D6/4 | E6/2 r/1 E6/1 r/2 C6/2 G5/2 C6/2 E6/4'
    c = 'A5/8 F5/4 A5/4 | D6/8 C6/4 A5/4 | Bb5/8 F5/4 D5/4 | E5/4 G5/4 C6/8'
    sq = cached(lambda m, g: lead(m, g, cut=5200, kind='square', sub=.5, a=.003, r=.07))
    s.line('lead', a, s.half([s.d1, s.d2], 1) + [s.d1[12], s.d2[0], s.d2[4], s.d2[12]], sq, gate=.8)
    s.line('vox', c, s.starts('break', 4) + s.starts('mid', 4), talk('a'))
    s.arp('arp', cached(lambda m: pluck(m, .06, cut=900, env=4600, dec=.07)), p, s.at('break', 'mid', 'build'), [0, 1, 2, 3, 2, 1, 4, 2])
    s.comp('pad', pads(1500), p, s.at('break', 'mid', 'build'), [[(0, 15.6)]], up=12)
    s.low('sub', lows(220, 400), p, s.at('break', 'mid', 'build'), OFF, .8)
    s.scratches(s.ends('drop', every=4)[::2] + s.ends('intro'))
    s.cheer(s.d2, '............x...')
    s.climb(k)
    return s.done({'wob': (.56, .45, .03, 0), 'lead': (.4, .2, .14, .14)}, drive=.2, rel=.12)


# ---- 25 · 未来弹跳：126 BPM，升 F 小调。亮和弦跳着走，金属低音接话
def future_hop():
    s = Set(126)
    p = [('D3 F#3 A3 C#4', 'D2'), ('E3 G#3 B3 D4', 'E2'), ('C#3 E3 G#3 B3', 'C#2'), ('F#3 A3 C#4 E4', 'F#1')]
    k, (hh, oh), drop = kick(195, 50, .2, .8, 2.2), s.hats, s.at('drop')
    house_kit(s, s.at('intro', 'drop', 'out'), k, s.cl, hh, oh, hat_pat='x-xox-xox-xox-xx')
    s.pattern('perc', variants(lambda: rim(2100, .015, -.3)), drop, '...x..x....x..x.', .7)
    s.comp('stab', stabs(1800, 6500, .16, 7), p, drop, [[(0, 2.2), (3, 2.2), (6, 1.3), (10, 1.3), (12, 1.3), (14, 1.3)], [(0, 2.2), (3, 2.2), (7, 1.3), (8, 2.2), (11, 2.2), (14, 1.3)]], .5, up=12)
    s.low('bass', cached(lambda m, g: layer(donk(m, g, 4.5, 1.0), .5 * bass(m, g, 260, 1800, .08))), p, drop, [[(0, 2.4, 0), (3, 2.4, 0), (6, 1.5, 12), (10, 1.5, 0), (12, 1.5, 7), (14, 1.5, 12)], [(0, 2.4, 0), (3, 2.4, 0), (7, .9, 12), (8, 2.4, 0), (11, 2.4, 0), (14, 1.5, 12)]])
    s.low('sub', lows(220, 500), p, s.at('intro', 'break', 'mid', 'build', 'out'), OFF, .8)
    a = 'F#5/2 A5/2 r/1 C#6/2 r/1 A5/2 F#5/2 A5/2 C#6/2 | B5/2 G#5/2 r/1 B5/2 r/1 E6/2 D6/2 B5/2 G#5/2 | C#6/2 B5/2 r/1 G#5/2 r/1 E5/2 G#5/2 B5/2 C#6/2 | C#6/3 A5/3 F#5/2 A5/2 C#6/2 E6/4'
    b = 'F#6/3 E6/3 C#6/2 A5/4 C#6/4 | E6/3 D6/3 B5/2 G#5/4 B5/4 | E6/3 C#6/3 B5/2 G#5/4 E5/4 | F#5/2 A5/2 C#6/2 E6/2 F#6/4 C#6/4'
    ld = cached(lambda m, g: layer(chip(m, g, 'square', .1, .06) * .6, pluck(m, min(g, .2), 1600, 6000, .12)))
    st = s.starts('drop', 4)
    s.line('lead', a, [x for i, x in enumerate(st) if i % 4 in (0, 1, 3)], ld, gate=.8)
    s.line('lead', b, [x for i, x in enumerate(st) if i % 4 == 2], ld, gate=.8)
    s.line('vox', b, s.starts('mid', 4) + s.starts('build', 4)[::2], talk('a'))
    s.line('soft', a, s.starts('break', 4) + s.starts('mid', 4), bells(.3))
    s.comp('keys', cached(lambda m, g: piano(m, g)), p, s.at('break', 'mid', 'build'), [[(0, 2.6), (3, 2.6), (6, 1.8), (8, 2.6), (11, 2.6), (14, 1.8)]], .42, up=12)
    s.cheer(s.d2, '..............x.')
    s.climb(k, wail=False)
    return s.done({'bass': (.5, .3, .03, 0), 'stab': (.42, .6, .14, .05)}, rel=.15)


# ---- 26 · 深夜低音：124 BPM 拍击浩室，C 小调。弹跳低音 + 人声主旋律
def slap_night():
    s = Set(124)
    p = [('C3 Eb3 G3', 'C2'), ('Ab2 C3 Eb3', 'Ab1'), ('Eb3 G3 Bb3', 'Eb2'), ('Bb2 D3 F3', 'Bb1')]
    k, (hh, oh), drop = kick(190, 48, .24, .7, 2.2), s.hats, s.at('drop')
    house_kit(s, s.at('intro', 'drop', 'out'), k, s.cl, hh, oh, hat_pat='..o...o...o...oo')
    s.pattern('perc', variants(shaker), drop + s.at('mid'), 'o-x-o-x-o-x-o-x-', .8, .002)
    slap = cached(lambda m, g: layer(bass(m, g, cut=200, env=3600, dec=.05, drive=2.6, q=2.2, sub=1.0), .25 * donk(m + 12, .06)))
    s.low('bass', slap, p, drop + s.at('out') + s.at('intro')[4:], [[(2, 1.6, 0), (5, .8, 0), (6, 1.6, 12), (10, 1.6, 0), (13, .8, 0), (14, 1.6, 12)], [(2, 1.6, 0), (4, .8, 0), (6, 1.6, 12), (9, .8, 0), (10, 1.6, 0), (12, .8, 7), (14, 1.6, 12)]])
    a = 'G5/3 Eb5/3 C5/2 D5/3 Eb5/5 | C5/3 Eb5/3 G5/2 G5/3 Ab5/5 | Bb5/3 G5/3 Eb5/2 F5/3 G5/5 | F5/3 D5/3 Bb4/2 D5/3 F5/5'
    b = 'C6/3 Bb5/3 G5/2 Eb5/4 G5/4 | C6/3 Ab5/3 G5/2 Eb5/4 C5/4 | Eb5/3 G5/3 Bb5/2 Eb6/4 Bb5/4 | D6/3 Bb5/3 F5/2 D5/4 F5/4'
    st = s.starts('drop', 4)
    s.line('vox', a, [x for i, x in enumerate(st) if i % 4 != 2] + s.starts('break', 4), talk('a'), gate=.85)
    s.line('vox', b, [x for i, x in enumerate(st) if i % 4 == 2] + s.starts('mid', 4), talk('o'), gate=.85)
    s.line('lead', a, s.half([s.d2], 0) + s.half([s.d1, s.d2], 1), plucks(1400, 5200, .1), gate=.6)
    s.comp('pad', pads(1300), p, range(s.bars), [[(0, 15.6)]], .45, up=12)
    s.comp('keys', cached(lambda m, g: piano(m, g, hard=.6)), p, s.at('break', 'mid', 'build'), [[(0, 5.5), (6, 5.5), (12, 3.6)]], .45, up=12)
    s.climb(k, wail=False)
    return s.done({'bass': (.62, .4, .02, 0), 'vox': (.58, .15, .24, .24), 'pad': (.22, .8, .2, 0)}, rel=.17)


# ---- 27 · 迷幻隧道：142 BPM 迷幻出神，E 小调。底鼓后面紧跟三下贝斯
def psy_tunnel():
    s = Set(142, [('intro', 8), ('groove', 8), ('break', 8), ('build', 8), ('drop', 16), ('mid', 8), ('build', 8), ('drop', 24), ('out', 4)])
    p = [('E3 G3 B3', 'E1'), ('E3 G3 B3', 'E1'), ('E3 G3 B3', 'E1'), ('F3 A3 C4', 'F1')]
    k, (hh, oh), drop = kick(230, 50, .16, 1.0, 2.8), s.hats, s.at('drop')
    beat = s.at('intro', 'groove', 'drop', 'out')
    house_kit(s, beat, k, s.cl, hh, oh, hat_pat='x-oxx-oxx-oxx-ox')
    s.low('bass', lows(260, 2600, .045, 2.0, r=.02), p, beat + s.at('build'), [[(st, .8, 0) for st in range(16) if st % 4]])
    ac = {}
    seq = [0, 0, 12, 0, 7, 0, 3, 10, 0, 12, 0, 7, 3, 0, 10, 12]
    for b in s.at('groove', 'build', 'drop', 'mid'):                # 酸性音型每 8 小节慢慢拧开
        r, cut = midi(p[b % 4][1]) + 24, round(350 + 1500 * ((b % 8) / 7), 0)
        for st in range(16):
            iv = seq[(st + 3 * (b % 2)) % 16]
            if b % 4 == 3 and iv in (3, 10):
                iv = 4 if iv == 3 else 7
            key = (r + iv, cut, st % 3 == 0)
            if key not in ac:
                ac[key] = acid(r + iv, .8 * s.s16, cut, 4200 if key[2] else 1800, .07, 7)
            s.put('acid', ac[key], b, st, 1 if key[2] else .7)
    a = 'B5/3 B5/3 E6/2 D6/3 B5/3 G5/2 | G5/3 B5/3 E5/2 G5/2 B5/2 E6/4 | B5/3 B5/3 G6/2 E6/3 D6/3 B5/2 | C6/3 A5/3 F5/2 A5/2 C6/2 F6/4'
    s.line('lead', a, s.half([s.d1, s.d2], 1) + [s.d1[12], s.d2[12], s.d2[16], s.d2[20]], saw(6500), gate=.7)
    s.line('soft', a, s.starts('break', 4) + s.starts('mid', 4), cached(lambda m, g: flute(m, g)))
    s.comp('pad', pads(1400), p, s.at('break', 'mid', 'build'), [[(0, 15.6)]], up=12)
    s.comp('stab', stabs(2200, 5000, .05), p, drop, [[(2, .7), (5, .7), (8, .7), (11, .7), (14, .7)]], .4, up=24)
    for b in s.starts('drop') + s.starts('groove'):                 # 激光下坠
        n = int(.5 * SR)
        t = np.arange(n) / SR
        s.put('fx', pan(np.sin(2 * np.pi * np.cumsum(150 + 3800 * np.exp(-t / .07)) / SR) * np.exp(-t / .16) * .5, .4), b + 3, 12)
    s.climb(k)
    return s.done({'acid': (.46, .25, .12, .16), 'bass': (.6, .2, 0, 0)}, rel=.07, echo=(3, .45, 7), fade=3)


# ---- 28 · 举起双手：142 BPM 手摇舞曲，A 小调 / C 大调。反拍贝斯 + 大和弦齐唱
def hands_high():
    s = Set(142)
    p = [('F3 A3 C4', 'F1'), ('G3 B3 D4', 'G1'), ('A3 C4 E4', 'A1'), ('C4 E4 G4', 'C2')]
    k, (hh, oh), drop = kick(205, 52, .19, .9, 2.6), s.hats, s.at('drop')
    beat = s.at('intro', 'drop', 'out')
    house_kit(s, beat, k, s.cl, hh, oh)
    s.low('bass', lows(320, 2800, .08, 2.2), p, beat + s.at('build'), OFF)
    a = 'A5/2 C6/2 A5/2 F5/2 A5/2 C6/2 F6/4 | G5/2 B5/2 G5/2 D5/2 G5/2 B5/2 D6/4 | A5/2 C6/2 E6/2 C6/2 A5/2 C6/2 E6/2 D6/2 | C6/2 E6/2 D6/2 C6/2 G5/2 C6/2 E6/4'
    b = 'C6/4 A5/2 C6/2 F6/4 E6/2 C6/2 | D6/4 B5/2 D6/2 G6/4 F6/2 D6/2 | E6/4 C6/2 E6/2 A6/4 G6/2 E6/2 | G6/4 E6/2 C6/2 D6/2 E6/2 C6/4'
    s.line('lead', a + ' | ' + b, s.starts('drop'), saw(7000, .12, det=.2), gate=.8)
    s.line('top', b, s.half([s.d2], 1) + [s.d2[4]], plucks(2000, 6000, .1), shift=-12)
    s.line('soft', b, s.starts('break', 4) + s.starts('mid', 4), cached(lambda m, g: piano(m, g)))
    s.line('soft', a, s.starts('build', 4), plucks())
    s.comp('stab', stabs(2600, 5000, .15, 7), p, drop, [[(0, 2.6), (3, 2.6), (6, 1.7), (8, 2.6), (11, 2.6), (14, 1.7)]], .42, up=12)
    s.comp('pad', pads(2300), p, s.at('break', 'mid', 'build', 'drop'), [[(0, 15.6)]], .42, up=12)
    s.cheer(drop, '............x...' + '....x...x...x...', .8)
    s.scratches(s.ends('drop'))
    s.climb(k)
    return s.done(rel=.12)


# ---- 29 · 极限狂欢：170 BPM 快乐硬核，G 大调。钢琴和弦狂奔
def happy_rave():
    s = Set(170, [('intro', 8), ('break', 16), ('build', 8), ('drop', 32), ('mid', 8), ('build', 8), ('drop', 24), ('out', 8)])
    p = [('C4 E4 G4', 'C2'), ('D4 F#4 A4', 'D2'), ('G3 B3 D4', 'G1'), ('E3 G3 B3', 'E1')]
    k, (hh, oh), drop = kick(225, 54, .17, 1.0, 3.4), s.hats, s.at('drop')
    beat = s.at('intro', 'drop', 'out')
    house_kit(s, beat, k, s.cl, hh, oh, hat_pat='x-o-x-o-x-o-x-oo')
    brk = variants(lambda: snare(225, .09, .8, 1, .6))              # 底下垫一层碎拍
    s.pattern('ghost', brk, drop, '....x..o.o..x..o' + '....x..o.o.ox.oo', .7)
    s.low('bass', lows(340, 2600, .07, 2.3), p, beat + s.at('build'), OFF)
    s.comp('keys', cached(lambda m, g: piano(m, g)), p, s.at('break', 'mid', 'build', 'drop'), [[(0, 2.5), (3, 2.5), (6, 1.8), (10, 1.8), (12, 1.8), (14, 1.8)], [(0, 1.8), (2, 1.8), (6, 1.8), (8, 1.8), (11, 2.5), (14, 1.8)]], .46, up=12)
    a = ('E6/4 D6/2 C6/2 G5/4 C6/4 | D6/4 C6/2 D6/2 F#6/4 D6/4 | B5/4 D6/4 G6/4 F#6/2 D6/2 | E6/6 D6/2 B5/4 G5/4 | '
         'E6/4 G6/4 E6/4 D6/2 C6/2 | D6/4 F#6/4 A6/4 F#6/2 D6/2 | G6/6 F#6/2 D6/4 B5/4 | E6/8 B5/4 E6/4')
    s.line('lead', a, s.starts('drop'), saw(6800, .12, det=.22), gate=.85)
    s.line('top', a, s.half([s.d1, s.d2], 1) + [s.d1[24], s.d2[16]], cached(lambda m, g: chip(m, g, 'pulse', .15)), gate=.8)
    s.line('soft', a, s.starts('break')[1:] + s.starts('mid'), bells(.3))
    s.line('vox', a, s.starts('break')[1:] + s.starts('build'), talk('a'), shift=-12)
    s.comp('pad', pads(2200), p, s.at('break', 'mid', 'build'), [[(0, 15.6)]], .42, up=12)
    s.cheer(drop, '....x.......x...' + '....x...x...x.x.', .65)
    s.climb(k)
    return s.done({'keys': (.42, .35, .14, .05)}, rel=.1, fade=5)


# ---- 30 · 地下仓库：127 BPM 科技浩室，A 小调。鼓和一条贝斯线撑全场
def warehouse():
    s = Set(127, swing=.1)
    p = [('A3 C4 E4 G4', 'A1')]
    k, (hh, oh), drop = kick(185, 49, .2, .7, 2.0), s.hats, s.at('drop')
    beat = s.at('intro', 'drop', 'mid', 'out')
    house_kit(s, beat, k, s.cl, hh, oh, hat_pat='x-o-x-oox-o-xoo-')
    s.pattern('perc', variants(lambda: rim(1250, .03, -.35)), beat, '..x..x....x..x..' + '..x..x...xx..x.x', .9, .002)
    s.pattern('perc', variants(shaker), drop, 'o-x-o-x-o-x-o-x-', .7, .002)
    for b in s.at('drop', 'break', 'build'):
        for st, m in ((3, 69), (4, 64), (10, 69), (11, 69), (13, 64)):
            s.put('tom', tom(m, .06, .4 if m > 65 else -.4), b, st, .5, .002)
    gv = [[(2, .9, 0), (3, .9, 0), (6, 1.5, 0), (9, .9, 12), (11, .9, 7), (14, 1.5, 10)], [(2, .9, 0), (3, .9, 0), (6, 1.5, 3), (10, .9, 5), (11, .9, 3), (14, 1.5, 0)],
          [(2, .9, 0), (3, .9, 0), (6, 1.5, 0), (9, .9, 12), (11, .9, 7), (14, 1.5, 10)], [(2, .9, 0), (3, .9, 0), (5, .9, 12), (6, .9, 10), (9, .9, 7), (11, .9, 5), (13, .9, 3), (14, 1.5, 0)]]
    s.low('bass', cached(lambda m, g: bass(m, g, cut=260, env=2200, dec=.06, kind='square', drive=2.6, q=1.8)), p, drop + s.at('mid', 'out') + s.at('intro')[4:], gv)
    org = cached(lambda m, g: bass(m, min(g, .1), cut=1800, env=3000, dec=.05, kind='square', sub=.5, drive=1.3))
    a = 'A5/1 r/2 C6/1 r/2 A5/1 r/1 G5/1 r/1 A5/2 r/4 | r/3 A5/1 r/2 C6/1 r/1 D6/1 r/1 E6/2 r/4 | A5/1 r/2 C6/1 r/2 A5/1 r/1 G5/1 r/1 E5/2 r/4 | r/3 E5/1 r/2 G5/1 r/1 A5/1 r/1 C6/2 A5/2 r/2'
    s.line('lead', a, s.half([s.d1, s.d2], 1) + [s.d1[12], s.d2[0], s.d2[4], s.d2[12]] + s.starts('build', 4), org)
    for b in drop + s.at('break', 'build'):                         # 两个音的人声切片当打击乐用
        for st, m, v in ((0, 69, 'a'), (7, 69, 'o'), (10, 67, 'a')) if b % 2 == 0 else ((3, 64, 'o'), (6, 67, 'a'), (12, 69, 'a')):
            s.put('vox', VOICE(m, .09, v), b, st, .9)
    s.comp('stab', stabs(700, 4200, .12), p, drop + s.at('break', 'mid'), [[(3, 1.5)], [(3, 1.5), (10, 1.5)], [(3, 1.5)], [(6, 1.5), (11, 1.5)]], .5, up=12)
    s.comp('pad', pads(900), p, s.at('break', 'build'), [[(0, 15.6)]], .5, up=12)
    s.scratches(s.ends('drop'))
    s.climb(k, wail=False)
    return s.done({'bass': (.6, .3, 0, 0), 'vox': (.95, .1, .2, .24), 'lead': (.54, .2, .18, .18), 'stab': (.36, .4, .25, .25)}, rel=.13)


VOICE = cached(vox)


# ---- 31 · 重低音炮：126 BPM 贝斯浩室，F 小调。一问一答的晃动低音
def sub_cannon():
    s = Set(126)
    p = [('F3 Ab3 C4', 'F1'), ('F3 Ab3 C4', 'F1'), ('Db3 F3 Ab3', 'Db2'), ('C3 E3 G3', 'C2')]
    k, (hh, oh), drop = kick(195, 47, .24, .9, 2.8), s.hats, s.at('drop')
    house_kit(s, s.at('intro', 'drop', 'out'), k, s.cl, hh, oh, hat_pat='x-oox-oxx-oox-ox')
    s.pattern('snare', s.sn, drop, '..............o.' + '.......o......oo', .7)
    u = 1 / s.s16
    wb = cached(lambda m, g, rate, hi: wobble(m, g, rate, 150, hi, 4.2, 3.0))
    plan = [[(0, 2.7, 0, u / 3, 2000), (3, 2.7, 0, u / 3, 2600), (6, 1.7, 12, u / 2, 3200), (10, 1.7, 0, u / 2, 2400), (12, 3.6, 0, u / 4, 3600)],
            [(2, 1.7, 0, u / 2, 2600), (4, 1.7, 0, u / 2, 3200), (7, 2.7, 3, u / 3, 2600), (10, 1.7, 0, u, 3600), (12, 1.7, 7, u, 3600), (14, 1.7, 12, u, 4200)]]
    for b in drop + s.at('intro')[4:]:
        for st, ln, iv, rate, hi in plan[b % 2]:
            s.put('wob', wb(midi(p[b % 4][1]) + (4 if iv == 3 and b % 4 == 3 else iv), round(ln * s.s16, 4), round(rate, 3), hi), b, st)
    a = 'C6/2 r/2 Ab5/2 r/2 F5/2 Ab5/2 C6/4 | r/2 C6/2 Eb6/2 C6/2 Ab5/4 F5/4 | Db6/2 r/2 Ab5/2 r/2 F5/2 Ab5/2 Db6/4 | r/2 C6/2 E6/2 C6/2 G5/4 E5/4'
    s.line('lead', a, s.half([s.d1, s.d2], 1) + [s.d1[12], s.d2[0], s.d2[12]], cached(lambda m, g: pluck(m, min(g, .12), 1800, 5200, .08, 'square')), gate=.7)
    s.line('vox', a, s.starts('break', 4) + s.starts('mid', 4), talk('o'))
    s.comp('keys', cached(lambda m, g: epiano(m, g, .85)), p, s.at('break', 'mid', 'build'), [[(0, 2.6), (3, 2.6), (6, 4), (11, 4)]], .55, up=12)
    s.low('sub', cached(lambda m, g: sub808(m, g, 2.4)), p, s.at('break', 'mid', 'build', 'out'), [[(0, 5.6, 0), (6, 4.6, 0), (11, 4.6, 0)]], .8)
    s.cheer(s.d1[8:] + s.d2, '....x.......x...' + '....x.........x.', .75)
    s.scratches(s.ends('drop', 'intro'))
    s.climb(k)
    return s.done({'wob': (.58, .45, .02, 0), 'keys': (.42, .3, .2, .12)}, rel=.14, drive=.15)


# ---- 32 · 热浪慢摇：108 BPM 穆巴通，B 小调。登波军鼓 + 滑音铜管
def heat_wave():
    s = Set(108, [('intro', 4), ('break', 8), ('build', 4), ('drop', 16), ('mid', 8), ('build', 4), ('drop', 16), ('out', 4)])
    p = [('B3 D4 F#4', 'B1'), ('G3 B3 D4', 'G1'), ('A3 C#4 E4', 'A1'), ('F#3 A#3 C#4', 'F#1')]
    k, (hh, oh), drop = kick(200, 48, .24, .9, 2.8), s.hats, s.at('drop')
    beat = s.at('intro', 'drop', 'out')
    s.kick_at(lambda: k, beat, FOUR)
    s.pattern('snare', variants(lambda: snare(235, .1, .9, 1, .7)), beat + s.at('mid'), '...x..x....x..x.')
    s.pattern('snare', s.cl, drop, '...x..x....x..x.', .6)
    s.pattern('hat', hh, drop, 'x-oox-oox-ooxooo', .8, .002)
    s.pattern('hat', variants(shaker), range(s.bars), 'o-x-o-x-o-x-o-x-', .7, .003)
    for b in beat:
        for st, m in ((2, 64), (5, 60), (7, 64), (10, 60), (13, 64), (15, 57)):
            s.put('tom', tom(m, .08, .3 if m > 62 else -.3), b, st, .55, .002)
    s.low('bass', cached(lambda m, g: sub808(m, g, 4.5)), p, drop + s.at('intro', 'out'), [[(0, 2.7, 0), (3, 2.7, 0), (6, 1.7, 0), (8, 2.7, 0), (11, 2.7, 0), (14, 1.7, 12)]])
    s.low('bass', lows(240, 400), p, s.at('break', 'mid', 'build'), [[(0, 15, 0)]], .6)
    a = 'B5/3 B5/3 D6/2 F#6/3 E6/3 D6/2 | D6/3 B5/3 G5/2 B5/2 D6/2 B5/4 | C#6/3 C#6/3 E6/2 A6/3 G6/3 E6/2 | F#6/3 E6/3 C#6/2 A#5/4 F#5/4'
    b = 'F#5/3 B5/3 D6/2 B5/4 F#5/4 | G5/3 B5/3 D6/2 G6/4 D6/4 | E6/3 C#6/3 A5/2 C#6/4 E6/4 | C#6/3 A#5/3 F#5/2 A#5/4 C#6/4'
    horn = cached(lambda m, g: supersaw(m, g, cut=1800, env=4600, dec=.2, a=.01, d=.3, s=.7, r=.08, voices=5, scoop=2.0))
    st = s.starts('drop', 4)
    s.line('lead', a, [x for i, x in enumerate(st) if i % 4 != 2], horn, gate=.85)
    s.line('lead', b, [x for i, x in enumerate(st) if i % 4 == 2], horn, gate=.85)
    s.line('soft', b, s.starts('break', 4) + s.starts('mid', 4), cached(lambda m, g: flute(m, g)))
    s.line('vox', b, s.starts('mid', 4), talk('a'), shift=-12)
    s.comp('stab', stabs(), p, drop, [[(0, 2), (3, 2), (6, 1.5), (11, 2), (14, 1.5)]], .42, up=12)
    s.comp('pad', pads(1600), p, s.at('break', 'mid', 'build'), [[(0, 15.6)]], up=12)
    s.cheer(drop, '...x..x.........' + '...x..x....x..x.', .6)
    s.scratches(s.ends('drop'))
    s.climb(k)
    return s.done({'bass': (.52, .45, 0, 0), 'lead': (.5, .2, .18, .14)}, room=(1.6, 4600), rel=.15, fade=2)


# ---- 33 · 草原夜色：113 BPM 南非浩室，C 小调。圆木鼓贝斯自己唱主角
def savanna():
    s = Set(113, [('intro', 8), ('break', 8), ('drop', 16), ('mid', 8), ('build', 4), ('drop', 20), ('out', 4)], swing=.12)
    p = [('C3 Eb3 G3 Bb3', 'C2'), ('F3 Ab3 C4 Eb4', 'F1'), ('Ab2 C3 Eb3 G3', 'Ab1'), ('G2 B2 D3 F3', 'G1')]
    k, (hh, oh), drop = kick(170, 50, .2, .5, 1.6), s.hats, s.at('drop')
    beat = s.at('intro', 'break', 'drop', 'mid', 'out')
    s.kick_at(lambda: k, beat, FOUR)
    s.pattern('hat', variants(shaker), range(s.bars), 'xoxoxoxoxoxoxoxo', .9, .003)
    s.pattern('hat', oh, drop, '..x...x...x...x.', .6)
    s.pattern('snare', variants(lambda: clap(.09)), drop + s.at('out'), '....x..o....x...' + '....x..o....x.o.')
    s.pattern('perc', variants(lambda: rim(1700, .02, .3)), beat, '...x..x...x..x..' + '...x..x..xx..x.x', .9, .002)
    for b in drop:
        for st, m in ((2, 67), (3, 67), (7, 62), (10, 67), (13, 62), (14, 59)):
            s.put('tom', tom(m, .07, .35 if m > 64 else -.35), b, st, .55, .003)
    lg = cached(logdrum)
    s.low('bass', lg, p, drop + s.at('build', 'out'), [[(0, 2, 12), (3, 2, 12), (6, 1, 12), (7, 2, 0), (10, 1.5, 12), (12, 1, 12), (13, 1, 24), (14, 2, 12)], [(1, 1, 12), (3, 2, 12), (6, 2, 0), (9, 1, 12), (10, 1, 12), (11, 2, 24), (14, 1, 12), (15, 1, 0)],
                                                           [(0, 2, 12), (3, 2, 12), (6, 1, 12), (7, 2, 0), (10, 1.5, 19), (12, 1, 12), (13, 1, 24), (14, 2, 12)], [(0, 1, 12), (1, 1, 12), (3, 2, 12), (6, 2, 0), (9, 1, 24), (10, 1, 12), (12, 1, 12), (13, 1, 12), (14, 1, 24), (15, 1, 12)]])
    s.low('sub', lows(220, 300), p, s.at('intro', 'break', 'mid'), [[(0, 14, 0)]], .6)
    s.comp('keys', cached(lambda m, g: epiano(m, g, .85)), p, range(s.bars), [[(0, 2.6), (3, 2.6), (7, 2.6), (11, 4)], [(2, 2.6), (6, 2.6), (10, 1.6), (12, 3.6)]], .55, up=12)
    a = 'G5/3 Eb5/3 C5/2 r/2 Eb5/2 G5/4 | Ab5/3 F5/3 C5/2 r/2 F5/2 Ab5/4 | C6/3 Ab5/3 Eb5/2 r/2 G5/2 C6/4 | B5/3 G5/3 D5/2 r/2 F5/2 G5/4'
    s.line('vox', a, s.half([s.d1, s.d2], 1) + [s.d1[12], s.d2[12], s.d2[16]], talk('o'), gate=.85)
    s.line('soft', a, s.starts('break', 4) + s.starts('mid', 4) + [s.d2[0], s.d2[4]], cached(lambda m, g: piano(m, g, hard=.7)))
    s.comp('pad', pads(1100), p, range(s.bars), [[(0, 15.6)]], .4, up=12)
    s.cheer(s.d2, '..............x.' + '................', .8)
    s.climb(k, wail=False)
    return s.done({'bass': (.66, .2, .04, 0), 'hat': (.36, 0, 0, 0), 'keys': (.46, .25, .2, .12), 'vox': (1.0, .1, .22, .2), 'soft': (.8, .1, .25, .2)}, room=(1.8, 4200), rel=.15, fade=3)


# ---- 34 · 日出主场：128 BPM 大气浩室，D 大调。全场合唱式的主旋律
def sunrise_arena():
    s = Set(128)
    p = [('G3 B3 D4', 'G1'), ('D3 F#3 A3', 'D2'), ('A3 C#4 E4', 'A1'), ('B3 D4 F#4', 'B1')]
    k, (hh, oh), drop = kick(195, 49, .24, .8, 2.2), s.hats, s.at('drop')
    beat = s.at('intro', 'drop', 'out')
    house_kit(s, beat, k, s.cl, hh, oh)
    a = ('D6/3 D6/3 B5/2 D6/4 G6/4 | F#6/3 F#6/3 D6/2 A5/4 D6/4 | E6/3 E6/3 C#6/2 A5/4 C#6/4 | D6/3 F#6/3 E6/2 D6/4 B5/4 | '
         'B5/3 D6/3 G6/2 F#6/3 D6/3 B5/2 | A5/3 D6/3 F#6/2 A6/4 F#6/4 | E6/3 A6/3 E6/2 C#6/4 E6/4 | F#6/6 E6/2 D6/8')
    s.line('lead', a, s.starts('drop'), saw(7500, .2, det=.18), gate=.92)
    s.line('low', a, s.starts('drop'), saw(3800), shift=-12, gate=.9)
    s.line('vox', a, s.starts('mid') + [s.d2[0], s.d2[8]], talk('a'), shift=-12)
    s.line('soft', a, s.starts('break') + s.starts('mid') + s.starts('build'), cached(lambda m, g: piano(m, g)))
    s.comp('stab', stabs(2800, 5500, .2, 7), p, drop, [[(0, 2.7), (3, 2.7), (6, 1.8), (8, 2.7), (11, 2.7), (14, 1.8)]], .5, up=12)
    s.comp('pad', pads(2400), p, s.at('break', 'mid', 'build', 'drop'), [[(0, 15.6)]], .45, up=12)
    s.low('bass', lows(260, 1700, .12, 1.8), p, beat + s.at('build'), [[(0, 1.6, 0), (2, 1.6, 0), (4, 1.6, 0), (6, 1.6, 0), (8, 1.6, 0), (10, 1.6, 0), (12, 1.6, 0), (14, 1.6, 12)]])
    s.arp('arp', cached(lambda m: pluck(m, .07, cut=900, env=4600, dec=.09)), p, s.at('intro', 'break', 'build', 'out') + s.d2, [0, 2, 1, 3, 2, 4, 3, 5])
    s.cheer(s.d2, '............x...', .8)
    s.climb(k, wail=False)
    return s.done({'bass': (.52, .7, 0, 0), 'low': (.26, .4, .1, 0), 'vox': (.34, .2, .3, .2)}, room=(2.8, 4800), rel=.19)


# ---- 35 · 迪斯科滤镜：124 BPM 法式浩室，E 小调。整段放克循环慢慢拧开滤波
def disco_filter():
    s = Set(124, swing=.08)
    p = [('A3 C4 E4 G4', 'A1'), ('D3 F#3 A3 C4', 'D2'), ('G3 B3 D4 F#4', 'G1'), ('C3 E3 G3 B3', 'C2')]
    k, (hh, oh), drop = kick(185, 50, .21, .7, 2.0), s.hats, s.at('drop')
    beat = s.at('intro', 'drop', 'mid', 'out')
    house_kit(s, beat, k, s.cl, hh, oh, hat_pat='x-xxx-xxx-xxx-xx')
    s.pattern('snare', s.sn, drop, '....x.......x...', .6)
    s.pattern('perc', variants(shaker), drop, 'x-x-x-x-x-x-x-x-', .7, .002)
    fk = cached(lambda m, g: layer(bass(m, g, cut=420, env=3200, dec=.06, drive=1.8, q=1.8), .2 * pluck(m + 12, .04, 1500, 5000, .03)))
    s.low('bass', fk, p, drop + s.at('mid', 'out', 'build') + s.at('intro')[4:], [[(0, 1.6, 0), (2, .8, 12), (3, .8, 0), (6, 1.6, 12), (8, .8, 0), (10, 1.6, 7), (12, .8, 10), (14, 1.6, 12)], [(0, 1.6, 0), (3, .8, 12), (4, .8, 0), (6, 1.6, 12), (9, .8, 0), (10, .8, 12), (12, 1.6, 7), (14, .8, 12), (15, .8, 0)]])
    gt = cached(lambda m, g: pluck(m, min(g, .07), cut=1600, env=4200, dec=.04, kind='pulse', r=.05, p=.35))
    s.comp('keys', gt, p, drop + s.at('mid', 'intro', 'out'), [[(0, .8), (2, .6), (3, .8), (6, .8), (7, .6), (10, .8), (11, .6), (13, .8), (14, .6)]], .6, up=12)
    s.comp('stab', stabs(2400, 4200, .22, 7), p, s.at('drop', 'break', 'build', 'mid'), [[(0, 3.4), (4, 1.2), (7, 2.4), (11, 1.2), (13, 2.4)]], .45, up=12)
    a = 'E6/2 G6/2 E6/2 C6/2 r/2 A5/2 C6/4 | F#6/2 A6/2 F#6/2 D6/2 r/2 A5/2 C6/4 | D6/2 G6/2 F#6/2 D6/2 r/2 B5/2 D6/4 | E6/2 G6/2 E6/2 B5/2 r/2 G5/2 C6/4'
    b = 'C6/4 B5/2 A5/2 E5/4 G5/4 | A5/4 C6/2 D6/2 F#6/4 D6/4 | B5/4 D6/2 G6/2 F#6/4 D6/4 | E6/6 D6/2 C6/4 G5/4'
    s.low('bass', fk, p, s.at('break'), [[(0, 3.6, 0), (6, 1.6, 12), (10, 1.6, 7), (14, 1.6, 12)]], .7)
    s.pattern('snare', s.cl, s.at('break')[4:], '....x.......x...', .7)
    strs = cached(lambda m, g: supersaw(m, g, cut=4800, a=.03, d=1, s=.9, r=.2, voices=7, det=.12))
    st = s.starts('drop', 4)
    s.line('lead', b, [x for i, x in enumerate(st) if i % 4 != 1] + s.starts('break', 4)[1:], strs, gate=.95)
    s.line('vox', a, [x for i, x in enumerate(st) if i % 2 == 1] + s.starts('mid', 4), talk('a'), shift=-12, gate=.8)
    s.scratches(s.ends('drop', 'mid'))
    s.climb(k, wail=False)
    f = [(0, 0), (8, .5), (8.1, .35), (23.9, .95), (24, 1), (40, 1), (40.1, .3), (48, .5), (55.9, 1), (72, 1), (80, 0)]
    return s.done({'bass': (.58, .35, 0, 0), 'keys': (.34, .2, .1, .06), 'stab': (.4, .65, .14, .05), 'lead': (.36, .3, .26, .1), 'vox': (.4, .2, .2, .22)}, room=(1.7, 5200), rel=.16,
                  filt={'stab': (500, f), 'keys': (700, f)})


# ---- 36 · 九零舞厅：136 BPM 欧陆舞曲，B 小调。钢琴切分 + 合成器短句
def nineties_club():
    s = Set(136)
    p = [('B3 D4 F#4', 'B1'), ('G3 B3 D4', 'G1'), ('D4 F#4 A4', 'D2'), ('A3 C#4 E4', 'A1')]
    k, (hh, oh), drop = kick(210, 52, .19, .9, 2.4), s.hats, s.at('drop')
    beat = s.at('intro', 'drop', 'out')
    house_kit(s, beat, k, s.cl, hh, oh, hat_pat='..o...o...o...o.')
    s.pattern('snare', s.sn, drop, '....x.......x...' + '....x.......x.oo', .6)
    s.low('bass', lows(380, 2400, .08, 1.9, kind='square'), p, beat + s.at('build'), [[(2, 1.6, 0), (6, 1.6, 0), (10, 1.6, 0), (14, 1.6, 0)], [(2, 1.6, 0), (6, .9, 0), (7, .9, 12), (10, 1.6, 0), (14, 1.6, 12)]])
    s.comp('keys', cached(lambda m, g: piano(m, g)), p, s.at('break', 'mid', 'build', 'drop'), [[(0, 1.8), (3, 1.8), (6, 1.8), (10, 1.8), (13, 2.4)]], .5, up=12)
    a = 'F#6/2 F#6/1 D6/1 r/1 B5/1 D6/2 F#6/2 E6/2 D6/2 B5/2 | G6/2 G6/1 D6/1 r/1 B5/1 D6/2 G6/2 F#6/2 D6/2 B5/2 | A6/2 A6/1 F#6/1 r/1 D6/1 F#6/2 A6/2 G6/2 F#6/2 D6/2 | E6/2 E6/1 C#6/1 r/1 A5/1 C#6/2 E6/2 D6/2 C#6/2 A5/2'
    b = 'B5/6 C#6/2 D6/4 F#6/4 | D6/6 B5/2 G5/4 B5/4 | A5/6 D6/2 F#6/4 D6/4 | E6/6 C#6/2 A5/4 C#6/4'
    st = s.starts('drop', 4)
    s.line('lead', a, [x for i, x in enumerate(st) if i % 4 != 2], cached(lambda m, g: lead(m, g, cut=6500, a=.003, r=.07)), gate=.75)
    s.line('lead', b, [x for i, x in enumerate(st) if i % 4 == 2], cached(lambda m, g: lead(m, g, cut=6500)), gate=.9)
    s.line('vox', b, s.starts('break', 4) + s.starts('mid', 4) + [st[2], st[6]], talk('a', det=.16))
    s.line('soft', a, s.starts('build', 4), plucks())
    s.comp('pad', pads(2000), p, s.at('break', 'mid', 'build', 'drop'), [[(0, 15.6)]], .4, up=12)
    s.comp('stab', stabs(1600, 5200, .1, 7), p, s.d2, [[(0, 1.2), (3, 1.2), (6, 1.2), (10, 1.2), (13, 1.2)]], .4, up=12)
    s.cheer(drop, '............x...' + '........x...x...', .8)
    s.scratches(s.ends('drop', 'intro'))
    s.climb(k)
    return s.done({'keys': (.44, .35, .16, .06)}, rel=.12)


# ---- 37 · 长安夜驰：130 BPM 国风电音，A 小调五声。古筝、笛子配大鼓
def changan_drive():
    s = Set(130)
    p = [('A3 C4 E4', 'A1'), ('F3 A3 C4', 'F1'), ('C3 E3 G3', 'C2'), ('G3 B3 D4', 'G1')]
    k, (hh, oh), drop = kick(200, 50, .22, .9, 2.4), s.hats, s.at('drop')
    beat = s.at('intro', 'drop', 'out')
    house_kit(s, beat, k, s.cl, hh, oh, hat_pat='x-oox-oox-oox-oo')
    for b in beat + s.at('mid'):                                    # 大鼓：低沉的堂鼓滚着走
        for st, m, v in ((0, 40, 1), (3, 45, .6), (6, 45, .7), (8, 40, .8), (11, 45, .6), (12, 45, .7), (14, 47, .8)) if b % 2 == 0 else ((0, 40, 1), (6, 45, .7), (8, 40, .8), (10, 45, .6), (12, 47, .8), (13, 47, .6), (14, 47, .9), (15, 50, .8)):
            s.put('tom', tom(m, .16, (m - 45) / 12), b, st, v)
    s.pattern('perc', variants(lambda: rim(980, .03, .3)), drop, 'x..x..x.x..x..x.', .7)
    s.low('bass', lows(300, 2400, .08, 2.2), p, beat + s.at('build'), [[(2, 1.6, 0), (6, .9, 0), (7, .9, 12), (10, 1.6, 0), (14, .9, 0), (15, .9, 12)]])
    a = ('A5/4 G5/2 E5/2 G5/2 A5/2 C6/4 | C6/4 A5/2 G5/2 A5/4 C6/4 | G5/4 E5/2 D5/2 E5/2 G5/2 C6/4 | D6/4 C6/2 A5/2 G5/2 D5/2 G5/4 | '
         'E6/4 D6/2 C6/2 A5/2 C6/2 E6/4 | C6/3 D6/3 C6/2 A5/4 F5/4 | G5/2 A5/2 C6/2 D6/2 E6/4 G6/4 | D6/6 C6/2 D6/2 G5/2 D6/4')
    r = ('A5/1 A5/1 C6/1 A5/1 E6/2 D6/1 C6/1 A5/1 C6/1 A5/1 G5/1 E5/2 A5/2 | A5/1 A5/1 C6/1 A5/1 F6/2 E6/1 C6/1 A5/1 C6/1 D6/1 C6/1 A5/2 C6/2 | '
         'G5/1 G5/1 C6/1 G5/1 E6/2 D6/1 C6/1 G5/1 A5/1 C6/1 D6/1 E6/2 G6/2 | D6/1 D6/1 E6/1 D6/1 G6/2 E6/1 D6/1 C6/1 D6/1 C6/1 A5/1 G5/2 D6/2')
    zh = cached(lambda m, g: zheng(m, g))
    s.line('lead', r, s.starts('drop', 4), zh)
    s.line('low', r, s.starts('drop', 4), plucks(1200, 5000, .07, .1), gate=.7)
    s.line('soft', a, s.starts('break') + s.starts('mid'), zh)
    fl = cached(lambda m, g, prev=None: flute(m, g, prev))
    s.line('top', a, s.half([s.d1, s.d2], 1) + [s.d2[0]] + s.starts('mid') + s.starts('build'), fl, mono=True)
    s.comp('pad', pads(1700), p, s.at('break', 'mid', 'build', 'drop'), [[(0, 15.6)]], .42, up=12)
    s.comp('stab', stabs(1500, 5000, .12), p, drop, [[(0, 1.5), (3, 1.5), (6, 1.5), (11, 1.5), (14, 1.3)]], .42, up=12)
    s.cheer(s.d2, '....x.......x...', .7)
    s.climb(k)
    return s.done({'lead': (.92, .15, .2, .18), 'low': (.26, .25, .08, .08), 'top': (.42, .1, .26, .22), 'soft': (.85, 0, .32, .25), 'tom': (.56, 0, .2, 0)}, room=(2.3, 4600), rel=.13)


# ---- 38 · 午夜摇摆：118 BPM 中文慢摇，D 小调。三连贝斯 + 人声问答
def slow_rock():
    s = Set(118, [('intro', 8), ('break', 8), ('build', 4), ('drop', 16), ('mid', 8), ('build', 4), ('drop', 16), ('out', 8)])
    p = [('D3 F3 A3', 'D2'), ('Bb2 D3 F3', 'Bb1'), ('F3 A3 C4', 'F1'), ('C3 E3 G3', 'C2')]
    k, (hh, oh), drop = kick(200, 46, .28, 1.0, 3.0), s.hats, s.at('drop')
    beat = s.at('intro', 'drop', 'mid', 'out')
    house_kit(s, beat, k, s.cl, hh, oh, 'x...x...x...x...' * 3 + 'x...x...x..xx.x.', 'x-oox-oox-oox-oo')
    s.pattern('snare', s.sn, drop, '....x.......x...' + '....x..o....x..o', .8)
    for b in drop:
        for st, m in ((3, 60), (6, 60), (7, 55), (11, 60), (14, 55)):
            s.put('tom', tom(m, .1, .3 if m > 57 else -.3), b, st, .6)
    s.low('bass', lows(260, 2400, .12, 3.0, sub=1.0), p, drop + s.at('mid', 'out') + s.at('intro')[4:], [[(2, 1, 0), (3, 1, 0), (6, 1.6, 0), (8, 1, 0), (10, 1, 0), (11, 1, 12), (14, 1.6, 0)], [(2, 1, 0), (3, 1, 0), (6, 1.6, 0), (10, 1, 0), (11, 1, 0), (13, 1, 7), (14, 1.6, 12)]])
    a = 'D6/3 A5/3 F5/2 A5/2 C6/2 D6/4 | D6/3 Bb5/3 F5/2 Bb5/2 C6/2 D6/4 | C6/3 A5/3 F5/2 A5/2 C6/2 F6/4 | E6/3 C6/3 G5/2 C6/2 D6/2 E6/4'
    b = 'A5/4 F5/2 D5/2 r/4 F5/2 A5/2 | Bb5/4 F5/2 D5/2 r/4 D5/2 F5/2 | C6/4 A5/2 F5/2 r/4 A5/2 C6/2 | G5/4 E5/2 C5/2 r/4 E5/2 G5/2'
    st = s.starts('drop', 4)
    ld = cached(lambda m, g, prev=None: lead(m, g, prev, cut=4800, glide=.06, vib=.22))
    s.line('lead', a, [x for i, x in enumerate(st) if i % 2 == 0] + [st[3], st[7]], ld, mono=True)
    s.line('vox', b, [x for i, x in enumerate(st) if i % 2 == 1] + s.starts('break', 4) + s.starts('mid', 4), talk('a'))
    s.line('soft', a, s.starts('break', 4) + s.starts('mid', 4), bells(.4))
    s.comp('stab', stabs(1100, 4800, .15), p, drop, [[(0, 1.6), (3, 1.6), (6, 1.6), (10, 1.6), (13, 1.6)]], .46, up=12)
    s.comp('pad', pads(1500), p, s.at('break', 'build', 'mid', 'drop'), [[(0, 15.6)]], .42, up=12)
    s.cheer(drop, '....x.......x...' + '....x...x...x...', .7)
    s.scratches(s.ends('drop', 'mid', 'intro'))
    s.climb(k)
    return s.done({'bass': (.6, .45, 0, 0)}, room=(1.9, 4400), rel=.16)


# ---- 39 · 低音风暴：140 BPM 回响贝斯，升 C 小调。半速重拍，低音撕开
def bass_storm():
    s = Set(140, [('intro', 8), ('break', 8), ('build', 8), ('drop', 16), ('mid', 8), ('build', 8), ('drop', 24), ('out', 4)])
    p = [('C#3 E3 G#3', 'C#2'), ('A2 C#3 E3', 'A1'), ('E3 G#3 B3', 'E1'), ('B2 D#3 F#3', 'B1')]
    k, (hh, oh), drop = kick(220, 50, .2, 1.0, 3.2), s.hats, s.at('drop')
    big = variants(lambda: snare(185, .2, 1.0, 1.0, .9))
    beat = drop + s.at('out') + s.at('intro')[4:]
    s.kick_at(lambda: k, beat, 'x.....x.........' + 'x..x......x.....')
    s.pattern('snare', big, beat, '........x.......')
    s.pattern('snare', s.cl, beat, '........x.......', .8)
    s.pattern('hat', hh, beat, 'x-o-x-o-x-o-xooo' + 'x-oox-o-x-o-xoxx', .9)
    u = 1 / s.s16
    gr = cached(lambda m, g, rate, lo, hi: wobble(m, g, rate, lo, hi, 4.5, 3.6))
    plan = [[(0, 5.6, 0, u / 2, 180, 3600), (6, 1.7, 12, u / 2, 300, 4800), (8, 3.6, 0, u / 4, 160, 2600), (12, 3.6, 0, u / 1.333, 200, 4200)],
            [(0, 2.7, 0, u / 3, 200, 3000), (3, 2.7, 0, u / 1.5, 200, 4200), (8, 1.7, 12, u / 2, 300, 5000), (10, 1.7, 7, u / 2, 300, 4200), (12, 3.6, 0, u / 2, 160, 3200)],
            [(0, 5.6, 0, u / 3, 180, 3400), (6, 1.7, 7, u / 2, 300, 4800), (8, 3.6, 0, u / 2, 160, 2600), (12, 1.7, 12, u, 300, 5000), (14, 1.7, 12, u, 300, 5000)],
            [(0, 3.6, 0, u / 4, 160, 2600), (4, 1.7, 0, u / 2, 200, 4200), (6, 1.7, 12, u / 2, 300, 4800), (8, 7.4, 0, u / 1.333, 160, 4600)]]
    for b in drop:
        for st, ln, iv, rate, lo, hi in plan[b % 4]:
            s.put('wob', gr(midi(p[b % 4][1]) + iv, round(ln * s.s16, 4), round(rate, 3), lo, hi), b, st)
    a = 'G#5/6 E5/2 C#5/4 E5/4 | A5/6 E5/2 C#5/4 E5/4 | B5/6 G#5/2 E5/4 G#5/4 | F#5/6 D#5/2 B4/4 D#5/4'
    c = 'C#6/2 r/2 G#5/2 r/2 E6/2 D#6/2 C#6/4 | C#6/2 r/2 A5/2 r/2 E6/2 D#6/2 C#6/4 | B5/2 r/2 G#5/2 r/2 E6/2 F#6/2 G#6/4 | F#6/2 r/2 D#6/2 r/2 B5/2 D#6/2 F#6/4'
    s.line('vox', a, s.starts('break', 4) + s.starts('mid', 4) + s.starts('build', 4)[::2], talk('a'))
    s.line('soft', a, s.starts('intro', 4) + s.starts('break', 4) + s.starts('mid', 4), bells(.5), shift=12)
    s.line('lead', c, s.half([s.d1, s.d2], 1) + [s.d1[12], s.d2[12], s.d2[16], s.d2[20]], saw(6200), gate=.75)
    s.comp('pad', pads(1700), p, s.at('intro', 'break', 'mid', 'build', 'drop', 'out'), [[(0, 15.6)]], .42, up=12)
    s.comp('stab', stabs(1500, 5000, .14, 7), p, drop, [[(0, 2.4), (6, 1.5), (12, 2.4)]], .42, up=12)
    s.low('sub', lows(200, 300), p, s.at('break', 'mid', 'build', 'out'), [[(0, 15, 0)]], .7)
    s.scratches(s.ends('drop', every=4)[::2], 8)
    s.cheer(s.d2, '........x.......', .7)
    s.climb(k)
    return s.done({'snare': (.98, 0, .2, 0), 'wob': (.6, .4, .02, 0), 'pad': (.25, .5, .2, 0)}, room=(2.3, 4200), rel=.12, drive=.15, fade=3)


# ---- 40 · 终场串烧：132 BPM，G 小调。同一条旋律连着过四种舞步
def grand_finale():
    s = Set(132, [('intro', 4), ('break', 8), ('build', 4), ('drop', 16), ('bounce', 8), ('trap', 8), ('build', 8), ('drop', 24), ('out', 4)])
    p = [('G3 Bb3 D4', 'G1'), ('Eb3 G3 Bb3', 'Eb2'), ('Bb3 D4 F4', 'Bb1'), ('F3 A3 C4', 'F1')]
    k, (hh, oh), drop, bo, tr = kick(208, 50, .21, .9, 2.6), s.hats, s.at('drop'), s.at('bounce'), s.at('trap')
    four = s.at('intro', 'bounce', 'out') + drop
    house_kit(s, four, k, s.cl, hh, oh)
    s.kick_at(lambda: k, tr, 'x.....x...x.....' + 'x..x......x..x..')
    s.pattern('snare', s.sn, tr, '........x.......')
    s.pattern('hat', hh, tr, 'xoxoxoxoxxxxxoxo', .8)
    s.low('bass', lows(300, 2600, .09, 2.2), p, s.d1 + s.at('intro', 'out') + s.d2[16:], OFF)                   # 浩室
    s.low('bass', lows(300, 3000, .07, 2.6), p, s.d2[:16], [[(2, .9, 0), (3, .9, 0), (6, .9, 0), (7, .9, 12), (10, .9, 0), (11, .9, 0), (14, .9, 12), (15, .9, 0)]])      # 越南鼓
    s.low('bass', cached(lambda m, g: 1.3 * donk(m, g)), p, bo, [[(2, 1.5, 12), (6, 1.5, 12), (10, 1.5, 12), (14, 1, 12), (15, 1, 24)]])
    s.low('sub', cached(lambda m, g: sub808(m, g, 4)), p, tr, [[(0, 5.6, 0), (6, 3.6, 0), (10, 5.6, 0)], [(0, 2.7, 0), (3, 6.6, 0), (10, 2.7, 0), (13, 2.7, 12)]])
    a = 'D6/3 Bb5/3 G5/2 Bb5/2 D6/2 G6/4 | Eb6/3 Bb5/3 G5/2 Bb5/2 Eb6/2 G6/4 | F6/3 D6/3 Bb5/2 D6/2 F6/2 Bb6/4 | A6/3 F6/3 C6/2 F6/2 A6/2 G6/2 F6/2'
    b = 'G5/2 G5/2 Bb5/2 D6/2 C6/3 Bb5/3 A5/2 | G5/2 G5/2 Bb5/2 Eb6/2 D6/3 Bb5/3 G5/2 | F5/2 F5/2 Bb5/2 D6/2 F6/3 D6/3 Bb5/2 | A5/2 C6/2 F6/2 C6/2 A5/4 C6/4'
    sw = saw(7000, .14, det=.2)
    s.line('lead', a, [s.d1[0], s.d1[4], s.d1[12], s.d2[16], s.d2[20]], sw, gate=.8)
    s.line('lead', b, [s.d1[8], s.d2[0], s.d2[4], s.d2[12]], sw, gate=.8)
    s.line('lead', a, [s.d2[8]], sw, gate=.8)
    s.line('low', b, s.starts('bounce', 4), cached(lambda m, g: supersaw(m, g, cut=1700, env=5200, dec=.12, a=.004, d=.25, s=.6, r=.06, voices=5, scoop=1.2)), gate=.8)
    s.line('vox', b, s.starts('trap', 4) + s.starts('break', 4), talk('a'))
    s.line('soft', a, s.starts('break', 4) + s.starts('build', 4), cached(lambda m, g: piano(m, g)), shift=-12)
    s.comp('stab', stabs(1700, 5200, .14, 7), p, drop, [[(0, 2), (3, 2), (6, 1.5), (8, 2), (11, 2), (14, 1.5)]], .44, up=12)
    s.comp('pad', pads(1900), p, s.at('break', 'build', 'trap') + s.d2, [[(0, 15.6)]], .42, up=12)
    for x in (bo[0], tr[0], s.d2[16]):
        s.put('fx', crash(), x, 0, .8)
        s.put('fx', impact(), x, 0, .8)
    s.cheer(drop + bo, '....x.......x...' + '....x.......x.x.', .65)
    s.scratches([bo[0] - 1, bo[-1], tr[-1], s.d2[7], s.d2[15]])
    s.climb(k)
    return s.done({'low': (.46, .25, .12, .1)}, rel=.12, fade=3)


SONGS = {'bgm21': vina_sway, 'bgm22': main_stage, 'bgm23': bounce_engine, 'bgm24': overload, 'bgm25': future_hop, 'bgm26': slap_night, 'bgm27': psy_tunnel, 'bgm28': hands_high, 'bgm29': happy_rave,
         'bgm30': warehouse, 'bgm31': sub_cannon, 'bgm32': heat_wave, 'bgm33': savanna, 'bgm34': sunrise_arena, 'bgm35': disco_filter, 'bgm36': nineties_club, 'bgm37': changan_drive, 'bgm38': slow_rock,
         'bgm39': bass_storm, 'bgm40': grand_finale}
