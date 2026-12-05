/**
 * Feature flags. Flip a value here and rebuild — that is the only switch.
 * Hidden features stay in the repo so they can be restored without hunting through the UI.
 */
export const FEATURES = {
  /**
   * On-device Analyse Image tab (palette, CLIP, optional Florence-2).
   * Off since v9.1. Set to true to restore the tab, model downloads and tests.
   */
  imageAnalysis: false,
} as const;

export const APP_VERSION = '9.4.1';

export const TAB_ORDER = ['subject', 'analyse', 'direction', 'artists', 'styles', 'materials', 'colours', 'fusion', 'final', 'motion', 'social', 'library'] as const;

/** Tabs shown in the UI. Analyse Image is omitted when FEATURES.imageAnalysis is off. */
export const TABS: { id: string }[] = TAB_ORDER.filter((id) => id !== 'analyse' || FEATURES.imageAnalysis).map((id) => ({ id }));
