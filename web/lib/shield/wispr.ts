// Wispr Flow speech-to-text for the elder's microphone. Records one utterance (from the first sound to a short pause)
// as 16 kHz mono WAV, the format Wispr's API takes, and sends it to our backend, which calls Wispr with the key
// (the key never reaches the browser). Used only when the server has WISPR_API_KEY; otherwise the page listens with
// the browser's own speech recognition (speech.ts).

const RATE = 16000;
const START_RMS = 0.015; // louder than this: she has started speaking
const PAUSE_MS = 1100; // this much quiet after speaking ends the utterance
const MAX_MS = 9000; // a single utterance is cut here
const WAIT_MS = 7000; // no speech in this long: start a fresh recording
const FRAME = 4096;
/** Wispr returns no confidence score. Its text counts as clear; money, messages and calls to family still wait for a yes. */
export const WISPR_CONFIDENCE = 0.75;

/** Is Wispr Flow set up on the server? */
export async function wisprReady(): Promise<boolean> {
  try {
    const r = await fetch("/api/v1/shield/stt");
    return r.ok && !!(await r.json())?.wispr;
  } catch {
    return false;
  }
}

/** One utterance as base64 WAV, or null if nothing was said (or it was stopped). */
export async function recordUtterance(signal: AbortSignal): Promise<string | null> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
  const ctx = new AudioContext();
  try {
    const source = ctx.createMediaStreamSource(stream);
    const node = ctx.createScriptProcessor(FRAME, 1, 1);
    const chunks: Float32Array[] = [];
    let before: Float32Array | null = null; // the frame before the first sound, so the first word is not clipped
    let spoke = false;
    let quietSince = 0;
    const start = performance.now();
    await new Promise<void>((resolve) => {
      const end = () => { node.onaudioprocess = null; resolve(); };
      signal.addEventListener("abort", end, { once: true });
      node.onaudioprocess = (e) => {
        const x = new Float32Array(e.inputBuffer.getChannelData(0));
        const rms = Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
        const now = performance.now();
        if (rms > START_RMS) {
          if (!spoke && before) chunks.push(before);
          spoke = true;
          quietSince = 0;
        } else if (spoke && !quietSince) quietSince = now;
        if (spoke) chunks.push(x); else before = x;
        const paused = spoke && quietSince > 0 && now - quietSince > PAUSE_MS;
        if (paused || now - start > MAX_MS || (!spoke && now - start > WAIT_MS)) end();
      };
      source.connect(node);
      node.connect(ctx.destination); // a script processor only runs while connected; it outputs silence
    });
    source.disconnect();
    node.disconnect();
    if (signal.aborted || !spoke) return null;
    return wav(downsample(join(chunks), ctx.sampleRate));
  } finally {
    stream.getTracks().forEach((t) => t.stop());
    ctx.close().catch(() => {});
  }
}

/** Our backend sends it to Wispr Flow. Throws when Wispr cannot answer, so the caller can fall back. */
export async function transcribe(audio: string, lang: string, words: string[] = []): Promise<string> {
  const r = await fetch("/api/v1/shield/stt", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ audio, lang, words }) });
  if (!r.ok) throw new Error(`Wispr Flow: ${r.status}`);
  return String((await r.json())?.text ?? "");
}

const join = (chunks: Float32Array[]) => {
  const out = new Float32Array(chunks.reduce((n, c) => n + c.length, 0));
  let at = 0;
  for (const c of chunks) { out.set(c, at); at += c.length; }
  return out;
};

/** The microphone's rate (often 48 kHz) down to 16 kHz, averaging each window so it does not alias. */
const downsample = (x: Float32Array, from: number) => {
  if (from === RATE) return x;
  const step = from / RATE;
  const out = new Float32Array(Math.floor(x.length / step));
  for (let i = 0; i < out.length; i++) {
    const a = Math.floor(i * step), b = Math.min(x.length, Math.floor((i + 1) * step));
    let sum = 0;
    for (let j = a; j < b; j++) sum += x[j];
    out[i] = sum / Math.max(1, b - a);
  }
  return out;
};

/** 16-bit mono PCM in a WAV header, as base64. */
const wav = (x: Float32Array) => {
  const buf = new ArrayBuffer(44 + x.length * 2);
  const v = new DataView(buf);
  const text = (at: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i)); };
  text(0, "RIFF"); v.setUint32(4, 36 + x.length * 2, true); text(8, "WAVE");
  text(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  text(36, "data"); v.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 0x7fff, true);
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
