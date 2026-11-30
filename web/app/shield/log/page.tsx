"use client";
// The results log: every scenario through the real rules, expected against actual, with timings and a score.
import { useState } from "react";
import { CircleCheck, CircleX, Play } from "lucide-react";
import { Big, Card, Screen } from "@/components/shield/ui";
import { runAll } from "@/lib/shield/runner";

const ms = (v: number | null) => (v === null ? "-" : v < 1 ? `${v.toFixed(2)} ms` : `${Math.round(v)} ms`);

export default function Log() {
  const [run, setRun] = useState<ReturnType<typeof runAll> | null>(null);
  return (
    <Screen title="Test results" kicker="Scripted scenarios">
      <p className="text-foreground/85">Three scam calls, a genuine bank call, a family call and three daily tasks.</p>
      <Big tone="primary" icon={<Play className="size-7" aria-hidden />} onClick={() => setRun(runAll())}>Run all scenarios</Big>
      {run && (
        <>
          <Card>
            <p className="font-display text-[56px] leading-none">{run.score}%</p>
            <p className="text-[20px] font-semibold">{run.passed} of {run.total} passed</p>
            <p className="text-[16px] text-muted-foreground">Median time to decide on a warning: {ms(run.medianDetectMs)} (on this device).</p>
          </Card>
          {run.results.map((r) => (
            <Card key={r.id}>
              <p className="flex items-start gap-2 text-[20px] font-medium leading-snug">
                {r.pass ? <CircleCheck className="size-7 shrink-0 text-good" aria-label="Passed" /> : <CircleX className="size-7 shrink-0 text-bad" aria-label="Failed" />}{r.title}
              </p>
              <dl className="mt-2 grid grid-cols-[6.5rem_1fr] gap-x-2 gap-y-1 text-[15px]">
                <dt className="text-muted-foreground">Expected</dt><dd>{r.expected}</dd>
                <dt className="text-muted-foreground">Actual</dt><dd>{r.actual}</dd>
                {r.detectMs !== null && <><dt className="text-muted-foreground">Decided in</dt><dd>{ms(r.detectMs)}</dd></>}
                {r.warnAfterCueMs !== null && <><dt className="text-muted-foreground">After the cue</dt><dd>{r.warnAfterCueMs === 0 ? "on that line" : ms(r.warnAfterCueMs)}</dd></>}
              </dl>
            </Card>
          ))}
          <p className="text-[14px] text-muted-foreground">These are scripted lines, so they show the rules work as designed, not how well they hear real speech. Phrase lists need native-speaker review.</p>
        </>
      )}
    </Screen>
  );
}
