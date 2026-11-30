"""The demo video: the story film (../story, re-rendered from its source so every scene says WisprCare), then the Call
Shield film. Credits for the open-source base come only at the end, in shield.html's credits.

The story's picture runs to the moment its city has fallen to one green pixel (75.25 s), exactly where shield.html's orb
appears. Its soundtrack is the published film's, up to the end of "Every parent deserves someone who listens." (73.30 s);
from there shield.html's lead-in (INTRO) carries the closing line, "WisprCare is that someone.", into the drop. Both are
1920x1080 at 60 fps and mixed to -14 LUFS, so nothing is re-timed or re-levelled.

    node ../story/render.mjs range 0 75.25 story.mp4     (picture only; see README.md)
    python assemble.py <story picture .mp4> <published story film .mp4, for its sound> <out .mp4>
"""

import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).parent
story, film, out = sys.argv[1], sys.argv[2], sys.argv[3]
STORY_END = 75.25  # picture: the one green pixel
SOUND_END = 73.30  # sound: before the published film's own closing line
LIMIT = 180.0

probe = lambda f: float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True).stdout)
shield = str(HERE / "shield.mp4")
marks = json.loads(subprocess.run(["node", str(HERE / "render.mjs"), "marks"], capture_output=True, text=True, check=True, cwd=HERE).stdout.strip().splitlines()[-1])
lead, total = marks["INTRO"], probe(shield)
assert abs((STORY_END - SOUND_END) - lead) < 0.01, f"the lead-in must cover {STORY_END - SOUND_END:.2f} s, not {lead}"
length = STORY_END + total - lead
assert length <= LIMIT, f"too long: {length:.1f} s"

f = [
    f"[0:v]trim=0:{STORY_END},setpts=PTS-STARTPTS,format=yuv420p[v0]",
    f"[1:a]atrim=0:{SOUND_END},asetpts=PTS-STARTPTS,aresample=48000,afade=t=out:st={SOUND_END - 0.03}:d=0.03[a0]",
    f"[2:v]trim={lead},setpts=PTS-STARTPTS[v1]",
    # the story's score in this half has denser drum hits: a peak limiter keeps it under the AAC encoder's overshoot
    "[2:a]asetpts=PTS-STARTPTS,aresample=48000,alimiter=limit=0.62:level=false:attack=1:release=80[a1]",
    "[v0][v1]concat=n=2:v=1:a=0[v]",
    "[a0][a1]concat=n=2:v=0:a=1[a]",
]
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", story, "-i", film, "-i", shield,
                "-filter_complex", ";".join(f), "-map", "[v]", "-map", "[a]", "-r", "60",
                "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-profile:v", "high", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", out], check=True)
print(f"wrote {out}: {probe(out):.1f} s (story {STORY_END} + call shield {total - lead:.1f})")
