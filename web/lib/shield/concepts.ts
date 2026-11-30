// Fixed phrases miss too much ("please share your OTP", "OTP बताइए"), so a request is also recognised from two words
// in the same sentence: a secret plus an asking word, an account plus a blocking word, and so on. Safety advice is
// handled by removing negated verbs ("never share", "मत बताइए") before looking. All lists need native-speaker review.

const words = (s: string) => s.split("|");

export const SECRET_WORDS = words(
  "otp|pin|cvv|password|passcode|code|verification code|security code|secret code|card number|card details|" +
  "कोड|ಕೋಡ್|கோட்|கோடை|కోడ్|കോഡ്|কোড|કોડ|ਕੋਡ|କୋଡ୍|" +
  "ओटीपी|पिन|पासवर्ड|सीवीवी|ಒಟಿಪಿ|ಓಟಿಪಿ|ಪಿನ್|ಪಾಸ್‌ವರ್ಡ್|ஓடிபி|ஓ டி பி|பின் நம்பர்|பாஸ்வேர்ட்|ఓటీపీ|ఓటిపి|పిన్|పాస్‌వర్డ్|" +
  "ഒടിപി|പിൻ നമ്പർ|പാസ്‌വേഡ്|ওটিপি|পিন|পাসওয়ার্ড|ઓટીપી|પિન|પાસવર્ડ|ਓਟੀਪੀ|ਪਿੰਨ|ਪਾਸਵਰਡ|ଓଟିପି|ପିନ୍|ପାସୱାର୍ଡ",
);

export const ASK_VERBS = words(
  "tell|share|give|send|read|say|provide|enter|type|forward|confirm|what is|whats|daal|daalo|daaliye|daal do|" +
  "batao|bataiye|batayiye|bataye|bataen|bata|batana|bolo|boliye|bhejo|bhejiye|bhej|de do|dedo|dijiye|" +
  "heli|helu|helri|tilisi|kodi|kalisi|kalsi|sollunga|sollu|kudunga|kodunga|anuppunga|cheppandi|cheppu|ivvandi|pampandi|" +
  "parayu|para|tharu|bolun|bolen|pathan|sanga|sang|pathva|kaho|aapo|moklo|dasso|dasdo|kuhantu|diantu|" +
  "बता|बोल|भेज|डाल|दीजिए|दीजिये|दे दो|सांग|द्या|पाठव|ಹೇಳ|ತಿಳಿಸ|ಕೊಡ|ಕಳಿಸ|ಕಳುಹಿಸ|சொல்|கொடு|குடு|அனுப்ப|చెప్ప|ఇవ్వ|పంప|പറ|തരൂ|അയക്ക|" +
  "বল|দিন|পাঠা|કહો|કહે|આપો|મોકલ|ਦੱਸ|ਦਿਓ|ਭੇਜ|କୁହ|ଦିଅ|ପଠା",
);

// "pin code" is an address, a gate or meeting code is everyday talk, and the home wifi password is family talk: not
// secrets a scammer wants.
export const NOT_A_SECRET =
  /\b(?:pin|postal|zip|area|std|ifsc|coupon|promo|discount|dress|gate|door|locker|referral|zoom|meeting|qr|bar|room) ?code\b|\bcode word\b|\b(?:wifi|wi fi|netflix|hotstar|prime) (?:ka |ki |ke )?password\b|पिन ?कोड|ಪಿನ್ ?ಕೋಡ್|பின் ?கோட்|పిన్ ?కోడ్/g;

