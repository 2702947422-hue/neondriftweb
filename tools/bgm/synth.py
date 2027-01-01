# -*- coding: utf-8 -*-
"""背景歌曲的合成器：振荡器、滤波、鼓组、混响延迟、母带。曲子本身写在 songs.py。"""
from functools import lru_cache

import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, sosfilt, welch

SR = 44100
rng = np.random.default_rng(20261230)
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def hz(m):
    return 440.0 * 2 ** ((np.asarray(m, float) - 69) / 12)


def midi(name):
    """'F#4' -> 66"""
    k = NOTE[name[0]]
    rest = name[1:]
    while rest[0] in '#b':
        k += 1 if rest[0] == '#' else -1
        rest = rest[1:]
    return k + 12 * (int(rest) + 1)


def chord(names):
    return [midi(n) for n in names.split()]


def melody(text):
    """'A5/6 r/2 G5/4 | ...' -> [(起点, 长度, 音高)]，长度单位是 16 分音符，竖线只为好读。"""
    out, at = [], 0
    for tok in text.replace('|', ' ').split():
        name, length = tok.split('/')
        length = float(length)
        if name != 'r':
            out.append((at, length, midi(name)))
        at += length
    return out, at


# ---------------------------------------------------------------- 基础信号

@lru_cache(maxsize=None)
def table(kind, harmonics):
    n = 4096
    spec = np.zeros(n // 2 + 1, complex)
    k = np.arange(1, min(harmonics, n // 2 - 1) + 1)
    if kind == 'saw':
        amp = 2 / np.pi / k
    elif kind == 'square':
        amp = np.where(k % 2, 4 / np.pi / k, 0) * 0.8
    elif kind == 'pulse':
        amp = 4 / np.pi / k * np.sin(np.pi * k * 0.25) * 0.8
    else:
        amp = np.where(k % 2, 8 / np.pi ** 2 / k ** 2 * np.where(k % 4 == 1, 1, -1), 0)
    spec[k] = -0.5j * n * amp
    return np.append(np.fft.irfft(spec, n), 0.0)


def osc(kind, freq, n, phase=None):
    """带限振荡器，freq 可以是数字或逐采样数组。"""
    f = np.broadcast_to(np.asarray(freq, float), (n,))
    ph = np.cumsum(f) / SR + (rng.random() if phase is None else phase)
    if kind == 'sine':
        return np.sin(2 * np.pi * ph)
    tb = table(kind, max(1, int(17500 / max(f.max(), 1))))
    p = (ph % 1.0) * 4096
    i = p.astype(int)
    fr = p - i
    nxt = np.where(i + 1 >= 4096, 0, i + 1)
    return tb[i] * (1 - fr) + tb[nxt] * fr


def adsr(gate, a, d, s, r):
    """gate 秒之后进入释放，返回整段包络。"""
    n, g = int((gate + r) * SR), int(gate * SR)
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-4), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4) * 3))
    if g < n:
        e[g:] = e[max(g - 1, 0)] * np.exp(-(t[g:] - gate) / max(r, 1e-4) * 5)
    fade = min(200, n)
    e[-fade:] *= np.linspace(1, 0, fade)
    return e


def sweep_lp(x, cut, q=0.8, block=64):
    """截止频率随时间变化的 12dB 低通：分块换系数、保留状态。"""
    n = len(x)
    fc = np.clip(np.broadcast_to(np.asarray(cut, float), (n,))[::block], 30, SR * 0.45)
    w = 2 * np.pi * fc / SR
    al, cs = np.sin(w) / (2 * q), np.cos(w)
    a0 = 1 + al
    b0 = (1 - cs) / 2 / a0
    a1, a2 = -2 * cs / a0, (1 - al) / a0
    out, zi = np.empty(n), np.zeros(2)
    for j in range(len(fc)):
        s = j * block
        out[s:s + block], zi = lfilter([b0[j], 2 * b0[j], b0[j]], [1, a1[j], a2[j]], x[s:s + block], zi=zi)
    return out


@lru_cache(maxsize=None)
def _sos(kind, f, order):
    return butter(order, f if np.isscalar(f) else list(f), kind, fs=SR, output='sos')


def lp(x, f, order=2):
    return sosfilt(_sos('low', f, order), x)


def hp(x, f, order=2):
    return sosfilt(_sos('high', f, order), x)


def bp(x, lo, hi, order=2):
    return sosfilt(_sos('band', (lo, hi), order), x)


def noise(n):
    return rng.standard_normal(n)


