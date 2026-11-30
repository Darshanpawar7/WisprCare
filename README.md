<p align="center">
  <a href="https://www.youtube.com/watch?v=DMsZjGtVQOc"><img src="docs/banner.png" alt="WisprCare: hears, warns, calls family. Scam-call warnings in 11 Indian languages, with alerts for the family." width="100%"></a>
</p>

<p align="center">
  <img alt="licence: MIT" src="https://img.shields.io/badge/licence-MIT-ecebe7?style=for-the-badge&labelColor=161b17">
  <img alt="docker compose up" src="https://img.shields.io/badge/docker%20compose-up-2496ED?style=for-the-badge&logo=docker&logoColor=white&labelColor=161b17">
  <img alt="keys: none needed" src="https://img.shields.io/badge/keys-none%20needed-7CC242?style=for-the-badge&labelColor=161b17">
  <br>
  <img alt="languages: 11 Indian" src="https://img.shields.io/badge/languages-11%20Indian-F2A93B?style=for-the-badge&labelColor=161b17">
  <img alt="scripted tests: 8 of 8" src="https://img.shields.io/badge/scripted%20tests-8%2F8-7CC242?style=for-the-badge&labelColor=161b17">
  <img alt="speech to text: Wispr Flow" src="https://img.shields.io/badge/speech%20to%20text-Wispr%20Flow-ecebe7?style=for-the-badge&labelColor=161b17">
</p>

<p align="center">
  <b><a href="https://www.youtube.com/watch?v=DMsZjGtVQOc">▶ Watch the film (2:41)</a></b>
  &nbsp;·&nbsp; <a href="#try-it-in-three-minutes">Try it</a>
  &nbsp;·&nbsp; <a href="#by-the-numbers">By the numbers</a>
  &nbsp;·&nbsp; <a href="#how-it-works">How it works</a>
  &nbsp;·&nbsp; <a href="#run-it-yourself">Run it</a>
  &nbsp;·&nbsp; <a href="docs/architecture.md">Architecture</a>
  &nbsp;·&nbsp; <a href="docs/benchmarks.md">Benchmarks</a>
</p>

<br>

> **"Main CBI se bol raha hoon. Aap digital arrest mein hain."**<br>
> *"I'm calling from the CBI. You are under digital arrest."*<br>
> This is how a "digital arrest" scam begins. WisprCare hears it on the call, warns her in her own language, and calls her children.

**WisprCare is a voice shield for India's elders.** Scammers reach elders by voice: a caller claims to be the bank, the police or a courier company, threatens a blocked account or an arrest, and asks for an OTP or money. An elder alone at home has nobody to check with. WisprCare listens to the call with them, warns them in their own language the moment a caller asks for an OTP or makes a threat, and brings in their children when it matters. It also helps with everyday things—booking an auto, playing a bhajan, checking medicines, or sending a message home—and every payment or message waits for a spoken yes.

"Digital arrest" scams alone took ₹1,935 crore from people in India in 2024, across 1,23,672 incidents (Rajya Sabha unstarred question 1505, 12 March 2025). India had 149 million people over 60 in 2022 (UNFPA India Ageing Report 2023).

<br>

## What it does

<table>
<tr>
<th width="50%" align="left">On her phone, by voice (Call Shield)</th>
<th width="50%" align="left">For the family, in the Family View</th>
</tr>
<tr valign="top">
<td>

- **Warns on the call:** scores every caller line on-device for OTP/PIN requests, arrest or blocked-account threats, urgency, secrecy and money transfers; *"never share your OTP"* advice does not set it off
- **11 Indian languages:** Hindi, Bengali, Tamil, Telugu, Kannada, Malayalam, Marathi, Gujarati, Punjabi, Odia and Indian English, in native script or Roman letters, even mixed in one sentence
- **Notices unease:** a long pause, fearful words, repeated *"what?"* or a shaky voice gets one gentle check: *"Are you all right?"*
- **Calls family with care:** asks first after a High warning; a spoken yes or 10 seconds of silence calls the children, while only a clear *"no"* stops it
- **Daily help:** book an auto, play a bhajan, or message family—money and messages always wait for a spoken yes
- **Their own wake word & accessibility:** elder records their chosen wake word three times; large single-action screens with profiles for low vision, hearing, speech, hand movement and memory

</td>
<td>

