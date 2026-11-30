"""Whisper round-trip: character error rate of each Hindi take against its text (punctuation and nukta ignored)."""
import glob, json, re, unicodedata, os
from faster_whisper import WhisperModel
m = WhisperModel("medium", device="cpu", compute_type="int8", download_root="/w/hf/whisper")
import sys
kok, cbx = sys.argv[1], sys.argv[2]  # the Kokoro takes (with lines.json) and the Chatterbox takes
lines = {l["name"]: l["text"] for l in json.load(open(f"{kok}/lines.json", encoding="utf-8")) if l["role"] != "narrator"}
def norm(s):
    s = unicodedata.normalize("NFD", s).replace("\u093c", "").replace("\u0901", "\u0902")  # no nukta; chandrabindu = anusvara
    s = s.replace("सीबीआई", "cbi").replace("ओटीपी", "otp").lower()
    return re.sub(r"[^\w]", "", unicodedata.normalize("NFC", s))
def cer(a, b):
    a, b = norm(a), norm(b); d = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, cb in enumerate(b, 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (ca != cb))
    return d[-1] / max(1, len(a))
res = {}
for name, text in lines.items():
    for path in [f"{kok}/{name}.wav"] + sorted(glob.glob(f"{cbx}/{name}.t*.wav")):
        segs, _ = m.transcribe(path, language="hi", beam_size=5)
        got = "".join(s.text for s in segs).strip()
        res.setdefault(name, []).append((round(cer(text, got), 3), path, got))
        print(f"{name:10s} {cer(text, got):.3f} {os.path.basename(os.path.dirname(path))}/{os.path.basename(path)} | {got}", flush=True)
json.dump(res, open(f"{cbx}/check.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
