"""The film's English narrator: Chatterbox Multilingual (MIT), voiced from a synthetic Kokoro-82M take (am_michael), so
no real person's voice is cloned. A male trailer read, like the story film's narrator. Two takes per line; check.py-style
Whisper round-trips pick the clearest.

    python voices/narrator.py ref  <out dir>                    (in Dockerfile.kokoro: writes <out>/ref.wav)
    python voices/narrator.py takes <lines.json> <out dir>      (in Dockerfile.chatterbox: narrator lines only)
"""

import json
import sys

mode, *args = sys.argv[1:]
if mode == "ref":
    import numpy as np
    import soundfile as sf
    from kokoro import KPipeline

    text = ("Every morning, the city wakes up slowly. Somewhere, a phone rings, and someone listens. "
            "This is a story about care, about family, and about the people who look out for each other.")
    pipe = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")
    audio = np.concatenate([np.asarray(a) for _, _, a in pipe(text, voice="am_michael", speed=0.95)])
    sf.write(f"{args[0]}/ref.wav", audio, 24000)
else:
    import soundfile as sf
    import torch
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS

    lines, out = args
    model = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
    for line in json.load(open(lines, encoding="utf-8")):
        if line["role"] != "narrator":
            continue
        for take in range(2):
            torch.manual_seed(11 + take)
            wav = model.generate(line["text"], language_id="en", audio_prompt_path=f"{out}/ref.wav", exaggeration=0.55, cfg_weight=0.45)
            sf.write(f"{out}/{line['name']}.t{take}.wav", wav.squeeze().cpu().numpy(), model.sr)
            print("wrote", line["name"], take, flush=True)
