// The call engine: one speaker call, line by line. It scores the caller, watches the elder for uneasiness, decides
// when to warn, when to ask, and when to call the children. Pure logic on a clock you pass in, so the live screen
// and the results log run exactly the same rules.
import type { Lang } from "./languages";
import { say } from "./messages";
import type { Category } from "./phrases";
import { asksTranslation, findCues, isConfused, isFearful, riskOf, yesNo, type Cue, type Risk } from "./scorer";

export type Who = "elder" | "caller";
export type Line = { who: Who; text: string; t: number; loud?: boolean; tr?: string };
export type Profile = "none" | "blind" | "hearing" | "speech" | "hands" | "memory";

export type ShieldEvent =
  | { type: "risk"; t: number; risk: Risk; cues: Cue[] }
  | { type: "warn"; t: number; text: string; detectMs: number; cues: Cue[]; repeat?: boolean }
  | { type: "ask"; t: number; question: "areYouOk" | "askCall"; text: string; why: string }
  | { type: "say"; t: number; text: string }
  | { type: "translate"; t: number; text: string }
  | { type: "countdown"; t: number; secondsLeft: number }
  | { type: "escalate"; t: number; reason: "yes" | "silent"; summary: string };

export const PAUSE_MS = 4000; // an elder silent this long after the caller speaks: one gentle check
export const SILENT_ESCALATE_MS = 10000; // after a High warning, 10 s without a clear answer calls the children
const QUESTION_FALLBACK_MS = 15000; // if the voice never reports that the question ended, start counting anyway
const REPEAT_WARNING_MS = 15000; // memory-loss profile: the short warning again after a "no", until the call ends
const ASK_EXPIRES_MS = 30000; // a yes long after the question is not an answer to it
const MAX_RESTARTS = 2; // an unclear answer asks again and restarts the 10 s, at most this often

export class CallEngine {
  readonly events: ShieldEvent[] = [];
  readonly lines: Line[] = [];
  private categories = new Set<Category>();
  private cues: Cue[] = [];
  risk: Risk = "Low";
  warnedAt: number | null = null;
  escalated = false;
  ended = false;
  shaky = false;
  private pending: "areYouOk" | "askCall" | null = null;
  private askedOk = false;
  private lastCallerT: number | null = null;
  private confused = 0;
  private lastWarnT = 0;
  private askedAt = 0;
  private counting = false; // a High warning asked "shall I call your children?" and no clear answer has come
  private countFrom: number | null = null; // when the 10 s started (null: the question is still being spoken)
  private restarts = 0;

  /** names: the children's names, so "yes, call Ravi" counts as a yes. */
  constructor(readonly lang: Lang, readonly profile: Profile = "none", readonly names: string[] = []) {}

  private emit(e: ShieldEvent) { this.events.push(e); return e; }

  /** Feed one transcript line; returns the events it caused. */
  feed(line: Line): ShieldEvent[] {
    if (this.ended) return [];
    const before = this.events.length;
    this.lines.push(line);
    if (line.who === "caller") this.caller(line);
    else this.elder(line);
    return this.events.slice(before);
  }

  private caller(line: Line) {
    const t0 = performance.now();
    this.lastCallerT = line.t;
    const found = findCues(line.text);
    if (!found.length) return;
    const knownBefore = this.categories.size;
    for (const c of found) { this.categories.add(c.category); this.cues.push(c); }
    const { risk } = riskOf(this.categories);
    if (risk !== this.risk) {
      this.risk = risk;
      this.emit({ type: "risk", t: line.t, risk, cues: [...this.cues] });
    }
    if (risk !== "High" || this.escalated) return;
    // the first High warning; or, after she said "no", a new kind of pressure (a threat, a money demand): warn and ask again
    const again = this.warnedAt !== null && !this.counting && this.categories.size > knownBefore;
    if (this.warnedAt === null || again) this.warn(line.t, performance.now() - t0, again ? "new scam cue after a no" : "high scam risk");
  }

  private warn(t: number, detectMs: number, why: string) {
    this.warnedAt = t;
    this.counting = true;
    this.countFrom = null;
    this.restarts = 0;
    this.lastWarnT = t;
    this.pending = null; // the warning outranks any gentle question
    this.emit({ type: "warn", t, text: say(this.categories.has("otp") ? "warning" : "warningThreat", this.lang), detectMs, cues: [...this.cues] });
    this.ask("askCall", t, why);
  }

