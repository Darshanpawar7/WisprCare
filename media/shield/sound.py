"""The Call Shield film's soundtrack, all made here: no keys, no downloads. numpy, then a two-pass ffmpeg loudnorm to
-14 LUFS (the same level as ../story's film, so the two sit side by side). The instruments come from ../teaser/music.py
(soft piano, warm pad, felt kick) and ../story/mix.py (ducking, phone line, one level per voice).

    python sound.py spec.json <seconds> out.wav        (render.mjs runs it with shield.html's window.SPEC)

The score follows the picture's sections (SPEC.score): a held breath for the title, a dark pulse while the scam call
builds, a low drone under the warning, warm relief when her son is called, then the theme (D major, 90 BPM) to the
end card. Accents (SPEC.sfx) are synthesised: pops, ticks, whooshes, a heartbeat, slams, a boom, a braam, a phone ring.
Lines named c_* (the caller) and s_* (her son, phoning) get a telephone band. STEMS=1 also writes the stems.
"""

import json
import os
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

RATE = 48000
FFMPEG = os.environ.get("WISPRCARE_FFMPEG", "ffmpeg")
HERE = Path(__file__).parent
spec, seconds, out = json.load(open(sys.argv[1], encoding="utf-8")), float(sys.argv[2]), sys.argv[3]
N = int(round(seconds * RATE))
rng = np.random.default_rng(41)


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(sec):
    return np.arange(int(sec * RATE)) / RATE


def env(n, a=0.005, r=0.05):
    e = np.ones(n)
    ia, ir = max(1, int(a * RATE)), max(1, int(r * RATE))
    e[:ia] *= np.linspace(0, 1, ia)[: len(e[:ia])]
    e[-ir:] *= np.linspace(1, 0, ir)[-len(e[-ir:]) :]
    return e


def fftfilter(x, gain):
    n = x.shape[-1]
    f = np.fft.rfftfreq(n, 1 / RATE)
    return np.fft.irfft(np.fft.rfft(x) * gain(f), n)


def lowpass(x, fc, order=2):
    return fftfilter(x, lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * order)))


def highpass(x, fc, order=2):
    return fftfilter(x, lambda f: 1 / np.sqrt(1 + (fc / np.maximum(f, 1e-3)) ** (2 * order)))


def sweep(x, f0, f1, width=1.2):
    """A band-pass whose centre glides f0 -> f1 (log), by overlap-added Hann frames (from ../teaser/music.py)."""
    hop, size = 512, 2048
    o = np.zeros(len(x) + size)
    win = np.hanning(size)
    freqs = np.fft.rfftfreq(size, 1 / RATE)
    for i in range(0, len(x), hop):
        seg = np.zeros(size)
        chunk = x[i : i + size]
        seg[: len(chunk)] = chunk
        c = f0 * (f1 / f0) ** min(1.0, i / max(1, len(x)))
        g = np.exp(-0.5 * (np.log2(np.maximum(freqs, 1) / c) / width) ** 2)
        o[i : i + size] += np.fft.irfft(np.fft.rfft(seg * win) * g, size) * win
    return o[: len(x)] / 1.5


def stereo(sig, pan=0.0):
    if sig.ndim == 2:
        return sig
    return np.vstack([sig * np.cos((pan + 1) * np.pi / 4), sig * np.sin((pan + 1) * np.pi / 4)]) * np.sqrt(2)


def put(bus, sig, t0, gain=1.0, pan=0.0):
    sig = stereo(sig, pan)
    i0 = int(round(t0 * RATE))
    a, b = max(0, -i0), min(sig.shape[1], bus.shape[1] - i0)
    if b > a:
        bus[:, i0 + a : i0 + b] += gain * sig[:, a:b]


def norm(x, peak=0.9):
    return x / max(1e-9, np.abs(x).max()) * peak


