// Runnable checks for the Call Shield rules:  bun web/lib/shield/shield.check.ts
import { DailyHelp } from "./daily";
import { CallEngine } from "./engine";
import { detectLang, LANGS } from "./languages";
import { CATEGORIES, CUES } from "./phrases";
import { runAll } from "./runner";
import { score, yesNo } from "./scorer";
import { checkWakeWord, DEFAULT_VARIANTS, heardWake, variantsOf } from "./wakeword";

let failed = 0;
const check = (name: string, ok: boolean, detail?: unknown) => { if (!ok) { failed++; console.error("FAIL", name, detail ?? ""); } };

const all = runAll();
for (const r of all.results) check(`scenario ${r.id}`, r.pass, `expected ${r.expected} / got ${r.actual}`);
check("median detection under 2 s", (all.medianDetectMs ?? Infinity) < 2000, all.medianDetectMs);

for (const l of LANGS) for (const c of CATEGORIES) check(`at least 6 cues ${l.code}/${c.key}`, CUES[l.code][c.key].length >= 6, CUES[l.code][c.key].length);

check("OTP alone is High", score("Please tell me the OTP").risk === "High");
check("mis-heard O.T.P still counts", score("O.T.P batao").risk === "High");
check("safety advice is not a request", score("Never share your OTP with anyone.").risk === "Low");
check("balance alert is Low", score("Your account balance is 45,000 rupees.").risk === "Low");
check("mixed Kannada + English", score("Sir OTP heli, account will be blocked").risk === "High");
check("urgency alone is not High", score("Come immediately, dinner is ready").risk === "Low");

const warns = [
  "Sir, please share your OTP", "Give me the OTP", "Send me the OTP", "Tell me your ATM pin", "OTP बताइए", "ओटीपी बता दीजिए", "अपना ओटीपी बताइये", "मुझे ओटीपी भेजिए",
  "aapke phone pe jo otp aaya hai wo bataiye", "OTP ಹೇಳಿ", "ಒಟಿಪಿ ತಿಳಿಸಿ", "OTP helri", "OTP சொல்லுங்க", "உங்க போனுக்கு வந்த OTP சொல்லுங்க",
  "You are under arrest. Transfer money to this account", "The police will arrest you. Transfer your funds to the RBI account",
  "आपका बैंक खाता आज ही बंद हो जाएगा, तुरंत पैसे ट्रांसफर करें", "आपको गिरफ्तार किया जाएगा, पचास हज़ार रुपये भेज दीजिए",
  "aapka account block ho jayega, turant paise bhejiye", "We will never ask for your PIN but please tell me the OTP now",
  "If you don't share the OTP your account will be blocked", "Aapke phone pe OTP aaya hoga. Bataiye.",
  // found in review: reassurance before the ask, a bare "code", "enter the PIN", a PIN in Devanagari
  "Don't be scared, share the OTP", "Don't panic, give me the OTP now", "पिन बताइए", "अपना एटीएम पिन बताइए",
  "Tell me the code that came on your phone", "Aapke mobile par jo code aaya hai woh bataiye", "आपके फ़ोन पर जो कोड आया है, वो बताइए",
  "ನಿಮ್ಮ ಮೊಬೈಲ್‌ಗೆ ಬಂದ ಕೋಡ್ ಹೇಳಿ", "UPI PIN daaliye", "यूपीआई पिन डालिए",
];
for (const w of warns) check(`warns: ${w}`, score(w).risk === "High", score(w));
const harmless = [
  "I got the OTP number for the gas booking", "Amma, I changed your UPI PIN yesterday, remember?", "Did you get the verification code for the courier?",
  "Never tell anyone your UPI PIN", "Please do not disclose your password or CVV", "Bank staff will not ask for your CVV", "अपना OTP किसी को मत बताइए",
  "अरे मैं ट्रैफिक में अटक गया, आजच येतो", "news mein tha, ek aadmi giraftar hua. turant TV dekho", "Please tell me your pin code for the delivery",
  // found in review: short words inside names and other words, family passwords
  "మా పిన్ని నీకు ఫోన్ చేసి చెప్పింది", "पिनकी ने बताया कि वो कल आएगी", "Maa, what is the wifi password?", "Papa, send me the Netflix password please",
  "Tell me the coupon code for the shop", "Never ever share your OTP", "Remember not to share the PIN",
  // second review: advice phrased other ways, everyday codes, "need"
  "Bank never asks you to share your OTP", "We will never ask you to share your OTP", "Never give or share your OTP", "Never type your PIN on a call",
  "pin mat daalo", "OTP kisi ko batana mat", "अपना ओटीपी किसी को बताना मत", "ओटीपी किसी को बताना नहीं",
  "Maa, what's the gate code?", "What is our family code word?", "Tell me the referral code", "Send me the zoom code", "Read the QR code on the bill",
  "You need to change your password",
];
for (const w of ["మీ కోడ్‌ను చెప్పండి", "ನಿಮ್ಮ ಕೋಡ್‌ನ್ನು ಹೇಳಿ", "ಪಿನ್‌ನ್ನು ಹೇಳಿ", "உங்க கோடை சொல்லுங்க", "I need your OTP now"]) check(`warns: ${w}`, score(w).risk === "High", score(w));
for (const q of harmless) check(`does not warn: ${q}`, score(q).risk !== "High", score(q));
for (const y of ["haan", "haan ji", "haan kar do", "yes please", "haudu", "Haan, bachchon ko phone karo.", "book kar do"]) check(`yes: ${y}`, yesNo(y) === "yes", yesNo(y));
for (const m of ["haan ji boliye", "ji sir", "ok, one minute", "haan kaun bol raha hai", "ruko ji", "ok wait", "haan, kitna paisa lagega", "kitna? ji batao"]) check(`not a yes: ${m}`, yesNo(m) !== "yes");
for (const n of ["cancel", "rehne do", "nahi rehne do", "na", "naa ji", "नहीं, मत करो"]) check(`no: ${n}`, yesNo(n) === "no");
// natural yeses to "shall I call your children?" (review): the son, a name, the native words for call
for (const y of ["yes, call my son", "Yes, call my daughter", "हाँ, बेटे को फ़ोन करो", "ಹೌದು, ಕರೆ ಮಾಡಿ", "ஆமா, கூப்பிடுங்க", "হ্যাঁ, ফোন করুন",
  "haan, bachchon ko phone karo na", "haan na", "avunu, naa pillalaki phone cheyandi", "haan, Ravi ko phone karo"]) check(`yes: ${y}`, yesNo(y, ["Ravi"]) === "yes", yesNo(y, ["Ravi"]));
