"""Chatterbox Multilingual (MIT) for the film's Hindi lines. Each role's voice comes from its Kokoro take (synthetic, so no
real person is cloned). Runs in Dockerfile.chatterbox; writes two takes per line, and check.py picks the clearest by a
Whisper round-trip. The chosen takes are converted to 48 kHz mono into vox/ (see ../README.md).

    python voices/chatterbox.py <dir with lines.json and the Kokoro takes> <out dir> [takes]
"""
import json, sys, torch, numpy as np, soundfile as sf
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
src, out = sys.argv[1], sys.argv[2]
import os; os.makedirs(out, exist_ok=True)
REF = {"caller": "c_arrest", "amma": "a_kya", "assistant": "w_warn", "son": "s_maa"}
EXAG = {"caller": 0.65, "amma": 0.45, "assistant": 0.4, "son": 0.45}
torch.manual_seed(7)
m = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
for ln in json.load(open(f"{src}/lines.json", encoding="utf-8")):
    if ln["role"] == "narrator": continue
    for take in range(int(sys.argv[3]) if len(sys.argv) > 3 else 2):
        torch.manual_seed(7 + take)
        wav = m.generate(ln["text"], language_id="hi", audio_prompt_path=f"{src}/{REF[ln['role']]}.wav", exaggeration=EXAG[ln["role"]], cfg_weight=0.5)
        sf.write(f"{out}/{ln['name']}.t{take}.wav", wav.squeeze().cpu().numpy(), m.sr)
        print("wrote", ln["name"], take, flush=True)
