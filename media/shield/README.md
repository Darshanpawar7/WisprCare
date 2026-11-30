# The Call Shield film

The second half of the WisprCare demo video, made in the same way as the story film in [`../story/`](../story/): pixel scenes on one deterministic timeline, rendered frame by frame in headless Chrome, with real recordings of the web app inside a pixel handset and one caption bar for every voice. The video opens with the story film, re-rendered from its source so every scene says WisprCare; `assemble.py` joins the two at the story's last frame, one green pixel, which becomes this film's orb.

| File | What it is |
|---|---|
| `shield.html` | All scenes on one timeline: `window.render(t)`. Scene times hang off the voice lines (`vox/lines.js`), so re-recording a line moves everything after it. Opening the file plainly plays it in a loop; `?capture` waits for `render.mjs`. |
| `capture.mjs` | Records the real web app (`docker compose up` first): phone-sized frames and their capture times, into `frames/` (gitignored). |
| `lines.py` | Measures each voice file and writes `vox/lines.js`: where the speech sits and when each caption word appears. |
| `sound.py` | The soundtrack, made in code with no keys: the score (instruments from `../teaser/music.py`), the effects, the room ambience, the phone-line voices, ducking, and a -14 LUFS master. With `SCORE_BED` set, the story film's own score replaces the synthesised score in the spans `score_bed.py` covers, at the same loudness, and the rest moves to the story's 120 BPM. |
| `score_bed.py` | The story film's score re-cut for this film, so both halves share one score: stretches of the published story's soundtrack with its voices removed (Demucs `htdemucs`, two stems), chosen where the story has few sound effects and placed so its hits land on this film's hits. |
| `render.mjs` | The renderer from `../story`, pointed at this film: `shield.mp4`, 1920x1080, 60 fps. `node render.mjs at "12,30"` writes single frames; `marks` prints the scene times. |
| `assemble.py` | The story film's picture (re-rendered) and its published soundtrack up to its closing line, then this film from the drop; at most 180 s. |
| `story_frames.py` | Rebuilds the story's two real phone recordings (`../story/frames/`, gitignored) from the published film. |
| `voices/` | The open-source voices: a Docker image and the script that reads `vox/lines.json` into `vox/*.wav` (gitignored). |
| `sprites.js`, `fonts/` | Copied from `../story` (Pixelify Sans, Inter, JetBrains Mono, Noto Sans Devanagari: all OFL). |

## Make it

```bash
docker compose up -d                                   # the app, for the recordings
node capture.mjs                                       # frames/ from the real app
python lines.py --guess                                # writes vox/lines.json (the script) and placeholder timings
docker build -t wisprcare-kokoro -f voices/Dockerfile.kokoro voices
docker build -t wisprcare-chatterbox -f voices/Dockerfile.chatterbox voices
docker run --rm -v "$PWD:/w" -e HF_HOME=/w/cache wisprcare-kokoro python voices/kokoro.py vox/lines.json takes/kokoro
docker run --rm -v "$PWD:/w" -e HF_HOME=/w/cache wisprcare-chatterbox python voices/chatterbox.py takes/kokoro takes/chatterbox 2
docker run --rm -v "$PWD:/w" -e HF_HOME=/w/cache wisprcare-kokoro python voices/check.py takes/kokoro takes/chatterbox
# copy the narrator's Kokoro takes and the clearest Chatterbox take of each Hindi line into vox/ (48 kHz mono)
python lines.py                                        # vox/lines.js from the real voices
node render.mjs                                        # shield.mp4 (voices, score, effects, mixed by sound.py)
# the shared score: the story film's soundtrack without its voices, re-cut, then the soundtrack again with it
python -m demucs --two-stems=vocals -n htdemucs <published story film's audio .wav>          # no_vocals.wav
python score_bed.py no_vocals.wav <film seconds> bed.wav                                      # prints the spans
SCORE_BED=bed.wav SCORE_BED_SPANS=<spans> node render.mjs audio shield.wav
python story_frames.py <published story film .mp4> ../story
(cd ../story && node render.mjs range 0 75.25 ../shield/story.mp4)
python assemble.py story.mp4 <published story film .mp4> WisprCare-demo.mp4
```

Everything is simulated: the call, the caller, the phone numbers (masked) and the call to her son. The app footage is real: the scripted "digital arrest" scenario, the genuine bank call and the test results, recorded from the running web app.

## Voices

No paid voice service is used. The voices are open-source models running on a laptop, inside Docker:

- **Narrator (English):** [Chatterbox Multilingual](https://github.com/resemble-ai/chatterbox) (MIT), voiced from a synthetic [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) take (`am_michael`, Apache 2.0): a male trailer read, like the story film's narrator, so the two halves sound like one film (`voices/narrator.py`).
- **Hindi (the caller, Amma, WisprCare, her son):** [Chatterbox Multilingual](https://github.com/resemble-ai/chatterbox) (MIT). Each character's voice comes from a Kokoro Hindi take (`hm_omega`, `hf_beta`, `hf_alpha`, `hm_psi`), so no real person's voice is cloned. Two takes per line; the clearest was kept.

The models run in Linux containers. On Windows this also keeps Smart App Control from blocking their unsigned native libraries.

Each line was checked by transcribing it back with Whisper (`voices/check.py`): the English came back word for word; the Hindi takes kept were within a few letters of the script (for example धोका for धोखा).
