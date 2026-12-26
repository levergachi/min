#!/usr/bin/env python3
"""주식개미 효과음을 셈으로 만들어 한 파일에 담는다(남의 소리나 표본은 하나도 쓰지 않는다).
쓰는 법: python3 tools/make_sfx.py   → ant2/snd/fx.mp3 (한 줄로 이은 소리) + ant2/src/merge/sfxmap.js (이름: 시작, 길이)
맨 앞에는 자리 맞추기 신호가 있다. 브라우저마다 mp3 앞 여백이 달라서 읽은 뒤 그 신호를 찾아 맞춘다."""
import json, os, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import fftconvolve, lfilter, butter, sosfilt
SR = 44100; RNG = np.random.default_rng(20261226); PI2 = 2 * np.pi
N = lambda d: int(SR * d)
T = lambda d: np.arange(N(d)) / SR
def dec(d, k=5.0, a=.003):                       # 빠르게 솟고 지수로 줄어드는 봉투
    t = T(d); e = np.exp(-k * t / d); n = max(1, N(a)); e[:n] *= np.linspace(0, 1, n); m = min(len(e), N(.012)); e[-m:] *= np.linspace(1, 0, m); return e
def swell(d, a=.5, r=.3):                        # 서서히 부풀었다 빠지는 봉투
    t = T(d) / d; e = np.clip(t / a, 0, 1) ** 1.6 * np.clip((1 - t) / r, 0, 1); return e
def pitch(d, f0, f1, c=1.0): t = T(d) / d; return f0 * (f1 / f0) ** (t ** c)
def osc(f, kind='sin', ph=0.0):
    p = np.cumsum(np.broadcast_to(f, np.shape(f) or (1,))) / SR + ph
    if kind == 'sin': return np.sin(PI2 * p)
    x = p % 1.0
    if kind == 'saw':                            # 배음을 줄인 톱니(겹쳐 생기는 잡음을 막는다)
        dt = np.asarray(f) / SR; y = 2 * x - 1; a = x < dt; b = x > 1 - dt; tt = x / dt; y = y - np.where(a, tt + tt - tt * tt - 1, 0); tt = (x - 1) / dt; return y - np.where(b, tt * tt + tt + tt + 1, 0)
    if kind == 'sq': return np.tanh(6 * np.sin(PI2 * p)) * .8
    return 2 * np.abs(2 * x - 1) - 1
def fm(d, fc, r, i0, i1=0.0, k=6.0): t = T(d); I = i1 + (i0 - i1) * np.exp(-k * t / d); return np.sin(PI2 * np.cumsum(np.broadcast_to(fc, t.shape)) / SR + I * np.sin(PI2 * np.cumsum(np.broadcast_to(np.asarray(fc) * r, t.shape)) / SR))
def noise(d): return RNG.standard_normal(N(d))
def band(x, lo, hi, o=2):
    if lo <= 20: return sosfilt(butter(o, hi, 'low', fs=SR, output='sos'), x)
    if hi >= 20000: return sosfilt(butter(o, lo, 'high', fs=SR, output='sos'), x)
    return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def swoosh(d, pts, w=.55):                       # 가운데 높이가 움직이는 바람 소리. pts: [(시각비율, Hz)…]
    n = N(d); H = 256; W = 1024; x = RNG.standard_normal(n + 2 * W); win = np.hanning(W); y = np.zeros_like(x); f = np.fft.rfftfreq(W, 1 / SR) + 1; tx = [p[0] for p in pts]; fx = np.log(np.array([p[1] for p in pts], float))
    for i in range(0, len(x) - W, H): c = np.interp((i + W / 2 - W) / n, tx, fx); g = np.exp(-.5 * ((np.log(f) - c) / w) ** 2); y[i:i + W] += np.fft.irfft(np.fft.rfft(x[i:i + W] * win) * g, W) * win
    y = y[W:W + n]; return y / (np.abs(y).max() + 1e-9)
