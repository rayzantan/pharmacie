// src/i18n/config.ts
export type Lang = "tr" | "en" | "fr" | "ar";

export const LANG_OPTIONS: { code: Lang; label: string }[] = [
  { code: "tr", label: "TR" },
  { code: "en", label: "EN" },
  { code: "fr", label: "FR" },
  { code: "ar", label: "AR" },
];

export const DEFAULT_LANG: Lang = "tr";
export const LANG_STORAGE_KEY = "eczane_lang";
