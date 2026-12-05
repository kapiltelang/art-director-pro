export const SETTINGS_KEY = 'artDirectorPro.settings.v1';

export type Lang = 'en' | 'hi' | 'mr';
export interface Settings {
  lang: Lang;
  largeText: boolean;
  highContrast: boolean;
  igHandle: string;
  xHandle: string;
}

export function defaultSettings(): Settings {
  return { lang: 'en', largeText: false, highContrast: false, igHandle: '', xHandle: '' };
}

export function loadSettings(storage: Storage | undefined = typeof localStorage !== 'undefined' ? localStorage : undefined): Settings {
  try {
    const j = JSON.parse(storage?.getItem(SETTINGS_KEY) || '{}');
    const d = defaultSettings();
    return {
      lang: ['en', 'hi', 'mr'].includes(j.lang) ? j.lang : d.lang,
      largeText: typeof j.largeText === 'boolean' ? j.largeText : d.largeText,
      highContrast: typeof j.highContrast === 'boolean' ? j.highContrast : d.highContrast,
      igHandle: typeof j.igHandle === 'string' ? j.igHandle : '',
      xHandle: typeof j.xHandle === 'string' ? j.xHandle : '',
    };
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(s: Settings, storage: Storage | undefined = typeof localStorage !== 'undefined' ? localStorage : undefined) {
  try { storage?.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}
