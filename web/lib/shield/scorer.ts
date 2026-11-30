// Instant, rule-based scam scoring: no AI call, so it runs in well under a millisecond per line.
import type { Lang } from "./languages";
import { ACCOUNT_WORDS, ARREST_WORDS, ASK_VERBS, BLOCK_WORDS, CONTRAST, MONEY_WORDS, NEGATED, NOT_A_SECRET, SECRET_WORDS, SEND_VERBS, NEG_PARTS, YES_CORE, YES_FILLER, YES_FILLER_ROOTS, YES_FINE, YOU_WORDS } from "./concepts";
import { CATEGORIES, CONFUSED, CUES, FEARFUL, NO, TRANSLATE_ASK, type Category } from "./phrases";

export type Risk = "Low" | "Medium" | "High";
export type Cue = { category: Category; phrase: string; lang: Lang };
export type Score = { risk: Risk; points: number; categories: Category[]; cues: Cue[] };

// Common mis-hearings and spellings of the key words, mapped to the form the cue lists use.
const MISHEARD: [RegExp, string][] = [
  [/\bo\s*[.\-]?\s*t\s*[.\-]?\s*[pb]\b\.?/gi, "otp"],
  [/\boh\s+tee\s+pee\b/gi, "otp"],
  [/\botb\b/gi, "otp"],
  [/ओ\s*\.?\s*टी\s*\.?\s*पी\.?/g, "ओटीपी"], // not the space after it: that keeps "ओटीपी बताइए" two words
  [/\barest(ed)?\b/gi, "arrest$1"],
  [/\baccount blog(ged)?\b/gi, "account block$1"],
  [/\bpass\s+word\b/gi, "password"],
];

/** NFC and the misheard words fixed, before anything splits on dots ("O.T.P" is one word). */
function repair(text: string): string {
  let t = text.normalize("NFC").replace(/[​-‍]/g, "");
  for (const [re, to] of MISHEARD) t = t.replace(re, to);
  return t;
}