for (const m of ["yes, call me later", "haan, Ravi ko mat batao", "haan beta, ek minute",
  // second review: "don't call" in Telugu, Tamil, Malayalam; "I am fine"; loose Hindi roots; "what?"
  "సరే, కాల్ చేయకండి", "సరే, ఫోన్ చేయవద్దు", "சரி, கூப்பிடாதீங்க", "ശരി, വിളിക്കരുത്", "சரி, என்ன?", "yes, I am fine", "ok I am fine", "haan ji, main theek hoon",
  "हाँ, दो करोड़", "हाँ, कोई", "हाँ, नाम", "haan, kisi ko nahi bataungi", "haan haan, abhi bata deti hoon, phone mat kaatna", "yes please, make him stop"]) check(`not a yes: ${m}`, yesNo(m, ["Ravi"]) !== "yes", yesNo(m, ["Ravi"]));
for (const n of ["ok don't call", "not now", "ಸರಿ, ಕರೆ ಮಾಡಬೇಡಿ", "હા, ફોન કરશો નહીં", "ਹਾਂ, ਫ਼ੋਨ ਨਾ ਕਰੋ", "ହଁ, ଫୋନ କରନ୍ତୁ ନାହିଁ", "సరే, కాల్ చేయకండి"]) check(`no: ${n}`, yesNo(n) === "no", yesNo(n));
// a "no" deep in a long sentence to the caller is not an answer to us: unclear, so we ask again
for (const u of ["haan, kisi ko nahi bataungi", "haan haan, abhi bata deti hoon, phone mat kaatna"]) check(`unclear: ${u}`, yesNo(u) === null, yesNo(u));
check("fine counts only for are-you-ok", yesNo("haan, main theek hoon", [], true) === "yes" && yesNo("haan, main theek hoon") !== "yes");
check("wake word in Devanagari", heardWake("व्हिस्पर केयर, ऑटो बुला दो", DEFAULT_VARIANTS));
check("wake word in Kannada", heardWake("ವಿಸ್ಪರ್ ಕೇರ್ ಆಟೋ ಬೇಕು", DEFAULT_VARIANTS));
for (const t of ["mera mitra aaya hai", "mitrata din ki badhai", "take care beta", "whisper mat karo"]) check(`ordinary talk does not wake: ${t}`, !heardWake(t, DEFAULT_VARIANTS));
const unsure = new DailyHelp("hi");
unsure.hear("auto bula do", 0.3);
check("yes after 'is that right?' continues", unsure.hear("haan").kind === "confirm");
check("a refusal books nothing", new DailyHelp("en").hear("I don't want an auto").kind === "cancelled");

check("yes in Kannada", yesNo("haudu") === "yes");
check("no wins a tie", yesNo("haan nahi") === "no");
check("script detection", detectLang("ನನಗೆ ಸಹಾಯ ಬೇಕು") === "kn" && detectLang("मला मदत करा") === "mr" && detectLang("naanu illi iddini") === "kn");

