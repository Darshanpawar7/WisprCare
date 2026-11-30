// Daily help: three simulated apps (an auto ride, a bhajan, a message to the children). Nothing is booked or sent
// without a spoken yes, and nothing is acted on from low-confidence speech.
import type { Lang } from "./languages";
import { say } from "./messages";
import { normalize, yesNo } from "./scorer";

export type Intent = "ride" | "bhajan" | "message";
export type DailyStep =
  | { kind: "say"; text: string; voiceLang: Lang }
  | { kind: "confirm"; text: string; action: Intent; detail: string; voiceLang: Lang }
  | { kind: "askMessage"; text: string; voiceLang: Lang }
  | { kind: "done"; action: Intent; text: string; detail: string; voiceLang: Lang }
  | { kind: "cancelled"; text: string; voiceLang: Lang }
  | { kind: "repeat"; text: string; bigButton: boolean; voiceLang: Lang };

export const MIN_CONFIDENCE = 0.6;

// needs native-speaker review
const RIDE = /\b(auto|autu|cab|taxi|ride|gaadi|gadi|rickshaw)\b|ऑटो|गाड़ी|कैब|ಆಟೋ|ஆட்டோ|ఆటో|ഓട്ടോ|অটো|ઓટો|ਆਟੋ|ଅଟୋ/i;
const BHAJAN = /\b(bhajan|bhajane|bajanai|bhajana|kirtan|aarti|song|gaana|gana|music)\b|भजन|ಭಜನೆ|பஜனை|భజన|ഭജന|ভজন|ભજન|ਭਜਨ|ଭଜନ|गाना/i;
const MESSAGE = /\b(message|msg|sandesh|sandesha|sms|whatsapp)\b|\b(bachchon|bacchon) ko (bolo|batao)\b|बच्चों को (बोल|बता)|मैसेज|संदेश|ಮೆಸೇಜ್|ಸಂದೇಶ|மெசேஜ்|మెసేజ్|മെസേജ്|মেসেজ|મેસેજ|ਮੈਸੇਜ|ମେସେଜ/i;
const TEMPLE = /\b(mandir|temple|gudi|devasthana|kovil|koil|gudi)\b|मंदिर|ಗುಡಿ|ದೇವಸ್ಥಾನ|கோவில்|గుడి|ക്ഷേത്രം|মন্দির|મંદિર|ਮੰਦਰ|ମନ୍ଦିର/i;