# ---------- instruments (../teaser/music.py) ----------
def piano(m, dur, vel):
    f = midi(m)
    n = int((dur + 1.2) * RATE)
    t = np.arange(n) / RATE
    tau0 = 3.4 * (261.6 / f) ** 0.55
    s = np.zeros(n)
    for k in range(1, 12):
        fk = f * k * np.sqrt(1 + 0.00035 * k * k)
        if fk > 9000:
            break
        amp = vel ** (0.5 + 0.18 * k) / k**1.25
        for cents in (-0.35, 0.35):
            s += amp * np.sin(2 * np.pi * fk * 2 ** (cents / 1200) * t + rng.uniform(0, 2 * np.pi)) * np.exp(-t * (1 + 0.5 * (k - 1)) / tau0)
    s *= 0.62 + 0.38 * np.exp(-t / 0.18)
    s[:96] *= np.linspace(0, 1, 96)
    g = int(dur * RATE)
    s[g:] *= np.exp(-np.arange(n - g) / RATE / 0.22)
    return 0.32 * s


def pad(notes, dur, attack=1.1, release=1.6, bright=2200):
    n = int((dur + release) * RATE)
    t = np.arange(n) / RATE
    st = np.zeros((2, n))
    for ch, dets in enumerate(((-9, 3), (-3, 9))):
        for m in notes:
            for c in dets:
                f = midi(m) * 2 ** (c / 1200)
                ph = rng.uniform(0, 2 * np.pi)
                for h in range(1, 16):
                    if f * h > bright:
                        break
                    st[ch] += np.sin(2 * np.pi * f * h * t + ph * h) / h**1.7
    e = np.minimum(1, t / attack) ** 2
    g = int(dur * RATE)
    e[g:] *= np.linspace(1, 0, n - g) ** 2
    return st * e * (1 + 0.08 * np.sin(2 * np.pi * 0.17 * t)) / (len(notes) * 4)


def kick(depth=1.0):
    t = tt(0.6)
    ph = 2 * np.pi * np.cumsum(48 + 42 * depth * np.exp(-t / 0.035)) / RATE
    return np.sin(ph) * np.exp(-t / 0.2) * np.minimum(1, t / 0.002)


def shaker():
    t = tt(0.12)
    return fftfilter(rng.uniform(-1, 1, len(t)), lambda f: (f > 5500) * 1.0) * np.exp(-t / 0.028) * np.minimum(1, t / 0.004)


def saw(f, t, partials=40):
    s = np.zeros_like(t)
    for h in range(1, partials):
        if f * h > 8000:
            break
        s += np.sin(2 * np.pi * f * h * t) / h
    return s


def bell(f, sec, decay=1.2):
    t = tt(sec)
    s = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / (decay / r**0.7)) for r, a in ((1, 1), (2.0, 0.35), (2.76, 0.25), (5.4, 0.1)))
    return s * np.minimum(1, t / 0.002)


def marimba(f, sec=0.5):
    t = tt(sec)
    return (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t / 0.03)) * np.exp(-t / 0.18) * np.minimum(1, t / 0.001)


# ---------- the accents ----------
def whoosh(sec=0.9, f0=300, f1=3200):
    t = tt(sec)
    s = sweep(rng.uniform(-1, 1, len(t)), f0, f1, 1.0) * np.sin(np.pi * t / t[-1]) ** 1.5
    pan = np.linspace(-0.5, 0.5, len(t))
    return np.vstack([s * np.cos((pan + 1) * np.pi / 4), s * np.sin((pan + 1) * np.pi / 4)]) * np.sqrt(2)


def rising(sec=1.2, f0=200, f1=4000):
    t = tt(sec)
    s = sweep(rng.uniform(-1, 1, len(t)), f0, f1, 0.9) * (t / t[-1]) ** 2.5
    s[-int(0.01 * RATE) :] *= np.linspace(1, 0, int(0.01 * RATE))
    return s


def heartbeat():
    out_ = np.zeros(int(1.0 * RATE))
    for k, (d, g) in enumerate(((0, 1.0), (0.17, 0.7))):
        t = tt(0.45)
        th = np.sin(2 * np.pi * np.cumsum(38 + 55 * np.exp(-t / 0.02)) / RATE) * np.exp(-t / 0.09) * np.minimum(1, t / 0.003)
        i = int(d * RATE)
        out_[i : i + len(th)] += g * th
    return lowpass(out_, 180)


