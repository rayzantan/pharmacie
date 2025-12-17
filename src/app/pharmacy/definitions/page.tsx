"use client";

import { useEffect, useState } from "react";

type Lang = "tr" | "en" | "fr" | "ar";

const getInitialLang = (): Lang => {
  if (typeof window === "undefined") return "tr";
  const stored = window.localStorage.getItem("lang");
  if (stored === "tr" || stored === "en" || stored === "fr" || stored === "ar") {
    return stored;
  }
  return "tr";
};

const texts = {
  tr: {
    definitionsTitle: "Tanımlar",
    selectTitle: "Bir başlık seçin.",
    items: {
      depot: "Depo Tanımları",
      ingredient: "Etken Madde Tanımları",
      stock: "İlaç / Sarf Tanımları",
      levels: "Stok Seviye Tanımları",
    },
  },
  en: {
    definitionsTitle: "Definitions",
    selectTitle: "Please select a section.",
    items: {
      depot: "Depot Definitions",
      ingredient: "Active Ingredient Definitions",
      stock: "Medicine / Consumable Definitions",
      levels: "Stock Level Definitions",
    },
  },
  fr: {
    definitionsTitle: "Définitions",
    selectTitle: "Veuillez choisir une rubrique.",
    items: {
      depot: "Définitions des dépôts",
      ingredient: "Définitions des principes actifs",
      stock: "Définitions des médicaments / consommables",
      levels: "Définitions des niveaux de stock",
    },
  },
  ar: {
    definitionsTitle: "التعريفات",
    selectTitle: "يرجى اختيار عنوان.",
    items: {
      depot: "تعريفات المخزن",
      ingredient: "تعريفات المادة الفعالة",
      stock: "تعريفات الأدوية / المستهلكات",
      levels: "تعريفات مستوى المخزون",
    },
  },
} as const;

type ItemKey = "depot" | "ingredient" | "stock" | "levels";

const baseItems: { href: string; key: ItemKey }[] = [
  { href: "/pharmacy/definitions/depot", key: "depot" },
  { href: "/pharmacy/definitions/ingredient", key: "ingredient" },
  { href: "/pharmacy/definitions/stock", key: "stock" },
  { href: "/pharmacy/definitions/levels", key: "levels" },
];

export default function Definitions() {
  const [lang, setLang] = useState<Lang>("tr");

  useEffect(() => {
    setLang(getInitialLang());
  }, []);

  const t = texts[lang];

  return (
    <div
      className={`grid grid-cols-12 gap-4 ${
        lang === "ar" ? "text-right" : "text-left"
      }`}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      <aside className="col-span-12 md:col-span-3">
        <div className="rounded-xl bg-white shadow p-3">
          <div className="font-semibold mb-2">{t.definitionsTitle}</div>
          <ul className="space-y-1">
            {baseItems.map((it) => (
              <li key={it.href}>
                <a
                  className="block px-3 py-2 rounded-lg hover:bg-slate-50"
                  href={it.href}
                >
                  {t.items[it.key]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <main className="col-span-12 md:col-span-9">
        <div className="rounded-xl bg-white shadow p-4">
          {t.selectTitle}
        </div>
      </main>
    </div>
  );
}
