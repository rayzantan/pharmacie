// src/i18n/pharmacyTexts.ts
import { Lang } from "./config";

export type PharmacyTextKey =
  | "appTitle"
  | "welcome"
  | "logout"
  | "menu.stockEntry"
  | "menu.stockExit"
  | "menu.sales"
  | "menu.reports"
  | "menu.logs"
  | "menu.definitions";

const PHARMACY_TEXTS: Record<PharmacyTextKey, Record<Lang, string>> = {
  appTitle: {
    tr: "Eczane Sistemi",
    en: "Pharmacy System",
    fr: "Système de Pharmacie",
    ar: "نظام الصيدلية",
  },
  welcome: {
    tr: "Hoş geldiniz",
    en: "Welcome",
    fr: "Bienvenue",
    ar: "مرحباً",
  },
  logout: {
    tr: "Oturumu Kapat",
    en: "Log Out",
    fr: "Se Déconnecter",
    ar: "تسجيل الخروج",
  },
  "menu.stockEntry": {
    tr: "Stok Giriş",
    en: "Stock Entry",
    fr: "Entrée de Stock",
    ar: "إدخال المخزون",
  },
  "menu.stockExit": {
    tr: "Stok Çıkış",
    en: "Stock Exit",
    fr: "Sortie de Stock",
    ar: "خروج المخزون",
  },
  "menu.sales": {
    tr: "Satış",
    en: "Sales",
    fr: "Ventes",
    ar: "المبيعات",
  },
  "menu.reports": {
    tr: "Raporlar",
    en: "Reports",
    fr: "Rapports",
    ar: "التقارير",
  },
  "menu.logs": {
    tr: "Log Kayıtları",
    en: "Logs",
    fr: "Journaux",
    ar: "سجلات النظام",
  },
  "menu.definitions": {
    tr: "Tanımlar",
    en: "Definitions",
    fr: "Définitions",
    ar: "التعريفات",
  },
};

/** Basit çeviri helper'ı */
export function tPharmacy(lang: Lang, key: PharmacyTextKey): string {
  const row = PHARMACY_TEXTS[key];
  if (!row) return key; // bilinmeyen key
  return row[lang] || row.tr; // fallback TR
}