- **Her day** on one screen: doses, conversations, scam alerts and a daily brief
- **Memory:** a live graph of what WisprCare remembers about each parent and why
- **Ask:** *"How is Amma today?"* answers from today's log (or with an LLM when keys are set)
- **Tasks:** send a medicine reminder or book her a ride from the family side, with live task cards
- **Alerts:** scam warnings, missed doses and red-flag health alerts pushed straight to the family view
- **No-key demo mode:** runs out of the box locally with simulated calls, rides and replies—no accounts or deployment needed

</td>
</tr>
</table>

<img src="docs/wisprcare-phone.jpg" alt="Four screens of WisprCare Call Shield: a scam call warned in Hindi with a Cut Call button, an unease check-in with a 10-second countdown, daily auto booking awaiting a yes, and 11-language wake-word setup." width="100%">

<img src="docs/wisprcare-family.jpg" alt="WisprCare Family View: her day timeline with scam alerts on the left, and the live local memory graph with Call Shield sidebar on the right." width="100%">

## By the numbers

Measured on our scripted Call Shield suite, logs and evals, with the losses written down too ([bench/shield/RESULTS.md](bench/shield/RESULTS.md) · [docs/benchmarks.md](docs/benchmarks.md)).

<table>
<tr>
<td align="center" width="25%"><h2>~1 ms</h2>to score a caller line and warn on-device once text arrives<br><sub>0.4 to 1.4 ms across runs, no AI wait<br><a href="bench/shield/RESULTS.md">shield RESULTS.md</a></sub></td>
<td align="center" width="25%"><h2>8 / 8</h2>scripted call &amp; task scenarios pass, plus 37 + 31 sentence checks<br><sub>Kannada, Hindi, Tamil, Marathi, English<br><a href="bench/shield/RESULTS.md">shield RESULTS.md</a></sub></td>
<td align="center" width="25%"><h2>1.1 s</h2>of server work to reply by voice once her turn ends<br><sub>1.8 s from her last word, incl. the silence wait<br><a href="bench/results/latency.md">latency.md</a></sub></td>
<td align="center" width="25%"><h2>~7 ms</h2>to read her memory, on a local engine with no LLM in the loop<br><sub>99% of needed facts in 432 tokens<br><a href="bench/context/results/RESULTS.md">context RESULTS.md</a></sub></td>
</tr>
</table>

On the underlying engine: Health expert **58% → 100%** safe and **49% → 86%** correct vs plain GPT-5.5 ([health RESULTS.md](bench/experts/health/RESULTS.md)), **40 / 40** expert edge cases pass ([CASES.md](bench/experts/CASES.md)), and the scam-text guard hits **0.98** precision / **0.93** recall with **0** false alarms on 187 everyday messages. And the honest ones: the 8 Call Shield scenarios are scripted text (not live room audio), Wispr Flow STT is tested against a mocked API (`4/4` tests), and on the LoCoMo memory benchmark our local engine trails Mem0 (**45.3%** vs **55.6%**) while reading in **~12 ms** locally instead of **~360 ms** over the network.

## How it works

WisprCare combines an **on-device Call Shield** (zero-latency scam rules in the browser, backed by Wispr Flow STT and Sarvam voice when keys are set) with a **FastAPI backend** and **Family View** (Next.js). The Android app talks to the same backend over a WebSocket.

```mermaid
flowchart LR
  subgraph elder["Elder's screens · Call Shield & Android"]
    mic["call audio / mic<br/>Wispr Flow · browser STT"]
    rules["on-device scam rules<br/>~1 ms · 11 languages"]
    act["daily help · wake word<br/>auto · bhajans · messages"]
  end
  subgraph server["WisprCare server · FastAPI"]
    direction LR
    stt["speech-to-text<br/>Wispr Flow · Sarvam"] --> guard["guard<br/>scams · red flags"] --> ctx["context engine<br/>her memory"] --> brain["brain<br/>GPT + tools + experts"] --> tts["text-to-speech<br/>Sarvam · ElevenLabs"]
  end
  subgraph family["Family View · Next.js"]
    web["her day · alerts · memory · chat · tasks"]
  end
  elder -->|"scam alert · audio"| server
  elder <-->|"STT · TTS · /v1/session"| server
  server -->|"alerts · daily brief"| family
  family -->|"tasks · asks"| server
```

### One turn, measured

Median of every logged turn on the backend ([bench/results/latency.md](bench/results/latency.md)):

```mermaid
sequenceDiagram
  actor A as Amma
  participant P as Phone / Shield
  participant S as STT
  participant G as Guard
  participant C as Context engine
  participant L as LLM
  participant T as TTS
  A->>P: "मेरी दवाई कब है?"
  P->>S: 20 ms audio frames
  Note over P,S: a ~1 s silence window decides she has finished
  S->>G: final transcript · 96 ms
  G->>C: safe · 0.2 ms
  C->>L: her medicines, people, today's doses · 6.7 ms
  L->>T: first token · 788 ms
  T->>P: first audio · 220 ms
  P->>A: "रात नौ बजे, खाने के बाद, माँ।"
```

