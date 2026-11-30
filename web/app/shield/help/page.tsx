"use client";
// Daily help with three simulated apps. Money and messages always wait for a spoken (or tapped) yes.
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Car, MessageSquare, Mic, Music } from "lucide-react";
import { Big, MicOn, Note, RowButton, Rows, Screen, Simulated, StatusChip } from "@/components/shield/ui";
import { DailyHelp, type DailyStep } from "@/lib/shield/daily";
import { useElder } from "@/lib/shield/elder";
import { useSpeech } from "@/lib/shield/speech";

const EXAMPLES = [
  { icon: Car, label: "Mandir ke liye auto bula do" },
  { icon: Music, label: "Bhajan laga do" },
  { icon: MessageSquare, label: "nanna makkaLige message kaLisu" },
];

/** The "sample track": a few notes made in the browser, so no audio file is needed. */
function playSample() {
  try {
    const ctx = new AudioContext();
    [261.6, 293.7, 329.6, 392, 329.6, 293.7, 261.6].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.18, ctx.currentTime + i * 0.45);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.45 + 0.42);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.45);
      o.stop(ctx.currentTime + i * 0.45 + 0.45);
    });
  } catch {}
}

function Help() {
  const elder = useElder();
  const params = useSearchParams();
  const { mode, ears, note, listening, canListen, speak, listen, stop } = useSpeech();
  const help = useRef<DailyHelp | null>(null);
  const [chat, setChat] = useState<{ you: string; step: DailyStep }[]>([]);
  const step = chat.at(-1)?.step;

  const hear = (text: string, confidence = 1) => {
    help.current ??= new DailyHelp(elder.lang, elder.children.map((c) => c.name));
    const s = help.current.hear(text, elder.noisy ? confidence - 0.1 : confidence);
    setChat((c) => [...c, { you: text, step: s }]);
    // noisy room or speaking is hard: say that one word is enough
    const oneWord = s.kind === "confirm" && (elder.noisy || elder.profile === "speech")
      ? elder.lang === "hi" ? " हाँ या नहीं?" : elder.lang === "en" ? " Yes or no?" : ""
      : "";
    // with no browser voice for her language, the English detail is said instead ("Auto to the temple, 190 rupees")
    const english = s.kind === "confirm" ? `${s.detail}. Shall I go ahead?` : s.kind === "done" ? s.detail : undefined;
    speak(s.text + oneWord, s.voiceLang, { slow: elder.profile === "hearing", english });
    if (s.kind === "done" && s.action === "bhajan") window.setTimeout(playSample, 900);
  };
  const mic = () => (listening ? stop() : listen(elder.lang, (h) => h.final && hear(h.text, h.confidence), elder.children.map((c) => c.name)));

  // after the wake word, or for someone who cannot tap or see: start listening straight away
  const latestMic = useRef(mic);
  useEffect(() => { latestMic.current = mic; });
  const autoListen = canListen && (params.get("listen") === "1" || elder.profile === "hands" || elder.profile === "blind");
  useEffect(() => {
    if (!autoListen) return;
    const id = window.setTimeout(() => latestMic.current(), 300);
    return () => clearTimeout(id);
  }, [autoListen]);

  return (
    <Screen title="Daily help" kicker="Simulated apps" chip={<StatusChip mode={mode} />}>
      <p className="text-foreground/85">Say what you need, or tap an example. Nothing is booked, paid or sent until you say yes.</p>
      {canListen && <Big tone="primary" className="min-h-24" icon={<Mic className="size-9" aria-hidden />} aria-pressed={listening} onClick={mic}>{listening ? "Stop listening" : "Speak"}</Big>}
      <MicOn on={listening} ears={ears} />
      <Rows label="Try saying">
        {EXAMPLES.map(({ icon: Icon, label }) => <RowButton key={label} onClick={() => hear(label)} icon={<Icon className="size-6" />} title={label} />)}
      </Rows>
      <form onSubmit={(e) => { e.preventDefault(); const text = String(new FormData(e.currentTarget).get("text") ?? ""); if (text.trim()) hear(text); e.currentTarget.reset(); }}>
        <input name="text" aria-label="Type instead" placeholder="Or type it here" className="input min-h-16 rounded-[16px] text-[20px]" />
      </form>
      <ul className="flex flex-col gap-3" aria-live="polite">
        {chat.slice(-4).map((c, i) => (
          <li key={chat.length - i} className="enter flex flex-col gap-2">
            <p className="max-w-[85%] self-end rounded-[16px] rounded-br-[4px] bg-good-bg px-4 py-3 text-[18px]">{c.you}</p>
            <div className="max-w-[92%] self-start rounded-[16px] rounded-bl-[4px] bg-card px-4 py-3 ring-1 ring-border">
              <p className="text-[22px] font-semibold leading-snug">{c.step.text}</p>
              {(c.step.kind === "confirm" || c.step.kind === "done") && <p className="mt-1 flex flex-wrap items-center gap-2 text-[17px] text-muted-foreground">{c.step.detail} <Simulated /></p>}
            </div>
          </li>
        ))}
      </ul>
      {step?.kind === "confirm" && (
        <div className="grid grid-cols-2 gap-3">
          <Big tone="primary" onClick={() => hear("haan")}>हाँ · Yes</Big>
          <Big onClick={() => hear("nahi")}>नहीं · No</Big>
        </div>
      )}
      {step?.kind === "repeat" && step.bigButton && <Big tone="primary" className="min-h-24" onClick={() => hear(help.current?.lastText || "Bhajan laga do")}>Try my last request again</Big>}
      <Note>{note}</Note>
    </Screen>
  );
}

export default function Page() {
  return <Suspense><Help /></Suspense>;
}
