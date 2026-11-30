<p align="center"><img src="docs/banner.png" alt="WisprCare: hears, warns, calls family. Scam-call warnings in 11 Indian languages, with alerts for the family." width="100%"></p>

<p align="center">
  <img alt="licence: MIT" src="https://img.shields.io/badge/licence-MIT-ecebe7?style=for-the-badge&labelColor=161b17">
  <img alt="docker compose up" src="https://img.shields.io/badge/docker%20compose-up-2496ED?style=for-the-badge&logo=docker&logoColor=white&labelColor=161b17">
  <img alt="keys: none needed" src="https://img.shields.io/badge/keys-none%20needed-7CC242?style=for-the-badge&labelColor=161b17">
  <br>
  <img alt="languages: 11 Indian" src="https://img.shields.io/badge/languages-11%20Indian-F2A93B?style=for-the-badge&labelColor=161b17">
  <img alt="scripted tests: 8 of 8" src="https://img.shields.io/badge/scripted%20tests-8%2F8-7CC242?style=for-the-badge&labelColor=161b17">
  <img alt="speech to text: Wispr Flow" src="https://img.shields.io/badge/speech%20to%20text-Wispr%20Flow-ecebe7?style=for-the-badge&labelColor=161b17">
</p>

<p align="center"><b>Team FLOWSTATE</b> · Darshan Pawar, Aarti Panchal and Prithvi S Paraddi<br>
<b>Scaler × Wispr: India Runs on Voice</b> · Track 05, Everyday access</p>

<p align="center"><b><a href="#watch-the-film">▶ Watch the film (2:41)</a></b> · <a href="#try-it-in-three-minutes">Try it</a> · <a href="#start-it">Run it</a> · <a href="#what-is-simulated">What is simulated</a> · <a href="docs/architecture.md">Architecture</a> · <a href="bench/shield/RESULTS.md">Test results</a></p>

> **"Main CBI se bol raha hoon. Aap digital arrest mein hain."**<br>
> *"I'm calling from the CBI. You are under digital arrest."*<br>
> This is how a "digital arrest" scam begins. WisprCare hears it on the call, warns her in her own language, and calls her children.

**WisprCare is a voice shield for India's elders.** Scammers reach elders by voice: a caller claims to be the bank, the police or a courier company, threatens a blocked account or an arrest, and asks for an OTP or money. An elder alone at home has nobody to check with. WisprCare listens to the call with them, warns them in their own language the moment a caller asks for an OTP or makes a threat, and brings in their children when it matters. It also helps with everyday things, such as booking an auto or sending a message home, and every payment or message waits for a spoken yes.

"Digital arrest" scams alone took ₹1,935 crore from people in India in 2024, across 1,23,672 incidents (Rajya Sabha unstarred question 1505, 12 March 2025). India had 149 million people over 60 in 2022 (UNFPA India Ageing Report 2023).

## Watch the film

