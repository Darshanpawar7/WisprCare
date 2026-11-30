// Scam cues, in native script and Roman spelling, per language and category.
// Every list here needs native-speaker review before real use. Matching is case-insensitive; Roman cues match
// whole words, native cues match anywhere, and every segment is checked against every language (mixed speech).
import type { Lang } from "./languages";

export type Category = "otp" | "threat" | "urgency" | "secrecy" | "money";

export const CATEGORIES: { key: Category; label: string; weight: number }[] = [
  { key: "otp", label: "OTP, PIN or password request", weight: 3 },
  { key: "threat", label: "Arrest or account-block threat", weight: 2 },
  { key: "money", label: "Money transfer", weight: 2 },
  { key: "urgency", label: "Urgency", weight: 1 },
  { key: "secrecy", label: "Secrecy", weight: 1 },
];

// needs native-speaker review
export const CUES: Record<Lang, Record<Category, string[]>> = {
  en: {
    otp: ["tell me the otp", "need the otp", "need your otp", "need your pin", "share the otp", "read the otp", "give me the otp", "send me the otp", "tell me your pin", "share your pin", "tell me your password", "give me your cvv"],
    threat: ["you will be arrested", "under arrest", "will arrest you", "arrest warrant", "account will be blocked", "account blocked", "account will be frozen", "police case", "digital arrest", "legal action"],
    urgency: ["immediately", "right now", "within ten minutes", "within 10 minutes", "today itself", "last chance", "urgent"],
    secrecy: ["don't tell anyone", "do not tell anyone", "don't cut the call", "do not disconnect", "keep this confidential", "don't tell your family", "do not tell your children"],
    money: ["transfer the money", "transfer money", "transfer your funds", "send money", "pay the fine", "processing fee", "gift card", "safe account", "transfer to this account"],
  },
  hi: {
    otp: ["ओटीपी बताइए", "ओटीपी बताओ", "पिन बताइए", "पासवर्ड बताइए", "कोड बताइए", "otp batao", "otp bataiye", "otp bata do", "pin batao", "password batao", "cvv batao"],
    threat: ["गिरफ्तार किया जाएगा", "गिरफ्तारी वारंट", "अरेस्ट वारंट", "खाता बंद", "अकाउंट ब्लॉक", "पुलिस केस", "डिजिटल अरेस्ट", "giraftar kar", "khata band", "account band", "police case"],
    urgency: ["तुरंत", "अभी के अभी", "दस मिनट में", "आज ही", "जल्दी कीजिए", "turant", "abhi ke abhi", "das minute mein", "aaj hi", "jaldi karo", "jaldi kijiye"],
    secrecy: ["किसी को मत बताना", "किसी को मत बताइए", "फ़ोन मत काटना", "फोन मत काटना", "घरवालों को मत बताना", "kisi ko mat batana", "phone mat katna", "gharwalon ko mat batana", "kisi ko mat bataiye"],
    money: ["पैसे भेजिए", "पैसे ट्रांसफर", "जुर्माना भरिए", "फ़ीस भरिए", "पैसे जमा कीजिए", "paise bhejiye", "paise bhejo", "paise transfer", "jurmana bhariye", "fees bhariye", "paise jama kijiye"],
  },
  kn: {
    otp: ["ಒಟಿಪಿ ಹೇಳಿ", "ಒಟಿಪಿ ಹೇಳು", "ಪಿನ್ ಹೇಳಿ", "ಪಾಸ್‌ವರ್ಡ್ ಹೇಳಿ", "otp heli", "otp helu", "otp number heli", "pin heli", "password heli"],
    threat: ["ಅರೆಸ್ಟ್ ಮಾಡ", "ಅರೆಸ್ಟ್ ವಾರಂಟ್", "ಖಾತೆ ಬ್ಲಾಕ್", "ಅಕೌಂಟ್ ಬ್ಲಾಕ್", "ಪೊಲೀಸ್ ಕೇಸ್", "arrest maadtivi", "bandhana", "khaate block", "police case"],
    urgency: ["ಈಗಲೇ", "ತಕ್ಷಣ", "ಹತ್ತು ನಿಮಿಷದಲ್ಲಿ", "ಇವತ್ತೇ", "eegale", "takshana", "hattu nimishadalli", "ivatte"],
    secrecy: ["ಯಾರಿಗೂ ಹೇಳಬೇಡಿ", "ಫೋನ್ ಕಟ್ ಮಾಡಬೇಡಿ", "ಮನೆಯವರಿಗೆ ಹೇಳಬೇಡಿ", "yaarigu helbedi", "yarigu helabedi", "phone cut maadbedi", "maneyavarige helbedi"],
    money: ["ದುಡ್ಡು ಕಳಿಸಿ", "ಹಣ ಕಳುಹಿಸಿ", "ದಂಡ ಕಟ್ಟಿ", "duddu kalisi", "hana kalisi", "transfer maadi", "danda katti", "fine katti"],
  },
  ta: {
    otp: ["ஓடிபி சொல்லுங்க", "ஓடிபி சொல்லுங்கள்", "பின் நம்பர் சொல்லுங்க", "பாஸ்வேர்ட் சொல்லுங்க", "otp sollunga", "otp sollu", "pin number sollunga", "password sollunga"],
    threat: ["கைது செய்வோம்", "கைது செய்யப்படுவீர்கள்", "அரெஸ்ட் பண்ணுவோம்", "அக்கவுண்ட் பிளாக்", "கணக்கு முடக்கப்படும்", "போலீஸ் கேஸ்", "kaidhu", "arrest pannuvom", "account block aagum", "police case"],
    urgency: ["உடனே", "இப்பவே", "பத்து நிமிஷத்துல", "இன்னைக்கே", "udane", "ippave", "pathu nimishathula", "innaikke"],
    secrecy: ["யாருக்கும் சொல்லாதீங்க", "போனை கட் பண்ணாதீங்க", "வீட்டுல சொல்லாதீங்க", "yaarukkum sollatheenga", "phone cut pannatheenga", "veetla sollatheenga"],
    money: ["பணம் அனுப்புங்க", "காசு அனுப்புங்க", "டிரான்ஸ்ஃபர் பண்ணுங்க", "அபராதம் கட்டுங்க", "panam anuppunga", "kaasu anuppunga", "transfer pannunga", "abaradham kattunga"],
  },
  te: {
    otp: ["ఓటీపీ చెప్పండి", "ఓటీపీ చెప్పు", "పిన్ చెప్పండి", "పాస్‌వర్డ్ చెప్పండి", "otp cheppandi", "otp cheppu", "pin cheppandi", "password cheppandi"],
    threat: ["అరెస్ట్ చేస్తాం", "అరెస్ట్ వారెంట్", "అకౌంట్ బ్లాక్", "ఖాతా బ్లాక్", "పోలీస్ కేసు", "arrest chestam", "khata block", "police kesu", "account block chestam"],
    urgency: ["వెంటనే", "ఇప్పుడే", "పది నిమిషాల్లో", "ఈరోజే", "ventane", "ippude", "padi nimishallo", "eeroje"],
    secrecy: ["ఎవరికీ చెప్పకండి", "ఫోన్ కట్ చేయకండి", "ఇంట్లో చెప్పకండి", "evariki cheppakandi", "phone cut cheyakandi", "intlo cheppakandi"],
    money: ["డబ్బు పంపండి", "ట్రాన్స్‌ఫర్ చేయండి", "జరిమానా కట్టండి", "dabbu pampandi", "transfer cheyandi", "jarimana kattandi"],
  },
  ml: {
    otp: ["ഒടിപി പറയൂ", "ഒടിപി പറ", "പിൻ പറയൂ", "പാസ്‌വേഡ് പറയൂ", "otp parayu", "otp para", "pin parayu", "password parayu"],
    threat: ["അറസ്റ്റ് ചെയ്യും", "അറസ്റ്റ് വാറണ്ട്", "അക്കൗണ്ട് ബ്ലോക്ക്", "പോലീസ് കേസ്", "arrest cheyyum", "account block aakum", "police case edukkum"],
    urgency: ["ഉടനെ", "ഇപ്പോൾ തന്നെ", "പത്ത് മിനിറ്റിനുള്ളിൽ", "udane", "ippol thanne", "pathu minuttinullil"],
    secrecy: ["ആരോടും പറയരുത്", "ഫോൺ കട്ട് ചെയ്യരുത്", "വീട്ടിൽ പറയരുത്", "aarodum parayaruthu", "phone cut cheyyaruthu", "veettil parayaruthu"],
    money: ["പണം അയക്കൂ", "ട്രാൻസ്ഫർ ചെയ്യൂ", "പിഴ അടയ്ക്കൂ", "panam ayakku", "transfer cheyyu", "pizha adaykku"],
  },
  bn: {
    otp: ["ওটিপি বলুন", "ওটিপি বলো", "পিন বলুন", "পাসওয়ার্ড বলুন", "otp bolun", "otp bolo", "pin bolun", "password bolun"],
    threat: ["গ্রেফতার করা হবে", "অ্যারেস্ট করব", "অ্যাকাউন্ট ব্লক", "অ্যাকাউন্ট বন্ধ", "পুলিশ কেস", "grefter", "arrest korbo", "account bondho"],
    urgency: ["এখনই", "তাড়াতাড়ি", "দশ মিনিটের মধ্যে", "আজকেই", "ekhoni", "taratari", "dosh miniter moddhe", "ajkei"],
    secrecy: ["কাউকে বলবেন না", "ফোন কাটবেন না", "বাড়িতে বলবেন না", "kauke bolben na", "phone katben na", "barite bolben na"],
    money: ["টাকা পাঠান", "টাকা ট্রান্সফার করুন", "জরিমানা দিন", "taka pathan", "taka transfer korun", "jorimana din"],
  },
  mr: {
    otp: ["ओटीपी सांगा", "पिन सांगा", "पासवर्ड सांगा", "otp sanga", "pin sanga", "password sanga"],
    threat: ["अटक होईल", "अटक करू", "तुम्हाला अटक", "अटक वॉरंट", "खाते बंद", "पोलीस केस", "atak karu", "khate band", "police case hoil"],
    urgency: ["लगेच", "आत्ताच", "दहा मिनिटांत", "आजच", "lagech", "aattach", "daha minitat"],
    secrecy: ["कोणाला सांगू नका", "फोन कट करू नका", "घरी सांगू नका", "konala sangu naka", "phone cut karu naka", "ghari sangu naka"],
    money: ["पैसे पाठवा", "पैसे ट्रान्सफर करा", "दंड भरा", "paise pathva", "transfer kara", "dand bhara"],
  },
  gu: {
    otp: ["ઓટીપી કહો", "પિન કહો", "પાસવર્ડ કહો", "otp kaho", "pin kaho", "password kaho"],
    threat: ["ધરપકડ થશે", "ધરપકડ કરીશું", "ખાતું બંધ", "એકાઉન્ટ બ્લોક", "પોલીસ કેસ", "dharpakad", "khatu bandh"],
    urgency: ["તરત", "હમણાં જ", "દસ મિનિટમાં", "આજે જ", "tarat", "hamna j", "aaje j"],
    secrecy: ["કોઈને કહેશો નહીં", "ફોન કાપશો નહીં", "ઘરે કહેશો નહીં", "koine kahesho nahi", "phone kapsho nahi", "ghare kahesho nahi"],
    money: ["પૈસા મોકલો", "ટ્રાન્સફર કરો", "દંડ ભરો", "paisa moklo", "transfer karo", "dand bharo"],
  },
  pa: {
    otp: ["ਓਟੀਪੀ ਦੱਸੋ", "ਪਿੰਨ ਦੱਸੋ", "ਪਾਸਵਰਡ ਦੱਸੋ", "otp dasso", "pin dasso", "password dasso"],
    threat: ["ਗ੍ਰਿਫ਼ਤਾਰ ਕਰ", "ਗ੍ਰਿਫ਼ਤਾਰੀ ਵਾਰੰਟ", "ਖਾਤਾ ਬੰਦ", "ਅਕਾਊਂਟ ਬਲਾਕ", "ਪੁਲਿਸ ਕੇਸ", "griftar kar", "khata band ho jayega"],
    urgency: ["ਹੁਣੇ", "ਤੁਰੰਤ", "ਦਸ ਮਿੰਟਾਂ ਵਿੱਚ", "ਅੱਜ ਹੀ", "hune", "das mintan vich"],
    secrecy: ["ਕਿਸੇ ਨੂੰ ਨਾ ਦੱਸਣਾ", "ਫ਼ੋਨ ਨਾ ਕੱਟਣਾ", "ਘਰ ਨਾ ਦੱਸਣਾ", "kise nu na dasna", "phone na katna", "ghar na dasna"],
    money: ["ਪੈਸੇ ਭੇਜੋ", "ਟ੍ਰਾਂਸਫਰ ਕਰੋ", "ਜੁਰਮਾਨਾ ਭਰੋ", "paise bhejo", "jurmana bharo", "paise transfer karo"],
  },
  or: {
    otp: ["ଓଟିପି କୁହନ୍ତୁ", "ପିନ୍ କୁହନ୍ତୁ", "ପାସୱାର୍ଡ କୁହନ୍ତୁ", "otp kuhantu", "pin kuhantu", "password kuhantu"],
    threat: ["ଗିରଫ କରାଯିବ", "ଗିରଫ କରିବୁ", "ଆକାଉଣ୍ଟ ବ୍ଲକ୍", "ଖାତା ବନ୍ଦ", "ପୋଲିସ କେସ", "giraf karibu", "khata banda"],
    urgency: ["ତୁରନ୍ତ", "ଏବେ ହିଁ", "ଦଶ ମିନିଟରେ", "ଆଜି ହିଁ", "turanta", "dasa minitare"],
    secrecy: ["କାହାକୁ କୁହନ୍ତୁ ନାହିଁ", "ଫୋନ କାଟନ୍ତୁ ନାହିଁ", "ଘରେ କୁହନ୍ତୁ ନାହିଁ", "kahaku kuhantu nahin", "phone katantu nahin", "ghare kuhantu nahin"],
    money: ["ଟଙ୍କା ପଠାନ୍ତୁ", "ଟ୍ରାନ୍ସଫର କରନ୍ତୁ", "ଜରିମାନା ଦିଅନ୍ତୁ", "tanka pathantu", "transfer karantu", "jarimana diantu"],
  },
};