def pan(x, p):
    """等功率声像，p 从 -1（左）到 1（右）。"""
    a = (p + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)]) * 1.2


# ---------------------------------------------------------------- 乐器（都返回 2×N）

def supersaw(m, gate, cut=5000, env=0, dec=0.3, a=0.01, d=0.4, s=0.7, r=0.25, det=0.16, voices=7, scoop=0.0, q=0.8):
    amp = adsr(gate, a, d, s, r)
    n = len(amp)
    t = np.arange(n) / SR
    bend = -scoop * np.exp(-t / 0.035) if scoop else 0
    out = np.zeros((2, n))
    for i, off in enumerate(np.linspace(-1, 1, voices)):
        v = osc('saw', hz(m + off * det + bend), n)
        out += pan(v * (1.0 if i == voices // 2 else 0.72), off * 0.85 * (1 if i % 2 else -1))
    fc = cut + env * np.exp(-t / dec)
    return np.stack([sweep_lp(c * amp, fc, q) for c in out]) / voices * 1.9


def lead(m, gate, prev=None, cut=4200, kind='saw', vib=0.16, r=0.18, a=0.008, glide=0.045, sub=0.35):
    amp = adsr(gate, a, 0.5, 0.78, r)
    n = len(amp)
    t = np.arange(n) / SR
    pitch = m + vib * np.sin(2 * np.pi * 5.4 * t) * np.clip((t - 0.22) / 0.25, 0, 1)
    if prev is not None:
        pitch = pitch + (prev - m) * np.exp(-t / glide * 2.2)
    x = osc(kind, hz(pitch + 0.05), n) + osc(kind, hz(pitch - 0.05), n) + sub * osc('square', hz(pitch - 12), n)
    x = sweep_lp(x * amp, cut * (0.65 + 0.6 * np.exp(-t / 0.25)), 0.9)
    return pan(x * 0.42, 0)


def pluck(m, gate=0.12, cut=900, env=5200, dec=0.09, kind='saw', r=0.22, q=1.4, p=0.0):
    amp = adsr(gate, 0.002, 0.18, 0.25, r)
    n = len(amp)
    t = np.arange(n) / SR
    x = osc(kind, hz(m + 0.04), n) + osc(kind, hz(m - 0.04), n)
    return pan(sweep_lp(x * amp, cut + env * np.exp(-t / dec), q) * 0.5, p)


def epiano(m, gate, vel=0.8, r=0.35, p=0.0):
    amp = adsr(gate, 0.003, 1.6, 0.18, r)
    n = len(amp)
    t = np.arange(n) / SR
    f = float(hz(m))
    body = np.sin(2 * np.pi * f * t + (0.5 + 1.1 * vel) * np.exp(-t / 0.5) * np.sin(2 * np.pi * f * t))
    tine = np.sin(2 * np.pi * f * t + 0.7 * np.exp(-t / 0.05) * np.sin(2 * np.pi * f * 14 * t)) * np.exp(-t / 0.35)
    x = (body * 0.8 + tine * 0.35 * vel) * amp * vel
    trem = 0.22 * np.sin(2 * np.pi * 4.1 * t + rng.random() * 0.4)
    return pan(x * 0.5, p) * np.stack([1 + trem, 1 - trem])


def bell(m, gate=0.1, p=0.0, r=1.1):
    amp = adsr(gate, 0.002, 0.7, 0.3, r)
    n = len(amp)
    t = np.arange(n) / SR
    f = float(hz(m))
    x = np.sin(2 * np.pi * f * t + 1.6 * np.exp(-t / 0.18) * np.sin(2 * np.pi * f * 3.5 * t))
    return pan((x + 0.3 * np.sin(4 * np.pi * f * t) * np.exp(-t / 0.3)) * amp * 0.4, p)


def bass(m, gate, cut=260, env=1500, dec=0.12, kind='saw', sub=0.7, r=0.05, drive=1.4, q=1.1):
    amp = adsr(gate, 0.004, 0.35, 0.7, r)
    n = len(amp)
    t = np.arange(n) / SR
    x = sweep_lp(osc(kind, hz(m), n, 0) + 0.5 * osc(kind, hz(m + 0.07), n, 0.3), cut + env * np.exp(-t / dec), q)
    x = np.tanh((x * 0.6 + sub * osc('sine', hz(m), n, 0)) * drive) / np.tanh(drive)
    return np.stack([x * amp] * 2) * 0.7


def reese(m, gate, cut=420, r=0.12):
    amp = adsr(gate, 0.012, 1, 0.9, r)
    n = len(amp)
    t = np.arange(n) / SR
    move = cut * (1 + 0.55 * np.sin(2 * np.pi * 0.37 * t + rng.random() * 6))
    mid = [sweep_lp(sum(osc('saw', hz(m + d), n) for d in ds), move, 1.2) for ds in ((-0.17, 0.05, 0.19), (-0.2, -0.04, 0.16))]
    side = np.stack([hp(np.tanh(x * 0.8), 110) for x in mid]) * 0.5
    return (side + 0.75 * osc('sine', hz(m), n, 0)) * amp * 0.75


def sub808(m, gate, drive=3.2, prev=None, r=0.09):
    amp = adsr(gate, 0.003, 1.1, 0.45, r)
    n = len(amp)
    t = np.arange(n) / SR
    pitch = m + 9 * np.exp(-t / 0.018)
    if prev is not None:
        pitch = pitch + (prev - m) * np.exp(-t / 0.05)
    x = osc('sine', hz(pitch), n, 0)
    x = np.tanh(x * drive * (0.6 + 0.4 * amp)) * amp
    return np.stack([lp(x, 2600)] * 2) * 0.72


def cowbell(m, gate=0.16, vel=1.0, p=0.0):
    n = int(0.62 * SR)
    t = np.arange(n) / SR
    f = float(hz(m))
    x = osc('square', f, n) + 0.75 * osc('square', f * 1.4983, n)
    x = bp(x, max(f * 0.8, 250), min(f * 6, 9000), 1)
    e = 0.62 * np.exp(-t / 0.035) + 0.38 * np.exp(-t / gate)
    e[-400:] *= np.linspace(1, 0, 400)
    return pan(np.tanh(x * 1.6) * e * 0.55 * vel, p)


def acid(m, gate, cut=300, env=2600, dec=0.11, q=6.0, kind='saw', prev=None, drive=2.2, r=0.04):
    """酸性贝斯：高共振低通 + 过载，prev 给滑音。"""
    amp = adsr(gate, 0.003, 0.3, 0.65, r)
    n = len(amp)
    t = np.arange(n) / SR
    pitch = m + ((prev - m) * np.exp(-t / 0.03) if prev is not None else 0)
    x = sweep_lp(osc(kind, hz(pitch), n, 0) * 0.5, cut + env * np.exp(-t / dec), q)
    return np.stack([np.tanh(x * drive) / np.tanh(drive) * amp] * 2) * 0.6


def wobble(m, gate, rate=6.0, lo=160, hi=2600, q=3.0, drive=2.4, r=0.05, phase=0.0):
    """滤波来回开合的重低音，rate 是每秒开合几次。低频单独走正弦，不跟着晃。"""
    amp = adsr(gate, 0.005, 1, 0.92, r)
    n = len(amp)
    t = np.arange(n) / SR
    fc = lo * (hi / lo) ** (0.5 - 0.5 * np.cos(2 * np.pi * (rate * t + phase)))
    out = []
    for ds in ((-0.14, 0.03, 0.15), (-0.16, -0.02, 0.13)):
        x = sweep_lp(sum(osc('saw', hz(m + 12 + d), n) for d in ds) * 0.45, fc, q)
        out.append(hp(np.tanh(x * drive) / np.tanh(drive), 120) * 0.55)
    return (np.stack(out) + 0.8 * osc('sine', hz(m), n, 0)) * amp * 0.7


def chip(m, gate, kind='pulse', vib=0.0, r=0.03, p=0.0, prev=None):
    """游戏机方波。"""
    amp = adsr(gate, 0.002, 0.25, 0.7, r)
    n = len(amp)
    t = np.arange(n) / SR
    pitch = m + vib * np.sin(2 * np.pi * 6 * t) * np.clip((t - 0.15) / 0.2, 0, 1)
    if prev is not None:
        pitch = pitch + (prev - m) * np.exp(-t / 0.02)
    return pan(lp(osc(kind, hz(pitch), n), 9000) * amp * 0.5, p)


# ---------------------------------------------------------------- 鼓

def kick(top=190, low=47, dec=0.24, click=0.5, drive=1.6, bend=0.028):
    n = int((dec * 2.2 + 0.05) * SR)
    t = np.arange(n) / SR
    f = low + (top - low) * np.exp(-t / bend) + 700 * np.exp(-t / 0.003)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-(t / dec) ** 1.5)
    x += click * hp(noise(n), 2500) * np.exp(-t / 0.0035) * 0.35
    x = np.tanh(x * drive) / np.tanh(drive)
    x[-300:] *= np.linspace(1, 0, 300)
    return np.stack([x, x])


def snare(tone=190, dec=0.15, body=0.7, bright=1.0, crack=0.5):
    n = int((dec * 4 + 0.05) * SR)
    t = np.arange(n) / SR
    x = body * (np.sin(2 * np.pi * tone * t + 3 * np.exp(-t / 0.012)) + 0.5 * np.sin(2 * np.pi * tone * 1.78 * t)) * np.exp(-t / 0.055)
    x = np.stack([x, x])
    for c in range(2):
        x[c] += bright * (bp(noise(n), 1400, 9500, 1) * np.exp(-t / dec) + crack * hp(noise(n), 5000) * np.exp(-t / 0.012)) * 0.75
    return np.tanh(x * 1.1) * 0.8


def clap(dec=0.13):
    n = int(0.6 * SR)
    t = np.arange(n) / SR
    e = np.exp(-np.maximum(t - 0.028, 0) / dec) * (t > 0.028) * 0.8
    for d in (0, 0.010, 0.020):
        e += np.where(t >= d, np.exp(-(t - d) / 0.005), 0)
    return np.stack([bp(noise(n), 900, 6500, 1) * e for _ in range(2)]) * 0.75


@lru_cache(maxsize=None)
def _metal(n):
    return sum(osc('square', f, n, p) for f, p in zip((3170, 4210, 5430, 6410, 7490, 8630), (0, .3, .1, .7, .5, .9))) / 6


def hat(dec=0.035, hi=7500, p=0.15, vel=1.0):
    n = int((dec * 6 + 0.01) * SR)
    t = np.arange(n) / SR
    x = hp(noise(n) * 0.6 + _metal(n), hi, 3) * np.exp(-t / dec)
    return pan(x * 0.55 * vel, p)


def crash(dec=1.1):
    n = int(dec * 4 * SR)
    t = np.arange(n) / SR
    return np.stack([hp(noise(n), 3800) * (np.exp(-t / dec) * 0.6 + np.exp(-t / 0.08) * 0.4) for _ in range(2)]) * 0.5


def tom(m, dec=0.2, p=0.0):
    n = int(dec * 4 * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * np.cumsum(float(hz(m)) * (1 + 0.9 * np.exp(-t / 0.03))) / SR) * np.exp(-t / dec)
    return pan(np.tanh((x + 0.12 * noise(n) * np.exp(-t / 0.02)) * 1.5) * 0.8, p)


def hardkick(m, gate=0.3, drive=5.0, top=420):
    """硬派底鼓：敲击之后拖一段带音高的过载尾音。"""
    n = int((gate + 0.04) * SR)
    t = np.arange(n) / SR
    f = float(hz(m)) + top * np.exp(-t / 0.022) + 900 * np.exp(-t / 0.004)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (gate * 1.6))
    x = np.tanh(x * drive + 0.25) - np.tanh(0.25)
    x = 0.72 * x + 0.34 * bp(np.tanh(x * 3), 500, 3600, 1)
    e = np.ones(n)
    k = int(0.05 * SR)
    e[-k:] = np.linspace(1, 0, k)
    return np.stack([x * e] * 2) * 0.9


