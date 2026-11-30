"use client";
// A simulated speaker call. The transcript labels Elder and Caller, the engine scores every line, and a High risk
// shows the full-width red banner with one huge "Cut call" button. ?play=<scenario id> answers that call at once
// (the home screen's incoming call and the desktop guide use it).
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Languages, Mic, PhoneCall, PhoneOff, TriangleAlert, Volume2 } from "lucide-react";
import { Big, Card, MicOn, Note, RiskMeter, RowButton, Rows, Screen, Simulated, StatusChip } from "@/components/shield/ui";
import { api } from "@/lib/wisprcare";
import { MIN_CONFIDENCE } from "@/lib/shield/daily";
import { useElder } from "@/lib/shield/elder";
import { CallEngine, type ShieldEvent, type Who } from "@/lib/shield/engine";
import { yesNo } from "@/lib/shield/scorer";
import { langInfo, type Lang } from "@/lib/shield/languages";
import { say } from "@/lib/shield/messages";
import { SCENARIOS, type CallScenario } from "@/lib/shield/scenarios";
import { useSpeech, vibrate, type Heard } from "@/lib/shield/speech";
import { cn } from "@/lib/utils";

const CALLS = SCENARIOS.filter((s): s is CallScenario => s.kind === "call");
type Shown = { who: Who; text: string; en?: string; tr?: string };
type View = {
  lines: Shown[]; risk: string; why: string[]; warning: string | null; detectMs: number | null; question: string | null;
  countdown: number | null; summary: string | null; translation: string | null; reply: string | null; sent: "yes" | "no" | null;
};
const EMPTY: View = { lines: [], risk: "Low", why: [], warning: null, detectMs: null, question: null, countdown: null, summary: null, translation: null, reply: null, sent: null };
const stamp = () => performance.now(); // only ever called from event handlers and timers
/** "+91 70XX XXX 812 (unknown)" -> "+91 70XX XXX 812 · unknown" */
const callerLine = (caller: string) => caller.replace(/\s*\((.+)\)$/, " · $1");
/** "+91 70XX XXX 812 (unknown)" -> ["+91 70XX XXX 812", "unknown"] */
const callerParts = (caller: string) => { const m = caller.match(/^(.*?)\s*\((.+)\)$/); return m ? [m[1], m[2][0].toUpperCase() + m[2].slice(1)] : [caller, ""]; };