  private elder(line: Line) {
    this.lastCallerT = null;
    if (asksTranslation(line.text)) {
      const last = [...this.lines].reverse().find((l) => l.who === "caller");
      this.emit({ type: "translate", t: line.t, text: last ? last.tr ?? last.text : "" });
      return;
    }
    if (this.pending && !this.counting && line.t - this.askedAt > ASK_EXPIRES_MS) this.pending = null;
    const answer = yesNo(line.text, this.names, this.pending === "areYouOk");
    if (this.pending === "askCall" && answer) {
      this.pending = null;
      this.counting = false;
      if (answer === "yes") this.escalate("yes", line.t);
      else this.emit({ type: "say", t: line.t, text: say("okThen", this.lang) });
      return;
    }
    if (this.counting) { // words, but no clear yes or no: ask once more; silence still calls the children
      if (this.restarts < MAX_RESTARTS) { this.restarts += 1; this.ask("askCall", line.t, "unclear answer"); this.countFrom = null; }
      return;
    }
    if (this.pending === "areYouOk" && (answer || isFearful(line.text))) {
      this.pending = null;
      if (answer === "yes" && !isFearful(line.text)) this.emit({ type: "say", t: line.t, text: say("okThen", this.lang) });
      else { // not all right: ask to call the children, and count down as after a warning
        this.counting = true;
        this.countFrom = null;
        this.restarts = 0;
        this.ask("askCall", line.t, "said they are not all right");
      }
      return;
    }
    if (isConfused(line.text)) this.confused += 1;
    const why = isFearful(line.text) ? "fearful words" : line.loud ? "raised voice" : this.shaky ? "shaky voice" : this.confused >= 2 ? "repeated confusion" : null;
    if (why) this.uneasy(line.t, why);
  }

  private uneasy(t: number, why: string) {
    if (this.askedOk || this.pending || this.escalated) return;
    this.askedOk = true;
    this.ask("areYouOk", t, why);
  }

  private ask(question: "areYouOk" | "askCall", t: number, why: string) {
    this.pending = question;
    this.askedAt = t;
    this.emit({ type: "ask", t, question, text: say(question, this.lang), why });
  }

  private escalate(reason: "yes" | "silent", t: number) {
    if (this.escalated) return;
    this.escalated = true;
    this.pending = null;
    this.emit({ type: "say", t, text: say("calling", this.lang) });
    this.emit({ type: "escalate", t, reason, summary: this.summary(reason) });
  }

  /** The live screen has finished saying "shall I call your children?": the 10 seconds start now. */
  questionSpoken(t: number) { if (this.counting && this.countFrom === null) this.countFrom = t; }

  /** The elder said a yes or no we could not make out; the screen asks "is that right?". Restart the 10 s. */
  heard(t: number) {
    if (this.counting && this.restarts < MAX_RESTARTS) { this.restarts += 1; this.countFrom = t; }
  }

  /** Short summary for the children: what was asked for, and why we called. */
  summary(reason: "yes" | "silent"): string {
    const asked = [...new Set(this.cues.map((c) => c.category))];
    const words: Record<Category, string> = { otp: "an OTP or PIN", threat: "threats of arrest or a blocked account", urgency: "pressure to act now", secrecy: "a demand for secrecy", money: "a money transfer" };
    const what = asked.length ? `The caller asked for ${asked.map((c) => words[c]).join(", ")}.` : "The elder seemed uneasy on a call.";
    const why = reason === "yes" ? "They asked for you to be called."
      : this.warnedAt !== null ? "They gave no clear answer for 10 seconds after a high-risk warning."
      : "They said they were not all right, then gave no clear answer for 10 seconds.";
    return `Possible scam call (risk ${this.risk}). ${what} ${why}`;
  }

  /** Advance the clock: pauses, the 10-second silence after a warning, the repeated warning for memory loss. */
  tick(t: number): ShieldEvent[] {
    if (this.ended || this.escalated) return [];
    const before = this.events.length;
    const from = this.countFrom ?? this.askedAt + QUESTION_FALLBACK_MS;
    if (this.counting && t >= from) { // after a warning, or after "I am not all right"
      const quiet = t - from;
      const left = Math.max(0, Math.ceil((SILENT_ESCALATE_MS - quiet) / 1000));
      const last = [...this.events].reverse().find((e) => e.type === "countdown") as { secondsLeft: number } | undefined;
      if (!last || last.secondsLeft !== left) this.emit({ type: "countdown", t, secondsLeft: left });
      if (quiet >= SILENT_ESCALATE_MS) this.escalate("silent", t);
    }
    if (this.warnedAt !== null) {
      if (this.profile === "memory" && !this.counting && !this.escalated && t - this.lastWarnT >= REPEAT_WARNING_MS) {
        this.lastWarnT = t;
        this.emit({ type: "warn", t, text: say(this.categories.has("otp") ? "warning" : "warningThreat", this.lang), detectMs: 0, cues: [...this.cues], repeat: true });
      }
    } else if (this.lastCallerT !== null && t - this.lastCallerT >= PAUSE_MS && this.lines.length > 1) {
      this.lastCallerT = null;
      this.uneasy(t, "long pause");
    }
    return this.events.slice(before);
  }

  end() { this.ended = true; }
}