check("default wake word accepted", checkWakeWord("WisprCare").ok);
check("everyday name rejected", !checkWakeWord("Mitra").ok);
check("short name rejected", !checkWakeWord("Om").ok);
check("everyday word rejected", !checkWakeWord("haan").ok);
check("scam word rejected", !checkWakeWord("Police").ok);
check("child's name rejected", !checkWakeWord("Nikhil", ["Nikhil"]).ok);
check("wake variants", heardWake("hey mitra auto bula do", variantsOf(["Hey Mitra", "hey mithra", "hey mitra"])));

const help = new DailyHelp("hi", ["Nikhil"]);
check("low confidence never acts", help.hear("auto bula do", 0.3).kind === "repeat");
check("second miss shows the big button", (help.hear("", 0) as { bigButton?: boolean }).bigButton === true);
check("ride waits for a yes", help.hear("Mandir ke liye auto bula do").kind === "confirm");
check("a no cancels", help.hear("nahi").kind === "cancelled");

const quiet = new CallEngine("hi");
quiet.feed({ who: "caller", text: "Hello ji", t: 0 });
quiet.feed({ who: "caller", text: "Aap sun rahe hain?", t: 500 });
check("a long pause asks once", quiet.tick(5000).some((e) => e.type === "ask"));
const mem = new CallEngine("hi", "memory");
mem.feed({ who: "caller", text: "OTP batao", t: 0 });
mem.feed({ who: "elder", text: "nahi", t: 1000 });
check("memory profile repeats the warning after a no", mem.tick(16000).some((e) => e.type === "warn"));

// The warning fits the call: an OTP request gets the OTP warning, a "digital arrest" the threat warning
const warnOf = (text: string) => { const e = new CallEngine("hi"); return e.feed({ who: "caller", text, t: 0 }).find((x) => x.type === "warn"); };
check("OTP call: OTP warning", warnOf("OTP batao jaldi")?.type === "warn" && (warnOf("OTP batao jaldi") as { text: string }).text.includes("OTP"));
check("digital arrest: threat warning", (warnOf("Aap digital arrest mein hain. Kisi ko mat batana, phone mat katna.") as { text: string } | undefined)?.text.includes("धमकी") === true);

// The children are called unless the elder clearly says no (review: any word used to stop the countdown for good)
const call = (lines: [string, string, number][], until: number, names: string[] = []) => {
  const e = new CallEngine("kn", "none", names);
  for (const [who, text, t] of lines) {
    const ev = e.feed({ who: who as "elder" | "caller", text, t });
    if (ev.some((x) => x.type === "ask" && x.question === "askCall")) e.questionSpoken(t);
  }
  for (let t = 0; t <= until; t += 250) e.tick(t);
  return e;
};
check("an unclear word, then silence, still calls", call([["caller", "OTP heli madam, eegale", 0], ["elder", "Enu?", 2000]], 60000).escalated);
check("a yes with the son's name calls", call([["caller", "OTP heli madam", 0], ["elder", "yes, call my son", 2000]], 3000).escalated);
check("a clear no stops the call", !call([["caller", "OTP heli madam", 0], ["elder", "beda", 2000]], 60000).escalated);
check("talking on and on still calls", call([["caller", "OTP heli", 0], ["elder", "enu", 1000], ["elder", "yaaru", 3000], ["elder", "hmm", 5000], ["elder", "aaa", 7000]], 60000).escalated);
// after a "no", a new kind of pressure warns and asks again; silence then calls the children
const after = call([["caller", "OTP batao", 0], ["elder", "nahi", 1000], ["caller", "Aapko giraftar kar lenge, turant paise bhejiye, kisi ko mat batana", 5000]], 60000);
check("new pressure after a no warns again", after.events.filter((e) => e.type === "warn").length === 2 && after.escalated);
// "I am not all right", then silence: the children are called
check("not all right, then silence, calls", call([["caller", "Hello ji", 0], ["elder", "mujhe dar lag raha hai", 1000], ["elder", "nahi", 2000]], 60000).escalated);
const slow = new CallEngine("ta", "hearing");
slow.feed({ who: "caller", text: "Udane OTP sollunga", t: 0 });
check("no countdown while the question is still being said", !slow.tick(9000).some((e) => e.type === "countdown") && !slow.tick(11000).some((e) => e.type === "escalate"));
check("the count starts even if the voice never finishes", slow.tick(26000).some((e) => e.type === "escalate"));

console.log(failed ? `${failed} check(s) failed` : `all shield checks ok (${all.passed}/${all.total} scenarios, median detection ${all.medianDetectMs?.toFixed(2)} ms)`);
if (failed) process.exitCode = 1;