def rim(f=1750, dec=0.018, p=0.0):
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    x = (np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 0.47 * t)) * np.exp(-t / dec) + 0.3 * hp(noise(n), 3000) * np.exp(-t / 0.004)
    return pan(np.tanh(x * 1.5) * 0.7, p)


def shaker(dec=0.045, p=0.3):
    n = int(0.2 * SR)
    t = np.arange(n) / SR
    return pan(bp(noise(n), 5200, 12000, 1) * np.minimum(t / 0.012, 1) * np.exp(-t / dec) * 0.7, p)


def riser(sec, lo=400, hi=9000):
    n = int(sec * SR)
    t = np.linspace(0, 1, n)
    return np.stack([hp(sweep_lp(noise(n), lo * (hi / lo) ** t, 1.6), 250) for _ in range(2)]) * t ** 2.2 * 0.5


def impact(sec=1.6):
    n = int(sec * SR)
    t = np.arange(n) / SR
    low = np.sin(2 * np.pi * np.cumsum(32 + 60 * np.exp(-t / 0.12)) / SR) * np.exp(-t / 0.5)
    return np.stack([low + lp(noise(n), 1800) * np.exp(-t / 0.35) * 0.22 for _ in range(2)]) * 0.6


# ---------------------------------------------------------------- DJ 音色