def slam():
    t = tt(0.5)
    body = np.sin(2 * np.pi * np.cumsum(55 + 90 * np.exp(-t / 0.015)) / RATE) * np.exp(-t / 0.11)
    crack = lowpass(rng.uniform(-1, 1, len(t)), 2500) * np.exp(-t / 0.02)
    return (body + 0.6 * crack) * np.minimum(1, t / 0.0015)


def boom():
    t = tt(2.4)
    sub = np.sin(2 * np.pi * np.cumsum(30 + 45 * np.exp(-t / 0.18)) / RATE) * np.exp(-t / 0.9)
    thud = lowpass(rng.uniform(-1, 1, len(t)), 160, 4) * np.exp(-t / 0.25)
    return (sub + 0.6 * norm(thud, 0.8)) * np.minimum(1, t / 0.004)


def braam():
    t = tt(2.8)
    s = sum(saw(midi(m) * 2 ** (c / 1200), t) for m in (26, 38, 45) for c in (-12, 0, 11))
    e = np.minimum(1, t / 0.035) * np.exp(-t / 1.1)
    cut = 250 + 1400 * np.exp(-t / 0.35)
    s = lowpass(s * e, 900)
    s = s * (0.4 + 0.6 * cut / cut.max())
    return norm(s + 0.8 * norm(np.sin(2 * np.pi * midi(26) * t) * e), 0.95)


def burst():
    o = np.zeros(int(0.9 * RATE))
    for _ in range(22):
        i = int(rng.uniform(0, 0.45) * RATE)
        b = np.sin(2 * np.pi * rng.uniform(2200, 6000) * tt(0.18)) * np.exp(-tt(0.18) / 0.04)
        o[i : i + len(b)] += b * rng.uniform(0.3, 1)
    return o


def ring():  # a soft marimba ringtone, two short phrases
    o = np.zeros(int(1.9 * RATE))
    for k, (d, m) in enumerate(((0, 88), (0.14, 83), (0.28, 88), (0.42, 91), (0.7, 88), (0.84, 83), (0.98, 88), (1.12, 91))):
        n = marimba(midi(m), 0.5)
        i = int(d * RATE)
        o[i : i + len(n)] += n
    return o


def buzz():
    o = np.zeros(int(1.0 * RATE))
    for d in (0, 0.5):
        t = tt(0.32)
        b = np.sign(np.sin(2 * np.pi * 150 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 30 * t)) * env(len(t), 0.01, 0.04)
        o[int(d * RATE) : int(d * RATE) + len(b)] += lowpass(b, 900)
    return o


def blip(f0, f1, sec=0.07, square=True):
    t = tt(sec)
    ph = 2 * np.pi * np.cumsum(np.linspace(f0, f1, len(t))) / RATE
    w = np.sign(np.sin(ph)) * 0.5 + 0.5 * np.sin(ph) if square else np.sin(ph)
    return lowpass(w * env(len(t), 0.002, sec * 0.6), 5000)


def tones(notes, step, sec, decay=0.35):
    o = np.zeros(int((step * len(notes) + sec) * RATE))
    for k, m in enumerate(notes):
        b = bell(midi(m), sec, decay)
        o[int(k * step * RATE) : int(k * step * RATE) + len(b)] += b
    return o


def ringback():  # an outgoing call: two short rings
    o = np.zeros(int(1.2 * RATE))
    for d in (0, 0.55):
        t = tt(0.4)
        r = (np.sin(2 * np.pi * 400 * t) + np.sin(2 * np.pi * 450 * t)) * env(len(t), 0.01, 0.05)
        o[int(d * RATE) : int(d * RATE) + len(r)] += r
    return o


def counter():
    o = np.zeros(int(1.4 * RATE))
    d = 0.0
    while d < 1.2:
        b = blip(2400, 2200, 0.025)
        o[int(d * RATE) : int(d * RATE) + len(b)] += b
        d += 0.05 + 0.1 * (d / 1.2) ** 2
    return o


