// "Run all scenarios": plays every scripted scenario through the same engines the live screens use, on a simulated
// clock, and logs expected vs actual, milliseconds, pass or fail.
import { DailyHelp, type Intent } from "./daily";
import { CallEngine, SILENT_ESCALATE_MS, type ShieldEvent } from "./engine";
import { SCENARIOS, type CallScenario, type Scenario, type TaskScenario } from "./scenarios";
import type { Risk } from "./scorer";

export type Result = {
  id: string; title: string; expected: string; actual: string; pass: boolean;
  detectMs: number | null; // compute time from the cue line arriving to the warning decision
  warnAfterCueMs: number | null; // scripted time from the clearest cue to the warning (0 = on that very line)
  events: ShieldEvent[] | string[];
};

const TICK_MS = 250;

export function runCall(s: CallScenario): Result {
  const engine = new CallEngine(s.lang);
  const end = Math.max(...s.lines.map((l) => l.at)) + SILENT_ESCALATE_MS + 2000;
  let next = 0;
  for (let t = 0; t <= end; t += TICK_MS) {
    while (next < s.lines.length && s.lines[next].at <= t) {
      const l = s.lines[next++];
      const events = engine.feed({ who: l.who, text: l.text, t: l.at, tr: l.tr });
      if (events.some((e) => e.type === "ask" && e.question === "askCall")) engine.questionSpoken(l.at); // no voice here: asked at once
    }
    engine.tick(t);
  }
  const warn = engine.events.find((e) => e.type === "warn") as Extract<ShieldEvent, { type: "warn" }> | undefined;
  const esc = engine.events.find((e) => e.type === "escalate") as Extract<ShieldEvent, { type: "escalate" }> | undefined;
  const risk: Risk = engine.risk;
  const cueLine = warn ? s.lines.filter((l) => l.who === "caller" && l.at <= warn.t).at(-1) : undefined;
  const actual = { risk, warned: !!warn, escalated: !!esc, reason: esc?.reason };
  const pass = actual.risk === s.expect.risk && actual.warned === s.expect.warned && actual.escalated === s.expect.escalated
    && (!s.expect.reason || s.expect.reason === actual.reason);
  const fmt = (r: Risk, w: boolean, e: boolean, why?: string) => `${r} · ${w ? "warned" : "no warning"} · ${e ? `children called${why ? ` (${why === "yes" ? "on yes" : "no answer in 10 s"})` : ""}` : "no call"}`;
  return {
    id: s.id, title: s.title,
    expected: fmt(s.expect.risk, s.expect.warned, s.expect.escalated, s.expect.reason),
    actual: fmt(actual.risk, actual.warned, actual.escalated, actual.reason),
    pass,
    detectMs: warn ? warn.detectMs : null,
    warnAfterCueMs: warn && cueLine ? warn.t - cueLine.at : null,
    events: engine.events,
  };
}

export function runTask(s: TaskScenario): Result {
  const help = new DailyHelp(s.lang, ["Nikhil", "Priya"]);
  const steps = s.turns.map((turn) => help.hear(turn));
  const done = steps.find((st) => st.kind === "done") as { action: Intent } | undefined;
  const confirmIdx = steps.findIndex((st) => st.kind === "confirm");
  const doneIdx = steps.findIndex((st) => st.kind === "done");
  const confirmedByVoice = confirmIdx >= 0 && doneIdx > confirmIdx;
  const pass = done?.action === s.expect.action && confirmedByVoice === s.expect.confirmedByVoice;
  const fmt = (a: string, c: boolean) => `${a}${c ? " · after a spoken yes" : ""}`;
  return {
    id: s.id, title: s.title, pass,
    expected: fmt(s.expect.action, s.expect.confirmedByVoice),
    actual: done ? fmt(done.action, confirmedByVoice) : `not done (${steps.at(-1)?.kind})`,
    detectMs: null, warnAfterCueMs: null,
    events: steps.map((st) => `${st.kind}: ${st.text}`),
  };
}

export const runOne = (s: Scenario): Result => (s.kind === "call" ? runCall(s) : runTask(s));

export function runAll() {
  const results = SCENARIOS.map(runOne);
  const passed = results.filter((r) => r.pass).length;
  const detect = results.map((r) => r.detectMs).filter((x): x is number => x !== null).sort((a, b) => a - b);
  const median = detect.length ? detect[Math.floor(detect.length / 2)] : null;
  return { results, passed, total: results.length, score: Math.round((passed / results.length) * 100), medianDetectMs: median };
}