VOWEL = {'a': (800, 1200, 2700), 'e': (530, 1840, 2600), 'i': (320, 2300, 3000), 'o': (460, 860, 2600), 'u': (340, 760, 2400)}


def vox(m, gate, vowel='a', prev=None, r=0.08, det=0.1, breath=0.05):
    """人声切片：锯齿波过三个共振峰，没有歌词，只有“啊、哦”的口型。"""
    amp = adsr(gate, 0.012, 0.5, 0.75, r)
    n = len(amp)
    t = np.arange(n) / SR
    pitch = m - 0.9 * np.exp(-t / 0.03) + 0.13 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - 0.15) / 0.2, 0, 1)
    if prev is not None:
        pitch = pitch + (prev - m) * np.exp(-t / 0.03)
    out = []
    for ds in ((-det, 0.02), (-0.02, det)):
        x = sum(osc('saw', hz(pitch + d), n) for d in ds) * 0.5 + breath * noise(n)
        y = sum(g * bp(x, f * 0.88, f * 1.13, 1) for f, g in zip(VOWEL[vowel], (1.0, 0.75, 0.4)))
        out.append(y + 0.12 * lp(x, 500))
    return np.stack(out) * amp * 1.1


def shout(m=57, dec=0.2, voices=5):
    """一群人喊一声“嘿”：音高先冲后落，开头带气声。"""
    n = int(0.55 * SR)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    for i in range(voices):
        late = rng.random() * 0.018
        pitch = m + (i - voices // 2) * 2.3 + 3.5 * np.exp(-((t - 0.07) / 0.06) ** 2) - 9 * np.clip(t - 0.12, 0, 1)
        x = osc('saw', hz(pitch), n)
        glide = np.clip(t / 0.16, 0, 1)
        y = bp(x, 440, 640, 1) + 0.8 * (bp(x, 1600, 1900, 1) * (1 - glide) + bp(x, 2000, 2400, 1) * glide) + 0.3 * bp(x, 2500, 3100, 1)
        y = y * np.clip((t - 0.025 - late) / 0.02, 0, 1) * np.exp(-np.maximum(t - 0.1, 0) / dec)
        out += pan(y + 0.25 * bp(noise(n), 900, 4500, 1) * np.exp(-((t - 0.02) / 0.02) ** 2), (i / max(voices - 1, 1) - 0.5) * 1.4)
    out[:, -400:] *= np.linspace(1, 0, 400)
    return np.tanh(out / voices * 3.2) * 0.8


def scratch(moves, step, tone=150):
    """搓碟：一小段“啊”声来回变速播放。moves 是每一下的 (占几个十六分, 走多远)，负数往回搓。"""
    m = int(0.5 * SR)
    t = np.arange(m) / SR
    src = osc('saw', tone * (1 + 0.5 * np.exp(-t / 0.05)), m, 0)
    src = sum(bp(src + 0.5 * np.random.default_rng(7).standard_normal(m), f * 0.8, f * 1.25, 1) for f in (700, 1250, 2600))
    pos, amp, at = [], [], 0.05
    for ln, dist in moves:
        k = int(ln * step * SR)
        u = np.linspace(0, 1, k, endpoint=False)
        pos.append(at + dist * (0.5 - 0.5 * np.cos(np.pi * u)))
        amp.append(np.sin(np.pi * u) ** 0.6)
        at = min(max(at + dist, 0.0), 0.45)
    x = np.interp(np.concatenate(pos) * SR, np.arange(m), src) * np.concatenate(amp)
    return pan(np.tanh(hp(x, 250) * 2.2) * 0.7, 0.1)


def siren(sec, lo=520, hi=1250, rate=2.0):
    """舞池警笛，越到后面越响。"""
    n = int(sec * SR)
    t = np.arange(n) / SR
    x = osc('square', lo * (hi / lo) ** (0.5 - 0.5 * np.cos(2 * np.pi * rate * t)), n)
    e = np.linspace(0.15, 1, n)
    e[-400:] *= np.linspace(1, 0, 400)
    return pan(lp(hp(x, 400), 3800) * e * 0.3, 0)


def donk(m, gate=0.1, index=3.2, ratio=2.0, p=0.0, r=0.1):
    """弹跳贝斯的“咚”：短促的调频金属声，下面垫正弦。"""
    amp = adsr(gate, 0.002, 0.16, 0.3, r)
    n = len(amp)
    t = np.arange(n) / SR
    f = float(hz(m))
    ph = 2 * np.pi * np.cumsum(f * (1 + 0.6 * np.exp(-t / 0.008))) / SR
    x = np.sin(ph + index * np.exp(-t / 0.06) * np.sin(ratio * ph)) + 0.35 * np.sin(2 * ph + 1.5 * np.exp(-t / 0.03) * np.sin(3 * ph))
    return pan(np.tanh(x * 1.5) * amp * 0.55, p)


def logdrum(m, gate=0.25, r=0.1):
    """圆木鼓贝斯：音高往下坠，木头味的起音。"""
    amp = adsr(gate, 0.003, 0.45, 0.35, r)
    n = len(amp)
    t = np.arange(n) / SR
    ph = 2 * np.pi * np.cumsum(hz(m + 5 * np.exp(-t / 0.03))) / SR
    x = np.sin(ph + 1.8 * np.exp(-t / 0.05) * np.sin(2 * ph)) + 0.25 * np.sin(3 * ph) * np.exp(-t / 0.08)
    return np.stack([np.tanh(x * 2.0) * amp] * 2) * 0.62


def zheng(m, gate=0.3, p=0.0, bend=0.0):
    """拨弦（古筝味）：噪声激励的延迟线，越往后越暗。"""
    n = int(1.5 * SR)
    f = float(hz(m))
    d = SR / f
    k = int(d - 0.5)
    w = d - k                                       # 小数延迟落在 0.5～1.5，再分给三个抽头
    taps = np.array([max(0.0, 1 - w), 1 - abs(1 - w), max(0.0, w - 1)])
    a = np.zeros(k + 3)
    a[0] = 1
    a[k:k + 3] -= taps * 0.994 ** (110 / f * 2)
    burst = np.zeros(n)
    burst[:k + 1] = lp(np.random.default_rng(int(m)).uniform(-1, 1, k + 1), min(5200, f * 9))
    x = lfilter([1], a, burst)
    t = np.arange(n) / SR
    x = x / (np.max(np.abs(x)) + 1e-9) * np.exp(-t / 0.5) * np.where(t > gate + 0.25, np.exp(-(t - gate - 0.25) / 0.12), 1)
    x[-400:] *= np.linspace(1, 0, 400)
    return pan(hp(x, 120) * 0.75, p)


def piano(m, gate, r=0.14, p=0.0, hard=1.0):
    """舞曲钢琴：硬而亮，和弦切得短。"""
    amp = adsr(gate, 0.002, 0.9, 0.3, r)
    n = len(amp)
    t = np.arange(n) / SR
    f = float(hz(m))
    x = np.zeros(n)
    for k in range(1, 13):
        fk = f * k * np.sqrt(1 + 0.0006 * k * k)
        if fk > 14000:
            break
        x += np.sin(2 * np.pi * fk * t + k) * k ** -(1.35 - 0.3 * hard) * np.exp(-t * (0.8 + 0.55 * k))
    x += 0.15 * bp(noise(n), 1500, 5000, 1) * np.exp(-t / 0.006)
    return pan(np.tanh(x * 0.8) * amp * 0.6, p)


def flute(m, gate, prev=None, r=0.12):
    """笛子味的主奏：气声 + 慢颤音，音头从下面滑上来。"""
    amp = adsr(gate, 0.03, 0.6, 0.85, r)
    n = len(amp)
    t = np.arange(n) / SR
    pitch = m - 0.7 * np.exp(-t / 0.035) + 0.22 * np.sin(2 * np.pi * 5.5 * t) * np.clip((t - 0.18) / 0.2, 0, 1)
    if prev is not None:
        pitch = pitch + (prev - m) * np.exp(-t / 0.025)
    ph = 2 * np.pi * np.cumsum(hz(pitch)) / SR
    x = np.sin(ph) + 0.42 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph) + 0.07 * np.sin(4 * ph)
    f = float(hz(m))
    return pan((x + 0.5 * bp(noise(n), f * 0.9, min(f * 2.2, 15000), 1)) * amp * 0.42, 0)