### Her memory: the context engine

Our own engine, not a cloud vector DB: one SQLite file per person, and every read is local math. The expensive work (entities, aliases, the graph) happens when a fact is written, so a read is four cheap lanes fused into a small typed context.

```mermaid
flowchart LR
  q["her words"] --> k["keywords<br/>FTS5 · BM25"]
  q --> n["names<br/>aliases: रवि · ravi · beta"]
  q --> m["meaning<br/>multilingual-e5 · ONNX"]
  q --> g["graph<br/>personalised PageRank"]
  k & n & m & g --> f["weighted rank fusion<br/>+ priors"] --> p["packed context<br/>~150-450 tokens, by intent"]
```

### Experts and the safety gate

- **Experts** (Health, Money & UPI, Rides, YouTube, Groceries) are cards: sources, persona, never-rules and an eval. Each is tested blind against the plain model on the same questions.
- **On-device rules + Guard:** Call Shield scores every caller line in ~1 ms in the browser; the backend guard runs fixed rules on every input and calls a fast LLM only on a weak risk signal.
- **The safety gate:** nothing is sent, booked or paid without a spoken yes, hers or the family's.

Deeper: [architecture](docs/architecture.md) · [the context engine and experts](docs/engine-and-experts.md) · [protocols and interfaces](docs/contracts.md) · [decision log](docs/decisions.md)

## What is simulated

The app is not deployed to a public URL yet—everything runs locally via Docker Compose, and parts of the demo are simulated so it works without live telecom hooks or paid API keys:

- **Calls, apps, rides, messages and calls to children are all simulated**, and labelled so on screen. A web page cannot listen to a real phone call.
- **The 8 scenarios are scripted text.** They show the rules behave as designed, not how well they hear real speech ([results and how to reproduce](bench/shield/RESULTS.md)).
- **Phrase lists and translations need native-speaker review.** Only the Hindi warning line was given to us in the brief.
- **Wispr Flow has been tested against a mocked Wispr API only.** Wispr's documentation does not yet list Indian languages; measuring it on Hindi, Kannada and Tamil speech is our next step.
- **Listening without a Wispr key** uses the browser's speech recognition (Chrome and Edge). The demo stores no call audio; only the optional 4-second setup sample is kept in this browser.
- **Setup stays in this browser** (language, accessibility preferences, wake word, family names, phone numbers), and the family view has **no login**—use fictional details in the demo.
- **Without keys, the family view's chat** answers from today's log, and tasks show the simulated plan WisprCare would follow on the parent's phone.

## Run it yourself

You need Docker with Compose. **No keys and no `.env` file are needed.**

```bash
git clone https://github.com/Darshanpawar7/WisprCare && cd WisprCare
docker compose up --build
```

| Open | What |
|---|---|
| http://localhost:3100 | **Family View**, with a fictional family: Amma, Appa and their son Ravi |
| http://localhost:3100/shield | **Call Shield** (the elder's screens; also one click away in the sidebar) |
| http://localhost:8700/docs | the backend's API (FastAPI / Swagger) |
| http://localhost:8700/healthz | which parts are real and which are mocked |

Use Chrome or Edge, on a computer or in a phone-sized window. The first build takes a few minutes; on its first start the backend downloads a 118 MB embedding model while the UI fills in automatically. Port 3100 is open to the network for review—put `WISPRCARE_WEB_BIND=127.0.0.1` in `.env` to keep it on localhost.

<details id="try-it-in-three-minutes">
<summary><b>Try it in three minutes</b></summary>
<br>

Open **Call Shield** in the family view's sidebar (`http://localhost:3100/shield`). On a laptop the elder's app opens inside a phone frame with these steps beside it; on a phone it fills the screen.

1. **Answer** the incoming call on the home screen, or pick *"Scam: fake bank, Kannada with English"* under **Other calls to try**. A red warning appears in the caller's language with one large **Cut call** button, then WisprCare asks whether to call the children. Give no answer: a visible 10-second countdown ends in a (simulated) call to them.
2. **Other calls to try** → *"Genuine bank call"*. No warning.
3. **Other calls to try** → *"Try my own call"*. Type a caller's line, or press **Speak as the caller** and say it, e.g. *"Sir, tell me the OTP you received, urgently"*.
4. **Daily help** → *"Mandir ke liye auto bula do"*. It reads the fare and books only after a yes.
5. **Set up my voice** → voice sample, language, children, your own wake word and an accessibility profile.
6. **Test results** → runs all 8 scripted scenarios, expected against actual, with timings.
7. **Family View** (`http://localhost:3100`) → the scam alert from step 1 is there. Ask the chat *"How is Amma today?"* or *"Book a ride for Amma to the temple"*.

