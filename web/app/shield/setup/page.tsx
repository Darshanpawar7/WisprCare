"use client";
// Setup, one action per screen: hello, a short voice sample (kept on this device), language, children, wake word, profile.
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, Mic, Volume2 } from "lucide-react";
import { Big, Card, MicOn, Note, Screen, StatusChip } from "@/components/shield/ui";
import { NEW_ELDER, saveElder, useElder, type Child, type Elder } from "@/lib/shield/elder";
import type { Profile } from "@/lib/shield/engine";
import { detectLang, langInfo, LANGS, type Lang } from "@/lib/shield/languages";
import { useSpeech } from "@/lib/shield/speech";
import { checkWakeWord, DEFAULT_VARIANTS, DEFAULT_WAKE, variantsOf } from "@/lib/shield/wakeword";

type Step = "hello" | "sample" | "language" | "family" | "wake" | "profile" | "done";

const SAMPLE_MS = 4000;
const NOISY_LEVEL = 0.04; // loudness (0 to 1) of the quietest moment above which the room counts as noisy

const PROFILES: { key: Profile; label: string; words: string[] }[] = [
  { key: "none", label: "Nothing special", words: ["nothing", "none", "no", "nahi"] },
  { key: "blind", label: "I cannot see well", words: ["see", "blind", "eyes", "dikhta"] },
  { key: "hearing", label: "I cannot hear well", words: ["hear", "deaf", "ears", "sunai"] },
  { key: "speech", label: "Speaking is hard", words: ["speak", "speech", "bolna"] },
  { key: "hands", label: "My hands are hard to move", words: ["hand", "hands", "haath"] },
  { key: "memory", label: "I forget things", words: ["forget", "memory", "yaad"] },
];

/** Record for a few seconds. Returns the sample as a data URL and whether the room is noisy. */
async function record(ms: number, signal: AbortSignal): Promise<{ sample: string; noisy: boolean }> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  let ctx: AudioContext | null = null;
  let recorder: MediaRecorder | null = null;
  let poll: number | null = null;
  let stopTimer: number | null = null;
  const stopRecording = () => {
    if (stopTimer !== null) { clearTimeout(stopTimer); stopTimer = null; }
    try { if (recorder?.state === "recording") recorder.stop(); } catch {}
  };
  try {
    if (signal.aborted) throw new Error("Recording cancelled");
    ctx = new AudioContext();
    const meter = ctx.createAnalyser();
    ctx.createMediaStreamSource(stream).connect(meter);
    const buf = new Float32Array(meter.fftSize);
    const levels: number[] = [];
    poll = window.setInterval(() => {
      meter.getFloatTimeDomainData(buf);
      levels.push(Math.sqrt(buf.reduce((sum, v) => sum + v * v, 0) / buf.length));
    }, 100);
    recorder = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    const stopped = new Promise<void>((resolve, reject) => {
      recorder!.onstop = () => resolve();
      recorder!.onerror = () => reject(new Error("The microphone recording failed"));
    });
    recorder.start();
    signal.addEventListener("abort", stopRecording, { once: true });
    if (signal.aborted) stopRecording();
    else stopTimer = window.setTimeout(stopRecording, ms);
    await stopped;
    if (signal.aborted) throw new Error("Recording cancelled");
    const sample = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read the voice sample"));
      reader.onerror = () => reject(new Error("Could not read the voice sample"));
      reader.readAsDataURL(new Blob(chunks, { type: recorder!.mimeType }));
    });
    const quiet = levels.sort((a, b) => a - b)[Math.floor(levels.length * 0.1)] ?? 0;
    return { sample, noisy: quiet > NOISY_LEVEL };
  } finally {
    signal.removeEventListener("abort", stopRecording);
    stopRecording();
    if (poll !== null) clearInterval(poll);
    stream.getTracks().forEach((track) => track.stop());
    if (ctx && ctx.state !== "closed") { try { await ctx.close(); } catch {} }
  }
}

