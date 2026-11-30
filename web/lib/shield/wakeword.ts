// The wake word the elder chooses ("What would you like to call me?"). Default: the product's own name, said
// "whisper care": two words nobody says by accident, unlike everyday names such as "Mitra" (friend).
import { CATEGORIES, CUES } from "./phrases";
import type { Lang } from "./languages";
import { normalize } from "./scorer";

export const DEFAULT_WAKE = "WisprCare";
// A recogniser set to an Indian language writes the name in its own script. needs native-speaker review
export const DEFAULT_VARIANTS = [
  "wisprcare", "wispr care", "whisper care", "wisper care", "whispercare", "hey whisper care",
  "व्हिस्पर केयर", "विस्पर केयर", "व्हिस्पर केअर", "ವಿಸ್ಪರ್ ಕೇರ್", "ವಿಸ್ಪರ್ ಕೇರ", "விஸ்பர் கேர்", "విస్పర్ కేర్", "വിസ്പർ കെയർ",
  "উইস্পার কেয়ার", "વિસ્પર કેર", "ਵਿਸਪਰ ਕੇਅਰ", "ୱିସ୍ପର କେୟାର",
];
// Saved before the default changed: that name was an everyday word, so it moves to the new default.
export const OLD_DEFAULT_WAKE = "Hey Mitra";

// Everyday words would wake it all day long. needs native-speaker review
const EVERYDAY = new Set([
  "haan", "han", "ha", "hi", "hello", "hey", "ok", "okay", "yes", "no", "nahi", "ji", "acha", "accha", "theek", "thik", "beta", "amma", "appa", "maa", "papa",
  "mitra", "mithra", "mitr", "dost", "friend", "bhai", "bhaiya", "didi", "dada", "dadi", "nani", "baba", "beti", "bete", "sir", "madam", "मित्र", "मित्रा", "दोस्त", "ಮಿತ್ರ",
  "haudu", "illa", "sari", "aamaa", "illai", "avunu", "ledu", "sare", "ho", "nako", "bas", "chalo", "arey", "arre", "suno", "dekho", "namaste", "namaskara", "vanakkam",
  "हाँ", "हां", "नहीं", "ठीक", "अच्छा", "ಹೌದು", "ಇಲ್ಲ", "ಸರಿ", "ஆமாம்", "இல்லை", "அவுனு",
]);

const SCAM_WORDS = new Set(
  (Object.keys(CUES) as Lang[]).flatMap((l) => CATEGORIES.flatMap((c) => CUES[l][c.key])).flatMap((p) => normalize(p).split(" ")).filter((w) => w.length >= 3),
);

export type WakeCheck = { ok: true; name: string } | { ok: false; reason: string };

/** Is this a good name to wake WisprCare with? Explains why not, so it can be said aloud. */
export function checkWakeWord(raw: string, childrenNames: string[] = []): WakeCheck {
  const name = normalize(raw).replace(/\?/g, "").trim();
  const core = name.replace(/^(hey|hi|ok|o|ae|ey) /, "");
  const letters = core.replace(/\s/g, "");
  if (!letters) return { ok: false, reason: "I did not hear a name. Please say it again." };
  if ([...letters].length < 4) return { ok: false, reason: `"${raw}" is too short. A longer name will not wake me by mistake.` };
  if (core.split(" ").some((w) => EVERYDAY.has(w))) return { ok: false, reason: `"${raw}" is a word people say every day, so I would wake up all the time.` };
  if (core.split(" ").some((w) => SCAM_WORDS.has(w))) return { ok: false, reason: `"${raw}" sounds like words scammers use, so it could confuse a call. Please pick another.` };
  const kids = childrenNames.map((c) => normalize(c)).filter(Boolean);
  if (kids.some((k) => core.includes(k) || k.includes(core))) return { ok: false, reason: `"${raw}" is your child's name. Calling them would wake me instead.` };
  return { ok: true, name: raw.trim() };
}

/** Saves the spellings heard across the three tries, so any of them wakes it later. */
export function variantsOf(tries: string[]): string[] {
  return [...new Set(tries.map((t) => normalize(t).replace(/\?/g, "").trim()).filter(Boolean))];
}

/** Did this piece of speech start with (or contain) the wake word? */
export function heardWake(text: string, variants: string[]): boolean {
  const t = ` ${normalize(text).replace(/\?/g, "")} `;
  const has = (v: string) => !!v && t.includes(` ${normalize(v)} `);
  return variants.some((v) => has(v) || has(v.replace(/^(hey|hi|ok) /, "")));
}