def typing():
    o = np.zeros(int(0.9 * RATE))
    for d in (0, 0.11, 0.21, 0.36, 0.45, 0.57):
        c = highpass(rng.uniform(-1, 1, int(0.03 * RATE)), 1800) * np.exp(-tt(0.03) / 0.006)
        o[int(d * RATE) : int(d * RATE) + len(c)] += c
    return o


SFX = {
    "pop": lambda: blip(700, 1300, 0.07),
    "tick": lambda: blip(2600, 2500, 0.025),
    "whoosh": lambda: whoosh(0.9),
    "zoom": lambda: whoosh(1.1, 160, 2400),
    "suck": lambda: whoosh(1.0, 200, 3000)[:, ::-1],
    "swell": lambda: rising(2.0, 150, 2500),
    "revswell": lambda: rising(0.7, 300, 5000),
    "heartbeat": heartbeat,
    "slam": slam,
    "boom": boom,
    "braam": braam,
    "burst": burst,
    "ring": ring,
    "buzz": buzz,
    "pickup": lambda: np.concatenate([highpass(rng.uniform(-1, 1, 400), 1500) * np.exp(-np.arange(400) / 60), np.zeros(2400), 0.5 * blip(1200, 1200, 0.09, False)]),
    "alert": lambda: tones([81, 76], 0.18, 0.5, 0.18),
    "success": lambda: tones([86, 90, 93], 0.09, 1.2, 0.5),
    "ping": lambda: bell(midi(93), 1.4, 0.6),
    "dial": ringback,
    "count": counter,
    "type": typing,
}


def bed(name, sec):
    t = tt(sec)
    n = len(t)
    if name == "night":  # crickets in threes, a ceiling fan, far traffic
        o = 0.5 * lowpass(rng.uniform(-1, 1, n), 260, 2) + 0.15 * np.sin(2 * np.pi * 50 * t) * (1 + 0.3 * np.sin(2 * np.pi * 2.1 * t))
        d = 0.0
        while d < sec - 0.3:
            for k in range(3):
                c = np.sin(2 * np.pi * 4700 * tt(0.035)) * np.sin(np.pi * np.arange(int(0.035 * RATE)) / int(0.035 * RATE))
                i = int((d + k * 0.06) * RATE)
                o[i : i + len(c)] += 0.35 * c * rng.uniform(0.5, 1)
            d += rng.uniform(0.45, 0.9)
        return o
    # office: air conditioning, a far keyboard
    o = 0.6 * lowpass(rng.uniform(-1, 1, n), 700, 2)
    d = 0.3
    while d < sec - 0.2:
        c = highpass(rng.uniform(-1, 1, int(0.02 * RATE)), 2000) * np.exp(-tt(0.02) / 0.005)
        i = int(d * RATE)
        o[i : i + len(c)] += 0.25 * c
        d += rng.uniform(0.08, 0.6)
    return o


def rms(x):
    return np.sqrt((x**2).mean()) + 1e-9


# ---------- the score ----------
music, wet = np.zeros((2, N)), np.zeros((2, N))


def place(sig, t0, gain=1.0, pan=0.0, rev=0.0):
    put(music, sig, t0, gain, pan)
    if rev:
        put(wet, sig, t0, gain * rev, pan)


S = {k: v for k, v in spec["score"].items()}
BEAT = 60 / (120 if os.environ.get("SCORE_BED") else 90)  # with the story's score, its tempo (120 BPM) throughout

# the lead-in, under the story film's last seconds: a low held breath into the drop
a, b = S["intro"]
place(pad([38, 45, 50], b - a, attack=0.15, release=0.2, bright=900), a, 0.05, rev=0.5)

# the drop: the theme's chord lands with the slam
a, b = S["drop"]
hit = a + 0.85
place(pad([50, 54, 57, 62], b - hit, attack=0.05, release=1.0, bright=3200), hit, 0.12, rev=0.5)
for m in (38, 50, 54, 57, 62):
    place(piano(m, 2.0, 0.6), hit, 0.8, rev=0.45)

