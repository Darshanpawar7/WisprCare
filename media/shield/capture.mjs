// Record the real WisprCare web app for the film: headless Chrome over the DevTools protocol, phone-sized, frames + timestamps.
//   docker compose up (the app on localhost:3100), then: node capture.mjs
// Each clip: frames/<clip>/f00000.jpg ... and frames/<clip>/times.json (seconds since the clip started, per frame); then
// frames/index.js for shield.html. The scam clip posts one (simulated) alert to the local backend, as the app does.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderTools } from "../render-tools.mjs";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "frames");
const BASE = "http://localhost:3100";
const CHROME = renderTools(dirname(fileURLToPath(import.meta.url))).chrome;
const PORT = 9361;
const TMP = mkdtempSync(join(tmpdir(), "cap-"));
const chrome = spawn(CHROME, ["--headless=new", "--no-sandbox", "--hide-scrollbars", "--mute-audio", "--force-color-profile=srgb",
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(TMP, "p")}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function socket() {
  for (let i = 0; i < 100; i++) {
    try { const p = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((x) => x.type === "page"); if (p) return p.webSocketDebuggerUrl; } catch {}
    await sleep(100);
  }
  throw new Error("chrome did not start");
}
const ws = new WebSocket(await socket());
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0;
const pending = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); const p = pending.get(m.id); if (!p) return; pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); });
const send = (method, params = {}) => new Promise((resolve, reject) => { pending.set(++seq, { resolve, reject }); ws.send(JSON.stringify({ id: seq, method, params })); });
const js = async (expression) => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + " " + (r.exceptionDetails.exception?.description ?? "")); return r.result.value; };
const shot = async (q = 88) => Buffer.from((await send("Page.captureScreenshot", { format: "jpeg", quality: q, optimizeForSpeed: true })).data, "base64");

const ELDER = { done: true, lang: "hi", profile: "none", children: [{ name: "Ravi", phone: "+91 98XXX XX201" }], wake: "WisprCare",
  variants: ["wisprcare", "wispr care", "whisper care", "व्हिस्पर केयर"], noisy: false };

async function size(w, h, scale) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: scale, mobile: w < 600 });
  await send("Emulation.setTouchEmulationEnabled", { enabled: w < 600 });
}
async function go(path) {
  await send("Page.navigate", { url: BASE + path });
  for (let i = 0; i < 200; i++) { if (await js("document.readyState === 'complete'").catch(() => false)) break; await sleep(50); }
  await js("document.fonts.ready.then(() => true)");
  await sleep(700);
}
const click = (text) => js(`(() => { const b = [...document.querySelectorAll("button, a")].find((x) => x.textContent.trim().includes(${JSON.stringify(text)})); if (!b) throw new Error("no button: " + ${JSON.stringify(text)}); b.click(); return true; })()`);

/** Record `seconds` of the page at ~fps; `during(t)` may act at times. Saves frames and times.json. */
async function record(clip, seconds, during = async () => {}, fps = 12) {
  const dir = join(OUT, clip);
  mkdirSync(dir, { recursive: true });
  const times = [];
  const t0 = performance.now();
  let k = 0;
  while (true) {
    const t = (performance.now() - t0) / 1000;
    if (t > seconds) break;
    await during(t);
    const img = await shot();
    writeFileSync(join(dir, `f${String(k).padStart(5, "0")}.jpg`), img);
    times.push(+((performance.now() - t0) / 1000).toFixed(3));
    k++;
    const next = t0 + (k * 1000) / fps;
    const wait = next - performance.now();
    if (wait > 0) await sleep(wait);
  }
  writeFileSync(join(dir, "times.json"), JSON.stringify(times));
  console.log(`${clip}: ${k} frames, ${seconds} s`);
  index[clip] = times;
}
const index = {};

try {
  await send("Page.enable");
  await send("Runtime.enable");
  await size(436, 974, 2);
  await go("/");
  await js(`localStorage.setItem("wisprcare.elder", ${JSON.stringify(JSON.stringify(ELDER))}); true`);

  // the home screen
  await go("/");
  await record("home", 1.2);

  // the scam call: a "digital arrest" in Hindi, start to finish (the elder says yes, the children are called)
  await go("/shield/call");
  await record("lobby", 0.6);
  let started = false;
  await record("scam", 15, async (t) => { if (!started && t > 0.3) { started = true; await click("digital arrest"); } });
  // scroll down to the summary sent to the family
  await record("scamend", 2.4, async (t) => { await js(`window.scrollTo({ top: ${Math.round(Math.min(1, t / 1.6) * 900)} }); true`); });

  // a genuine bank call: it stays quiet
  await go("/shield/call");
  started = false;
  await record("bank", 11, async (t) => { if (!started && t > 0.2) { started = true; await click("Genuine bank call"); } });

  // the results log
  await go("/shield/log");
  started = false;
  await record("log", 4.5, async (t) => {
    if (!started && t > 0.4) { started = true; await click("Run all scenarios"); }
    if (t > 1.6) await js(`window.scrollTo({ top: ${Math.round(Math.min(1, (t - 1.6) / 2.6) * 1400)} }); true`);
  });

  // the family view, on a laptop: the alert has arrived
  await size(1440, 900, 1.5);
  await go("/family");
  await sleep(1500);
  await record("family", 1.0);
  writeFileSync(join(OUT, "index.js"), `window.FRAMES = ${JSON.stringify(index)};
`);
} finally {
  ws.close();
  const exited = new Promise((r) => chrome.once("exit", r));
  chrome.kill();
  await exited;
  rmSync(TMP, { recursive: true, force: true, maxRetries: 5 });
}
