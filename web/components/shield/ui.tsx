"use client";
// Building blocks for the elder's screens, in the family app's brand (forest ink, one apple green, Instrument Serif
// headings), scaled up for older eyes and hands: every target at least 64 px, text 20 px or more. The chrome stays
// quiet (no glows, no coloured shadows) so the two moments that matter carry the colour: the incoming call and the
// red warning. Radii: 16 for controls, 20 for cards, 28 for the moments.
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ArrowLeft, ChevronRight, Mic, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SpeechMode } from "@/lib/shield/speech";

const PRESS = "transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97]";

export function Screen({ title, kicker, back = true, chip, children }: { title: string; kicker?: string; back?: boolean; chip?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[540px] flex-col gap-4 px-5 pb-12 pt-5 text-[20px] leading-snug">
      <header className="flex items-center gap-3 pb-2">
        {back && (
          <Link href="/shield" aria-label="Back to home" className={cn("grid size-16 shrink-0 place-items-center rounded-full bg-card ring-1 ring-border hover:bg-secondary", PRESS)}>
            <ArrowLeft className="size-7" aria-hidden />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          {kicker && <p className="truncate text-[15px] text-muted-foreground">{kicker}</p>}
          <h1 className="font-display text-[36px] leading-[1.05]">{title}</h1>
        </div>
        {chip}
      </header>
      {children}
    </main>
  );
}

const TONES = {
  primary: "bg-primary text-primary-foreground hover:bg-[#71b53a]",
  plain: "bg-card text-foreground ring-1 ring-border hover:bg-secondary",
  danger: "bg-[#b3261e] text-white hover:bg-[#9f2019]",
} as const;

export function Big({ tone = "plain", icon, className, children, ...props }: ComponentProps<"button"> & { tone?: keyof typeof TONES; icon?: ReactNode }) {
  return (
    <button type="button" {...props}
      className={cn("flex min-h-16 w-full items-center justify-center gap-3 rounded-[16px] px-5 py-3 text-[22px] font-semibold disabled:opacity-40 aria-pressed:ring-2 aria-pressed:ring-foreground", PRESS, TONES[tone], className)}>
      {icon}<span>{children}</span>
    </button>
  );
}

/** A grouped list: rows of one height in one card, divided by hairlines, so they read as one block. */
export const Rows = ({ label, children }: { label: string; children: ReactNode }) => (
  <ul aria-label={label} className="divide-y divide-border overflow-hidden rounded-[20px] bg-card ring-1 ring-border">{children}</ul>
);

type RowProps = { icon: ReactNode; title: ReactNode; hint?: ReactNode; chevron?: boolean };
const rowClass = "flex min-h-20 w-full items-center gap-4 px-4 py-3 text-left transition-colors duration-150 ease-[var(--ease-out)] hover:bg-secondary active:bg-secondary";
function RowBody({ icon, title, hint, chevron = true }: RowProps) {
  return (
    <>
      <span className="grid w-8 shrink-0 place-items-center text-muted-foreground" aria-hidden>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[20px] font-medium leading-tight">{title}</span>
        {hint && <span className="mt-1 block text-[16px] leading-snug text-muted-foreground">{hint}</span>}
      </span>
      {chevron && <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
    </>
  );
}
export const RowLink = ({ href, ...row }: RowProps & { href: string }) => <li><Link href={href} className={rowClass}><RowBody {...row} /></Link></li>;
export const RowButton = ({ onClick, ...row }: RowProps & { onClick: () => void }) => <li><button type="button" onClick={onClick} className={rowClass}><RowBody chevron={false} {...row} /></button></li>;

const MODE_LABEL: Record<SpeechMode, string> = { "Live speech": "Sarvam voice", "Browser speech": "Browser voice", "Scripted demo audio": "Text only" };

export function StatusChip({ mode }: { mode: SpeechMode }) {
  return (
    <span className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-[10px] px-3 text-[14px] text-muted-foreground ring-1 ring-border">
      <Volume2 className="size-4" aria-hidden />{MODE_LABEL[mode] ?? mode}
    </span>
  );
}

export const Simulated = ({ children = "Simulated" }: { children?: ReactNode }) => (
  <span className="inline-block rounded-[6px] bg-highlight-bg px-2 py-0.5 text-[14px] font-medium text-warn">{children}</span>
);

/** The signature: three steps, Low, Medium, High. Red fills all three only when it is a scam. */
export function RiskMeter({ risk }: { risk: string }) {
  const level = Math.max(0, RISKS.indexOf(risk as Risk));
  const fill = level === 2 ? "bg-[#b3261e]" : level === 1 ? "bg-warn-dot" : "bg-good-dot";
  return (
    <div>
      <div className="grid grid-cols-3 gap-1.5" aria-hidden>
        {RISKS.map((r, i) => <span key={r} className={cn("h-3 rounded-full transition-colors duration-500 ease-[var(--ease-out)]", i <= level ? fill : "bg-secondary")} />)}
      </div>
      <div className="mt-1.5 grid grid-cols-3 text-[14px] text-muted-foreground" aria-hidden>
        {RISKS.map((r, i) => <span key={r} className={cn(i === 1 && "text-center", i === 2 && "text-right", i === level && RISK_TEXT[level])}>{r}</span>)}
      </div>
    </div>
  );
}
type Risk = (typeof RISKS)[number];
const RISKS = ["Low", "Medium", "High"] as const;
const RISK_TEXT = ["font-medium text-good", "font-medium text-warn", "font-semibold text-bad"];
export const riskText = (risk: string) => RISK_TEXT[Math.max(0, RISKS.indexOf(risk as Risk))];

/** ears: who turns her speech into text (Wispr Flow, or the browser's speech recognition). */
export function MicOn({ on, label, ears }: { on: boolean; label?: string; ears?: string | null }) {
  if (!on) return null;
  return (
    <p role="status" className="flex items-center gap-3 rounded-[16px] bg-good-bg px-4 py-3 text-[18px] font-medium text-good ring-1 ring-primary/40">
      <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
        <span className="absolute inset-0 animate-ping rounded-full bg-primary/50 motion-reduce:animate-none" aria-hidden />
        <Mic className="relative size-5" aria-hidden />
      </span>
      <span className="min-w-0">
        {label ?? "Microphone is on. Listening."}
        {ears && <span className="block text-[14px] font-normal text-good/80">Speech to text: {ears}</span>}
      </span>
    </p>
  );
}

export const Note = ({ children }: { children: ReactNode }) => (children ? <p role="status" className="rounded-[16px] bg-warn-bg px-4 py-3 text-[16px] text-warn">{children}</p> : null);

export const Card = ({ className, children }: { className?: string; children: ReactNode }) => <section className={cn("rounded-[20px] bg-card p-5 ring-1 ring-border", className)}>{children}</section>;
