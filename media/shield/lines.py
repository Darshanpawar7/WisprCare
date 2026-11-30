"""vox/lines.js for shield.html: each voice line's length, where the speech sits in its file, and each word's reveal time
(spread by characters over the speech), plus the English under the Hindi. The same shape as ../story/vox/lines.js.

    python -I lines.py            reads vox/<name>.wav (made by the open-source voices, see README.md)
    python -I lines.py --guess    no wavs yet: guesses lengths from the text, for laying out the picture
"""

import json
import sys
import wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).parent
# name: (role, text spoken, English shown under it)
LINES = {
    "n_wisprcare": ("narrator", "Whisper Care is that someone.", ""),  # closes the story film (said as the name sounds)
    "n_call": ("narrator", "The most dangerous scams don't come as a message. They call.", ""),
    "c_cbi": ("caller", "मैं सीबीआई से बोल रहा हूँ। आपके नाम के पार्सल में ड्रग्स मिले हैं।", "i'm calling from the cbi. drugs were found in a parcel in your name."),
    "a_kya": ("amma", "क्या? मुझे कुछ नहीं पता।", "what? i don't know anything."),
    "c_arrest": ("caller", "आप डिजिटल अरेस्ट में हैं। किसी को मत बताना, फ़ोन मत काटना।", "you are under digital arrest. don't tell anyone. don't cut the phone."),
    "w_warn": ("assistant", "यह धोखा है। असली पुलिस या बैंक फ़ोन पर कभी धमकी नहीं देते। कृपया फ़ोन काट दीजिए।",
               "this is a scam. real police and banks never threaten you on a call. please cut the call."),
    "w_ask": ("assistant", "क्या मैं आपके बच्चों को फ़ोन करूँ?", "shall i call your children?"),
    "a_yes": ("amma", "हाँ, बच्चों को फ़ोन करो।", "yes, call my children."),
    "w_calling": ("assistant", "आपके बच्चों को अभी फ़ोन किया जा रहा है।", "calling your children now."),
    "s_maa": ("son", "माँ, फ़ोन काट दो। मैं अभी आपको फ़ोन करता हूँ।", "maa, cut that call. i'm calling you right now."),
    "n_lang": ("narrator", "It warns her in her own language. Eleven of them.", ""),
    "n_silent": ("narrator", "If she freezes, it waits ten seconds, then calls her children anyway.", ""),
    "n_bank": ("narrator", "A real bank call? It stays quiet.", ""),
    "n_tested": ("narrator", "Every rule is tested. Eight scripted calls. Eight passed.", ""),
    "n_browser": ("narrator", "No app to install. It opens in a browser, and runs without a single key.", ""),
    "n_end": ("narrator", "Someone who listens. Even on the phone.", ""),
}
SHOWN = {"n_wisprcare": "WisprCare is that someone.", "n_tested": "Every rule is tested. Eight scripted calls and tasks. Eight passed."}  # caption where it reads better


def speech_span(path):
    with wave.open(str(path)) as w:
        rate = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(float) / 32768
        if w.getnchannels() > 1:
            x = x.reshape(-1, w.getnchannels()).mean(axis=1)
    hop = rate // 100
    rms = np.sqrt((x[: len(x) // hop * hop].reshape(-1, hop) ** 2).mean(axis=1))
    on = np.nonzero(rms > rms.max() * 0.08)[0]
    return len(x) / rate, on[0] / 100, (on[-1] + 1) / 100


out = {}
for name, (role, text, en) in LINES.items():
    if "--guess" in sys.argv:
        secs = 0.4 + len(text) * (0.062 if role == "narrator" else 0.075)
        d, a, b = secs + 0.1, 0.05, secs
    else:
        d, a, b = speech_span(HERE / "vox" / f"{name}.wav")
    shown = SHOWN.get(name, text)
    words = shown.split()
    cum = np.cumsum([0] + [len(w) + 1 for w in words])
    out[name] = {"d": round(d, 3), "a": round(a, 3), "b": round(b, 3), "en": en, "role": role,
                 "words": [[w, round(a + (b - a) * cum[i] / cum[-1], 3)] for i, w in enumerate(words)]}
(HERE / "vox" / "lines.js").write_text("window.LINES = " + json.dumps(out, ensure_ascii=False, indent=0) + ";\n", encoding="utf-8")
(HERE / "vox" / "lines.json").write_text(json.dumps([{"name": n, "role": r, "text": t} for n, (r, t, _) in LINES.items()], ensure_ascii=False, indent=1), encoding="utf-8")
print("lines:", ", ".join(f"{n} {v['b'] - v['a']:.2f}s" for n, v in out.items()))
