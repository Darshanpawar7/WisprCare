# WisprCare films

The film sources use a shared pixel-art visual language: fixed 1920×1080 stages, locally bundled Pixelify Sans / Inter / JetBrains Mono / Noto Sans Devanagari fonts, stepped motion, and scenes driven by deterministic time. The original story is `story/story.html`; the browser render stage is `story/render.mjs`. Its output settings retain the source's 1920×1080, 60 fps H.264 picture, 48 kHz AAC soundtrack and -14 LUFS mix.

Keep edits in the HTML/SVG stages and their timing data. The renderers capture those stages frame-by-frame, so the output keeps the original edges, timing and transitions. Don't replace the pixel fonts, use a different frame rate, or re-create the visuals as a generic generated montage.

## Rendering on this laptop

The render scripts work with Chrome, FFmpeg, Node 22 or newer, and the project Python environment (`cd server && uv sync`). They find common Windows, macOS and Linux Chrome paths and `server/.venv` automatically. Set `WISPRCARE_CHROME`, `WISPRCARE_FFMPEG` or `WISPRCARE_PYTHON` in the shell when the tool is installed elsewhere. The story asset generator also accepts `WISPRCARE_FFPROBE`.

From `media/story/`, run `node render.mjs` to render `story.mp4` and `cover.png`. Frame and audio preview modes are documented at the top of that script. The experts and context-engine renderers have their own README instructions.

The story's voice, music and sound-effect WAVs are generated locally and gitignored. They are not included in this checkout, so the final film cannot be rendered until those source assets are available. Generating missing voice, music or sound-effect assets calls ElevenLabs and can incur usage charges; the renderer itself only uses local Chrome, Python and FFmpeg. See [API and running costs](../docs/apis-and-costs.md) before regenerating them.