// "I do not want an auto" is not a request.
const REFUSAL = /\b(don't|dont|do not|mat|nahi chahiye|beda|vendam)\b|मत |नहीं चाहिए|ಬೇಡ|வேண்டாம்/i;

export function intentOf(text: string): Intent | null {
  if (MESSAGE.test(text)) return "message";
  if (RIDE.test(text)) return "ride";
  if (BHAJAN.test(text)) return "bhajan";
  return null;
}

/** The fare a mock ride app quotes: a fixed table, so the demo is repeatable. */
export function fareFor(text: string): { place: string; fare: number } {
  return TEMPLE.test(text) ? { place: "the temple", fare: 190 } : { place: "your saved place", fare: 150 };
}

const askToSend: Partial<Record<Lang, string>> = { hi: "भेज दूँ?", kn: "ಕಳಿಸಲೇ?", ta: "அனுப்பட்டுமா?", te: "పంపమంటారా?", en: "Shall I send it?" };
const whatMessage: Partial<Record<Lang, string>> = { hi: "क्या संदेश भेजना है?", kn: "ಏನು ಸಂದೇಶ ಕಳಿಸಬೇಕು?", ta: "என்ன செய்தி அனுப்ப வேண்டும்?", en: "What should the message say?" };
const pressButton: Partial<Record<Lang, string>> = { hi: "या बड़ा बटन दबाइए।", en: "Or press the large button." };

/** One conversation about one task. Feed it what the elder said (with the recogniser's confidence, 0..1). */
export class DailyHelp {
  private pending: { action: Intent; detail: string } | null = null;
  private awaitingMessage = false;
  private failures = 0;
  private lastHeard = "";
  private suspected = ""; // what we think was said, waiting for "yes, that is right"
  log: string[] = [];

  constructor(readonly lang: Lang, readonly children: string[] = ["your children"]) {}

  hear(text: string, confidence = 1): DailyStep {
    const heard = normalize(text);
    if (!heard || confidence < MIN_CONFIDENCE) return this.unclear(text);
    this.failures = 0;
    const suspected = this.suspected;
    this.suspected = "";
    if (suspected && !this.pending && yesNo(text) === "yes") return this.hear(suspected);
    const lang = this.lang;
    if (this.awaitingMessage) {
      this.awaitingMessage = false;
      this.pending = { action: "message", detail: text.trim() };
      return { kind: "confirm", action: "message", detail: text.trim(), text: `${this.childList()}: "${text.trim()}". ${askToSend[lang] ?? askToSend.en}`, voiceLang: askToSend[lang] ? lang : "en" };
    }
    if (this.pending) return this.answer(text);
    const intent = intentOf(text);
    if (intent && intent !== "message" && REFUSAL.test(text)) return { kind: "cancelled", text: lang === "hi" ? "ठीक है, नहीं किया।" : "Okay, I did not do that.", voiceLang: lang === "hi" ? "hi" : "en" };
    if (intent) this.lastHeard = text;
    if (intent === "ride") {
      const { place, fare } = fareFor(text);
      this.pending = { action: "ride", detail: `Auto to ${place}, ${fare} rupees` };
      return { kind: "confirm", action: "ride", detail: this.pending.detail, text: lang === "hi" ? `ऑटो, ${fare} रुपये। क्या बुक कर दूँ?` : `Auto, ${fare} rupees. Shall I book it?`, voiceLang: lang === "hi" ? "hi" : "en" };
    }
    if (intent === "bhajan") return this.finish("bhajan", "Playing a sample bhajan (simulated)", lang === "hi" ? "भजन चल रहा है।" : "Playing a sample bhajan.", lang === "hi" ? "hi" : "en");
    if (intent === "message") {
      const inline = text.split(/[:,]| ki | that /i).slice(1).join(" ").trim();
      if (inline && !MESSAGE.test(inline)) { this.awaitingMessage = true; return this.hear(inline, confidence); }
      this.awaitingMessage = true;
      return { kind: "askMessage", text: whatMessage[lang] ?? whatMessage.en!, voiceLang: whatMessage[lang] ? lang : "en" };
    }
    return { kind: "say", text: this.lang === "hi" ? "मैं ऑटो, भजन या बच्चों को संदेश में मदद कर सकती हूँ।" : "I can book an auto, play a bhajan or send a message to your children.", voiceLang: this.lang === "hi" ? "hi" : "en" };
  }

  private answer(text: string): DailyStep {
    const yn = yesNo(text);
    const p = this.pending!;
    if (yn === "yes") {
      this.pending = null;
      const done = p.action === "ride"
        ? this.lang === "hi" ? "ऑटो बुक हो गया (सिम्युलेटेड)।" : "The auto is booked (simulated)."
        : this.lang === "hi" ? "संदेश भेज दिया गया (सिम्युलेटेड)।" : "The message was sent (simulated).";
      return this.finish(p.action, p.detail, done, this.lang === "hi" ? "hi" : "en");
    }
    if (yn === "no") {
      this.pending = null;
      this.log.push(`cancelled: ${p.detail}`);
      return { kind: "cancelled", text: this.lang === "hi" ? "ठीक है, नहीं किया।" : "Okay, I did not do that.", voiceLang: this.lang === "hi" ? "hi" : "en" };
    }
    return this.unclear(text);
  }

  /** Never act on what we may have misheard: ask again, and after two misses show one big button. */
  private unclear(text: string): DailyStep {
    this.failures += 1;
    this.log.push(`unclear: ${text}`);
    const bigButton = this.failures >= 2;
    const heard = text.trim();
    const lang = this.lang;
    if (bigButton) { this.pending = null; this.awaitingMessage = false; } // the button starts the request again
    else if (this.pending) return { kind: "repeat", bigButton, text: `${this.pending.detail}. ${say("isThatRight", lang)}`, voiceLang: lang };
    else this.suspected = heard;
    const lead = heard ? `"${heard}"? ${say("isThatRight", lang)}` : say("notHeard", lang);
    const instruction = pressButton[lang];
    return { kind: "repeat", bigButton, text: bigButton ? `${say("notHeard", lang)}${instruction ? ` ${instruction}` : ""}` : lead, voiceLang: lang };
  }

  private finish(action: Intent, detail: string, text: string, voiceLang: Lang): DailyStep {
    this.log.push(`${action}: ${detail}`);
    return { kind: "done", action, detail, text, voiceLang };
  }

  private childList() { return `Message to ${this.children.join(" and ")}`; }
  get lastText() { return this.lastHeard; }
}