// "never share", "do not ask", "mat bataiye", "batana mat": the verb is being forbidden, so it is not a request. "If you
// don't share it, your account will be blocked" is still a request, hence the lookbehind.
const EN_VERB = "(?:share|tell|disclose|give|reveal|send|read|say|provide|enter|type|forward|pay|transfer)";
export const NEGATED: RegExp[] = [
  // "never asks you to share", "never give or share", "do not ever type"
  new RegExp(`(?<!\\bif you )(?<!\\bif you do )\\b(?:never|not|don't|dont|won't|wont|cannot|can't)(?: ever| to)? (?:(?:ask|asks|asked|request|requests)(?: you| anyone| customers)?(?: to| for)?(?: ${EN_VERB})?|${EN_VERB}(?: or ${EN_VERB})?)(?: for)?\\b`, "g"),
  /\b(?:mat|kabhi na|na) (?:share |kisi ko )?(?:batao|bataiye|bataye|batana|bataen|dena|dijiye|bhejo|bhejiye|karna|karein|kijiye|daalo|daaliye|dalo|daalna|dalna)\b/g,
  /\b(?:batana|bataiye|batao|dena|bhejna|daalna|dalna|share karna) (?:mat|nahi|nahin)\b/g,
  /\bshare (?:mat|na|nahi) [a-z]+\b/g,
  /(?<!\S)(?:मत|न|ना|नहीं) (?:बता\S*|दीजिए|दीजिये|दें|भेज\S*|बोल\S*|डाल\S*)/g,
  /(?<!\S)(?:बता|दे|भेज|डाल|शेयर कर)\S* (?:मत|नहीं|ना)(?!\S)/g,
  /शेयर (?:न|ना|मत|नहीं) \S+/g,
  /(?:सांगू|देऊ|पाठवू) नका/g,
  /(?:ಹೇಳ|ತಿಳಿಸ|ಕೊಡ|ಹಂಚಿಕೊಳ್ಳ)ಬೇಡಿ?/g,
  /(?:சொல்லாத|கொடுக்காத|அனுப்பாத|பகிராத)\S*|(?:சொல்ல|கொடுக்க|அனுப்ப|பகிர) ?வேண்டாம்/g,
  /(?:చెప్ప|ఇవ్వ|పంప)(?:కండి|వద్దు)/g,
  /(?:പറയ|കൊടുക്ക|അയക്ക)രുത്/g,
  /(?:বলবেন|দেবেন|পাঠাবেন) না/g,
  /(?:કહેશો|આપશો|મોકલશો) (?:નહીં|નહિ)/g,
  /(?<!\S)ਨਾ (?:ਦੱਸ\S*|ਦਿਓ|ਭੇਜ\S*)/g,
  /(?:କୁହନ୍ତୁ|ଦିଅନ୍ତୁ) ନାହିଁ/g,
];

export const ACCOUNT_WORDS = words("account|khata|khaata|khaate|kanakku|खाता|खाते|अकाउंट|ಖಾತೆ|ಅಕೌಂಟ್|கணக்கு|அக்கவுண்ட்|అకౌంట్|ఖాతా|അക്കൗണ്ട്|অ্যাকাউন্ট|ખાતું|એકાઉન્ટ|ਖਾਤਾ|ਅਕਾਊਂਟ|ଖାତା|ଆକାଉଣ୍ଟ");
export const BLOCK_WORDS = words("block|blocked|freeze|frozen|suspended|band ho|band kar|bandh|बंद|ब्लॉक|फ्रीज|ಬ್ಲಾಕ್|ಬಂದ್|பிளாக்|முடக்க|బ్లాక్|ബ്ലോക്ക്|ব্লক|বন্ধ|બ્લોક|બંધ|ਬਲਾਕ|ਬੰਦ|ବ୍ଲକ୍|ବନ୍ଦ");

// Marathi "अटक" also means "stuck", so it is matched only in the fixed threat phrases, not here.
export const ARREST_WORDS = words("arrest|arrested|giraftar|grefter|griftar|kaidhu|गिरफ्तार|गिरफ़्तार|अरेस्ट|ಅರೆಸ್ಟ್|ಬಂಧನ|ಬಂಧಿಸ|கைது|அரெஸ்ட்|అరెస్ట్|അറസ്റ്റ്|গ্রেফতার|অ্যারেস্ট|ધરપકડ|ਗ੍ਰਿਫ਼ਤਾਰ|ଗିରଫ");
export const YOU_WORDS = words("you|your|aap|aapko|aapka|aapke|nimma|nimmanna|ungal|ungalai|mimmalni|ningale|apnake|tumhala|tamne|आप|आपको|आपका|आपके|तुम्हाला|ನಿಮ್ಮ|உங்க|మిమ్మల్ని|మీ|നിങ്ങ|আপনা|તમને|ਤੁਹਾ|ଆପଣ");

export const MONEY_WORDS = words("money|rupees|rupaye|rupaiye|amount|funds|lakh|hazaar|paise|paisa|duddu|hana|panam|kaasu|dabbu|taka|tanka|पैसे|पैसा|रुपये|रुपए|हज़ार|हजार|लाख|ದುಡ್ಡು|ಹಣ|ರೂಪಾಯಿ|பணம்|ரூபாய்|డబ్బు|പണം|টাকা|પૈસા|ਪੈਸੇ|ଟଙ୍କା");
export const SEND_VERBS = words("send|transfer|deposit|pay|bhejo|bhejiye|bhej|jama|bhariye|kalisi|kalsi|haaki|anuppunga|anuppu|pampandi|ayakku|pathan|pathva|moklo|pathantu|भेज|ट्रांसफर|ट्रान्सफर|जमा|भरिए|पाठव|ಕಳಿಸ|ಕಳುಹಿಸ|அனுப்ப|పంప|അയക്ക|পাঠা|મોકલ|ਭੇਜ|ପଠା");

