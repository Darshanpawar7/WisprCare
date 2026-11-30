# APIs and running costs

Checked against provider price pages on 2026-11-30. Prices can change; Sarvam prices exclude GST. There is no fixed monthly cloud bill in the checked-in setup. The backend and database can run on the laptop, and mock mode makes no paid AI calls.

## APIs inside the project

The app's own API is the local FastAPI service on port 8700. It has a streaming `/v1/session` WebSocket for the phone assistant, `/healthz`, and REST routes for family and elder profiles, households, medicines and doses, alerts, reminders, consent, onboarding and pairing, tasks, memory, summaries, translation, experts and photos. The browser sends its `/api/v1/*` requests through a same-origin Next.js proxy; the Call Shield also uses `/v1/shield/voice` and `/v1/shield/tts`. These local interfaces have no per-request fee. See [`docs/contracts.md`](contracts.md) and `server/api/app.py` for the wire formats and route details.

The Claude Code extension and the model used while editing the repository are separate from this app's runtime. WisprCare does not call Claude Code or charge its subscription for a user conversation. Claude is an optional runtime only when `LLM_PROVIDER=bedrock` and AWS credentials are configured; those Bedrock requests are billed by AWS as shown below.

## Runtime providers

| Provider / API | What calls it | Default and fallback | Published usage price |
|---|---|---|---|
| OpenAI Chat Completions | Phone assistant brain, uncertain guard checks, memory extraction, experts, family chat and some translation | Default. Fast `gpt-5.4-mini`; strong `gpt-5.5` | `gpt-5.4-mini`: $0.75 / 1M input tokens and $4.50 / 1M output tokens. `gpt-5.5`: $5 / 1M input and $30 / 1M output. |
| Sarvam Speech-to-Text, Saaras v4 | Android phone's real-time transcript, English pivot and native-script captions | Default. The code opens `translate` and `codemix` streams in parallel and sends the same audio to both. | ₹0.49 per audio minute per stream on pay-as-you-go; provision up to ₹0.98/minute for this two-stream implementation until the Sarvam dashboard confirms whether its billing groups the pair. |
| Sarvam Text-to-Speech, Bulbul v4 Flash | Phone replies; the web Call Shield demo can also use the backend voice route | Default voice; cached clauses can be reused locally | ₹2 per 1,000 characters on pay-as-you-go. |
| OpenAI Transcriptions, `gpt-transcribe` | Optional phone STT provider, or fallback when a Sarvam stream fails and an OpenAI key is configured | Not the first choice; a fallback is constructed when both Sarvam and OpenAI keys are present | $0.0045 per minute of audio. Translation after Hindi/Indic transcripts uses the configured fast chat model. |
| Amazon Bedrock, Claude Haiku 5.5 / Sonnet 5.5 | Brain and memory extraction when `LLM_PROVIDER=bedrock` | Optional alternative to OpenAI; AWS credentials are read from the local AWS profile | For the configured US inference path, budget around $0.11 / $0.55 per 1M input/output tokens for Haiku 5.5 (up to 100K input) and $2.20 / $11 for Sonnet 5.5. AWS region and inference scope can change the rate. |
| ElevenLabs Text-to-Speech | Phone voice when `TTS_PROVIDER=elevenlabs`; the web voice route follows the selected backend TTS provider | Optional; code can fall back to Sarvam per clause | Current API list price: $0.08 / 1,000 characters for v3 and Multilingual v2; Flash/Turbo is $0.04 / 1,000. |
| Amazon Polly Neural | Optional TTS provider or configured fallback | Requires AWS credentials; Hindi voice is Kajal | $16 per 1M characters (about $0.016 / 1,000 characters), before any applicable free tier. |
| Telegram Bot API | Family alert and daily-summary push | Optional; alerts remain stored locally without it | The project has no per-message usage meter; delivery uses Telegram's Bot API and its platform limits. |
| AgentEye events endpoint | Optional tracing of turns, model calls, guard decisions and tools | Off unless `AGENTEYE_URL` and `AGENTEYE_KEY` are set | Pricing depends on the AgentEye service/account; it is not configured here. |

### Web demo versus phone app

