// The eleven languages the Call Shield speaks and listens for, and how to tell them apart from a transcript.

export type Lang = "hi" | "bn" | "ta" | "te" | "kn" | "ml" | "mr" | "gu" | "pa" | "or" | "en";

export type LangInfo = { code: Lang; name: string; native: string; bcp47: string };

export const LANGS: LangInfo[] = [
  { code: "hi", name: "Hindi", native: "हिन्दी", bcp47: "hi-IN" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ", bcp47: "kn-IN" },
  { code: "ta", name: "Tamil", native: "தமிழ்", bcp47: "ta-IN" },
  { code: "te", name: "Telugu", native: "తెలుగు", bcp47: "te-IN" },
  { code: "ml", name: "Malayalam", native: "മലയാളം", bcp47: "ml-IN" },
  { code: "bn", name: "Bengali", native: "বাংলা", bcp47: "bn-IN" },
  { code: "mr", name: "Marathi", native: "मराठी", bcp47: "mr-IN" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી", bcp47: "gu-IN" },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ", bcp47: "pa-IN" },
  { code: "or", name: "Odia", native: "ଓଡ଼ିଆ", bcp47: "or-IN" },
  { code: "en", name: "English", native: "English", bcp47: "en-IN" },
];

export const langInfo = (code: Lang): LangInfo => LANGS.find((l) => l.code === code) ?? LANGS[LANGS.length - 1];

// Each Indic script maps to one language, except Devanagari (Hindi or Marathi).
const SCRIPTS: [RegExp, Lang][] = [
  [/[ঀ-৿]/, "bn"],
  [/[਀-੿]/, "pa"],
  [/[઀-૿]/, "gu"],
  [/[଀-୿]/, "or"],
  [/[஀-௿]/, "ta"],
  [/[ఀ-౿]/, "te"],
  [/[ಀ-೿]/, "kn"],
  [/[ഀ-ൿ]/, "ml"],
];

// Words that mark a language when it is typed or transcribed in Roman letters (needs native-speaker review).
const ROMAN_MARKERS: [Lang, string[]][] = [
  ["kn", ["naanu", "nanna", "nimma", "illa", "haudu", "howdu", "enu", "yenu", "maadi", "helbedi", "beku", "kalisi", "makkalige"]],
  ["ta", ["naan", "enna", "illai", "aamaa", "sollunga", "panam", "vendam", "irukku", "romba"]],
  ["te", ["nenu", "emi", "ledu", "avunu", "cheppandi", "ekkada", "chala", "dabbu"]],
  ["ml", ["njan", "enthu", "illa", "parayu", "venda", "aanu", "ningal"]],
  ["bn", ["ami", "tumi", "apni", "bolun", "korbo", "taka", "keno", "hobe"]],
  ["mr", ["mi", "aahe", "nahi", "sanga", "kay", "majha", "tumhi", "naka"]],
  ["gu", ["hu", "tame", "chhe", "nathi", "kaho", "shu", "maru"]],
  ["pa", ["main", "tusi", "dasso", "nahin", "ki", "haan ji", "kithe"]],
  ["or", ["mu", "apana", "kuhantu", "nahin", "kana", "achhi"]],
  ["hi", ["hai", "mera", "meri", "kya", "nahi", "haan", "batao", "bataiye", "kijiye", "aap"]],
];

const MARATHI_DEVANAGARI = /आहे|आहेत|माझ|तुम्ही|नाही|सांगा|करा\b|मला|आम्ही/;

/** Guess the speaker's language from what they said. Script first; Roman text by marker words, else English. */
export function detectLang(text: string): Lang {
  for (const [re, code] of SCRIPTS) if (re.test(text)) return code;
  if (/[ऀ-ॿ]/.test(text)) return MARATHI_DEVANAGARI.test(text) ? "mr" : "hi";
  const words = new Set(text.toLowerCase().split(/[^a-z]+/).filter(Boolean));
  let best: Lang = "en";
  let bestHits = 0;
  for (const [code, markers] of ROMAN_MARKERS) {
    const hits = markers.filter((m) => (m.includes(" ") ? text.toLowerCase().includes(m) : words.has(m))).length;
    if (hits > bestHits) { best = code; bestHits = hits; }
  }
  return best;
}