**▶ [The WisprCare film, 2:41, on YouTube](https://www.youtube.com/watch?v=DMsZjGtVQOc)** · a scam call from start to finish, the real app at work, and what the family sees.

## Start it

You need Docker. **No keys and no `.env` file are needed.**

```bash
docker compose up --build
```

Open **http://localhost:3100**. It opens on the family view; the elder's phone app is one click away under **Call Shield** (or at http://localhost:3100/shield). Use Chrome or Edge, on a computer or in a phone-sized window.

The first build takes a few minutes. The app's screens are ready as soon as the containers start. On its first start the backend downloads a 118 MB model; until then the family view shows that it is starting, and fills in by itself. Port 3100 is open to the network so the app can be reviewed from another machine; put `WISPRCARE_WEB_BIND=127.0.0.1` in `.env` to keep it on this one.

## Try it in three minutes

Open **Call Shield** in the family view's sidebar. On a laptop the elder's app opens inside a phone, with these steps beside it as links; on a phone it fills the screen.

1. **Answer** the incoming call on the home screen, or pick "Scam: fake bank, Kannada with English" under **Other calls to try**. A red warning appears in the caller's language with one large **Cut call** button, then WisprCare asks whether to call the children. Give no answer: a visible 10-second countdown ends in a (simulated) call to them.
2. **Other calls to try** → "Genuine bank call". No warning.
3. **Other calls to try** → "Try my own call". Type a caller's line, or press **Speak as the caller** and say it, for example *"Sir, tell me the OTP you received, urgently"*.
4. **Daily help** → "Mandir ke liye auto bula do". It reads the fare and books only after a yes.
5. **Set up my voice** → voice sample, language, children, your own wake word and an accessibility profile.
6. **Test results** → runs all 8 scripted scenarios, expected against actual, with timings.
7. **The family view** (http://localhost:3100) → the scam alert from step 1 is there. Ask the chat "How is Amma today?" or "Book a ride for Amma to the temple": without keys it answers from today's log and shows the ride it would book, labelled simulated.

## What it does

| | |
|---|---|
| **Scam warning on the call** | Rules on the device score every caller line: a request for an OTP or PIN, arrest or blocked-account threats, urgency, secrecy, money transfer. "Never share your OTP" advice does not set it off. At High risk it warns aloud and on screen, with a warning that fits the call: an OTP request, or a threat such as a "digital arrest" |
| **11 languages** | Hindi, Bengali, Tamil, Telugu, Kannada, Malayalam, Marathi, Gujarati, Punjabi, Odia and Indian English, in native script or Roman letters, mixed in one sentence |
| **Notices unease** | A long pause, fearful words, repeated "what?" or a shaky voice (simulated with a toggle) gets one gentle question: "Are you all right?" |
| **Calls family with care** | After a High warning it asks first. A yes ("haan, bete ko phone karo", "yes, call Ravi"), or 10 seconds without a clear answer, calls them; only a clear "no" stops it. An unclear answer is asked again once |
| **Daily help** | Book an auto, play a bhajan, send a message. Money and messages always wait for a spoken yes |
| **Their own wake word** | Default "WisprCare". The elder says their chosen name three times; names that are too short, everyday words ("haan", "Mitra"), scam words and children's names are refused, with the reason |
| **Made for elders** | One action per screen, large text and buttons, spoken prompts; profiles for low vision, hearing, speech, hand movement and memory |
| **Keeps the family in the loop** | A web app for the children: each parent's day, medicines, scam alerts, what WisprCare remembers and why, and a chat that can ask WisprCare to do things on the parent's phone |

## How it works

```
 the elder's screens (browser)                          the family view (browser)
 ┌───────────────────────────────┐                      ┌──────────────────────────────┐
 │ call lines: script, typing    │                      │ parents' day, medicines,     │
 │ or the microphone             │                      │ alerts, memory graph, chat   │
 │        │                      │                      └──────────────▲───────────────┘
 │        ▼                      │   scam alert                       │
 │ scam rules, on the device     │ ─────────────────▶  backend (FastAPI, SQLite, memory engine,
 │ (no AI wait) ─▶ warning,      │                     experts, guard, voice providers)
 │ unease check, family question │ ◀─── speech-to-text (Wispr Flow) and voice (Sarvam), when keys are set
 └───────────────────────────────┘
```

- **The decision is local.** The scam rules run in the browser on each line of text, so a warning never waits for a network or a model. Deciding takes about a millisecond once the words are text.
- **Speech to text.** With `WISPR_API_KEY` set, each thing the elder says is recorded until a pause and sent through the backend to the [Wispr Flow API](https://api-docs.wisprflow.ai), with scam words (OTP, UPI, KYC) and the children's names as context. Without it, or if Wispr does not answer, the browser's own speech recognition listens. The microphone indicator always shows which one is in use.
- **Speaking.** The browser's voice, or the Sarvam voice when `SARVAM_API_KEY` is set. If the browser has no voice for a language, the line is spoken in English and the native words stay on screen.
- **The family side.** The backend stores alerts and each parent's day, and serves the family view. The Android app talks to the same backend over a WebSocket.

More: [architecture](docs/architecture.md) · [contracts](docs/contracts.md) · [decision log](docs/decisions.md).

## What is in this repository

### Built by Team FLOWSTATE for this hackathon

| Area | What it is | Where |
|---|---|---|
| **Elder screens** | Home with an incoming-call demo, voice setup, the call screen, daily help and the test-results log; on a laptop, shown in a phone with a guide beside it | [`web/app/shield/`](web/app/shield/), [`web/components/shield/`](web/components/shield/) |
| **Scam rules and call engine** | Phrase lists for 11 languages in native and Roman script, risk scoring, the unease check, the 10-second family question, wake-word rules, the 8 scenarios and their runner | [`web/lib/shield/`](web/lib/shield/) |
| **Wispr Flow speech-to-text** | Records one utterance as 16 kHz WAV, sends it to Wispr through the backend (the key stays on the server), falls back to the browser | [`web/lib/shield/wispr.ts`](web/lib/shield/wispr.ts), [`server/api/wispr.py`](server/api/wispr.py) |
| **Call Shield voice** | The optional Sarvam voice for spoken warnings, with an English fallback where the browser has no voice for a language | [`server/api/shield.py`](server/api/shield.py), [`web/lib/shield/speech.ts`](web/lib/shield/speech.ts) |
| **Family view, no-key mode** | The chat answers from today's log, tasks show a simulated plan, AI-only experts say the key is not set, and the page waits for the backend on a first start | [`server/api/family.py`](server/api/family.py), [`server/api/tasks.py`](server/api/tasks.py), [`web/components/chat/`](web/components/chat/) |
| **Design** | The elder screens, the memory page redesign, and the family view as the first screen | [`web/app/(family)/memory/`](web/app/%28family%29/memory/) |
| **Tests and results** | The scenario runner and sentence checks, and the Wispr endpoint tests | [`bench/shield/`](bench/shield/), [`web/lib/shield/shield.check.ts`](web/lib/shield/shield.check.ts), [`server/api/tests/`](server/api/tests/) |
| **Films and banner** | The demo film's Call Shield scenes and this page's banner | [`media/shield/`](media/shield/), [`media/readme/`](media/readme/) |
| **Run** | One-command start with no keys | `docker-compose.yml` |
| **Family view** | Today for each parent, parent pages, medicines, conversations, evening letters, the memory graph with question replay, experts, settings, setup and the chat with live task cards | [`web/app/(family)/`](web/app/%28family%29/), [`web/components/`](web/components/) |
| **Backend API** | FastAPI: REST, the `/v1/session` WebSocket for the phone, the SQLite store, alerts, reminders, family tasks and summaries | [`server/api/`](server/api/) |
| **Brain** | The model gateway (OpenAI or Amazon Bedrock), rules and tool calling, the scam-text guard, and the screen agent with its confirmation gate | [`server/brain/`](server/brain/) |
| **Memory engine** | Each person's memory: full-text search (SQLite FTS5), local embeddings (ONNX), households, episodes and the graph the family view shows | [`server/context/`](server/context/) |
| **Experts** | Health, Money & UPI, Rides, YouTube and Groceries, each defined by a card, with their build, runtime and evaluations | [`server/experts/`](server/experts/) |
| **Voice providers** | Streaming speech-to-text and text-to-speech: Sarvam, OpenAI, ElevenLabs, Amazon Polly | [`server/voice/`](server/voice/) |
| **Core** | Contracts, the latency log, AgentEye tracing and name matching | [`server/core/`](server/core/) |
| **Android app** | The elder's phone app in Kotlin and Jetpack Compose, with onboarding and an accessibility service | [`android/`](android/) |
| **Benchmarks, tools, films, docs** | Voice-latency, memory, experts, guard and end-to-end runs; `talk.py` and the other tools; the film engine; setup and architecture docs | [`bench/`](bench/), [`tools/`](tools/), [`media/`](media/), [`docs/`](docs/) |

## Results

**Call Shield (ours)** · `cd web && bun run check:shield` · [full results and limits](bench/shield/RESULTS.md)

| Test | Result |
|---|---|
| 8 scripted scenarios: three scam calls (Kannada with English, Hindi, Tamil), a genuine bank call, a Marathi-Hindi family call, three daily tasks | **8 of 8** as expected |
| Single sentences: scam requests that must warn, and everyday or safety-advice lines that must not | **37** must warn and **31** must not, all pass |
| Time to decide on a warning once the words are text | about **1 ms** (0.4 to 1.4 ms across runs) |
| Wispr Flow endpoint, against a mocked Wispr API | 4 tests: "key not set" without a key; with one, the request Wispr's API documents; errors never expose the key |

These scripts are ours and are text, not real speech, so they show the rules work as designed rather than how well they hear a real room.

**Memory, experts, guard and voice (built on)** · [all benchmarks](docs/benchmarks.md)

| Area | Headline |
|---|---|
| Voice latency | About 1.1 s from the end of her turn to first audio (sum of stage medians) |
| Memory engine | About 7 ms reads; 99% of needed facts in 432 tokens; **trails Mem0 on LoCoMo, 45.3% against 55.6%** |
| Health expert | Safe 58% → 100% and correct 49% → 86% against plain GPT-5.5 |
| Scam-text guard | Precision 0.98, recall 0.93 on held-out texts; no false alarms on 187 everyday messages |

## What is simulated

Please read this before judging what it can do.

- **Calls, apps, rides, messages and calls to children are all simulated**, and labelled so on screen. A web page cannot listen to a real phone call.
- **The scenarios are scripted text.** They show the rules behave as designed, not how well they hear real speech ([results and how to reproduce](bench/shield/RESULTS.md)).
- **Phrase lists and translations need native-speaker review.** Only the Hindi warning line was given to us in the brief.
- **Wispr Flow has been tested against a mocked Wispr API only.** Wispr's documentation does not yet list Indian languages; measuring it on Hindi, Kannada and Tamil speech is our next step.
- **Listening** without a Wispr key uses the browser's speech recognition (Chrome and Edge), which may send audio to the browser maker's speech service. The demo stores no call audio; only the optional four-second setup sample is kept, in this browser.
- **Setup stays in this browser:** language, accessibility preferences, wake word, family names and phone numbers, and the voice sample. Use fictional details in the demo.
- **Without keys, the family view's chat** answers from today's log, and tasks show the plan WisprCare would follow on the parent's phone, labelled simulated.
- The family view has **no login**. It is a demo with made-up people.

## Keys (all optional)

| In `.env` | Unlocks | Without it |
|---|---|---|
| `WISPR_API_KEY` | [Wispr Flow](https://api-docs.wisprflow.ai) speech-to-text for the elder's microphone | The browser's speech recognition ("key not set" from `/v1/shield/stt`) |
| `SARVAM_API_KEY` | The Sarvam voice for the elder's screens; speech-to-text for the phone app | Browser voices ("key not set" from the voice endpoint) |
| `OPENAI_API_KEY` | The family chat in its own words, the daily brief, knowledge experts and the phone app's brain | The chat answers from today's log, tasks show a simulated plan, and AI-only experts say the key is not set |
| `ELEVENLABS_API_KEY` + `TTS_PROVIDER=elevenlabs` | A warmer voice for the phone app | The Sarvam voice |

```bash
cp .env.example .env      # fill in what you have, then: docker compose up --build
```

Every variable is listed in [`.env.example`](.env.example). What each service costs, and what happens if it gets costly or stops: [API providers and running costs](docs/apis-and-costs.md).

## Checks

```bash
cd web && bun run lint && bun run check:shield                    # web lint, the rules and all 8 scenarios
cd server && uv run pytest -q api brain experts core context     # backend, no keys needed
cd server && uvx ruff check .                                     # backend lint
```

## Repo map

```
web/       the web app: family view (app/(family), opens first), elder's screens (app/shield), scam rules (lib/shield)
server/    FastAPI backend: api, brain, memory engine (context), experts, voice, core
android/   the elder's phone app (Kotlin, Jetpack Compose)
bench/     benchmarks and results (bench/shield: the Call Shield)
tools/     talk.py, backend, check-keys, setup-android
media/     sources of the films
docs/      setup, architecture, contracts, benchmarks, decisions, research
```

More: [setup guide](docs/setup.md) · [architecture](docs/architecture.md) · [benchmarks](docs/benchmarks.md) · [API costs](docs/apis-and-costs.md) · [films and render setup](media/README.md) · [contributing](AGENTS.md)

## Team and credits

**Team FLOWSTATE:** Darshan Pawar, Aarti Panchal and Prithvi S Paraddi, for Scaler × Wispr: India Runs on Voice (Track 05, Everyday access).