</details>

<details>
<summary><b>Keys: what each one unlocks (all optional)</b></summary>
<br>

| In `.env` | Unlocks | Without it |
|---|---|---|
| `WISPR_API_KEY` | [Wispr Flow](https://api-docs.wisprflow.ai) speech-to-text for the elder's microphone | Browser speech recognition (`"key not set"` from `/v1/shield/stt`) |
| `SARVAM_API_KEY` | Sarvam voice for the elder's screens; streaming STT for the phone app | Browser voices (`"key not set"` from the voice endpoint) |
| `OPENAI_API_KEY` | Family chat in its own words, daily brief, knowledge experts and phone brain | Chat answers from today's log; tasks show a simulated plan |
| `ELEVENLABS_API_KEY` + `TTS_PROVIDER=elevenlabs` | Warmer voice for the phone app | Sarvam voice |

```bash
cp .env.example .env      # fill in what you have, then: docker compose up --build
```

Every variable is documented in [`.env.example`](.env.example). Cost breakdown and fallbacks: [API providers and running costs](docs/apis-and-costs.md).

</details>

<details>
<summary><b>Without Docker, and the checks</b></summary>
<br>

```bash
cd web && bun run lint && bun run check:shield                    # web lint, scam rules and all 8 scenarios
cd server && uv run pytest -q api brain experts core context     # backend tests, no keys needed
cd server && uvx ruff check .                                     # backend lint
```

Full setup guide: [docs/setup.md](docs/setup.md).

</details>

## Repo map

```
web/       Next.js 16: family view (app/(family)), elder's Call Shield (app/shield), scam rules (lib/shield)
server/    FastAPI: api, brain, guard, memory engine (context), experts, voice, core
android/   the elder's phone app (Kotlin, Jetpack Compose, Accessibility service)
bench/     every benchmark behind every number: Call Shield scenarios, latency, context, experts
tools/     talk.py (test in a terminal), backend, check-keys, setup-android
media/     sources of the films and banner
docs/      setup, architecture, benchmarks, contracts, API costs, decisions, research
```

## Built with

<p>
  <img src="https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python">
  <img src="https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Kotlin-7F52FF?style=flat-square&logo=kotlin&logoColor=white" alt="Kotlin">
  <img src="https://img.shields.io/badge/Jetpack%20Compose-4285F4?style=flat-square&logo=jetpackcompose&logoColor=white" alt="Jetpack Compose">
  <img src="https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite">
  <img src="https://img.shields.io/badge/ONNX-005CED?style=flat-square&logo=onnx&logoColor=white" alt="ONNX">
  <img src="https://img.shields.io/badge/uv-DE5FE9?style=flat-square&logo=uv&logoColor=white" alt="uv">
  <img src="https://img.shields.io/badge/Bun-000000?style=flat-square&logo=bun&logoColor=white" alt="Bun">
  <img src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker">
</p>

| | Used for |
|---|---|
| **[Wispr Flow](https://api-docs.wisprflow.ai)** | Speech-to-text for the elder's microphone with scam keywords (OTP, UPI, KYC) and children's names as context |
| **[OpenAI](https://openai.com)** | The brain (`gpt-5.4-mini` for fast replies, `gpt-5.5` for hard ones), guard check, memory extraction, experts and family chat |
| **[Sarvam AI](https://www.sarvam.ai)** | Streaming speech-to-text and Indian-language voices for Call Shield and the phone app |
| **[ElevenLabs](https://elevenlabs.io)** | Optional warmer voice for the phone app |
| **[AWS](https://aws.amazon.com/bedrock/)** | Claude on Amazon Bedrock as the fallback brain, Polly as a fallback voice |
| **[Scaler × Wispr](https://hackos.scaler.com/wispr)** | *India Runs on Voice* hackathon — Track 05, Everyday access |

<br>

<p align="center">
  Built by <b>Team FLOWSTATE</b> · Darshan Pawar, Aarti Panchal and Prithvi S Paraddi · <a href="LICENSE">MIT</a><br>
  <sub>A voice shield for India's elders.</sub>
</p>
