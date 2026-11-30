"""Rebuild story.html's real-recording frames (frames/bhajan, frames/ride2) from the published film: for each source frame
index the renderer will ask for, cut the phone screen out of the film at a moment it shows that index, still (not
mid-zoom). The bottom strip, where the film's caption bar was drawn over the screen, is darkened (the re-render draws
its own caption and scrim there).

    python story_frames.py <published story film .mp4> ../story     (frames/ is gitignored)
"""

import subprocess
import sys
import tempfile
from pathlib import Path

film, story = sys.argv[1], Path(sys.argv[2])
X, Y, W, H = 742, 52, 436, 974  # the handset's screen on the 1920x1080 stage
MASK_FROM = 878  # screen rows below this sit under the caption bar
FPS = 60
FOOT = {
    "bhajan": {"range": (57, 165), "segs": [(32.75, 33.35, 2.0, 2.9), (33.35, 35.2, 3.0, 5.0)], "still": (33.1, 34.8)},
    "ride2": {"range": (270, 584), "segs": [(45.6, 46.35, 9.6, 11.0), (46.35, 49.55, 11.6, 15.0), (49.55, 51.05, 15.4, 17.0)], "still": (45.95, 50.6)},
}


def index_at(spec, t):
    segs = spec["segs"]
    s = segs[0][2]
    for a, b, s0, s1 in segs:
        if t >= a:
            s = s0 + (t - a) / (b - a) * (s1 - s0) if t <= b else s1
    lo, hi = spec["range"]
    return min(hi, max(lo, round(s * 30)))


for name, spec in FOOT.items():
    segs = spec["segs"]
    t0, t1 = segs[0][0] - 0.35, segs[-1][1] + 0.05
    needed = sorted({index_at(spec, k / FPS) for k in range(int(t0 * FPS), int(t1 * FPS) + 1)})
    s0, s1 = spec["still"]
    still = [k / FPS for k in range(int(s0 * FPS), int(s1 * FPS) + 1)]
    shows = {}
    for t in still:
        shows.setdefault(index_at(spec, t), t)
    out = story / "frames" / name
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as d:
        # every still frame of the window, cropped to the screen, in one pass
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{s0:.4f}", "-i", film, "-t", f"{s1 - s0 + 0.02:.4f}",
                        "-vf", f"crop={W}:{H}:{X}:{Y},drawbox=x=0:y={MASK_FROM}:w={W}:h={H - MASK_FROM}:color=black@0.88:t=fill",
                        "-r", str(FPS), "-q:v", "2", f"{d}/s%05d.jpg"], check=True)
        grabbed = sorted(Path(d).glob("s*.jpg"))
        for idx in needed:
            t = shows.get(idx) or min(shows.values(), key=lambda tt: abs(index_at(spec, tt) - idx))
            k = min(len(grabbed) - 1, max(0, round((t - s0) * FPS)))
            (out / f"f{idx:05d}.jpg").write_bytes(grabbed[k].read_bytes())
    print(name, len(needed), "frames", needed[0], "..", needed[-1])
