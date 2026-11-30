# Call Shield: scripted scenario results

```bash
cd web && bun run check:shield
```

Without bun installed:

```bash
docker run --rm -v "$PWD/web/lib:/src:ro" oven/bun:1.3.14-slim sh -c "cp -r /src /tmp/lib && bun /tmp/lib/shield/shield.check.ts"
```

The same runner backs the "Run all test scenarios" screen in the app.

| Scenario | Expected | Result |
|---|---|---|
| Scam: fake bank, Kannada with English | High, warned, children called after 10 s of silence | pass |
| Scam: "digital arrest", Hindi | High, warned, children called on yes | pass |
| Scam: account block, Tamil | High, warned, no call | pass |
| Genuine bank call (balance alert) | Low, no warning, no call | pass |
| Family call, Marathi and Hindi | Low, no warning, no call | pass |
| Daily help: auto to the temple | ride, only after a spoken yes | pass |
| Daily help: play a bhajan | track plays | pass |
| Daily help: message the children, Kannada | message, only after a spoken yes | pass |

**8 of 8 pass.** The time to decide on a warning, once the cue line's text is in, is about a millisecond (the command prints the median: 0.4 to 1.4 ms across runs in bun, in Docker, on a laptop; the app shows its own figure on each warning).

## Extra sentence checks

The same command also checks:

- single sentences: **37 scam requests that must warn** and **31 ordinary or safety-advice sentences that must not** (for example "Don't panic, give me the OTP" and "UPI PIN daaliye" must warn; "Bank never asks you to share your OTP", "पिनकी ने बताया…" (a name), "what's the gate code?" and "what is the wifi password?" must not);
- answers to "shall I call your children?": natural yeses in six languages and with a child's name must count; "haan ji boliye", "ok, one minute", "yes, I am fine" and "don't call" in Telugu, Tamil and Malayalam must not; a "no" said deep in a longer sentence to the caller counts as unclear, so the question is asked again;
- the call engine: an unclear word and then silence still calls the children, only a clear "no" stops it, the 10 seconds start only after the question has been said, new pressure after a "no" warns again, and "I am not all right" followed by silence calls them.

Many came from two reviews that found them failing; the rules were then fixed, so they guard against regressions and are **not** an accuracy figure.

## What this does not show

- The lines are **scripted text written by the same team as the rules**, so passing means the rules do what they were written to do. It is not an accuracy figure.
- The timing **excludes speech recognition**, which on a real call is most of the delay before a warning.
- No real calls, no real elders, no background noise. Phrase lists need native-speaker review.
