"use client";
// On a wide screen (a reviewer's laptop) the elder's app sits in a phone, with a short guide beside it that drives
// the phone: each step opens a scripted call or a screen. On a phone it is just the app. The page is rendered once
// either way (CSS decides the frame), so there is never a second call engine or microphone.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { ArrowUpRight, BatteryFull, Signal, Wifi } from "lucide-react";

const STEPS = [
  { href: "/shield/call?play=scam-kn", title: "A fake bank asks for the OTP", hint: "Kannada with English. Stay silent: the children are called" },
  { href: "/shield/call?play=scam-hi", title: "A “digital arrest” threat", hint: "Hindi. Answer yes and it calls the children" },
  { href: "/shield/call?play=genuine-bank", title: "A genuine bank call", hint: "A balance alert. It stays quiet" },
  { href: "/shield/help", title: "Book an auto by voice", hint: "“Mandir ke liye auto bula do”. Nothing is booked until a yes" },
  { href: "/shield/log", title: "Run all 8 test scenarios", hint: "Expected against actual, with timings" },
];
// each figure is measured: bench/shield/RESULTS.md and web/lib/shield/languages.ts
const FACTS = [
  { figure: "11", label: "Indian languages" },
  { figure: "8 of 8", label: "scripted tests pass" },
  { figure: "≈1 ms", label: "to decide on a warning" },
  { figure: "0", label: "keys needed" },
];

const everyMinute = (tick: () => void) => { const id = window.setInterval(tick, 15_000); return () => clearInterval(id); };
const timeNow = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function Guide() {
  return (
    <aside aria-label="How to try WisprCare" className="hidden max-w-[540px] py-8 lg:block">
      <p className="flex items-baseline gap-2"><span className="font-display text-[30px] leading-none">WisprCare</span><span className="text-[15px] text-muted-foreground">a voice shield for elders</span></p>
      <h2 className="mt-8 font-display text-[48px] leading-[1.04] tracking-[-0.02em]">Hears the scam. Warns her in her own language. Calls her children.</h2>
      <p className="mt-4 max-w-[34rem] text-[17px] leading-relaxed text-foreground/75">
        Rules on the phone catch requests for an OTP or PIN, arrest threats and pressure to pay, even when languages mix in one sentence. The family is called only after a yes, or when she cannot answer.
      </p>

      <p className="mt-8 text-[15px] text-muted-foreground">Try it on the phone</p>
      <ol className="mt-2 divide-y divide-border border-y border-border">
        {STEPS.map((s, i) => (
          <li key={s.href}>
            <Link href={s.href} className="group -mx-3 flex items-center gap-4 rounded-[12px] px-3 py-2.5 transition-colors duration-150 ease-[var(--ease-out)] hover:bg-background">
              <span className="w-6 shrink-0 font-mono text-[13px] text-muted-foreground tnum">{String(i + 1).padStart(2, "0")}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-medium leading-snug">{s.title}</span>
                <span className="block text-[14px] leading-snug text-muted-foreground">{s.hint}</span>
              </span>
              <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-[var(--ease-out)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </li>
        ))}
      </ol>

      <dl className="mt-8 grid grid-cols-4 gap-4">
        {FACTS.map((f) => (
          <div key={f.label}>
            <dt className="sr-only">{f.label}</dt>
            <dd className="text-[26px] font-medium leading-none tnum">{f.figure}</dd>
            <dd className="mt-1.5 text-[13px] leading-snug text-muted-foreground">{f.label}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 flex items-center gap-4">
        <Link href="/family" className="btn-quiet">For the children: the family view<ArrowUpRight className="size-4" aria-hidden /></Link>
      </div>
      <p className="mt-6 max-w-[34rem] text-[13px] leading-relaxed text-muted-foreground">
        Speech to text: Wispr Flow when the server has WISPR_API_KEY, otherwise the browser&apos;s own recognition. Calls, rides, messages and calls to the family are simulated. Phrase lists need review by native speakers. Team FLOWSTATE: Darshan Pawar, Aarti Panchal and Prithvi S Paraddi.
      </p>
    </aside>
  );
}

function StatusBar() {
  const time = useSyncExternalStore(everyMinute, timeNow, () => "");
  return (
    <div className="sticky top-0 z-20 hidden h-11 items-center justify-between bg-background px-7 text-[14px] font-medium tnum lg:flex" aria-hidden>
      <span className="w-12">{time}</span>
      <span className="size-3 rounded-full bg-[var(--phone-bezel)]" />
      <span className="flex w-12 items-center justify-end gap-1"><Signal className="size-3.5" /><Wifi className="size-3.5" /><BatteryFull className="size-4" /></span>
    </div>
  );
}

export function Stage({ children }: { children: ReactNode }) {
  const path = usePathname();
  const screen = useRef<HTMLDivElement>(null);
  // the phone's screen scrolls by itself: a new page starts at its top, as it would on a phone
  useEffect(() => { screen.current?.scrollTo({ top: 0 }); }, [path]);
  return (
    <div className="lg:min-h-dvh lg:bg-card">
      <div className="lg:mx-auto lg:grid lg:min-h-dvh lg:max-w-[1240px] lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-16 lg:px-12">
        <Guide />
        {/* the phone stays centred in the window while a long guide scrolls past it */}
        <div className="lg:sticky lg:top-0 lg:flex lg:h-dvh lg:items-center lg:self-start">
          <div className="lg:rounded-[52px] lg:bg-[var(--phone-bezel)] lg:p-3 lg:shadow-[0_40px_80px_-32px_rgba(16,26,20,0.45),0_2px_6px_rgba(16,26,20,0.12)]">
            <div ref={screen} className="phone-screen lg:h-[min(844px,calc(100dvh-72px))] lg:w-[390px] lg:overflow-y-auto lg:overscroll-contain lg:rounded-[40px] lg:bg-background">
              <StatusBar />
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
