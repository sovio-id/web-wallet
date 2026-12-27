import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';
import { I18nProvider } from 'react-aria-components';
import type { ClaimValue, Localized } from './api/types';

export type Language = 'en' | 'hi' | 'ta';
export const LOCALES: Record<Language, string> = { en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN' };

/** Hindi and Tamil are DRAFT translations written for this spike. A native speaker has not reviewed them. */
const strings = {
  skip: ['Skip to content', 'मुख्य सामग्री पर जाएँ', 'உள்ளடக்கத்திற்குச் செல்'],
  nav: ['Main', 'मुख्य', 'முதன்மை'],
  navCredentials: ['Credentials', 'प्रमाणपत्र', 'சான்றுகள்'],
  navActivity: ['Activity', 'गतिविधि', 'செயல்பாடு'],
  navSettings: ['Settings', 'सेटिंग', 'அமைப்புகள்'],
  loading: ['Loading', 'लोड हो रहा है', 'ஏற்றுகிறது'],
  failed: ['This did not load. Check your connection and try again.', 'यह लोड नहीं हुआ। अपना कनेक्शन जाँचें और फिर कोशिश करें।', 'இது ஏற்றப்படவில்லை. இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும்.'],
  retry: ['Try again', 'फिर कोशिश करें', 'மீண்டும் முயல்க'],
  back: ['All credentials', 'सभी प्रमाणपत्र', 'எல்லாச் சான்றுகள்'],
  listTitle: ['Your credentials', 'आपके प्रमाणपत्र', 'உங்கள் சான்றுகள்'],
  countOne: ['1 credential', '1 प्रमाणपत्र', '1 சான்று'],
  countOther: ['{n} credentials', '{n} प्रमाणपत्र', '{n} சான்றுகள்'],
  promise: ['Nothing is shared until you choose to share it.', 'जब तक आप न चाहें, कुछ भी साझा नहीं होता।', 'நீங்கள் தேர்வு செய்யும் வரை எதுவும் பகிரப்படாது.'],
  expiredShort: ['Expired', 'समाप्त', 'காலாவதி'],
  offerLabel: ['Credential offer', 'प्रमाणपत्र प्रस्ताव', 'சான்று வழங்கல்'],
  requestLabel: ['Request for details', 'जानकारी का अनुरोध', 'விவரக் கோரிக்கை'],
  add: ['Add a credential', 'प्रमाणपत्र जोड़ें', 'சான்றைச் சேர்'],
  waitingOffer: ['Sample Health Insurance has a credential for you', 'Sample Health Insurance ने आपको एक प्रमाणपत्र भेजा है', 'Sample Health Insurance உங்களுக்கு ஒரு சான்றை வழங்குகிறது'],
  waitingRequest: ['Demo Scooter Rentals is asking for details', 'Demo Scooter Rentals आपसे जानकारी माँग रहा है', 'Demo Scooter Rentals உங்கள் விவரங்களைக் கேட்கிறது'],
  waiting: ['Waiting for you', 'आपकी प्रतीक्षा में', 'உங்களுக்காகக் காத்திருப்பவை'],
  review: ['Review', 'देखें', 'பார்'],
  empty: ['No credentials yet. Add your first one from a link an issuer sent you.', 'अभी कोई प्रमाणपत्र नहीं है। जारीकर्ता से मिले लिंक से पहला जोड़ें।', 'இன்னும் சான்றுகள் இல்லை. வழங்குநர் அனுப்பிய இணைப்பிலிருந்து முதல் சான்றைச் சேர்க்கவும்.'],
  validUntil: ['Valid until {date}', '{date} तक मान्य', '{date} வரை செல்லும்'],
  expired: ['Expired on {date}', '{date} को समाप्त', '{date} அன்று காலாவதியானது'],
  noExpiry: ['No expiry date', 'कोई समाप्ति तिथि नहीं', 'காலாவதி தேதி இல்லை'],
  details: ['Details', 'विवरण', 'விவரங்கள்'],
  technical: ['Technical details', 'तकनीकी विवरण', 'தொழில்நுட்ப விவரங்கள்'],
  format: ['Format', 'प्रारूप', 'வடிவம்'],
  issuerId: ['Issuer ID', 'जारीकर्ता आईडी', 'வழங்குநர் ஐடி'],
  received: ['Received', 'प्राप्त', 'பெறப்பட்டது'],
  remove: ['Remove credential', 'प्रमाणपत्र हटाएँ', 'சான்றை நீக்கு'],
  removeTitle: ['Remove {name}?', '{name} हटाएँ?', '{name} நீக்கவா?'],
  removeBody: ['It will be deleted from this wallet. To get it back, you will need to ask {issuer} again.', 'यह इस वॉलेट से मिट जाएगा। इसे वापस पाने के लिए {issuer} से फिर माँगना होगा।', 'இது இந்த வாலெட்டிலிருந்து நீக்கப்படும். மீண்டும் பெற {issuer}-ஐக் கேட்க வேண்டும்.'],
  keep: ['Keep it', 'रहने दें', 'வைத்திரு'],
  notFound: ['This credential is not in your wallet.', 'यह प्रमाणपत्र आपके वॉलेट में नहीं है।', 'இந்தச் சான்று உங்கள் வாலெட்டில் இல்லை.'],
  yes: ['Yes', 'हाँ', 'ஆம்'],
  no: ['No', 'नहीं', 'இல்லை'],
  addTitle: ['Add a credential', 'प्रमाणपत्र जोड़ें', 'சான்றைச் சேர்'],
  addBody: ['Paste the link you were sent. You can review it before anything is saved or shared.', 'आपको भेजा गया लिंक चिपकाएँ। कुछ भी सहेजने या साझा करने से पहले आप उसे देख सकेंगे।', 'உங்களுக்கு அனுப்பப்பட்ட இணைப்பை ஒட்டவும். சேமிக்கும் அல்லது பகிரும் முன் நீங்கள் பார்க்கலாம்.'],
  link: ['Link', 'लिंक', 'இணைப்பு'],
  linkHint: ['It starts with openid-credential-offer:// or openid4vp://', 'यह openid-credential-offer:// या openid4vp:// से शुरू होता है', 'இது openid-credential-offer:// அல்லது openid4vp:// எனத் தொடங்கும்'],
  linkError: ['This is not a credential link. Copy the whole link and paste it again.', 'यह प्रमाणपत्र लिंक नहीं है। पूरा लिंक कॉपी करके फिर चिपकाएँ।', 'இது சான்று இணைப்பு அல்ல. முழு இணைப்பையும் நகலெடுத்து மீண்டும் ஒட்டவும்.'],
  continue: ['Continue', 'आगे बढ़ें', 'தொடர்க'],
  offerTitle: ['Add this credential?', 'यह प्रमाणपत्र जोड़ें?', 'இந்தச் சான்றைச் சேர்க்கவா?'],
  offerBody: ['{issuer} is offering it to you. It will be kept in your wallet.', '{issuer} यह आपको दे रहा है। यह आपके वॉलेट में रहेगा।', '{issuer} இதை உங்களுக்கு வழங்குகிறது. இது உங்கள் வாலெட்டில் இருக்கும்.'],
  offerContains: ['What it contains', 'इसमें क्या है', 'இதில் உள்ளவை'],
  code: ['Code from {issuer}', '{issuer} से मिला कोड', '{issuer} அனுப்பிய குறியீடு'],
  codeHint: ['They sent you a {n}-digit code. In this demo it is {sample}.', 'आपको {n} अंकों का कोड भेजा गया है। इस डेमो में कोड {sample} है।', 'உங்களுக்கு {n} இலக்கக் குறியீடு அனுப்பப்பட்டது. இந்த டெமோவில் அது {sample}.'],
  codeError: ['That code did not match. Check it and enter it again.', 'कोड मेल नहीं खाया। जाँचकर फिर दर्ज करें।', 'குறியீடு பொருந்தவில்லை. சரிபார்த்து மீண்டும் உள்ளிடவும்.'],
  codeMissing: ['Enter the {n}-digit code first.', 'पहले {n} अंकों का कोड दर्ज करें।', 'முதலில் {n} இலக்கக் குறியீட்டை உள்ளிடவும்.'],
  accept: ['Add to wallet', 'वॉलेट में जोड़ें', 'வாலெட்டில் சேர்'],
  decline: ['Decline', 'मना करें', 'மறு'],
  accepted: ['{name} is in your wallet', '{name} आपके वॉलेट में है', '{name} உங்கள் வாலெட்டில் உள்ளது'],
  view: ['View credential', 'प्रमाणपत्र देखें', 'சான்றைப் பார்'],
  requestTitle: ['Share with {verifier}?', '{verifier} के साथ साझा करें?', '{verifier} உடன் பகிரவா?'],
  from: ['From your {name}', 'आपके {name} से', 'உங்கள் {name} இலிருந்து'],
  requiredTitle: ['They need', 'उन्हें चाहिए', 'அவர்களுக்குத் தேவை'],
  optionalTitle: ['Optional, your choice', 'वैकल्पिक, आपकी इच्छा', 'விருப்பத்தேர்வு, உங்கள் முடிவு'],
  privateTitle: ['Not asked for, stays private', 'नहीं माँगा गया, निजी रहेगा', 'கேட்கப்படவில்லை, தனிப்பட்டதாக இருக்கும்'],
  sharingCount: ['Sharing {n} of {total} details', '{total} में से {n} विवरण साझा होंगे', '{total} விவரங்களில் {n} பகிரப்படும்'],
  share: ['Share {n} details', '{n} विवरण साझा करें', '{n} விவரங்களைப் பகிர்'],
  verifiedAs: ['Verified website: {id}', 'सत्यापित वेबसाइट: {id}', 'சரிபார்க்கப்பட்ட இணையதளம்: {id}'],
  shared: ['Shared with {verifier}', '{verifier} के साथ साझा किया गया', '{verifier} உடன் பகிரப்பட்டது'],
  sharedList: ['They received:', 'उन्हें मिला:', 'அவர்கள் பெற்றவை:'],
  declined: ['Nothing was shared', 'कुछ भी साझा नहीं हुआ', 'எதுவும் பகிரப்படவில்லை'],
  declinedOffer: ['Nothing was added', 'कुछ भी जोड़ा नहीं गया', 'எதுவும் சேர்க்கப்படவில்லை'],
  done: ['Back to credentials', 'प्रमाणपत्रों पर लौटें', 'சான்றுகளுக்குத் திரும்பு'],
  activityTitle: ['Activity', 'गतिविधि', 'செயல்பாடு'],
  connections: ['Connections', 'कनेक्शन', 'இணைப்புகள்'],
  history: ['Requests', 'अनुरोध', 'கோரிக்கைகள்'],
  search: ['Search by name', 'नाम से खोजें', 'பெயரால் தேடு'],
  name: ['Name', 'नाम', 'பெயர்'],
  status: ['Status', 'स्थिति', 'நிலை'],
  date: ['Date', 'तिथि', 'தேதி'],
  noMatch: ['No match. Try a shorter name.', 'कोई मेल नहीं। छोटा नाम लिखकर देखें।', 'பொருத்தம் இல்லை. சிறிய பெயரை முயலவும்.'],
  s_completed: ['Connected', 'जुड़ा हुआ', 'இணைக்கப்பட்டது'],
  s_pending: ['Waiting', 'प्रतीक्षा में', 'காத்திருக்கிறது'],
  s_done: ['Shared', 'साझा किया', 'பகிரப்பட்டது'],
  s_declined: ['Declined', 'मना किया', 'மறுக்கப்பட்டது'],
  settingsTitle: ['Settings', 'सेटिंग', 'அமைப்புகள்'],
  language: ['Language', 'भाषा', 'மொழி'],
  theme: ['Appearance', 'रूप', 'தோற்றம்'],
  system: ['Match device', 'डिवाइस जैसा', 'சாதனத்தைப் போல'],
  light: ['Light', 'हल्का', 'ஒளி'],
  dark: ['Dark', 'गहरा', 'இருள்']
} satisfies Record<string, [string, string, string]>;

export type StringKey = keyof typeof strings;
const INDEX: Record<Language, number> = { en: 0, hi: 1, ta: 2 };

function createHelpers(language: Language) {
  const locale = LOCALES[language];
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  // A birth date has no time zone. Formatting it in local time can move it by a day.
  const plainDay = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const number = new Intl.NumberFormat(locale);
  const rupees = new Intl.NumberFormat(locale, { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
  const date = (iso: string) => (iso.length === 10 ? plainDay : day).format(new Date(iso));
  const t = (key: StringKey, values: Record<string, string | number> = {}) =>
    strings[key][INDEX[language]].replace(/\{(\w+)\}/g, (_, name) =>
      typeof values[name] === 'number' ? number.format(values[name]) : String(values[name])
    );
  return {
    language,
    t,
    date,
    localized: (names: Localized) => (names.find((n) => n.locale === language) ?? names[0]).name,
    claim: (key: string, value: ClaimValue) => {
      if (typeof value === 'boolean') return t(value ? 'yes' : 'no');
      if (typeof value === 'number') return (/income|amount/.test(key) ? rupees : number).format(value);
      return /^\d{4}-\d{2}-\d{2}$/.test(value) ? date(value) : value;
    }
  };
}

type I18n = ReturnType<typeof createHelpers> & { setLanguage: (language: Language) => void };
const Context = createContext<I18n | null>(null);
export const useI18n = () => use(Context)!;

const saved = () => {
  const value = localStorage.getItem('sovio.language');
  return value === 'hi' || value === 'ta' ? value : 'en';
};

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(saved);
  useEffect(() => {
    document.documentElement.lang = LOCALES[language];
    localStorage.setItem('sovio.language', language);
  }, [language]);
  const value = useMemo(() => ({ ...createHelpers(language), setLanguage }), [language]);
  return (
    <Context value={value}>
      <I18nProvider locale={LOCALES[language]}>{children}</I18nProvider>
    </Context>
  );
}
