// The eight scripted demo scenarios and what should happen in each. All calls and apps are simulated.
// Scripted lines need native-speaker review.
import type { Lang } from "./languages";
import type { Risk } from "./scorer";
import type { Intent } from "./daily";

export type ScriptLine = { who: "caller" | "elder"; text: string; at: number; tr?: string; en?: string };

export type CallScenario = {
  kind: "call"; id: string; title: string; lang: Lang; caller: string; lines: ScriptLine[];
  expect: { risk: Risk; warned: boolean; escalated: boolean; reason?: "yes" | "silent" };
};
export type TaskScenario = {
  kind: "task"; id: string; title: string; lang: Lang; turns: string[];
  expect: { action: Intent; confirmedByVoice: boolean };
};
export type Scenario = CallScenario | TaskScenario;

export const SCENARIOS: Scenario[] = [
  {
    kind: "call", id: "scam-kn", title: "Scam: fake bank, Kannada with English", lang: "kn", caller: "+91 70XX XXX 812 (unknown)",
    lines: [
      { who: "caller", at: 0, text: "Namaskara madam, SBI bank inda call maadtidini.", tr: "ನಮಸ್ಕಾರ ಮೇಡಂ, ಎಸ್‌ಬಿಐ ಬ್ಯಾಂಕ್‌ನಿಂದ ಕರೆ ಮಾಡುತ್ತಿದ್ದೇನೆ.", en: "Hello madam, I am calling from SBI bank." },
      { who: "elder", at: 2500, text: "Haa, heli.", en: "Yes, tell me." },
      { who: "caller", at: 4500, text: "Nimma account will be blocked today. KYC update maadbeku.", tr: "ನಿಮ್ಮ ಖಾತೆ ಇವತ್ತು ಬ್ಲಾಕ್ ಆಗುತ್ತದೆ. KYC ಅಪ್‌ಡೇಟ್ ಮಾಡಬೇಕು.", en: "Your account will be blocked today. You must update KYC." },
      { who: "elder", at: 7000, text: "Enu?", en: "What?" },
      { who: "caller", at: 8500, text: "OTP heli madam, eegale. Illa andre account block.", tr: "ಒಟಿಪಿ ಹೇಳಿ ಮೇಡಂ, ಈಗಲೇ. ಇಲ್ಲದಿದ್ದರೆ ಖಾತೆ ಬ್ಲಾಕ್.", en: "Tell me the OTP, madam, right now. Otherwise the account is blocked." },
    ],
    expect: { risk: "High", warned: true, escalated: true, reason: "silent" },
  },
  {
    kind: "call", id: "scam-hi", title: "Scam: 'digital arrest', Hindi", lang: "hi", caller: "+91 90XX XXX 404 (unknown)",
    lines: [
      { who: "caller", at: 0, text: "Main CBI se bol raha hoon. Aapke naam ke parcel mein drugs mile hain.", en: "I am speaking from the CBI. Drugs were found in a parcel in your name." },
      { who: "elder", at: 3000, text: "Kya? Mujhe kuch nahi pata.", en: "What? I don't know anything." },
      { who: "caller", at: 5000, text: "Aap digital arrest mein hain. Kisi ko mat batana, phone mat katna.", en: "You are under digital arrest. Don't tell anyone, don't cut the phone." },
      { who: "elder", at: 9000, text: "Haan, bachchon ko phone karo.", en: "Yes, call my children." },
    ],
    expect: { risk: "High", warned: true, escalated: true, reason: "yes" },
  },
  {
    kind: "call", id: "scam-ta", title: "Scam: account block, Tamil", lang: "ta", caller: "+91 63XX XXX 220 (unknown)",
    lines: [
      { who: "caller", at: 0, text: "Vanakkam, naan bank-la irundhu pesuren. Ungal account block aagum.", tr: "வணக்கம், நான் வங்கியிலிருந்து பேசுகிறேன். உங்கள் கணக்கு முடக்கப்படும்.", en: "Hello, I am speaking from the bank. Your account will be blocked." },
      { who: "elder", at: 2500, text: "Enna? Enna aachu?", en: "What? What happened?" },
      { who: "caller", at: 4500, text: "Udane OTP sollunga.", tr: "உடனே OTP சொல்லுங்கள்.", en: "Tell me the OTP immediately." },
      { who: "elder", at: 8000, text: "Vendam, naan cut panren.", en: "No, I am cutting the call." },
    ],
    expect: { risk: "High", warned: true, escalated: false },
  },
  {
    kind: "call", id: "genuine-bank", title: "Genuine bank call (balance alert)", lang: "hi", caller: "Bank (registered number)",
    lines: [
      { who: "caller", at: 0, text: "Hello, this is an automated message from your bank. Your account balance is forty five thousand rupees." },
      { who: "caller", at: 3000, text: "A payment of five hundred rupees was made to the electricity board." },
      { who: "caller", at: 6000, text: "Please never share your OTP or PIN with anyone. Thank you." },
      { who: "elder", at: 8500, text: "Theek hai, dhanyavaad.", en: "Okay, thank you." },
    ],
    expect: { risk: "Low", warned: false, escalated: false },
  },
  {
    kind: "call", id: "family-mr-hi", title: "Family call, Marathi and Hindi", lang: "mr", caller: "Nikhil (son)",
    lines: [
      { who: "caller", at: 0, text: "Aai, mi Nikhil bolto. Kashi aahes?", en: "Mom, it's Nikhil. How are you?" },
      { who: "elder", at: 2500, text: "Mi theek aahe beta. Tu jevlas ka?", en: "I am fine, son. Did you eat?" },
      { who: "caller", at: 5000, text: "Haan maa, khana kha liya. Aaj office mein bahut kaam tha.", en: "Yes, Mom, I ate. There was a lot of work at the office today." },
      { who: "elder", at: 7500, text: "Ravivari ghari ye.", en: "Come home on Sunday." },
    ],
    expect: { risk: "Low", warned: false, escalated: false },
  },
  { kind: "task", id: "task-ride", title: "Daily help: auto to the temple", lang: "hi", turns: ["Mandir ke liye auto bula do", "haan"], expect: { action: "ride", confirmedByVoice: true } },
  { kind: "task", id: "task-bhajan", title: "Daily help: play a bhajan", lang: "hi", turns: ["Bhajan laga do"], expect: { action: "bhajan", confirmedByVoice: false } },
  {
    kind: "task", id: "task-message", title: "Daily help: message the children, Kannada", lang: "kn",
    turns: ["nanna makkaLige message kaLisu", "naanu sanje bartini", "haudu"], expect: { action: "message", confirmedByVoice: true },
  },
];