export default function Setup() {
  const saved = useElder();
  const { mode, ears, note, listening, canListen, speak, listen, stop } = useSpeech();
  const [step, setStep] = useState<Step>("hello");
  const [draft, setDraft] = useState<Elder>(NEW_ELDER);
  const [recording, setRecording] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [tries, setTries] = useState<string[]>([]);
  const [picking, setPicking] = useState(false);
  const heard = useRef("");
  const mounted = useRef(false);
  const activeRecording = useRef<AbortController | null>(null);
  const languageTimer = useRef<number | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      activeRecording.current?.abort();
      if (languageTimer.current !== null) clearTimeout(languageTimer.current);
      stop();
    };
  }, [stop]);

  const update = (patch: Partial<Elder>) => setDraft((d) => ({ ...d, ...patch }));
  const go = (next: Step, prompt: string) => { stop(); setStep(next); setMessage(null); speak(prompt, "en", { slow: draft.profile === "hearing" }); };

  const begin = () => {
    setDraft(saved);
    go("sample", "Namaste. Please talk to me for a few seconds, in your own language.");
  };

  const toLanguage = (lang: Lang) => {
    activeRecording.current?.abort();
    if (languageTimer.current !== null) { clearTimeout(languageTimer.current); languageTimer.current = null; }
    update({ lang });
    go("language", `I think you speak ${langInfo(lang).name}. Is that right?`);
  };

  const takeSample = async () => {
    stop(); // and listen() below stops the greeting, so we do not record ourselves
    heard.current = "";
    const guess = LANGS.find((l) => l.bcp47 === navigator.language)?.code ?? saved.lang;
    const controller = new AbortController();
    activeRecording.current = controller;
    setRecording(true);
    setMessage(null);
    if (canListen) listen(guess, (h) => { heard.current += ` ${h.text}`; });
    try {
      const { sample, noisy } = await record(SAMPLE_MS, controller.signal);
      if (!mounted.current || controller.signal.aborted) return;
      update({ sample, noisy });
      if (noisy) speak("It is noisy here. I will ask you for one word answers.", "en");
      languageTimer.current = window.setTimeout(() => {
        languageTimer.current = null;
        if (!mounted.current || controller.signal.aborted) return;
        stop();
        toLanguage(heard.current.trim() ? detectLang(heard.current) : guess);
      }, 800);
    } catch {
      if (!mounted.current || controller.signal.aborted) return;
      stop();
      setMessage("The microphone is not available. Press the button below to choose your language.");
    } finally {
      if (activeRecording.current === controller) activeRecording.current = null;
      if (mounted.current) setRecording(false);
    }
  };

  const saveFamily = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const children: Child[] = [0, 1, 2]
      .map((i) => ({ name: String(f.get(`name${i}`) ?? "").trim(), phone: String(f.get(`phone${i}`) ?? "").trim() }))
      .filter((c) => c.name && c.phone);
    if (!children.length) { setMessage("Please add at least one name and number."); speak("Please add at least one name and number.", "en"); return; }
    update({ children });
    setTries([]);
    go("wake", "What would you like to call me? Say the name three times.");
  };

  const addTry = (text: string) => {
    const check = checkWakeWord(text, draft.children.map((c) => c.name));
    if (!check.ok) { setMessage(check.reason); speak(check.reason, "en"); return; }
    const next = [...tries, text];
    setTries(next);
    setMessage(null);
    if (next.length < 3) { speak("Once more.", "en"); return; }
    const name = next[0].trim();
    update({ wake: name, variants: variantsOf(next) });
    go("profile", `Good. I will answer to ${name}. Is anything hard for you?`);
  };

  const sayWake = () => listen(draft.lang, (h) => { if (!h.final) return; stop(); addTry(h.text); });

  const keepDefault = () => {
    update({ wake: DEFAULT_WAKE, variants: DEFAULT_VARIANTS });
    go("profile", `I will answer to ${DEFAULT_WAKE}. Is anything hard for you?`);
  };

  const finish = (profile: Profile) => {
    saveElder({ ...draft, profile, done: true });
    go("done", "All set. I am ready.");
  };

  const sayProfile = () => listen("en", (h) => {
    if (!h.final) return;
    stop();
    const words = h.text.toLowerCase().split(/\W+/);
    const found = PROFILES.find((p) => p.words.some((w) => words.includes(w)));
    if (found && h.confidence >= 0.6) finish(found.key);
    else { setMessage("I could not hear you, please say it again."); speak("I could not hear you, please say it again.", "en"); }
  });

  return (
    <Screen title="Set up" chip={<StatusChip mode={mode} />}>
      {step === "hello" && (
        <>
          <p className="text-[26px]">Let us get to know each other. It takes two minutes.</p>
          <Big tone="primary" className="min-h-24" icon={<Volume2 className="size-8" aria-hidden />} onClick={begin}>Start</Big>
        </>
      )}
      {step === "sample" && (
        <>
          <p className="text-[26px]">Talk to me for a few seconds, in your own language.</p>
          <p className="text-[16px] text-muted-foreground">This short sample is saved on this device only.</p>
          <Big tone="primary" className="min-h-24" disabled={recording} icon={<Mic className="size-8" aria-hidden />} onClick={takeSample}>{recording ? "Listening…" : "Speak now"}</Big>
          <MicOn on={recording} />
          <Big onClick={() => { setPicking(true); toLanguage(draft.lang); }}>Choose my language instead</Big>
        </>
      )}
      {step === "language" && (
        <>
          <p className="text-[26px]">Is your language <b lang={draft.lang}>{langInfo(draft.lang).native}</b> ({langInfo(draft.lang).name})?</p>
          <Big tone="primary" className="min-h-24" icon={<Check className="size-8" aria-hidden />} onClick={() => { setPicking(false); go("family", "Now, who should I call if something is wrong? Add your children."); }}>Yes</Big>
          {canListen && <Big icon={<Mic className="size-6" aria-hidden />} onClick={() => listen("en", (h) => {
            if (!h.final) return;
            stop();
            if (/\b(yes|haan|haa)\b|हाँ|हां/i.test(h.text) && h.confidence >= 0.6) go("family", "Now, who should I call if something is wrong? Add your children.");
            else setPicking(true);
          })}>Say yes or no</Big>}
          <Big onClick={() => setPicking(!picking)}>No, another language</Big>
          {picking && <div className="grid grid-cols-2 gap-3">{LANGS.map((l) => <Big key={l.code} aria-pressed={l.code === draft.lang} onClick={() => { setPicking(false); toLanguage(l.code); }}><span lang={l.code}>{l.native}</span></Big>)}</div>}
        </>
      )}
      {step === "family" && (
        <form onSubmit={saveFamily} className="flex flex-col gap-4">
          <p className="text-[24px]">Your children (1 to 3). Use made-up numbers for this demo.</p>
          {[0, 1, 2].map((i) => (
            <Card key={i} className="space-y-2">
              <input name={`name${i}`} aria-label={`Child ${i + 1} name`} placeholder={i === 0 ? "Name" : "Name (optional)"} defaultValue={draft.children[i]?.name} className="input min-h-16 w-full text-[22px]" />
              <input name={`phone${i}`} type="tel" aria-label={`Child ${i + 1} phone number`} placeholder="Phone number" defaultValue={draft.children[i]?.phone} className="input min-h-16 w-full text-[22px]" />
            </Card>
          ))}
          <button type="submit" className="min-h-20 rounded-[16px] bg-primary text-[24px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-[#71b53a] active:scale-[0.97]">Save</button>
        </form>
      )}
      {step === "wake" && (
        <>
          <p className="text-[26px]">What would you like to call me?</p>
          <p className="text-[18px]">Say the name three times. Heard {tries.length} of 3.</p>
          {tries.length > 0 && <Card><ul>{tries.map((t, i) => <li key={i}>{i + 1}. {t}</li>)}</ul></Card>}
          {canListen && <Big tone="primary" className="min-h-24" disabled={listening} icon={<Mic className="size-8" aria-hidden />} onClick={sayWake}>{listening ? "Listening…" : "Say the name"}</Big>}
          <MicOn on={listening} ears={ears} />
          <form onSubmit={(e) => { e.preventDefault(); const t = String(new FormData(e.currentTarget).get("wake") ?? ""); if (t.trim()) addTry(t); e.currentTarget.reset(); }}>
            <input name="wake" aria-label="Type the name" placeholder="Or type it and press Enter" className="input min-h-16 w-full text-[20px]" />
          </form>
          <Big onClick={keepDefault}>Keep “{DEFAULT_WAKE}”</Big>
        </>
      )}
      {step === "profile" && (
        <>
          <p className="text-[26px]">Is anything hard for you?</p>
          {canListen && <Big tone="primary" icon={<Mic className="size-7" aria-hidden />} onClick={sayProfile}>Say it</Big>}
          <MicOn on={listening} ears={ears} />
          {PROFILES.map((p) => <Big key={p.key} onClick={() => finish(p.key)}>{p.label}</Big>)}
        </>
      )}
      {step === "done" && (
        <>
          <p className="text-[28px] font-semibold">All set.</p>
          <Card className="text-[20px]">
            <p>Language: <b>{langInfo(saved.lang).name}</b></p>
            <p>My name: <b>{saved.wake}</b></p>
            <p>I will call: <b>{saved.children.map((c) => c.name).join(", ")}</b></p>
            {saved.noisy && <p>It was noisy, so I will ask for one-word answers.</p>}
          </Card>
          {saved.sample && <audio controls src={saved.sample} className="w-full" aria-label="Your voice sample" />}
          <Link href="/shield" className="flex min-h-20 items-center justify-center rounded-[16px] bg-primary text-[24px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-[#71b53a] active:scale-[0.97]">Go home</Link>
          <Big onClick={() => { saveElder(NEW_ELDER); setDraft(NEW_ELDER); setStep("hello"); }}>Delete my setup and voice sample</Big>
        </>
      )}
      {message && <p role="alert" className="rounded-2xl bg-warn-bg px-4 py-3 text-[20px] text-warn">{message}</p>}
      <Note>{note}</Note>
    </Screen>
  );
}