# ---------------------------------------------------------------- 效果

@lru_cache(maxsize=None)
def _ir(sec, damp, pre):
    g = np.random.default_rng(99)
    n = int(sec * 1.4 * SR)
    t = np.arange(n) / SR
    out = []
    for _ in range(2):
        x = g.standard_normal(n)
        low = lp(x, damp) * np.exp(-6.9 * t / sec)
        high = hp(x, damp) * np.exp(-6.9 * t / (sec * 0.45)) * 0.6
        y = hp(low + high, 180) * np.minimum(t / 0.012, 1)
        out.append(np.concatenate([np.zeros(int(pre * SR)), y / np.sqrt(np.sum(y ** 2))]))
    return np.stack(out)


def reverb(x, sec=2.0, damp=4200, pre=0.018):
    ir = _ir(sec, damp, pre)
    n = x.shape[1]
    return np.stack([fftconvolve(x[c], ir[c])[:n] for c in range(2)])


def pingpong(x, step, fb=0.42, taps=7, tone=3600):
    """左右来回的回声，每次更暗一点。"""
    n, d = x.shape[1], int(step * SR)
    out, src = np.zeros_like(x), hp(lp(x.mean(0), tone), 260)
    for k in range(1, taps + 1):
        if d * k >= n:
            break
        g = fb ** (k - 1)
        side = (k + 1) % 2
        out[side, d * k:] += src[:n - d * k] * g
        out[1 - side, d * k:] += src[:n - d * k] * g * 0.25
        src = lp(src, tone * 0.85)
    return out