/** Lower case, NFC, misheard words fixed, Roman spellings folded (aa/a, ee/i, w/v...) so variants match. */
export function normalize(text: string): string {
  const t = repair(text);
  return t.toLowerCase().replace(/[^a-z0-9ऀ-ൿ?' ]+/g, " ").replace(/\s+/g, " ").trim();
}

const fold = (s: string) =>
  s.replace(/'/g, "").replace(/ph/g, "f").replace(/w/g, "v").replace(/aa+/g, "a").replace(/ee+/g, "i").replace(/oo+/g, "u").replace(/([b-df-hj-np-tv-z])\1+/g, "$1");

const isRoman = (s: string) => /^[a-z0-9 '?]+$/.test(s);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

type Matcher = { re: RegExp; native: string; roman: boolean };
/**
 * Roman words match whole words on the folded text. Indian-script words match at the start of a word, so endings
 * still count ("ओटीपी" in "ओटीपीको"), but not inside other words ("पिन" is not in "पिनकी"). whole: the word must
 * also end there, for short words that begin many others.
 */
const matcher = (phrase: string, whole = false): Matcher => {
  const p = normalize(phrase);
  return isRoman(p)
    ? { re: new RegExp(`(^|\\s)${escape(fold(p))}(?=\\s|$|\\?)`), native: p, roman: true }
    // a short word may still take a case ending ("ಕೋಡ್ನ್ನು", "కోడ్ను": the code + object marker; not "ని", or "పిన్ని", an aunt, would read as "pin")
    : { re: new RegExp(`(?<!\\S)${escape(p)}${whole ? "(?:ನ್ನು|ను|ஐ)?(?=[\\s?।॥]|$)" : ""}`), native: p, roman: false };
};
const hit = (m: Matcher, text: string, folded: string) => m.re.test(m.roman ? folded : text);

const COMPILED: { lang: Lang; category: Category; phrase: string; m: Matcher }[] = (Object.keys(CUES) as Lang[]).flatMap((lang) =>
  CATEGORIES.flatMap(({ key }) => CUES[lang][key].map((phrase) => ({ lang, category: key, phrase, m: matcher(phrase) }))),
);
const list = (words: string[]) => words.map((w) => matcher(w));
const WEAK_NO = new Set(["na", "naa", "ना"]); // "karo na" is "please do": a no only when it is the whole answer
const CONF = list(CONFUSED), FEAR = list(FEARFUL), TRANS = list(TRANSLATE_ASK);
const SECRET = SECRET_WORDS.map((w) => matcher(w, [...normalize(w)].length <= 4)), ASK = list(ASK_VERBS), ACCOUNT = list(ACCOUNT_WORDS), BLOCK = list(BLOCK_WORDS);
const ARREST = list(ARREST_WORDS), YOU = list(YOU_WORDS), MONEY = list(MONEY_WORDS), SEND = list(SEND_VERBS);
const PAIRS: [Category, Matcher[], Matcher[]][] = [["threat", ACCOUNT, BLOCK], ["threat", ARREST, YOU], ["money", MONEY, SEND]];

const prep = (text: string) => { const n = normalize(text); return { n, f: fold(n) }; };
const any = (ms: Matcher[], text: string) => { const { n, f } = prep(text); return ms.some((m) => hit(m, n, f)); };

const first = (ms: Matcher[], { n, f }: { n: string; f: string }) => ms.find((m) => hit(m, n, f))?.native;
/** The same words with address "pin code"s and forbidden verbs taken out, for spotting real requests. */
const requests = (n: string) => { const out = NEGATED.reduce((t, re) => t.replace(re, " "), n.replace(NOT_A_SECRET, " ")).replace(/\s+/g, " ").trim(); return { n: out, f: fold(out) }; };

/** Every cue in one piece of speech, across all languages. Safety advice ("never share your OTP") is not a request. */
export function findCues(text: string): Cue[] {
  const out: Cue[] = [];
  const add = (category: Category, phrase: string, lang: Lang = "en") => { if (!out.some((o) => o.category === category && o.phrase === phrase)) out.push({ category, phrase, lang }); };
  let secretJustSaid: string | undefined; // "your OTP has come. Tell me."
  for (const sentence of repair(text).split(CONTRAST)) {
    const said = prep(sentence ?? "");
    if (!said.n) continue;
    const asked = requests(said.n);
    for (const c of COMPILED) {
      const where = c.category === "otp" || c.category === "money" ? asked : said;
      if (hit(c.m, where.n, where.f)) add(c.category, c.phrase, c.lang);
    }
    const verb = first(ASK, asked);
    const secret = first(SECRET, asked);
    if (verb && secret) add("otp", `${secret} + ${verb}`);
    else if (verb && secretJustSaid && asked.n.split(" ").length <= 4) add("otp", `${secretJustSaid} + ${verb}`);
    secretJustSaid = secret;
    for (const [category, a, b] of PAIRS) {
      const where = category === "money" ? asked : said;
      const x = first(a, where), y = first(b, where);
      if (x && y) add(category, `${x} + ${y}`);
    }
  }
  return out;
}

/** Risk from the categories heard so far. An OTP request alone is High: no bank or police asks for one on a call. */
export function riskOf(categories: Iterable<Category>): { risk: Risk; points: number } {
  const set = new Set(categories);
  const points = CATEGORIES.reduce((s, c) => s + (set.has(c.key) ? c.weight : 0), 0);
  const pressure = set.has("money") || set.has("urgency") || set.has("secrecy");
  const high = set.has("otp") || (set.has("threat") && pressure) || (set.has("money") && set.has("urgency") && set.has("secrecy")) || points >= 5;
  return { risk: high ? "High" : points >= 2 ? "Medium" : "Low", points };
}

export function score(text: string): Score {
  const cues = findCues(text);
  const categories = [...new Set(cues.map((c) => c.category))];
  return { ...riskOf(categories), categories, cues };
}

export const isConfused = (text: string) => any(CONF, text);
export const isFearful = (text: string) => any(FEAR, text);
export const asksTranslation = (text: string) => any(TRANS, text);
const folded = (words: string[]) => new Set(words.map((w) => fold(normalize(w))));
const CORE = folded(YES_CORE), FILL = folded(YES_FILLER), FINE = folded(YES_FINE), ROOTS = YES_FILLER_ROOTS.map((r) => normalize(r));
const NO_WORDS = folded(NO.filter((w) => !WEAK_NO.has(w))), NEG = NEG_PARTS.map((p) => normalize(p));
const MAX_NO_WORDS = 4; // in a longer answer a "no" deep inside ("haan, kisi ko nahi bataungi") is not an answer to us

/**
 * "yes" / "no" / null for an answer to our question.
 * - "No" counts when it opens the answer or the answer is short ("nahi", "ok don't call", "ಸರಿ, ಕರೆ ಮಾಡಬೇಡಿ"). A "no"
 *   deep in a longer sentence is probably said to the caller, so the answer is unclear (null) and we ask again.
 * - "Yes" only when the whole answer is a yes word plus filler ("haan, bete ko phone karo", "yes, call Ravi"), so
 *   "haan, kaun bol raha hai?" or "ok, one minute" never books, sends or calls anyone.
 * names: the children's names, which count as filler. fine: the question was "are you all right?", so "I am fine"
 * words count too (never for "shall I call your children?").
 */
export function yesNo(text: string, names: string[] = [], fine = false): "yes" | "no" | null {
  const said = fold(normalize(text).replace(/[?।॥]/g, " ").replace(/\s+/g, " ").trim());
  const words = said.split(" ").filter(Boolean);
  const negAt = words.findIndex((w) => NO_WORDS.has(w) || (!isRoman(w) && NEG.some((p) => w.includes(p))));
  if (negAt >= 0) return negAt < 2 || words.length <= MAX_NO_WORDS ? "no" : null;
  if (words.some((w) => WEAK_NO.has(w)) && words.every((w) => WEAK_NO.has(w) || w === "ji" || w === "जी")) return "no";
  if (/^(buk )?(kar|bhej) (do|dijiye)$/.test(said)) return "yes";
  const named = new Set(names.flatMap((n) => fold(normalize(n)).split(" ")).filter(Boolean));
  const filler = (w: string) => FILL.has(w) || (fine && FINE.has(w)) || named.has(w) || (!isRoman(w) && ROOTS.some((r) => w.startsWith(r)));
  return words.some((w) => CORE.has(w)) && words.every((w) => CORE.has(w) || filler(w)) ? "yes" : null;
}