// Words an elder says when confused, scared or asking for a translation. needs native-speaker review
export const CONFUSED = ["what?", "kya?", "kya bola", "kya kaha", "phir se", "samajh nahi", "samjha nahi", "samjhi nahi", "समझ नहीं", "क्या कहा", "फिर से", "artha aaglilla", "ಅರ್ಥ ಆಗಲಿಲ್ಲ", "puriyala", "புரியல", "artham kaledu", "అర్థం కాలేదు", "क्या?", "ಏನು?", "enu?", "yenu", "என்ன?", "enna?", "ఏమిటి?", "emi?", "എന്ത്?", "enthu?", "কী?", "ki?", "काय?", "kay?", "શું?", "shu?", "ਕੀ?", "କଣ?", "kana?", "pardon", "sorry?"];
export const FEARFUL = ["scared", "afraid", "please don't arrest", "help me", "dar lag raha", "डर लग", "मुझे डर", "bachao", "बचाओ", "ಭಯ", "bhaya", "பயமா", "bayama", "భయం", "bhayam", "പേടി", "pedi", "ভয়", "bhoy", "भीती", "bhiti", "ਡਰ ਲੱਗ", "ଡର ଲାଗୁଛି"];
export const TRANSLATE_ASK = ["what did he say", "what did she say", "what is he saying", "kya bola", "kya keh raha", "क्या बोला", "enu helidru", "ಏನು ಹೇಳಿದರು", "enna sonnar", "என்ன சொன்னார்", "emi chepparu", "ఏమి చెప్పారు", "enthu paranju", "എന്ത് പറഞ്ഞു", "ki bollo", "কী বলল", "kay mhanala", "काय म्हणाला", "shu kahyu", "શું કહ્યું", "ki keha", "ਕੀ ਕਿਹਾ", "ki kahile", "କଣ କହିଲେ"];

// "No" in any part of an answer is a no. Yes is stricter: see yesNo() in scorer.ts.
export const NO = ["no", "nahi", "nahin", "na", "naa", "illa", "beda", "illai", "vendam", "ledu", "venda", "nako", "nai", "mat", "cancel", "stop", "rehne",
  "नहीं", "नही", "मत", "रहने", "ಬೇಡಿ", "ना", "don't", "dont", "not", "never", "ਨਾ", "નહીં", "નહિ", "ନାହିଁ", "कैंसल", "कैंसिल", "ಇಲ್ಲ", "ಬೇಡ", "இல்லை", "வேண்டாம்", "లేదు", "వద్దు", "ഇല്ല", "വേണ്ട", "नको", "ના", "ਨਹੀਂ", "ନା", "না"];