def widen(x, depth=0.0022, rate=0.55, mix=0.5):
    n = x.shape[1]
    t = np.arange(n)
    out = x.copy()
    for c in range(2):
        d = (0.011 + depth * np.sin(2 * np.pi * rate * t / SR + c * np.pi / 2)) * SR
        out[c] = x[c] * (1 - mix * 0.5) + mix * np.interp(t - d, t, x[c])
    return out


def compress(x, thr=-14, ratio=2.5, att=0.012, rel=0.16, makeup=0.0):
    hop = 64
    n = x.shape[1]
    m = -(-n // hop)
    pw = np.pad(np.max(np.abs(x), 0), (0, m * hop - n)).reshape(m, hop).max(1)
    over = np.maximum(20 * np.log10(pw + 1e-9) - thr, 0) * (1 - 1 / ratio)
    ka, kr = np.exp(-hop / SR / att), np.exp(-hop / SR / rel)
    g, cur = np.empty(m), 0.0
    for i, o in enumerate(over):
        k = ka if o > cur else kr
        cur = k * cur + (1 - k) * o
        g[i] = cur
    gain = np.interp(np.arange(n), np.arange(m) * hop, g)
    return x * 10 ** ((makeup - gain) / 20)


def limit(x, ceil=0.8):
    """前瞻限幅：先算好每块需要的衰减，再平滑，不会削顶。"""
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    pk = np.max(np.abs(x), 0)
    need = np.minimum(1, ceil / np.maximum(pk, 1e-9))
    w = int(0.006 * SR) | 1
    g = uniform_filter1d(minimum_filter1d(need, w * 2 + 1), w)
    return np.clip(x * g, -ceil, ceil)


def loudness(x):
    """BS.1770 综合响度（LUFS），带门限。"""
    def k(c):
        c = lfilter([1.5308412300498355, -2.6509799951536985, 1.1690790799210682],
                    [1, -1.6636551132560204, 0.7125954280732254], c)
        return lfilter([1, -2, 1], [1, -1.9891696736297957, 0.9891990357870394], c)
    y = np.stack([k(c) for c in x]) ** 2
    cs = np.concatenate([np.zeros((2, 1)), np.cumsum(y, 1)], 1)
    w, h = int(0.4 * SR), int(0.1 * SR)
    s = np.arange(0, x.shape[1] - w, h)
    p = ((cs[:, s + w] - cs[:, s]) / w).sum(0) + 1e-12
    p = p[-0.691 + 10 * np.log10(p) > -70]
    rel = -0.691 + 10 * np.log10(p.mean()) - 10
    return -0.691 + 10 * np.log10(p[-0.691 + 10 * np.log10(p) > rel].mean())


# 目标频段分布（dB，占总能量）：取自原有三首背景歌曲的平均，新歌和它们接着放不会忽闷忽亮
BANDS = [30, 60, 120, 250, 500, 1000, 2000, 4000, 8000, 16000]
TONE = [-8.0, -5.4, -8.4, -11.6, -9.8, -12.0, -12.8, -14.0, -15.5]


def match_tone(x, amount=0.85, most=10.0):
    """按倍频程把频段分布往 TONE 上靠，线性相位，曲线平滑。"""
    fr, p = welch(x.mean(0), SR, nperseg=16384)
    e = np.array([p[(fr >= a) & (fr < b)].sum() for a, b in zip(BANDS, BANDS[1:])])
    diff = np.clip((np.array(TONE) - 10 * np.log10(e / e.sum())) * amount, -most, most)
    mid = np.sqrt(np.array(BANDS[:-1], float) * BANDS[1:])
    grid = np.linspace(0, SR / 2, 4097)
    db = np.interp(np.log(np.maximum(grid, 20)), np.log(mid), diff)
    ir = np.fft.fftshift(np.fft.irfft(10 ** (db / 20))) * np.hanning(8192)
    return np.stack([fftconvolve(c, ir, 'full')[4096:4096 + x.shape[1]] for c in x])


# ---------------------------------------------------------------- 工程

class Song:
    """按小节 / 16 分音符落音，按声部分轨，最后混音。"""

    def __init__(self, bpm, bars, swing=0.0, tail=3.0):
        self.bpm, self.bars, self.swing = bpm, bars, swing
        self.s16 = 60 / bpm / 4
        self.n = int((bars * 16 * self.s16 + tail) * SR)
        self.bus, self.kicks = {}, []

    def t(self, bar, step=0.0):
        k = bar * 16 + step
        odd = self.swing if abs(step % 2 - 1) < 0.01 else 0
        return (k + odd) * self.s16

    def put(self, bus, sig, bar, step=0.0, gain=1.0, human=0.0):
        b = self.bus.setdefault(bus, np.zeros((2, self.n)))
        at = max(0, int((self.t(bar, step) + (rng.normal() * human if human else 0)) * SR))
        end = min(self.n, at + sig.shape[1])
        if end > at:
            b[:, at:end] += sig[:, :end - at] * gain

    def pattern(self, bus, make, bars, pat, gain=1.0, human=0.0):
        """pat 每字符一个 16 分音符：x 重、o 中、- 轻、. 空；长度可以是 16 的倍数，跨小节循环。"""
        level = {'x': 1.0, 'o': 0.62, '-': 0.34}
        per = len(pat) // 16
        for i, bar in enumerate(bars):
            seg = pat[(i % per) * 16:(i % per) * 16 + 16]
            for s, ch in enumerate(seg):
                if ch in level:
                    self.put(bus, make(), bar, s, gain * level[ch] * (1 + rng.normal() * 0.04), human)

    def kick_at(self, make, bars, pat, gain=1.0, bus='kick'):
        self.pattern(bus, make, bars, pat, gain)
        per = len(pat) // 16
        for i, bar in enumerate(bars):
            for s, ch in enumerate(pat[(i % per) * 16:(i % per) * 16 + 16]):
                if ch != '.':
                    self.kicks.append(self.t(bar, s))

    def duck(self, depth=0.6, rel=0.2):
        """跟着底鼓让位的音量曲线。"""
        g = np.ones(self.n)
        m = int(rel * 2.2 * SR)
        t = np.arange(m) / SR
        shape = 1 - depth * np.exp(-(t / rel) ** 2 * 2.4) * np.minimum(t / 0.004, 1)
        for k in self.kicks:
            a = int(k * SR)
            e = min(self.n, a + m)
            if e > a:
                g[a:e] = np.minimum(g[a:e], shape[:e - a])
        return g

    def auto(self, points):
        """自动化曲线：[(小节, 值), …]，中间线性过渡。"""
        xs = [self.t(b) * SR for b, _ in points]
        return np.interp(np.arange(self.n), xs, [v for _, v in points])

    def master(self, mix, target=-16.0, fade_bars=0.0, low_cut=28):
        x = np.stack([hp(c, low_cut) for c in mix])
        # 低频收成单声道，小喇叭和耳机上都稳
        mid, side = x.mean(0), (x[0] - x[1]) / 2
        side = hp(side, 140)
        x = np.stack([mid + side, mid - side])
        x = match_tone(x)
        x *= 0.32 / (np.sqrt(np.mean(x ** 2)) * 2.2 + 1e-9)
        x = compress(x, thr=-15, ratio=2.0, att=0.02, rel=0.18)
        x = np.tanh(x * 1.15) / 1.15
        if fade_bars:
            end = self.bars
            x *= np.clip(self.auto([(0, 1), (end - fade_bars, 1), (end, 0)]), 0, 1) ** 1.4
        # 限幅会带走一点响度，来回两次就能对准目标
        for _ in range(3):
            x = limit(x * 10 ** ((target - loudness(x)) / 20), 0.70)
        e = np.ones(self.n)
        e[:64] = np.linspace(0, 1, 64)
        e[-4410:] = np.linspace(1, 0, 4410)
        return x * e