# tension: a dark pulse in D minor, getting closer
a, b = S["tension"]
t = a
k = 0
while t < b - 0.05:
    p = (t - a) / max(1e-6, b - a)
    note = 26 if (k // 8) % 2 == 0 else 25 if (k // 8) % 4 == 3 else 26
    nt = tt(BEAT / 2 * 0.9)
    bass = lowpass(saw(midi(note + 12), nt, 12), 220 + 500 * p) * env(len(nt), 0.004, 0.05)
    place(bass, t, 0.10 + 0.08 * p)
    if k % 4 == 0:
        place(kick(0.6), t, 0.22 + 0.2 * p)
    if k % 2 == 1:
        place(shaker(), t, 0.012 + 0.02 * p, 0.3)
    t += BEAT / 2
    k += 1
place(pad([38, 41, 45], b - a, attack=2.0, release=0.2, bright=1200), a, 0.06, rev=0.4)
# a rising tone into the warning
rt = tt(min(4.0, b - a))
place(np.sin(2 * np.pi * np.cumsum(midi(62) * 2 ** (np.linspace(0, 1, len(rt)) ** 2)) / RATE) * (np.linspace(0, 1, len(rt)) ** 3), b - len(rt) / RATE, 0.025)

# alarm: a low, uneasy drone under the warning and the question; quiet so every word is heard
a, b = S["alarm"]
place(pad([26, 38, 39], b - a, attack=0.3, release=1.2, bright=600), a + 0.3, 0.09, rev=0.3)
t = a + 1.0
while t < b - 0.3:
    place(kick(0.4), t, 0.10)
    t += BEAT * 2

# relief: warm D major, a rising piano figure
a, b = S["relief"]
place(pad([50, 54, 57, 62], b - a + 0.5, attack=0.8, release=1.5), a, 0.08, rev=0.5)
for j, m in enumerate((62, 66, 69, 74, 78)):
    place(piano(m, 1.6, 0.42), a + 0.1 + j * BEAT / 2, 0.75, 0.1, rev=0.45)

# the theme: D A Bm G, piano melody over broken chords, a felt pulse
CH = ["D", "A", "Bm", "G"]
VOICE = {"Bm": [59, 62, 66], "G": [55, 59, 62], "A": [57, 61, 64], "D": [62, 66, 69]}
ROOT = {"Bm": 47, "G": 43, "A": 45, "D": 50}
THIRD = {"Bm": 62, "G": 59, "A": 61, "D": 66}
MEL = [[(0, 78, 1.5), (1.5, 76, 0.5), (2, 74, 1), (3, 81, 1)], [(0, 76, 1.5), (1.5, 74, 0.5), (2, 73, 1), (3, 69, 1)],
       [(0, 74, 1.5), (1.5, 73, 0.5), (2, 71, 1), (3, 78, 1)], [(0, 79, 1.5), (1.5, 78, 0.5), (2, 76, 2)]]
a, b = S["theme"]
bar = 0
t0 = a
while t0 < b - 0.1:
    ch = CH[bar % 4]
    r = ROOT[ch]
    span = min(4 * BEAT, b - t0)
    for bt, m, d in MEL[bar % 4]:
        if bt * BEAT < span:
            place(piano(m, d * BEAT, 0.5 + 0.04 * min(bar, 4)), t0 + bt * BEAT, 0.9, 0.08, rev=0.38)
    for j, m in enumerate([r - 12, r - 5, r, THIRD[ch], r + 7, THIRD[ch], r, r - 5]):
        if j * BEAT / 2 < span:
            place(piano(m, 4 * BEAT - j * BEAT / 2, 0.3), t0 + j * BEAT / 2, 0.8, -0.2 + 0.05 * (j % 3), rev=0.4)
    place(pad(VOICE[ch] + [r], span, attack=0.6, release=1.2), t0, 0.07, rev=0.5)
    for bt in (0, 2):
        if bt * BEAT < span:
            place(kick(), t0 + bt * BEAT, 0.28)
    if bar >= 2:
        for j in range(8):
            if j * BEAT / 2 < span:
                place(shaker(), t0 + j * BEAT / 2, 0.016 if j % 2 else 0.009, 0.35)
    nt = tt(span + 0.3)
    place(np.sin(2 * np.pi * midi(r - 12) * nt) * np.minimum(1, nt / 0.2) * np.minimum(1, (nt[-1] - nt) / 0.3), t0, 0.05)
    t0 += 4 * BEAT
    bar += 1

# the end card: the chord hits with the orb, then holds under the credits
a, b = S["end"]
hit = a + 0.7
place(pad([50, 54, 57, 62, 66], b - hit - 1.0, attack=0.05, release=1.5, bright=3000), hit, 0.1, rev=0.6)
for m in (38, 50, 57, 62, 66, 69):
    place(piano(m, 3.0, 0.6), hit, 0.8, rev=0.5)
for k, (d, m) in enumerate(((3.0, 74), (4.0, 78), (5.0, 81), (6.0, 86), (8.0, 81), (9.0, 78), (10.0, 74))):
    if hit + d < b - 0.5:
        place(piano(m, 1.5, 0.4), hit + d, 0.75, 0.1, rev=0.5)

# The story film's own score, re-cut to this film (SCORE_BED: a 48 kHz stereo WAV as long as this film, built by
# score_bed.py from the published story film). The sections it covers (SCORE_BED_SECTIONS) replace the synthesised
# ones above, at the same loudness, so the two halves of the video share one score.
BED = os.environ.get("SCORE_BED")
if BED:
    spans = os.environ.get("SCORE_BED_SPANS")  # "a-b,a-b" (printed by score_bed.py), else whole sections
    covered = ([tuple(map(float, s.split("-"))) for s in spans.split(",")] if spans
               else [S[k] for k in os.environ.get("SCORE_BED_SECTIONS", "drop,relief,theme,end").split(",")])
    with wave.open(BED) as w:
        assert w.getframerate() == RATE and w.getnchannels() == 2, BED
        story = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float64).reshape(-1, 2).T / 32768
    story = np.pad(story, ((0, 0), (0, max(0, N - story.shape[1]))))[:, :N]
    mask = np.zeros(N, bool)
    for a, b in covered:
        mask[int(a * RATE) : int(b * RATE)] = True
    synth = music + 0.5 * wet  # roughly what the hall adds below
    gain = rms(synth[:, mask]) / rms(story[:, mask])
    xf = int(0.08 * RATE)  # short crossfades at the section edges
    edge = np.convolve(mask.astype(float), np.ones(xf) / xf, "same")
    music, wet = music * (1 - edge), wet * (1 - edge)
    story_score = story * gain * 10 ** (1.5 / 20)  # a touch more presence: it is a fuller score than the synthesised one

