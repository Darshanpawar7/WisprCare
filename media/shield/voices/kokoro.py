"""Kokoro-82M (Apache 2.0) for the film: the English narrator, and a first Hindi take per role that chatterbox.py uses as
each character's voice reference (synthetic voices, so no real person is cloned). Runs in Dockerfile.kokoro.

    python voices/kokoro.py vox/lines.json vox        -> vox/<name>.wav, 48 kHz mono, trimmed
"""

import json
import os
import subprocess
import sys

import numpy as np
import soundfile as sf
from kokoro import KPipeline

VOICES = {  # role: (language, voice, speed)
    "narrator": ("a", "af_heart", 1.0),
    "caller": ("h", "hm_omega", 1.05),
    "amma": ("h", "hf_beta", 0.9),
    "assistant": ("h", "hf_alpha", 0.95),
    "son": ("h", "hm_psi", 1.0),
}
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
pipes = {}
for line in json.load(open(src, encoding="utf-8")):
    lang, voice, speed = VOICES[line["role"]]
    pipe = pipes.setdefault(lang, KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M"))
    audio = np.concatenate([np.asarray(a) for _, _, a in pipe(line["text"], voice=voice, speed=speed)])
    raw = os.path.join(out, line["name"] + ".raw.wav")
    sf.write(raw, audio, 24000)
    # 48 kHz mono, silence trimmed at both ends (as the film's mixer expects)
    trim = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", trim, "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", os.path.join(out, line["name"] + ".wav")], check=True)
    os.remove(raw)
    print("wrote", line["name"], flush=True)