The browser Call Shield prototype uses browser-provided Web Speech Recognition and Speech Synthesis when available; browser vendors control any associated processing or charge. Its scam scoring and daily-help flows are local and simulated. If a real backend voice is configured, it calls the local `/v1/shield/tts` route, which invokes the selected TTS provider. The web prototype does not stream microphone audio to Sarvam.

The Android phone path streams audio to Sarvam (or optionally OpenAI). Family API calls go to the local backend. Without API keys, the app uses stubs and does not incur the AI charges above.

## Example usage budgets

These are transparent examples, not a monthly forecast. Actual use depends on minutes spoken, model-call count, prompt size, model choice, caching and fallbacks.

- **10 minutes of phone speech + 2,000 TTS characters in one day:** budget about ₹13.80 on Sarvam pay-as-you-go when both STT streams are billed independently: 10 × 2 × ₹0.49 + 2 × ₹2. Thirty such days would be about ₹414 before GST and before LLM usage. If Sarvam bills the two modes as one audio minute, halve the STT portion.
- **100 illustrative fast-model turns:** at 1,000 input tokens and 200 output tokens each, `gpt-5.4-mini` is about $0.165; the same token volume on `gpt-5.5` is about $1.10. Real turns can be much larger, and some paths make extra model calls.
- **OpenAI STT fallback:** 10 minutes of recorded turns at the published rate is about $0.045, plus translation tokens when translation is needed.
- **Voice-only estimate:** 10,000 characters cost about ₹20 on Sarvam Bulbul v4 Flash, $0.80 on ElevenLabs v3, $0.40 on ElevenLabs Flash/Turbo, or $0.16 on Polly Neural.

The project does not yet produce a trustworthy per-user invoice estimate from its logs. Use provider dashboards for actual billed usage; the Sarvam two-stream detail above especially needs confirmation from that account's usage page.

## Build-time and research integrations

These are not needed for ordinary local mock-mode use. They make requests only when their build, research or content-generation commands are run:

- **ElevenLabs media generation:** `media/story/gen.py` uses voice, dialogue, music and sound-effects APIs. Current list rates include $0.08 / 1,000 characters for the script's Multilingual v2 and v3 speech, $0.15 per minute for generated music, and $0.12 per minute for generated sound effects. Its on-disk response cache avoids repeating identical requests when that cache is present.
- **OpenAI evaluation/lab scripts:** some scripts call chat, transcription, audio-evaluation or point-benchmark models. These are separate from the app's normal path and can add usage when run.
- **Wikipedia, YouTube oEmbed/transcripts and ordinary web pages:** used to build expert source libraries. The checked-in code does not supply paid API keys for these services; upstream availability, rate limits and terms still apply.
- **Hugging Face model download:** the multilingual E5 model is downloaded once and run locally through ONNX. No hosted embedding API is used on the read path.
- **Setup/download helpers:** the Android JDK bootstrap calls Adoptium to download a JDK. Package installation also contacts standard package registries. Neither is a per-user runtime API charge.

## What the laptop run costs

With empty keys, ongoing paid API usage is **$0 / ₹0**. There is no cloud database or paid hosting configured by `docker-compose.yml`; the web app, API and SQLite data run locally. The first run downloads software and the local embedding model, which uses disk, bandwidth and laptop CPU. Internet, electricity and any hosting added later are outside these API estimates.

## Price sources

- [OpenAI model and token prices](https://developers.openai.com/api/docs/pricing) · [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) · [GPT-5.5](https://developers.openai.com/api/docs/models/gpt-5.5) · [GPT-Transcribe](https://developers.openai.com/api/docs/models/gpt-transcribe)
- [Sarvam pricing, credits and limits](https://docs.sarvam.ai/api/getting-started/pricing)
- [Anthropic model prices](https://platform.claude.com/docs/en/about-claude/pricing) · [Anthropic list prices by provider](https://assets.claude.com/a04aca860a54b7323e33f449706e9b43680e1346.pdf)
- [ElevenLabs API pricing](https://elevenlabs.io/pricing/api)
- [Amazon Polly pricing](https://aws.amazon.com/polly/pricing/)