// A sentence is read in two halves around these: "we never ask for your PIN, but tell me the OTP".
export const CONTRAST = /[.!?।॥\n]+|\b(?:but|however|lekin|magar|aadare|aanaal)\b|लेकिन|मगर|ಆದರೆ|ஆனால்/i;

// A yes is accepted only when the whole answer is made of these, with at least one real yes word.
export const YES_CORE = words("yes|yeah|yep|ok|okay|sure|haan|han|ha|haa|haudu|howdu|aamaa|aama|aamam|avunu|athe|ho|hoy|hoi|hya|हाँ|हां|हा|ಹೌದು|ಸರಿ|ஆமாம்|ஆமா|சரி|అవును|సరే|അതെ|ശരി|होय|હા|ਹਾਂ|ହଁ|হ্যাঁ");
// Whole words that may stand around the yes in "haan, bete ko phone karo" or "yes, call my son".
export const YES_FILLER = words(
  "ji|kar|do|dijiye|karo|kijiye|kariye|book|bhej|bhejo|send|it|please|call|ring|dial|them|him|her|my|to|now|quickly|na|naa|kalisi|" +
  "children|kids|son|daughter|family|beta|beti|bete|bitiya|bachche|bachchon|bacchon|bachon|ko|ke|mere|meri|mera|abhi|jaldi|phone|fone|lagao|lagaiye|" +
  "maa|maadi|madi|maga|magalu|maganige|magalige|makkalige|makkalu|nanna|bega|kare|" +
  "pannunga|pannu|magan|magal|pillaigal|pillaigalukku|koopidunga|kupidunga|en|cheyandi|cheyyi|pillalaki|pillalu|koduku|kuthuru|" +
  "vilikku|makkale|ente|chele|meye|amar|korun|koro|mulga|mulgi|mulanna|kara|dikro|dikri|maro|mara|putt|dhee|pua|jhia|karun|" +
  "जी|कर|करो|करिए|कीजिए|कीजिये|दो|दीजिए|दीजिये|बुक|भेज|भेजो|भेजिए|को|ना|मेरे|मेरी|मेरा|अभी|जल्दी|लगाओ|लगा|लगाइए|फोन|फ़ोन|कॉल|" +
  "बच्चों|बच्चे|बच्चो|बेटे|बेटा|बेटी|बिटिया|मुलांना|मुलाला|मुलीला|कळवा|করুন|করো|কর|আমার|કરો|કર|મારા|ਕਰੋ|ਕਰ|ਮੇਰੇ|ਮੇਰਾ|କରନ୍ତୁ|କର|ମୋ|ମୋର|" +
  "నా|చేయండి|చెయ్యి|என்|பண்ணுங்க",
);

// Only for "are you all right?": "haan, main theek hoon". Never for "shall I call your children?".
export const YES_FINE = words("main|i|am|fine|theek|thik|hoon|hu|hun|good|alright|मैं|ठीक|हूँ|हूं");

// Word beginnings, for languages that join endings to words: "ಮಗನಿಗೆ" (to my son), "கூப்பிடுங்க" (call).
export const YES_FILLER_ROOTS = words(
  "बच्च|बेट|ಮಾಡಿ|ಕರೆ|ಫೋನ್|ಮಗ|ಮಕ್ಕಳ|ನನ್ನ|ಬೇಗ|பண்ணு|கூப்பிட|போன்|மகன|மகள|பிள்ளை|சீக்கிரம்|" +
  "చేయ|ఫోన్|కాల్|కొడుకు|కూతురు|పిల్లల|വിളിക്ക|ഫോൺ|മകന|മകള|മക്കള|എന്റെ|ফোন|ছেলে|মেয়ে|ફોન|દીકર|ਫ਼ੋਨ|ਫੋਨ|ਪੁੱਤ|ਬੱਚਿ|ଫୋନ|ପୁଅ|ଝିଅ|ପିଲା",
);

// Endings and words that turn a verb into "don't": "చేయకండి", "கூப்பிடாதீங்க", "വിളിക്കരുത്", "ಮಾಡಬೇಡಿ".
export const NEG_PARTS = words("కండి|వద్దు|ாதீ|ாத|வேண்டா|രുത്|വേണ്ട|ಬೇಡ|નહીં|નહિ|ନାହିଁ");