# the hall (../teaser/music.py)
n_ir = int(2.6 * RATE)
ti = np.arange(n_ir) / RATE
ir = rng.standard_normal((2, n_ir)) * np.exp(-6.9 * ti / 2.3)
early = np.exp(-ti / 0.18)
ir = early * ir * 0.5 + (1 - early) * lowpass(ir, 2200, 1)
ir = np.hstack([np.zeros((2, int(0.025 * RATE))), ir])
ir /= np.sqrt((ir**2).sum(axis=1, keepdims=True))
size = 1 << int(np.ceil(np.log2(N + ir.shape[1])))
music = music + 0.5 * np.fft.irfft(np.fft.rfft(wet, size) * np.fft.rfft(ir, size), size)[:, :N]
if BED:
    music = music + story_score

# ---------- accents and beds ----------
sfx = np.zeros((2, N))
cache = {}
for t, name, gain in spec["sfx"]:
    if name not in cache:
        cache[name] = norm(stereo(np.asarray(SFX[name]())), 0.9)
    put(sfx, cache[name], t, gain * 0.5)
for t0, t1, name, gain in spec.get("beds", []):
    x = bed(name, t1 - t0)
    x = x / rms(x) * 10 ** (-38 / 20)
    x *= env(len(x), 0.6, 0.6)
    put(sfx, x, t0, gain)

