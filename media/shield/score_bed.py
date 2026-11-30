"""The story film's score, re-cut for the Call Shield film, so both halves of the video share one score.

    python score_bed.py <story music .wav> <seconds> <out .wav>

<story music .wav> is the published story film's soundtrack with the voices removed (Demucs, two stems: "no_vocals").
That still carries the story's own sound effects, so each cue takes a stretch where the story has few of them, and the
music is dipped briefly wherever one still sounds (their times come from ../story/story.html's sound plan). The story's
score is 120 BPM with its big hit at 25.45 s and again at 75.35 s, so hits land on this film's hits. Prints the spans it
covers, for sound.py's SCORE_BED_SPANS.
"""

import json
import re
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

RATE = 48000
HERE = Path(__file__).parent
# (this film's time, story from, story to, fade in, fade out, gain dB, keep the story's effects before this story time)
CUES = [
    (2.75, 75.30, 78.00, 0.02, 0.35, 0.0, 75.40),  # the drop: the theme's hit (this film's boom lands with it)
    (39.24, 64.00, 70.70, 0.80, 0.60, 0.0, 0.0),  # her son is called: the night cue's warm piano and strings
    (46.49, 26.00, 54.41, 0.50, 0.50, 0.0, 0.0),  # the features: the story's main theme, just after its drop
    (75.60, 75.35, 80.60, 0.02, 1.00, 0.0, 75.40),  # the end card: the theme's hit again, with this film's boom
    (81.07, 64.00, 70.70, 0.60, 1.50, -2.0, 0.0),  # the credits: the night cue again, to the end
]
# how long each of the story's effects sounds (seconds), for the dips; a plan entry's own length wins
LENGTH = {"pop": 0.15, "tick": 0.1, "slam": 0.3, "zoom": 0.5, "whoosh": 0.5, "ping": 0.5, "bell": 0.8, "stopwatch": 0.6,
          "alert": 0.5, "success": 0.8, "shimmer": 0.8, "buzz": 0.4, "type": 0.6, "ring": 1.2, "riser": 1.0, "suck": 0.6,
          "boom": 1.2, "subdrop": 1.2, "bigdrop": 1.2, "braam": 2.0, "burst": 0.5, "heartbeat": 0.8, "revswell": 0.8,
          "swell": 1.0, "glitch": 0.4, "rewind": 1.0}
DIP_DB = -9.0

src, seconds, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]

# the story's effects: [t, name, gain(, seconds)] entries of its sound plan's "sfx" list
html = (HERE.parent / "story" / "story.html").read_text(encoding="utf-8")
plan = html[html.index("sfx: [") : html.index("]],", html.index("sfx: [")) + 2]
effects = [(float(t), name, float(extra) if extra else LENGTH.get(name, 0.5))
           for t, name, extra in re.findall(r'\[([0-9.]+), "([a-z]+)", [0-9.]+(?:, ([0-9.]+))?\]', plan)]

with tempfile.TemporaryDirectory() as d:
    tmp = str(Path(d) / "src.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ar", str(RATE), "-ac", "2", "-c:a", "pcm_s16le", tmp], check=True)
    with wave.open(tmp) as w:
        story = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float64).reshape(-1, 2).T / 32768

# dip the story's music under each of its own effects (10 ms down, 60 ms up)
dip = np.ones(story.shape[1])
for t, name, length in effects:
    i, j = int((t - 0.01) * RATE), int((t + length) * RATE)
    dip[max(0, i) : j] = np.minimum(dip[max(0, i) : j], 10 ** (DIP_DB / 20))
k = int(0.06 * RATE)
smooth = np.convolve(dip, np.ones(k) / k, "same")
dip = np.minimum(1.0, np.maximum(dip, smooth))

N = int(round(seconds * RATE))
bed = np.zeros((2, N))
spans = []
for t0, a, b, fin, fout, gain, keep in CUES:
    i0, i1 = int(a * RATE), int(b * RATE)
    g = dip[i0:i1].copy()
    g[: max(0, int((keep - a) * RATE))] = 1.0  # this cue's opening hit stays whole
    seg = story[:, i0:i1] * g
    n = seg.shape[1]
    ramp = np.ones(n)
    ramp[: int(fin * RATE)] = np.linspace(0, 1, int(fin * RATE))
    ramp[n - int(fout * RATE) :] = np.linspace(1, 0, int(fout * RATE))
    i = int(t0 * RATE)
    m = min(n, N - i)
    bed[:, i : i + m] += (seg * ramp * 10 ** (gain / 20))[:, :m]
    spans.append(f"{t0:.2f}-{t0 + m / RATE:.2f}")

with wave.open(out, "wb") as w:
    w.setnchannels(2), w.setsampwidth(2), w.setframerate(RATE)
    w.writeframes((np.clip(bed, -1, 1) * 32767).astype("<i2").T.copy().tobytes())
print(json.dumps({"effects": len(effects), "spans": ",".join(spans)}))