function Call() {
  const elder = useElder();
  const params = useSearchParams();
  const router = useRouter();
  const play = params.get("play");
  const { mode, ears, note, listening, canListen, speak, listen, stop, hush } = useSpeech();
  const [script, setScript] = useState<CallScenario | null>(null);
  const [live, setLive] = useState(false);
  const [view, setView] = useState<View>(EMPTY);
  const [shaky, setShaky] = useState(false);
  const [callLang, setCallLang] = useState<Lang | null>(null);
  const [misses, setMisses] = useState(0); // answers we could not make out
  const [micAs, setMicAs] = useState<Who>("elder"); // in "my own call", the microphone can speak for either side
  const engine = useRef<CallEngine | null>(null);
  const timers = useRef<number[]>([]);
  const clock = useRef(0);
  const asking = useRef(false); // a yes/no question is waiting (read by the microphone callback)
  const unsure = useRef<string | null>(null); // an answer we heard but were not sure of: "nahi? Is that right?"
  // the voice can change after the call starts (the Sarvam check answers late): always speak with the current one
  const voice = useRef(speak);
  useEffect(() => { voice.current = speak; }, [speak]);
  const now = useCallback(() => stamp() - clock.current, []);
  const loud = elder.profile === "hearing";
  const blind = elder.profile === "blind";
  const names = elder.children.map((c) => c.name);

  const apply = useCallback((events: ShieldEvent[], lang: Lang) => {
    const speak: typeof voice.current = (...args) => voice.current(...args);
    for (const e of events) {
      if (e.type === "risk") setView((v) => ({ ...v, risk: e.risk, why: [...new Set(e.cues.map((c) => c.phrase))].slice(-4) }));
      if (e.type === "warn") {
        setView((v) => ({ ...v, warning: e.text, detectMs: v.detectMs ?? e.detectMs }));
        vibrate();
        // the 10 s start once the question has been said; a repeat (memory profile) is the short warning only
        if (e.repeat) speak(e.text, lang, { slow: loud, loud: true });
        else speak(e.text, lang, { slow: loud, loud: true, onEnd: () => speak(say("askCall", lang), lang, { slow: loud, onEnd: () => engine.current?.questionSpoken(now()) }) });
      }
      if (e.type === "ask") { asking.current = true; unsure.current = null; if (e.why !== "unclear answer") setMisses(0); }
      if (e.type === "say" || e.type === "escalate") asking.current = false;
      if (e.type === "ask") {
        setView((v) => ({ ...v, question: e.text }));
        const counted = e.question === "askCall" ? () => engine.current?.questionSpoken(now()) : undefined;
        if (!events.some((x) => x.type === "warn")) speak(e.text, lang, { slow: loud, onEnd: counted });
      }
      if (e.type === "say") {
        setView((v) => ({ ...v, reply: e.text, question: null, countdown: null }));
        const summary = events.find((x) => x.type === "escalate");
        // someone who cannot see the screen also hears what the children are told
        speak(e.text, lang, { slow: loud, onEnd: blind && summary?.type === "escalate" ? () => speak(summary.summary, "en") : undefined });
      }
      if (e.type === "countdown") setView((v) => ({ ...v, countdown: e.secondsLeft }));
      if (e.type === "translate") { setView((v) => ({ ...v, translation: e.text })); if (e.text) speak(e.text, lang, { slow: loud }); }
      if (e.type === "escalate") {
        setView((v) => ({ ...v, summary: e.summary, countdown: null, question: null }));
        // the family sees it in WisprCare for Family, through the alerts the backend already stores
        api("/alerts", "POST", { user: "amma", severity: "critical", text: `Call Shield (simulated): ${e.summary}` }).then((r) => setView((v) => ({ ...v, sent: r ? "yes" : "no" })));
      }
    }
  }, [loud, blind, now]);

  const hangUp = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current.forEach(clearInterval);
    timers.current = [];
    engine.current?.end();
    stop();
    hush();
    setLive(false);
    setView((v) => ({ ...v, question: null, countdown: null }));
  }, [stop, hush]);
  // leaving the page ends the call: Next keeps the page alive but hidden, so reset it as well
  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current.forEach(clearInterval);
    timers.current = [];
    engine.current?.end();
    setLive(false);
    setView(EMPTY);
    setScript(null);
  }, []);

  const feed = useCallback((who: Who, text: string, extra: { en?: string; tr?: string } = {}) => {
    const eng = engine.current;
    if (!eng || eng.ended) return;
    setView((v) => ({ ...v, lines: [...v.lines, { who, text, en: extra.en, tr: extra.tr }], countdown: who === "elder" ? null : v.countdown }));
    apply(eng.feed({ who, text, t: now(), tr: extra.tr }), eng.lang); // tr is in the elder's language; English is not
  }, [apply, now]);

  const onMic = (l: Lang, who: Who) => (h: Heard) => {
    if (!h.final) return;
    if (who === "caller") { feed("caller", h.text); return; }
    // we asked "nahi? Is that right?": a clear yes confirms what we heard (not a new "yes" to calling the family)
    if (unsure.current !== null && asking.current) {
      const heardBefore = unsure.current, reply = yesNo(h.text, names);
      unsure.current = null;
      if (reply === "yes" && h.confidence >= MIN_CONFIDENCE) { feed("elder", heardBefore); return; }
      if (reply === "no") { // not what they said: ask the real question again
        engine.current?.heard(now());
        voice.current(say("askCall", l), l, { onEnd: () => engine.current?.questionSpoken(now()) });
        return;
      }
    }
    // a yes or no we are not sure of must never call the family: say it back and ask
    if (asking.current && yesNo(h.text, names) && h.confidence < MIN_CONFIDENCE) {
      unsure.current = h.text;
      engine.current?.heard(now());
      setMisses((n) => n + 1);
      setView((v) => ({ ...v, countdown: null }));
      voice.current(`${h.text}? ${say("isThatRight", l)}`, l); // the mic callback outlives renders: use the current voice
      return;
    }
    feed("elder", h.text);
  };

  const start = (s: CallScenario | null) => {
    hangUp();
    const lang = s?.lang ?? elder.lang;
    engine.current = new CallEngine(lang, elder.profile, names);
    engine.current.shaky = shaky;
    asking.current = false;
    clock.current = stamp();
    setView(EMPTY);
    setScript(s);
    setCallLang(lang);
    setMisses(0);
    setLive(true);
    // limited hand movement or low vision: listen without being asked
    setMicAs("elder");
    if (canListen && (elder.profile === "hands" || blind)) listen(lang, onMic(lang, "elder"), names);
    s?.lines.forEach((l) => timers.current.push(window.setTimeout(() => feed(l.who, l.text, { en: l.en, tr: l.tr }), l.at)));
    timers.current.push(window.setInterval(() => engine.current && apply(engine.current.tick(now()), engine.current.lang), 250));
  };

  const lang = callLang ?? elder.lang;
  const mic = (who: Who) => {
    if (listening && micAs === who) { stop(); return; }
    setMicAs(who);
    listen(lang, onMic(lang, who), names);
  };
  // in the elder's own language first; English only when there is no translation
  const translateLast = () => {
    const last = [...view.lines].reverse().find((l) => l.who === "caller");
    const text = last?.tr ?? last?.en ?? last?.text ?? "";
    setView((v) => ({ ...v, translation: text }));
    if (text) speak(text, !last?.tr && last?.en ? "en" : lang, { slow: loud, english: last?.en });
  };

  // ?play=<id>: answer that call now, then drop the parameter so the same link can answer it again later
  const latestStart = useRef(start);
  useEffect(() => { latestStart.current = start; });
  useEffect(() => {
    if (!play) return;
    const call = CALLS.find((c) => c.id === play);
    const id = window.setTimeout(() => {
      if (call) latestStart.current(call);
      router.replace("/shield/call", { scroll: false });
    }, 0);
    return () => clearTimeout(id);
  }, [play, router]);

  if (!live && !view.lines.length) {
    return (
      <Screen title="Take a call" kicker="Simulated calls" chip={<StatusChip mode={mode} />}>
        <p className="text-foreground/85">Pick a call. WisprCare listens on speaker and warns you the moment a caller asks for an OTP, threatens you or rushes you to pay.</p>
        <Rows label="Scripted calls">
          {CALLS.map((s) => (
            <RowButton key={s.id} onClick={() => start(s)} icon={<PhoneCall className="size-6" />} title={s.title}
              hint={`${callerLine(s.caller)} · ${langInfo(s.lang).name}`} />
          ))}
        </Rows>
        <Big tone="primary" icon={<Mic className="size-7" aria-hidden />} onClick={() => start(null)}>Try my own call</Big>
        <p className="-mt-2 text-center text-[16px] text-muted-foreground">Speak or type what each side says</p>
        <Big aria-pressed={shaky} onClick={() => setShaky(!shaky)}>Simulate a shaky voice: {shaky ? "on" : "off"}</Big>
        <Note>{note}</Note>
      </Screen>
    );
  }
  return (
    <Screen title={live ? "On a call" : "Call ended"} kicker={script ? callerParts(script.caller).filter(Boolean).join(" · ") : "Your own call"}>
      <p className="flex flex-wrap items-center gap-2 text-[17px] text-muted-foreground">
        <Simulated>Simulated call</Simulated>
        <span className="min-w-0 flex-1">{langInfo(lang).name}</span>
        <StatusChip mode={mode} />
      </p>
      {view.warning && (
        <div role="alert" className="enter rounded-[28px] bg-[#b3261e] p-6 text-white">
          <p className="flex items-start gap-3 text-[28px] font-semibold leading-tight"><TriangleAlert className="mt-0.5 size-10 shrink-0" aria-hidden /><span lang={lang}>{view.warning}</span></p>
          {live && <Big className="mt-5 min-h-24 rounded-full bg-white text-[30px] text-[#b3261e] hover:bg-[#fbeeed]" icon={<PhoneOff className="size-9" aria-hidden />} onClick={hangUp}>Cut call</Big>}
          {view.detectMs !== null && <p className="mt-4 text-[15px] text-white/85">The rules decided in {view.detectMs < 1 ? view.detectMs.toFixed(2) : Math.round(view.detectMs)} ms once the words arrived (speech time not included).</p>}
        </div>
      )}
      <section aria-label="Scam risk" className="rounded-[20px] bg-card p-5 ring-1 ring-border">
        <p className="mb-3 text-[18px] font-medium">Scam risk<span className="sr-only">: {view.risk}</span></p>
        <RiskMeter risk={view.risk} />
        {view.why.length > 0 && (
          <p className="mt-4 flex flex-wrap gap-1.5" aria-label="What it heard">
            {view.why.map((w) => <span key={w} className="rounded-[6px] bg-background px-2 py-0.5 font-mono text-[14px] text-foreground/80 ring-1 ring-border">{w}</span>)}
          </p>
        )}
      </section>
      {view.question && (
        <Card className={view.countdown !== null ? "ring-2 ring-[#b3261e]/50" : undefined}>
          <p className="text-[24px] font-semibold leading-snug" lang={lang}>{view.question}</p>
          {view.countdown !== null && (
            <p role="timer" className="mt-2 flex items-center gap-3 text-[19px] text-bad">
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-bad-bg font-display text-[30px] tnum">{view.countdown}</span>
              If you give no answer, your children are called in {view.countdown} s.
            </p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Big tone="primary" onClick={() => feed("elder", "haan")}>हाँ · Yes</Big>
            <Big onClick={() => feed("elder", "nahi")}>नहीं · No</Big>
          </div>
        </Card>
      )}
      {live && view.question && misses >= 2 && <Big tone="danger" className="min-h-24" icon={<PhoneCall className="size-8" aria-hidden />} onClick={() => feed("elder", "haan")}>Call my children</Big>}
      {view.reply && <p role="status" className="font-display text-[30px] leading-tight" lang={lang}>{view.reply}</p>}
      {view.summary && (
        <Card className="ring-2 ring-[#b3261e]/60">
          <p className="flex flex-wrap items-center gap-2 text-[22px] font-bold">Calling {elder.children.map((c) => c.name).join(" and ")} <Simulated /></p>
          <ul className="mt-1 text-[18px] text-muted-foreground">{elder.children.map((c) => <li key={c.name + c.phone}>{c.name}: {c.phone}</li>)}</ul>
          <p className="mt-3 text-[18px]">{view.summary}</p>
          <p className="mt-2 text-[15px] text-muted-foreground">{view.sent === "yes" ? "Sent to the family view as an alert." : view.sent === "no" ? "Could not reach the family view." : "Sending to the family view…"}</p>
        </Card>
      )}
      <section aria-label="What is being said" className="rounded-[20px] bg-card p-4 ring-1 ring-border">
        <ul className="flex flex-col gap-3 text-[18px]" aria-live="polite">
          {view.lines.map((l, i) => (
            <li key={i} className={cn("enter max-w-[88%] rounded-[16px] px-4 py-3", l.who === "elder" ? "self-end rounded-br-[4px] bg-good-bg" : "self-start rounded-bl-[4px] bg-background ring-1 ring-border")}>
              <span className="block text-[14px] text-muted-foreground">{l.who === "elder" ? "Elder" : "Caller"}</span>
              <span lang={lang}>{l.text}</span>
              {l.who === "caller" && l.en && lang !== "en" && <span className="mt-1 block text-[15px] leading-snug text-muted-foreground">{l.en}</span>}
            </li>
          ))}
          {!view.lines.length && <li className="text-muted-foreground">Waiting for words…</li>}
        </ul>
      </section>
      {view.translation !== null && <Card><p className="text-[15px] text-muted-foreground">What the caller said</p><p className="text-[20px]">{view.translation || "The caller has not said anything yet."}</p>
        <Big className="mt-2" icon={<Volume2 className="size-6" aria-hidden />} onClick={translateLast}>Say it aloud</Big></Card>}
      <MicOn on={listening} ears={ears} />
      {live ? (
        <>
          <Big icon={<Languages className="size-6" aria-hidden />} onClick={translateLast}>What did they say?</Big>
          {canListen && <Big icon={<Mic className="size-6" aria-hidden />} aria-pressed={listening && micAs === "elder"} onClick={() => mic("elder")}>{listening && micAs === "elder" ? "Stop microphone" : "Speak as the elder"}</Big>}
          {canListen && !script && <Big icon={<Mic className="size-6" aria-hidden />} aria-pressed={listening && micAs === "caller"} onClick={() => mic("caller")}>{listening && micAs === "caller" ? "Stop microphone" : "Speak as the caller"}</Big>}
          {!script && <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const text = String(f.get("text") ?? "").trim(); if (text) feed(f.get("who") === "elder" ? "elder" : "caller", text); e.currentTarget.reset(); }}>
            <select name="who" aria-label="Who is speaking" className="input w-auto min-h-16"><option value="caller">Caller</option><option value="elder">Elder</option></select>
            <input name="text" aria-label="What they say" placeholder="Type what is said" className="input min-h-16 text-[18px]" />
          </form>}
          {!view.warning && <Big tone="danger" icon={<PhoneOff className="size-7" aria-hidden />} onClick={hangUp}>End call</Big>}
        </>
      ) : <Big tone="primary" onClick={() => { setView(EMPTY); setScript(null); }}>Choose another call</Big>}
      <Note>{note}</Note>
    </Screen>
  );
}

export default function Page() {
  return <Suspense><Call /></Suspense>;
}