def modal(d, f, parts, k=1.0): t = T(d); y = np.zeros_like(t); [y.__iadd__(a * np.exp(-t * s * k) * np.sin(PI2 * f * r * t + p * 1.7)) for p, (r, a, s) in enumerate(parts)]; y[:N(.001)] *= np.linspace(0, 1, N(.001)); return y
STEEL = [(1, 1, 7), (2.756, .7, 9), (5.404, .5, 13), (8.933, .35, 19), (13.34, .2, 28)]; BELL = [(.5, .3, 2.2), (1, 1, 2.6), (1.19, .4, 3.4), (1.5, .3, 4), (2, .55, 4.6), (2.74, .3, 6), (4.07, .18, 9)]; GLASS = [(1, 1, 6), (2.32, .5, 9), (4.25, .3, 14), (6.63, .16, 22)]; WOOD = [(1, 1, 26), (2.57, .6, 40), (4.6, .3, 60)]; COIN = [(1, 1, 9), (1.483, .75, 11), (2.13, .5, 15), (3.31, .3, 24)]
def pluck(d, f, b=.5, damp=.996):                # 줄 튕기기(하프)
    p = int(SR / f); ex = np.zeros(N(d)); ex[:p] = band(RNG.standard_normal(p), 20, 3500 + 5000 * b) if p > 30 else RNG.standard_normal(p); a = np.zeros(p + 2); a[0] = 1; a[p] = -damp * .5; a[p + 1] = -damp * .5; y = lfilter([1], a, ex); return y / (np.abs(y).max() + 1e-9)