# ---------- voices: a phone line for the caller and her son; one level per role ----------
vox = np.zeros((2, N))


def load(path):
    with wave.open(str(path)) as w:
        assert w.getframerate() == RATE, path
        x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float64) / 32768
        return x.reshape(-1, w.getnchannels()).mean(axis=1)


def phone(x):
    y = fftfilter(x, lambda f: ((f > 300) & (f < 3400)) * 1.0)
    return np.tanh(y * 3) / 3 * 1.6


def active_rms(x):
    fr = x[: len(x) // 480 * 480].reshape(-1, 480)
    r = np.sqrt((fr**2).mean(axis=1))
    act = r[r > r.max() * 0.05]
    return np.sqrt((act**2).mean()) + 1e-9


lines = {}
for _, name in spec["vox"]:
    x = highpass(load(HERE / "vox" / f"{name}.wav"), 70)
    lines[name] = phone(x) if name[0] in "cs" else x
roles = {}
for n in lines:
    roles.setdefault(n[0], []).append(n)
TARGET = {"n": -19.0, "a": -20.0, "w": -19.5, "c": -21.0, "s": -21.0}
PAN = {"a": -0.12, "w": 0.1, "c": 0.0, "s": 0.0, "n": 0.0}
for role, names in roles.items():
    g = 10 ** (TARGET[role] / 20) / active_rms(np.concatenate([lines[n] for n in names]))
    for n in names:
        lines[n] *= g
for t, name in spec["vox"]:
    put(vox, lines[name], t, 1.0, PAN[name[0]])

# ---------- duck the music under voices (fast down, slow up) ----------
e = np.abs(vox).max(axis=0)
hop = 240
blk = e[: N // hop * hop].reshape(-1, hop).max(axis=1)
sm = np.zeros_like(blk)
for i in range(1, len(blk)):
    sm[i] = sm[i - 1] + (0.5 if blk[i] > sm[i - 1] else 0.03) * (blk[i] - sm[i - 1])
duck = 1 - (1 - 10 ** (-10 / 20)) * np.clip(sm / 0.04, 0, 1)
duck = np.interp(np.arange(N), np.arange(len(duck)) * hop, duck)
if BED:
    # the story film's balance, measured from its stems: in its theme the score sits about 1 dB under the voices
    music *= duck
    a, b = S["theme"]
    i, j = int(a * RATE), int(b * RATE)
    ratio = 10 ** (float(os.environ.get("SCORE_BED_RATIO_DB", "-1.2")) / 20)
    music *= ratio * active_rms(vox[:, i:j].mean(axis=0)) / rms(music[:, i:j])
else:
    music *= duck * 10 ** (-6 / 20) / max(1e-9, np.abs(music).max()) * 0.9

mix = music + sfx + vox
if os.environ.get("STEMS"):
    for nm, x in (("stem-music", music + sfx), ("stem-vox", vox)):
        with wave.open(str(HERE / f"{nm}.wav"), "wb") as w:
            w.setnchannels(2), w.setsampwidth(2), w.setframerate(RATE)
            w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").T.copy().tobytes())
k = np.arange(N)
mix *= np.minimum(1, (N - k) / (1.5 * RATE))
mix = np.tanh(mix / 0.7) * 0.7

with tempfile.TemporaryDirectory() as d:
    raw = str(Path(d) / "raw.wav")
    with wave.open(raw, "wb") as w:
        w.setnchannels(2), w.setsampwidth(2), w.setframerate(RATE)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype("<i2").T.copy().tobytes())
    meas = subprocess.run([FFMPEG, "-hide_banner", "-i", raw, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                          capture_output=True, text=True).stderr
    m = json.loads(meas[meas.rindex("{") : meas.rindex("}") + 1])
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}")
    subprocess.run([FFMPEG, "-v", "error", "-y", "-i", raw, "-af", af, "-ar", str(RATE), out], check=True)
print("wrote", out)
