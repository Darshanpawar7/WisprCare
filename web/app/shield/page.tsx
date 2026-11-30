"use client";
// The elder's home screen at /shield (the family view opens first, at /). One moment carries the colour: an incoming
// (simulated) call that answers straight into a scam call in her language. Everything else is a quiet list.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, ClipboardCheck, HandHelping, Mic, Phone, PhoneCall, PhoneIncoming, Settings2, Users, Volume2 } from "lucide-react";
import { MicOn, Note, RowButton, RowLink, Rows, StatusChip } from "@/components/shield/ui";
import { useElder } from "@/lib/shield/elder";
import { langInfo, type Lang } from "@/lib/shield/languages";
import { say } from "@/lib/shield/messages";
import { SCENARIOS, type CallScenario } from "@/lib/shield/scenarios";
import { useSpeech } from "@/lib/shield/speech";
import { heardWake } from "@/lib/shield/wakeword";
import { cn } from "@/lib/utils";

const SCAMS = SCENARIOS.filter((s): s is CallScenario => s.kind === "call" && s.id.startsWith("scam-"));
/** The scam call in her own language when we have one, else the Hindi one. */
const scamFor = (lang: Lang) => SCAMS.find((s) => s.lang === lang) ?? SCAMS.find((s) => s.lang === "hi") ?? SCAMS[0];
const numberOf = (caller: string) => caller.replace(/\s*\(.*\)$/, "");

function IncomingCall({ lang }: { lang: Lang }) {
  const call = scamFor(lang);
  return (
    <section aria-label="Try a simulated call" className="enter rounded-[28px] bg-[var(--call-ink)] p-6 text-white">
      <p className="flex items-center justify-between text-[16px] text-white/70">
        <span className="flex items-center gap-2"><PhoneIncoming className="size-5" aria-hidden />Incoming call</span>
        <span className="rounded-[6px] bg-white/10 px-2 py-0.5 text-[14px] font-medium text-white/85">Simulated</span>
      </p>
      <p className="mt-6 text-[34px] font-normal leading-none tracking-[-0.01em] tnum">{numberOf(call.caller)}</p>
      <p className="mt-2 text-[17px] text-white/70">Unknown number · {langInfo(call.lang).name}</p>
      <Link href={`/shield/call?play=${call.id}`}
        className="mt-8 flex min-h-[72px] items-center justify-center gap-3 rounded-full bg-primary text-[22px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-[#71b53a] active:scale-[0.97]">
        <Phone className="size-7" aria-hidden />Answer
      </Link>
      <p className="mt-3 text-balance text-center text-[16px] text-white/70">I listen with you, and warn you if it is a scam</p>
    </section>
  );
}

export default function Home() {
  const elder = useElder();
  const router = useRouter();
  const { mode, ears, note, listening, speak, listen, stop } = useSpeech();
  const [woke, setWoke] = useState(false);
  useEffect(() => () => setWoke(false), []);
  const greet = () => speak("Namaste. I am WisprCare. On a call, I listen for scams and warn you. I can also book an auto, play a bhajan or send a message to your children.", "en");

  const wake = () => {
    if (listening) { stop(); return; }
    setWoke(false);
    listen(elder.lang, (h) => {
      if (!h.final || !heardWake(h.text, elder.variants)) return;
      stop();
      setWoke(true);
      speak(say("yesTellMe", elder.lang), elder.lang, { onEnd: () => router.push("/shield/help?listen=1") });
    });
  };

  return (
    <>
      <main className="mx-auto flex min-h-dvh w-full max-w-[540px] flex-col gap-6 px-5 pb-12 pt-5 text-[20px] leading-snug">
        <header className="flex items-center justify-between gap-3">
          <p className="flex items-baseline gap-2"><span className="font-display text-[30px] leading-none">WisprCare</span><span className="text-[15px] text-muted-foreground">for elders</span></p>
          <StatusChip mode={mode} />
        </header>

        <section>
          <p className="text-[18px] text-muted-foreground">Namaste</p>
          <h1 className="mt-1 font-display text-[40px] leading-[1.04] tracking-[-0.01em]">I listen on your calls and warn you about scams</h1>
          <p className="mt-3 text-[20px] text-foreground/80">In your own language. I can also book an auto, play a bhajan or send a message home.</p>
        </section>

        <IncomingCall lang={elder.lang} />

        <Rows label="More">
          <RowLink href="/shield/call" icon={<PhoneCall className="size-6" />} title="Other calls to try" hint="A genuine bank call, a family call, or your own" />
          <RowLink href="/shield/help" icon={<HandHelping className="size-6" />} title="Daily help" hint="An auto, a bhajan, a message home" />
          <RowLink href="/shield/setup" icon={<Settings2 className="size-6" />} title={elder.done ? "My setup" : "Set up my voice"} hint="Language, children, my wake word" />
          <RowButton onClick={greet} icon={<Volume2 className="size-6" />} title="Tell me aloud" hint="What WisprCare does" />
          <RowLink href="/shield/log" icon={<ClipboardCheck className="size-6" />} title="Test results" hint="Run every scripted call" />
        </Rows>

        <section className="flex items-center gap-4 rounded-[20px] bg-card p-4 ring-1 ring-border">
          <button type="button" onClick={wake} aria-pressed={listening} aria-label={listening ? "Stop listening" : `Listen for ${elder.wake}`}
            className={cn("relative grid size-[72px] shrink-0 place-items-center rounded-full transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97]",
              listening ? "bg-primary text-primary-foreground" : "bg-foreground text-white hover:bg-[#2a4a38]")}>
            {listening && <span className="absolute inset-0 animate-ping rounded-full bg-primary/40 motion-reduce:animate-none" aria-hidden />}
            <Mic className="relative size-8" aria-hidden />
          </button>
          <div className="min-w-0">
            <p className="text-[21px] font-medium leading-tight">{listening ? "Listening…" : `Say “${elder.wake}”`}</p>
            <p className="mt-1 text-[16px] text-muted-foreground">{listening ? "Say my name, then what you need." : "Tap the button, and I wake when I hear my name."}</p>
          </div>
        </section>
        <MicOn on={listening} ears={ears} label={`Listening for “${elder.wake}” while this page is open.`} />
        {woke && <p role="status" className="font-display text-[32px] leading-tight">{say("yesTellMe", elder.lang)}</p>}
        <Note>{note}</Note>

        <Link href="/family" className="flex min-h-16 items-center justify-between gap-3 rounded-[20px] px-5 ring-1 ring-border transition-colors duration-150 ease-[var(--ease-out)] hover:bg-secondary">
          <span className="flex items-center gap-3 text-[18px] font-medium"><Users className="size-6 text-muted-foreground" aria-hidden />For my children: the family view</span>
          <ArrowUpRight className="size-5 text-muted-foreground" aria-hidden />
        </Link>
        <p className="text-[15px] leading-relaxed text-muted-foreground">Language: {langInfo(elder.lang).native}. This is a demo: calls and actions are simulated. Setup details, including family names and numbers and the optional voice sample, stay in this browser. Browser speech recognition may send audio to its provider.</p>
      </main>
    </>
  );
}