def ir(d, lo=250, hi=7500): t = T(d); x = band(noise(d), lo, hi) * np.exp(-6.2 * t / d); x[0] = 0; return x / np.sqrt((x ** 2).sum())
ROOM, HALL, CAVE = ir(.32), ir(1.1), ir(1.9, 120, 4200)
def wet(x, r, m=.25, tail=None): y = fftconvolve(x, r); n = len(x) + (N(tail) if tail is not None else len(r) // 2); y = y[:n]; y = y / (np.abs(y).max() + 1e-9) * np.abs(x).max(); z = np.zeros(n); z[:len(x)] = x; z += m * y; e = N(.06); z[-e:] *= np.linspace(1, 0, e); return z
def mix(*L):                                     # (시작 초, 크기, 소리)…
    n = max(N(t) + len(x) for t, g, x in L); y = np.zeros(n)
    for t, g, x in L: i = N(t); y[i:i + len(x)] += g * x
    return y
sat = lambda x, g=1.6: np.tanh(g * x) / np.tanh(g)
def sub(d, f0, f1, k=5): return osc(pitch(d, f0, f1, .45)) * dec(d, k)
def debris(d, n, lo=700, hi=4200, k=3): y = np.zeros(N(d)); [y.__setitem__(slice(i, i + len(q)), y[i:i + len(q)] + q[:len(y) - i]) for i, q in ((int((RNG.random() ** 1.7) * N(d * .85)), modal(.05, RNG.uniform(lo, hi), WOOD) * RNG.uniform(.2, 1)) for _ in range(n))]; return y * np.exp(-k * T(d) / d)
def growl(d, f0, f1, rough=32, br=.35, F=((420, .9), (950, .6), (2300, .28))):   # 울음: 톱니 + 거친 떨림 + 목소리 울림
    f = pitch(d, f0, f1, .8) * (1 + .03 * np.sin(PI2 * 5.3 * T(d))); s = osc(f, 'saw') + .7 * osc(f * .503, 'saw', .3) + .4 * osc(f * 1.007, 'saw', .6); s = s * (1 - .55 * (.5 + .5 * np.sin(PI2 * rough * T(d) + 2 * np.sin(PI2 * 3.1 * T(d))))) + br * noise(d) * 1.4; y = sum(g * band(s, c * .72, c * 1.38) for c, g in F) + .5 * band(s, 20, 200); return y / np.abs(y).max()
def choir(d, notes, a=.18, r=.45):               # 여럿이 '아' 하는 소리
    y = np.zeros(N(d)); t = T(d)
    for f in notes:
        for c in (-7, 0, 6, 11): q = f * 2 ** (c / 1200) * (1 + .0045 * np.sin(PI2 * (4.6 + c * .07) * t + c)); y += osc(q, 'saw', RNG.random())
    y = band(y, 560, 1000) + .55 * band(y, 1000, 1500) + .28 * band(y, 2400, 3300) + .25 * band(y, 20, 500); return y / np.abs(y).max() * swell(d, a, r)
def brass(d, f, a=.03, br=2600): t = T(d); y = sum(osc(np.full(len(t), f * 2 ** (c / 1200)), 'saw', RNG.random()) for c in (-6, 0, 7)); lo = band(y, 20, 700); hi = band(y, 300, br); e = np.clip(t / a, 0, 1) * np.exp(-1.6 * t / d); y = lo * e + hi * e ** 1.7; m = N(.05); y[-m:] *= np.linspace(1, 0, m); return y / np.abs(y).max()
def boom(d, f0, lo, k=5, g=2.4, deb=10): n = band(noise(d), 20, lo) * dec(d, k * 1.15); n2 = band(noise(d), 300, 3800) * dec(d, k * 3.2); y = 1.0 * n / np.abs(n).max() + .5 * n2 / np.abs(n2).max() + 1.15 * sub(d, f0, f0 * .28, k * .9); y = sat(y, g); return y + .16 * debris(d, deb) if deb else y
def sparkle(d, n, lo=1400, hi=4200, k=2.4): S = [2 ** (q / 12) for q in (0, 2, 4, 7, 9, 12, 14, 16, 19)]; L = []; [L.append((d * .72 * (i / n) + RNG.uniform(0, .02), RNG.uniform(.35, 1) * (1 - .5 * i / n), fm(.34, lo * S[RNG.integers(0, 9)], 3.5, 1.4) * dec(.34, 6))) for i in range(n)]; y = mix(*L); return y / np.abs(y).max()
C = lambda m: 440 * 2 ** ((m - 69) / 12)
click = lambda d=.012, lo=1800: band(noise(d), lo, 16000) * dec(d, 7, .0004)

S = {}                                           # 이름 → (소리, 목표 크기)
def put(n, x, lv=.5): S[n] = (np.asarray(x, float), lv)
# 쏘기·맞기
for i, f in enumerate((880, 990, 1110)): put(f'pew{i}', wet(mix((0, .8, fm(.12, pitch(.12, f, f * .42, .6), 1.01, 2.2) * dec(.12, 6)), (0, .22, swoosh(.1, [(0, 5200), (1, 1800)]) * dec(.1, 5)), (0, .25, click())), ROOM, .16, .06), .26)
for i, f in enumerate((210, 180, 240)): put(f'hit{i}', wet(mix((0, 1, sub(.1, f, f * .45, 6)), (0, .5, band(noise(.05), 900, 5200) * dec(.05, 7, .0006)), (0, .3, modal(.09, f * 3.1, WOOD))), ROOM, .14, .05), .34)
for i, f in enumerate((300, 340, 385, 430)): put(f'pop{i}', wet(mix((0, 1, osc(pitch(.085, f, f * 2.9, 1.5)) * dec(.085, 4, .002)), (.012, .4, osc(pitch(.06, f * 2.2, f * 4.2, 1.2)) * dec(.06, 5)), (0, .25, click(.01, 2400))), ROOM, .13, .05), .34)
for i, f in enumerate((640, 720)): put(f'crit{i}', wet(mix((0, .75, modal(.5, f, STEEL)), (0, .9, sub(.22, 170, 48)), (0, .6, band(noise(.09), 1500, 9000) * dec(.09, 6, .0005)), (.02, .3, modal(.45, f * 1.51, STEEL))), HALL, .22, .3), .62)
put('hurt', wet(sat(mix((0, 1, sub(.24, 260, 70, 4)), (0, .5, band(noise(.12), 200, 2200) * dec(.12, 5)), (0, .3, growl(.2, 230, 130, 40) * dec(.2, 4))), 2), ROOM, .18, .1), .55)
put('foe', wet(mix((0, .8, fm(.15, pitch(.15, 420, 210, .7), 2.02, 2.6) * dec(.15, 5)), (0, .25, swoosh(.13, [(0, 1600), (1, 700)]) * dec(.13, 4))), ROOM, .2, .08), .26)
# 베기·바람
for i, (a, b) in enumerate(((1100, 5200), (900, 4400), (1400, 6200))): put(f'slash{i}', wet(mix((0, 1, swoosh(.24, [(0, a), (.45, b), (1, a * 1.4)], .42) * swell(.24, .38, .55)), (.07, .16, modal(.3, 2100 + i * 260, STEEL, 1.6))), ROOM, .2, .1), .42)
for i in range(2): put(f'claw{i}', wet(mix(*[(j * .062, 1 - .16 * j, sat(swoosh(.15, [(0, 1500 + j * 300), (.4, 4800 + j * 500 + i * 400), (1, 1600)], .34) * swell(.15, .3, .5) + .3 * band(noise(.15), 2500, 7000) * swell(.15, .3, .4) * (np.sin(PI2 * 95 * T(.15)) > -.2), 1.8)) for j in range(3)]), ROOM, .2, .12), .46)
for i in range(2): put(f'whoosh{i}', wet(swoosh(.34, [(0, 420), (.5, 2400 + 500 * i), (1, 600)], .6) * swell(.34, .5, .5), ROOM, .2, .1), .4)
put('wing', wet(mix(*[(j * .055, 1 - .12 * j, swoosh(.09, [(0, 900 + 260 * j), (1, 2600 + 300 * j)], .5) * swell(.09, .35, .5)) for j in range(5)]), ROOM, .25, .12), .4)
# 속성
crack = lambda d, n: sum(np.pad(click(.018, 1200) * RNG.uniform(.3, 1), (i, 0))[:N(d)] if i + N(.018) >= N(d) else np.pad(click(.018, 1200) * RNG.uniform(.3, 1), (i, N(d) - i - N(.018))) for i in RNG.integers(0, N(d) - 10, n))
for i in range(2): d = .72; put(f'fire{i}', wet(mix((0, 1, sat(band(noise(d), 60, 900) / 2 * swell(d, .16, .7), 2)), (0, .55, swoosh(d, [(0, 500), (.2, 2100 + 400 * i), (1, 420)], .8) * swell(d, .12, .75)), (0, .3, crack(d, 26) * swell(d, .2, .6)), (0, .6, sub(.4, 130, 55, 3))), ROOM, .2, .12), .52)
put('roar', wet(mix((0, 1, growl(.95, 92, 62, 27) * swell(.95, .16, .55)), (0, .4, swoosh(.95, [(0, 400), (.3, 1300), (1, 300)], .9) * swell(.95, .2, .6))), CAVE, .28, .5), .6)
def steps(d, h, a, b): t = T(d); x = np.arange(0, int(d / h) + 2) * h; return np.interp(t, x, RNG.uniform(a, b, len(x)))
def arc(d, f): g = band((steps(d, .004, 0, 1) > .42).astype(float), 20, 1400); b = osc(f * (1 + .35 * steps(d, .006, -1, 1)), 'saw'); return sat((band(noise(d), 1800, 12000) * .8 + b * .7) * g, 2) * dec(d, 3.6, .001)
for i, f in enumerate((118, 146, 96)): put(f'zap{i}', wet(mix((0, 1, arc(.24, f)), (0, .5, click(.014, 900))), ROOM, .22, .12), .4)
d = 1.35; put('thunder', wet(sat(mix((0, 1, band(noise(.09), 700, 14000) * dec(.09, 5, .0004)), (.03, .7, arc(.3, 90)), (.05, 1, band(noise(d), 20, 260) / .35 * swell(d, .08, .85) * (1 + .5 * np.sin(PI2 * 7 * T(d) + 3 * np.sin(PI2 * 2.3 * T(d))))), (.02, .9, sub(.8, 95, 32, 3))), 2.2), CAVE, .3, .5), .72)
d = .72; e = np.clip(T(d) / .05, 0, 1) * np.clip((d - T(d)) / .3, 0, 1); put('beam', wet(sat(mix((0, .8, sum(osc(np.full(N(d), 110 * q), 'saw', RNG.random()) for q in (1, 1.006, 1.5, 2.01, 3)) / 4 * e), (0, .7, swoosh(d, [(0, 900), (.12, 4200), (1, 1500)], .7) * e), (0, .9, sub(.35, 150, 50, 3)), (0, .25, osc(1760 + 240 * np.sin(PI2 * 34 * T(d))) * e)), 2), HALL, .22, .3), .56)
put('ice', wet(mix(*[(RNG.uniform(0, .14), RNG.uniform(.4, 1), modal(.55, f, GLASS, .8)) for f in (1980, 2640, 3150, 3960, 4700, 5280)], (0, .3, swoosh(.4, [(0, 7000), (1, 3800)], .4) * dec(.4, 3))), HALL, .35, .35), .4)
bub = lambda d, n, lo=380, hi=1500: mix((0, 0, np.zeros(N(d))), *[(RNG.uniform(0, d * .75), RNG.uniform(.2, .8), osc(pitch(.07, f, f * RNG.uniform(1.4, 2.1), 1.3)) * dec(.07, 4)) for f in RNG.uniform(lo, hi, n)])
for i in range(2): d = .62; put(f'water{i}', wet(mix((0, 1, band(noise(d), 350, 5200) * swell(d, .1, .8) * dec(d, 2.4)), (0, .5, swoosh(d, [(0, 600), (.25, 2600 + 500 * i), (1, 700)], .7) * swell(d, .2, .7)), (.05, .7, bub(d, 14))), HALL, .25, .25), .46)
put('holy', wet(mix((0, .8, choir(1.0, [C(72), C(76), C(79)], .14, .6)), (0, .55, modal(1.0, C(84), BELL)), (.05, .3, sparkle(.7, 9))), HALL, .4, .5), .48)
for i in range(2): put(f'magic{i}', wet(mix((0, .8, sparkle(.5, 9 + i * 2, 1100 + 200 * i)), (0, .35, swoosh(.45, [(0, 1200), (1, 5200)], .5) * swell(.45, .5, .4))), HALL, .35, .3), .4)
for i in range(2): put(f'rock{i}', wet(sat(mix((0, 1, sub(.3, 120 - 14 * i, 38, 4)), (0, .7, band(noise(.3), 60, 1100) / .5 * dec(.3, 6)), (.01, .6, modal(.2, 210 + 40 * i, WOOD)), (.04, .55, debris(.45, 16, 500, 2600))), 1.8), ROOM, .2, .12), .54)
put('mech', wet(mix(*[(j * .065, 1 - .1 * j, fm(.075, pitch(.075, 1500 - 160 * j, 620, .7), 1.41, 3) * dec(.075, 4)) for j in range(3)], (0, .3, swoosh(.2, [(0, 3200), (1, 1200)], .4) * dec(.2, 3))), ROOM, .2, .1), .38)
for i, f in enumerate((1180, 1340)): put(f'clash{i}', wet(mix((0, .8, modal(.45, f, STEEL, 1.1)), (.012, .6, modal(.4, f * 1.37, STEEL, 1.3)), (0, .6, click(.02, 2200)), (0, .35, sub(.08, 220, 90))), ROOM, .25, .16), .46)
# 터지기
for i, f in enumerate((130, 112, 150)): put(f'boom{i}', wet(boom(.55, f, 900 - 120 * i, 5.2), ROOM, .2, .12), .56)
for i, f in enumerate((96, 84)): put(f'big{i}', wet(boom(1.15, f, 620, 4.2, 3, 26), CAVE, .3, .5), .74)
put('mega', wet(mix((0, .6, swoosh(.28, [(0, 300), (1, 4200)], .7) * T(.28) / .28), (.26, 1, boom(1.7, 88, 520, 3.4, 3.4, 40)), (.38, .6, boom(1.1, 70, 420, 3.6, 3, 20)), (.3, .28, modal(1.6, 220, STEEL, .5)), (.45, .22, sparkle(1.2, 16))), CAVE, .34, .8), .88)
put('stomp', wet(sat(mix((0, 1.1, boom(1.0, 78, 480, 4, 3, 30)), (0, .5, band(noise(.05), 500, 9000) * dec(.05, 6, .0004)), (.1, .4, debris(.8, 30, 260, 1900))), 1.6), CAVE, .3, .5), .82)
# 줍기·보상
put('gem', wet(mix((0, 1, modal(.3, C(84), GLASS, 1.1)), (0, .4, osc(np.full(N(.12), C(84))) * dec(.12, 5))), ROOM, .25, .12), .26)
for i, f in enumerate((2350, 2620)): put(f'coin{i}', wet(mix((0, .8, modal(.3, f, COIN)), (.055, 1, modal(.38, f * 1.335, COIN)), (0, .25, click(.008, 4000))), ROOM, .2, .12), .32)
harp = lambda L, g=.045, d=.9: mix(*[(i * g, .75 + .25 * i / len(L), pluck(d, C(m), .7)) for i, m in enumerate(L)])
put('level', wet(mix((0, .85, harp([67, 71, 74, 79, 83, 86], .042)), (.24, .7, modal(1.1, C(91), BELL)), (.24, .4, modal(1.1, C(86), BELL)), (.22, .35, sparkle(.8, 12, 1800))), HALL, .4, .5), .56)
put('card', wet(mix((0, .8, swoosh(.16, [(0, 1500), (.5, 5200), (1, 2400)], .5) * swell(.16, .4, .5)), (.09, .8, modal(.7, C(83), BELL)), (.13, .6, modal(.7, C(88), BELL)), (.09, .4, sub(.12, 200, 90))), HALL, .3, .3), .5)
put('evolve', wet(mix((0, .5, swoosh(.5, [(0, 300), (1, 5200)], .7) * (T(.5) / .5) ** 1.5), (.48, .9, boom(.8, 110, 700, 4.4, 2.4, 0)), (.48, .8, choir(1.3, [C(67), C(74), C(79), C(83)], .06, .7)), (.5, .6, modal(1.4, C(91), BELL)), (.5, .5, sparkle(1.2, 20, 1700))), HALL, .4, .6), .72)
put('combo', wet(mix(*[(i * .055, .8, modal(.5, C(m), BELL, 1.2)) for i, m in enumerate((79, 83, 86, 91))]), HALL, .3, .25), .44)
put('heal', wet(mix((0, .7, harp([72, 76, 79, 84], .07, .7)), (0, .4, choir(.8, [C(72), C(79)], .3, .6)), (.1, .3, sparkle(.6, 8, 1500))), HALL, .4, .35), .42)
put('shield', wet(mix((0, .9, modal(.6, 392, GLASS, .7)), (0, .6, sub(.18, 210, 120)), (0, .4, swoosh(.4, [(0, 900), (.3, 2600), (1, 1300)], .4) * swell(.4, .2, .6))), HALL, .3, .25), .44)
put('stop', wet(mix((0, .8, swoosh(.6, [(0, 5200), (1, 260)], .6) * dec(.6, 2.2)), (0, .7, osc(pitch(.6, 900, 70, .7), 'tri') * dec(.6, 2.4)), (.42, .7, sub(.3, 90, 38))), HALL, .3, .3), .5)
hoof = lambda: mix((0, 1, sub(.08, 150, 60)), (0, .6, modal(.07, 330, WOOD)), (0, .3, band(noise(.05), 400, 2600) * dec(.05, 6)))
put('bull', wet(mix((0, .75, growl(.8, 150, 96, 21, .3, ((360, 1), (800, .7), (1700, .3))) * swell(.8, .18, .6)), *[(.05 + j * .068 + RNG.uniform(0, .02), RNG.uniform(.5, 1), hoof()) for j in range(16)]), ROOM, .25, .2), .62)
put('ult', wet(mix((0, .75, swoosh(.62, [(0, 240), (1, 6000)], .8) * (T(.62) / .62) ** 1.8), (0, .5, osc(pitch(.62, 90, 720, 1.4), 'saw') * (T(.62) / .62) ** 2), (.6, 1, boom(1.3, 92, 620, 3.6, 3.2, 20)), (.6, .8, choir(1.6, [C(62), C(69), C(74), C(78), C(81)], .05, .75)), (.6, .6, modal(1.6, C(86), BELL)), (.62, .4, sparkle(1.4, 24, 1600)), *[(.6 + i * .09, .4, brass(.9, C(m), .02, 3200)) for i, m in enumerate((50, 57, 62))]), CAVE, .32, .7), .86)
# 대장
def braam(d, f): t = T(d); y = sum(osc(np.full(len(t), f * q), 'saw', RNG.random()) for q in (1, 1.004, .5, 1.5, 2.003)); e = np.clip(t / .035, 0, 1) * np.exp(-2.1 * t / d); y = band(y, 20, 420) * e * 1.4 + band(y, 380, 2600) * e ** 2.2; y = sat(y / np.abs(y).max(), 3); m = N(.08); y[-m:] *= np.linspace(1, 0, m); return y
put('warn', wet(mix((0, 1, braam(.95, C(38))), (.62, 1, braam(1.2, C(39))), (0, .5, sub(.5, 80, 34, 3)), (.62, .6, sub(.6, 84, 32, 3)), *[(j * .31, .16, fm(.24, pitch(.24, 700, 930, 1), 1, .8) * swell(.24, .3, .4)) for j in range(5)]), CAVE, .3, .5), .8)
for i, (a, b, r) in enumerate(((118, 66, 25), (84, 46, 19), (165, 88, 36))): put(f'broar{i}', wet(mix((0, 1, growl(1.15, a, b, r, .45) * swell(1.15, .12, .6)), (.02, .5, growl(1.0, a * 1.5, b * 1.42, r * 1.3, .5, ((700, .8), (1600, .6), (2900, .3))) * swell(1.0, .1, .6)), (0, .5, sub(.6, 95, 40, 2.4))), CAVE, .34, .6), .72)
put('sign', wet(mix((0, .7, swoosh(.5, [(0, 200), (1, 3600)], .8) * (T(.5) / .5) ** 2), (0, .5, osc(pitch(.5, 62, 180, 1.5), 'saw') * (T(.5) / .5) ** 2), (.48, 1, braam(.7, C(36))), (.48, .6, sub(.5, 90, 34, 3)), (.48, .35, modal(.7, 311, STEEL))), CAVE, .3, .4), .72)
# 판 끝·뽑기
CH = [((60, 64, 67, 72), 0, .22), ((60, 64, 67, 72), .22, .22), ((65, 69, 72, 77), .44, .42), ((67, 71, 74, 79), .86, .42), ((60, 67, 72, 76, 79, 84), 1.28, 1.5)]
put('win', wet(mix(*[(t, .34, brass(l + .1, C(m), .015, 3400)) for ms, t, l in CH for m in ms], *[(t, .55, sub(.3, 110, 60, 3)) for _, t, _ in CH], (1.28, .5, band(noise(1.4), 3500, 15000) * dec(1.4, 3.4) * .5), (1.3, .5, modal(1.6, C(96), BELL)), (1.3, .45, sparkle(1.3, 18, 1800)), (1.28, .4, choir(1.5, [C(72), C(76), C(79)], .05, .7))), HALL, .35, .6), .74)
put('lose', wet(mix(*[(i * .24, .8, mix((0, 1, fm(.9, C(m), 1, 1.1) * dec(.9, 3.4)), (0, .5, fm(.9, C(m - 12), 1, .7) * dec(.9, 3)))) for i, m in enumerate((67, 63, 60, 55))]), HALL, .4, .5), .5)
RC = [(72, 76), (72, 76, 79), (72, 76, 79, 84), (69, 76, 81, 84, 88), (69, 76, 81, 85, 88, 93), (67, 74, 79, 83, 86, 91, 95), (62, 69, 74, 78, 81, 86, 90, 93, 98)]
for g, ms in enumerate(RC):
    L = [(i * .05, .75, modal(.5 + .12 * g, C(m), BELL if g > 1 else GLASS, 1.4 - .1 * g)) for i, m in enumerate(ms)]
    if g > 2: L += [(.05 * len(ms), .4 + .06 * g, sparkle(.5 + .15 * g, 6 + 3 * g, 1700))]
    if g > 3: L += [(0, .6, boom(.8, 105, 640, 4.4, 2.4, 0)), (.03, .45, choir(.9 + .15 * g, [C(m) for m in ms[:3]], .1, .7))]
    if g > 5: L += [(0, .9, boom(1.4, 84, 520, 3.6, 3, 16)), *[(i * .08, .35, brass(1.2, C(m), .02, 3400)) for i, m in enumerate((50, 57, 62, 66))]]
    put(f'rev{g}', wet(mix(*L), HALL, .3 + .02 * g, .15 + .09 * g), .34 + .075 * g)
put('spin', wet(mix((0, 1, modal(.05, 1250, WOOD)), (0, .5, click(.006, 3000))), ROOM, .12, .03), .26)
put('drop', wet(mix((0, 1, sub(.14, 240, 110, 4)), (0, .5, modal(.12, 620, WOOD)), (.1, .45, sub(.1, 260, 140, 4))), ROOM, .2, .08), .46)
put('fuse', wet(mix((0, .6, swoosh(.7, [(0, 500), (1, 5600)], .5) * (T(.7) / .7) ** 1.6), (0, .4, osc(pitch(.7, 220, 880, 1.2)) * (T(.7) / .7) ** 1.6), *[(.1 * j, .3 + .06 * j, modal(.3, C(72 + 2 * j), GLASS)) for j in range(6)], (.68, .8, sub(.3, 160, 60)), (.68, .7, modal(.9, C(88), BELL))), HALL, .35, .4), .56)
# 단추·성
put('tap', wet(mix((0, 1, osc(pitch(.045, 760, 980, 1)) * dec(.045, 5, .002)), (0, .3, modal(.04, 1500, WOOD))), ROOM, .1, .03), .24)
put('ok', wet(mix((0, .8, modal(.28, C(79), GLASS, 1.3)), (.06, 1, modal(.34, C(84), GLASS, 1.2))), ROOM, .22, .12), .34)
put('no', wet(mix((0, 1, fm(.12, 230, 1, 1.4) * dec(.12, 4)), (.09, 1, fm(.16, 185, 1, 1.4) * dec(.16, 4))), ROOM, .15, .05), .34)
put('open', wet(mix((0, .8, swoosh(.16, [(0, 900), (1, 3000)], .6) * swell(.16, .4, .5)), (.05, .45, modal(.2, C(76), GLASS, 1.6))), ROOM, .18, .06), .28)
put('up', wet(mix((0, .75, modal(.3, 1480, STEEL, 1.8)), (0, .6, sub(.09, 220, 100)), (.05, .8, modal(.45, C(86), BELL, 1.4))), ROOM, .25, .14), .4)
for i in range(2): put(f'arrow{i}', wet(mix((0, .9, swoosh(.16, [(0, 3400 + 500 * i), (1, 1500)], .35) * dec(.16, 3)), (0, .5, pluck(.12, 190 + 30 * i, .6) * dec(.12, 4))), ROOM, .15, .06), .3)
put('horn', wet(mix((0, .8, brass(.9, C(57), .05, 1900)), (0, .6, brass(.9, C(64), .05, 1900)), (.3, .8, brass(.9, C(69), .04, 2200))), CAVE, .35, .5), .52)
put('fall', wet(sat(mix((0, 1, boom(1.2, 74, 420, 3, 2.6, 0)), (.05, .9, debris(1.2, 60, 220, 1800, 2)), (.35, .8, boom(.8, 64, 360, 4, 2.6, 12))), 1.5), CAVE, .28, .4), .74)
put('build', wet(mix(*[(j * .14, 1 - .1 * j, mix((0, 1, modal(.1, 420 + 50 * j, WOOD)), (0, .5, sub(.07, 190, 90)))) for j in range(3)], (.4, .5, modal(.4, C(84), GLASS))), ROOM, .2, .1), .42)

def loud(x):                                     # 귀에 들리는 크기에 가깝게: 저음을 덜고 가장 큰 0.1초를 잰다
    y = sosfilt(butter(1, 180, 'high', fs=SR, output='sos'), x); w = N(.1); p = np.convolve(y ** 2, np.ones(w) / w, 'same') if len(y) > w else np.array([np.mean(y ** 2)]); return np.sqrt(p.max())
def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); mark = np.zeros(N(.3)); m = N(.15); mark[m:m + 40] = .98 * np.sin(np.linspace(0, np.pi, 40)); out = [mark]; at = len(mark); M = {}
    for n, (x, lv) in S.items():
        x = x - np.mean(x); g = lv * .42 / (loud(x) + 1e-9); x = x * g; p = np.abs(x).max()
        if p > .97: x = np.tanh(x / p * 1.35) / np.tanh(1.35) * .97
        f = min(len(x), N(.004)); x[:f // 4] *= np.linspace(0, 1, f // 4); M[n] = [round((at - m) / SR, 4), round(len(x) / SR, 3)]; gap = np.zeros(N(.07)); out += [x, gap]; at += len(x) + len(gap)
    y = np.concatenate(out); assert np.isfinite(y).all(); pcm = (np.clip(y, -1, 1) * 32767).astype('<i2')
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as t: w = wave.open(t, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()
    os.makedirs(root + '/ant2/snd', exist_ok=True); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', t.name, '-c:a', 'libmp3lame', '-q:a', '5', '-ac', '1', '-write_xing', '1', '-id3v2_version', '0', '-bitexact', root + '/ant2/snd/fx.mp3'], check=True); os.unlink(t.name)
    # 이름 끝 숫자는 같은 소리의 여러 벌
    V = {}; [V.setdefault(n.rstrip('0123456789') if not n.startswith('rev') else n, []).append(M[n]) for n in M]
    open(root + '/ant2/src/merge/sfxmap.js', 'w').write('// tools/make_sfx.py 가 만든다. 손으로 고치지 않는다. 이름: [[시작(신호에서 잰 초), 길이]…]\nexport const SFX_MAP = ' + json.dumps(V, separators=(',', ':')) + ';\n'); print(len(M), '가지', len(V), '이름', round(len(y) / SR, 1), '초', os.path.getsize(root + '/ant2/snd/fx.mp3') // 1024, 'KB')
    return y, M
if __name__ == '__main__': main()
