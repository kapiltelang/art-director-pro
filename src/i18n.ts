import type { Lang } from './lib/settings';

// UI labels only. Prompts are always written in English, which every image engine understands best.
const DICT: Record<string, { hi: string; mr: string }> = {
  subject: { hi: 'विषय', mr: 'विषय' },
  analyse: { hi: 'चित्र विश्लेषण', mr: 'चित्र विश्लेषण' },
  direction: { hi: 'कला निर्देशन', mr: 'कला दिग्दर्शन' },
  artists: { hi: 'कलाकार', mr: 'कलाकार' },
  styles: { hi: 'शैलियाँ', mr: 'शैली' },
  materials: { hi: 'सामग्री', mr: 'साहित्य' },
  colours: { hi: 'रंग', mr: 'रंग' },
  fusion: { hi: 'शैली मिश्रण', mr: 'शैली मिश्रण' },
  final: { hi: 'अंतिम प्रॉम्प्ट', mr: 'अंतिम प्रॉम्प्ट' },
  motion: { hi: 'मोशन / वीडियो', mr: 'मोशन / व्हिडिओ' },
  social: { hi: 'कैप्शन व हैशटैग', mr: 'कॅप्शन व हॅशटॅग' },
  library: { hi: 'लाइब्रेरी', mr: 'लायब्ररी' },
  copy: { hi: 'कॉपी करें', mr: 'कॉपी करा' },
  share: { hi: 'शेयर करें', mr: 'शेअर करा' },
  settings: { hi: 'सेटिंग्स', mr: 'सेटिंग्ज' },
  inspire: { hi: 'प्रेरणा दें', mr: 'प्रेरणा द्या' },
  presets: { hi: 'वन-टैप प्रीसेट', mr: 'वन-टॅप प्रीसेट' },
  festivals: { hi: 'दुनिया के त्योहार', mr: 'जगभरातील सण' },
  search: { hi: 'खोजें', mr: 'शोधा' },
  recent: { hi: 'हाल में उपयोग किए', mr: 'अलीकडे वापरलेले' },
  livePrompt: { hi: 'लाइव प्रॉम्प्ट', mr: 'लाइव्ह प्रॉम्प्ट' },
  update: { hi: 'नया संस्करण उपलब्ध है', mr: 'नवीन आवृत्ती उपलब्ध आहे' },
  updateNow: { hi: 'अभी अपडेट करें', mr: 'आता अपडेट करा' },
  next: { hi: 'आगे', mr: 'पुढे' },
  back: { hi: 'पीछे', mr: 'मागे' },
  prompt: { hi: 'प्रॉम्प्ट', mr: 'प्रॉम्प्ट' },
};

const EN: Record<string, string> = {
  subject: 'Subject', analyse: 'Analyse Image', direction: 'Art Direction', artists: 'Artists', styles: 'Styles', materials: 'Materials', colours: 'Colours',
  fusion: 'Multi-Style Fusion', final: 'Final Prompt', motion: 'Motion', social: 'Captions', library: 'Library', copy: 'Copy', share: 'Share', settings: 'Settings',
  inspire: 'Inspire me', presets: 'One-tap presets', festivals: 'Festivals worldwide', search: 'Search', recent: 'Recently used', livePrompt: 'Live prompt',
  update: 'A new version is available', updateNow: 'Update now', next: 'Next', back: 'Back', prompt: 'Prompt',
};

export function translate(lang: Lang, key: string): string {
  if (lang === 'en') return EN[key] ?? key;
  return DICT[key]?.[lang] ?? EN[key] ?? key;
}

export const I18N_KEYS = Object.keys(EN);
