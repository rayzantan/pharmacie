// src/components/StockAlertsModal.tsx
"use client";

import { useEffect, useMemo, useState, useRef } from "react";

/* ===== Tipler ===== */

type ExpiryRow = {
  id: string;
  depotId: string;
  depotName: string;
  code: string;
  name: string;
  stockQty: number;
  expiryDate: string | null;
  remainingDays: number | null;
};

type LevelRow = {
  id: string | null;
  productId: string;
  code: string;
  name: string;
  barcode: string;
  stockQty: number;
  minQty: number | null;
  maxQty: number | null;
  active: boolean;
  depotName: string;
};

type Props = {
  open: boolean;
  onClose: () => void;
  depotId?: string;
};

/* ===== Tarih helper ===== */

const todayMidnight = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

function diffDays(expiry: string | null): number | null {
  if (!expiry) return null;
  const today = todayMidnight();
  const e = new Date(expiry);
  if (Number.isNaN(e.getTime())) return null;
  e.setHours(0, 0, 0, 0);
  const diffMs = e.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

/* ===== Dil & i18n ===== */

type Lang = "tr" | "en" | "fr" | "ar";

const getInitialLang = (): Lang => {
  if (typeof window === "undefined") return "tr";
  const stored = window.localStorage.getItem("lang");
  if (stored === "tr" || stored === "en" || stored === "fr" || stored === "ar") {
    return stored;
  }
  return "tr";
};

const dateLocales: Record<Lang, string> = {
  tr: "tr-TR",
  en: "en-GB",
  fr: "fr-FR",
  ar: "ar-EG",
};

const translations = {
  tr: {
    header: {
      title: "Stok Uyarıları",
      allDepots: "Tüm Depolar",
      depotPrefix: "Depo: ",
      depotFallback: "Seçili Depo",
      descSuffix:
        " - Miadı yaklaşan/geçen ürünler ve minimum stok seviyesinin altındaki ürünler",
      closeTitle: "Kapat",
    },
    tabs: {
      expiry: "Miad Yaklaşanlar / Geçenler",
      stock: "Minimum Stok Altı",
    },
    footer: {
      expiry: {
        totalLabel: "Toplam",
        expiredLabel: "miadı geçen",
        nearLabel: "miadı yaklaşan",
      },
      stock: {
        totalLabel: "Toplam",
        lowStockLabel: "minimum stok altı",
      },
    },
    expiry: {
      loading: "Miad verileri yükleniyor…",
      empty: "Miadı geçen veya 180 gün içinde bitecek ürün bulunamadı.",
      sectionExpiredTitle: "Miadı Geçenler",
      sectionSoonTitle: "Miadı Yaklaşanlar (≤ 180 gün)",
      sectionExpiredCountPrefix: "Toplam",
      sectionSoonCountPrefix: "Toplam",
      noExpired: "Miadı geçen ürün bulunmuyor",
      noSoon: "Miadı yaklaşan ürün bulunmuyor",
      colDepot: "Depo",
      colCode: "Kodu",
      colName: "Malzeme Adı",
      colRemaining: "Kalan",
      colExpiry: "Son Kullanma",
      colRemainingDays: "Kalan Gün",
    },
    stock: {
      loading: "Stok seviye verileri yükleniyor…",
      empty: "Minimum stok seviyesinin altında ürün bulunamadı.",
      title: "Minimum Stok Altı Ürünler",
      totalPrefix: "Toplam",
      colDepot: "Depo",
      colCode: "Kodu",
      colName: "Malzeme Adı",
      colRemaining: "Kalan",
      colMin: "Min",
      colMissing: "Eksik Miktar",
    },
    buttons: {
      close: "Kapat",
    },
  },
  en: {
    header: {
      title: "Stock Alerts",
      allDepots: "All Depots",
      depotPrefix: "Depot: ",
      depotFallback: "Selected Depot",
      descSuffix:
        " - Products near/over expiry and products below minimum stock level",
      closeTitle: "Close",
    },
    tabs: {
      expiry: "Expiry / Near Expiry",
      stock: "Below Min Stock",
    },
    footer: {
      expiry: {
        totalLabel: "Total",
        expiredLabel: "expired",
        nearLabel: "near expiry",
      },
      stock: {
        totalLabel: "Total",
        lowStockLabel: "below minimum stock",
      },
    },
    expiry: {
      loading: "Loading expiry data…",
      empty: "No products expired or expiring within 180 days were found.",
      sectionExpiredTitle: "Expired Products",
      sectionSoonTitle: "Products Near Expiry (≤ 180 days)",
      sectionExpiredCountPrefix: "Total",
      sectionSoonCountPrefix: "Total",
      noExpired: "No expired products found",
      noSoon: "No products near expiry found",
      colDepot: "Depot",
      colCode: "Code",
      colName: "Item Name",
      colRemaining: "Remaining",
      colExpiry: "Expiry Date",
      colRemainingDays: "Remaining Days",
    },
    stock: {
      loading: "Loading stock level data…",
      empty: "No products below minimum stock level were found.",
      title: "Products Below Minimum Stock",
      totalPrefix: "Total",
      colDepot: "Depot",
      colCode: "Code",
      colName: "Item Name",
      colRemaining: "Remaining",
      colMin: "Min",
      colMissing: "Missing Qty",
    },
    buttons: {
      close: "Close",
    },
  },
  fr: {
    header: {
      title: "Alertes de Stock",
      allDepots: "Tous les dépôts",
      depotPrefix: "Dépôt : ",
      depotFallback: "Dépôt sélectionné",
      descSuffix:
        " - Produits périmés/en voie de péremption et produits en dessous du stock minimum",
      closeTitle: "Fermer",
    },
    tabs: {
      expiry: "Péremption / Approche",
      stock: "En dessous du stock min",
    },
    footer: {
      expiry: {
        totalLabel: "Total",
        expiredLabel: "périmés",
        nearLabel: "en voie de péremption",
      },
      stock: {
        totalLabel: "Total",
        lowStockLabel: "en dessous du stock minimum",
      },
    },
    expiry: {
      loading: "Chargement des données de péremption…",
      empty:
        "Aucun produit périmé ou arrivant à expiration dans les 180 jours n'a été trouvé.",
      sectionExpiredTitle: "Produits Périmés",
      sectionSoonTitle: "Produits Proches de la Péremption (≤ 180 jours)",
      sectionExpiredCountPrefix: "Total",
      sectionSoonCountPrefix: "Total",
      noExpired: "Aucun produit périmé trouvé",
      noSoon: "Aucun produit proche de la péremption trouvé",
      colDepot: "Dépôt",
      colCode: "Code",
      colName: "Nom de l'article",
      colRemaining: "Restant",
      colExpiry: "Date de péremption",
      colRemainingDays: "Jours restants",
    },
    stock: {
      loading: "Chargement des niveaux de stock…",
      empty:
        "Aucun produit en dessous du niveau de stock minimum n'a été trouvé.",
      title: "Produits en Dessous du Stock Minimum",
      totalPrefix: "Total",
      colDepot: "Dépôt",
      colCode: "Code",
      colName: "Nom de l'article",
      colRemaining: "Restant",
      colMin: "Min",
      colMissing: "Quantité manquante",
    },
    buttons: {
      close: "Fermer",
    },
  },
  ar: {
    header: {
      title: "تنبيهات المخزون",
      allDepots: "كل المخازن",
      depotPrefix: "المخزن: ",
      depotFallback: "المخزن المحدد",
      descSuffix:
        " - المنتجات التي انتهت صلاحيتها أو اقتربت من الانتهاء والمنتجات تحت الحد الأدنى للمخزون",
      closeTitle: "إغلاق",
    },
    tabs: {
      expiry: "انتهت الصلاحية / اقتربت من الانتهاء",
      stock: "تحت الحد الأدنى للمخزون",
    },
    footer: {
      expiry: {
        totalLabel: "الإجمالي",
        expiredLabel: "منتهية الصلاحية",
        nearLabel: "اقتربت من الانتهاء",
      },
      stock: {
        totalLabel: "الإجمالي",
        lowStockLabel: "تحت الحد الأدنى للمخزون",
      },
    },
    expiry: {
      loading: "جارٍ تحميل بيانات الصلاحية…",
      empty:
        "لا توجد منتجات منتهية الصلاحية أو تنتهي خلال 180 يومًا.",
      sectionExpiredTitle: "منتجات منتهية الصلاحية",
      sectionSoonTitle: "منتجات تقترب صلاحيتها (≤ 180 يومًا)",
      sectionExpiredCountPrefix: "الإجمالي",
      sectionSoonCountPrefix: "الإجمالي",
      noExpired: "لا توجد منتجات منتهية الصلاحية",
      noSoon: "لا توجد منتجات تقترب صلاحيتها",
      colDepot: "المخزن",
      colCode: "الكود",
      colName: "اسم المادة",
      colRemaining: "المتبقي",
      colExpiry: "تاريخ الانتهاء",
      colRemainingDays: "الأيام المتبقية",
    },
    stock: {
      loading: "جارٍ تحميل بيانات مستويات المخزون…",
      empty: "لا توجد منتجات تحت الحد الأدنى للمخزون.",
      title: "منتجات تحت الحد الأدنى للمخزون",
      totalPrefix: "الإجمالي",
      colDepot: "المخزن",
      colCode: "الكود",
      colName: "اسم المادة",
      colRemaining: "المتبقي",
      colMin: "الحد الأدنى",
      colMissing: "الكمية الناقصة",
    },
    buttons: {
      close: "إغلاق",
    },
  },
} as const;

type StockAlertsTranslations = typeof translations;
type StockAlertsLangT = StockAlertsTranslations[Lang];

/* ===================================================================
   ANA MODAL
   =================================================================== */

export default function StockAlertsModal({ open, onClose, depotId }: Props) {
  const [lang, setLang] = useState<Lang>("tr");
  const [tab, setTab] = useState<"expiry" | "stock">("expiry");
  const [expiryRows, setExpiryRows] = useState<ExpiryRow[]>([]);
  const [expiryLoading, setExpiryLoading] = useState(false);
  const [levelRows, setLevelRows] = useState<LevelRow[]>([]);
  const [levelLoading, setLevelLoading] = useState(false);

  // Sürükleme state'leri
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const dragStartPos = useRef({ x: 0, y: 0 });
  const modalRef = useRef<HTMLDivElement>(null);

  // Dil yükleme
  useEffect(() => {
    setLang(getInitialLang());
  }, []);

  const t = translations[lang];

  // Sürükleme fonksiyonları
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;

    setIsDragging(true);
    dragStartPos.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
    e.preventDefault();
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging) return;

    const newX = e.clientX - dragStartPos.current.x;
    const newY = e.clientY - dragStartPos.current.y;

    if (modalRef.current) {
      const modalRect = modalRef.current.getBoundingClientRect();
      const maxX = window.innerWidth - modalRect.width;
      const maxY = window.innerHeight - modalRect.height;

      setPosition({
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY)),
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Sürükleme event listener'ları
  useEffect(() => {
    if (isDragging) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.userSelect = "none";
    } else {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.userSelect = "";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.userSelect = "";
    };
  }, [isDragging]);

  // Modal açıldığında pozisyonu sıfırla
  useEffect(() => {
    if (open) {
      setPosition({ x: 0, y: 0 });
    }
  }, [open]);

  // Modal her açıldığında verileri tazele
  useEffect(() => {
    if (!open) return;

    const loadExpiry = async () => {
      setExpiryLoading(true);
      try {
        const p = new URLSearchParams();
        if (depotId) p.set("depotId", depotId);

        // Miadı geçenleri getir
        p.set("expiry", "expired");
        const urlExpired = `/api/stock-expiry?${p.toString()}`;
        const resExpired = await fetch(urlExpired, { cache: "no-store" });
        const expiredData = resExpired.ok ? await resExpired.json() : [];

        // Miadı yaklaşanları getir
        p.set("expiry", "soon");
        const urlSoon = `/api/stock-expiry?${p.toString()}`;
        const resSoon = await fetch(urlSoon, { cache: "no-store" });
        const soonData = resSoon.ok ? await resSoon.json() : [];

        // İki listeyi birleştir
        const combinedData = [...expiredData, ...soonData];

        const mapped: ExpiryRow[] = (Array.isArray(combinedData)
          ? combinedData
          : []
        ).map((r: any) => ({
          id: String(r.id),
          depotId: r.depotId,
          depotName: r.depotName || "",
          code: r.code || "",
          name: r.name || "",
          stockQty: Number(r.stockQty ?? 0),
          expiryDate: r.expiryDate ?? null,
          remainingDays: r.remainingDays ?? null,
        }));

        setExpiryRows(mapped);
      } catch (e) {
        console.error("stock-expiry fetch error:", e);
        setExpiryRows([]);
      } finally {
        setExpiryLoading(false);
      }
    };

    const loadLevels = async () => {
      setLevelLoading(true);
      try {
        const p = new URLSearchParams();
        if (depotId) p.set("depotId", depotId);
        p.set("status", "Aktif");
        p.set("stock", "Hepsi");

        const url = `/api/stock-level?${p.toString()}`;

        const res = await fetch(url, {
          cache: "no-store",
        });

        const data = res.ok ? await res.json() : [];

        setLevelRows(Array.isArray(data) ? data : []);
      } catch (e) {
        console.error("stock-level fetch error:", e);
        setLevelRows([]);
      } finally {
        setLevelLoading(false);
      }
    };

    loadExpiry();
    loadLevels();
  }, [open, depotId]);

  /* ==== Miadı geçenler & yaklaşanlar ==== */

  const expired = useMemo(
    () =>
      expiryRows.filter((r) => {
        const d =
          r.remainingDays !== null ? r.remainingDays : diffDays(r.expiryDate);
        return d !== null && d < 0;
      }),
    [expiryRows]
  );

  const nearExpiry = useMemo(
    () =>
      expiryRows.filter((r) => {
        const d =
          r.remainingDays !== null ? r.remainingDays : diffDays(r.expiryDate);
        return d !== null && d >= 0 && d <= 180;
      }),
    [expiryRows]
  );

  /* ==== Minimum stok altında olanlar ==== */

  const lowStock = useMemo(
    () =>
      levelRows.filter((r) => {
        if (r.minQty == null || r.minQty === 0) return false;
        return r.stockQty < r.minQty;
      }),
    [levelRows]
  );

  if (!open) return null;

  const headerDepotText = depotId
    ? `${t.header.depotPrefix}${
        levelRows[0]?.depotName || t.header.depotFallback
      }`
    : t.header.allDepots;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      {/* Arka plan overlay */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Modal içeriği */}
      <div
        ref={modalRef}
        className={`w-full max-w-6xl rounded-2xl bg-white shadow-xl flex flex-col max-h-[90vh] relative z-10`}
        style={{
          transform: `translate(${position.x}px, ${position.y}px)`,
          transition: isDragging ? "none" : "transform 0.2s ease",
          cursor: isDragging ? "grabbing" : "default",
        }}
      >
        {/* Header - Sürükleme alanı */}
        <div
          className="flex items-center justify-between border-b px-5 py-3 cursor-move select-none"
          onMouseDown={handleMouseDown}
        >
          <div className={lang === "ar" ? "text-right" : ""}>
            <div className="text-sm font-semibold text-slate-800">
              {t.header.title}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {headerDepotText}
              {t.header.descSuffix}
            </div>
          </div>
          <button
            onClick={onClose}
            className="h-9 w-9 grid place-items-center rounded-full border border-slate-300 text-slate-600 hover:bg-slate-50 flex-shrink-0"
            title={t.header.closeTitle}
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Tab bar */}
        <div
          className="flex border-b px-4 pt-3 select-none"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => setTab("expiry")}
            className={
              "px-4 pb-2 text-sm font-medium border-b-2 -mb-px transition-colors " +
              (tab === "expiry"
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-slate-500 hover:text-slate-700")
            }
          >
            {t.tabs.expiry}
            {expired.length + nearExpiry.length > 0 && (
              <span className="ml-2 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-50 px-1.5 text-[11px] font-semibold text-emerald-700">
                {expired.length + nearExpiry.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setTab("stock")}
            className={
              "ml-4 px-4 pb-2 text-sm font-medium border-b-2 -mb-px transition-colors " +
              (tab === "stock"
                ? "border-indigo-600 text-indigo-700"
                : "border-transparent text-slate-500 hover:text-slate-700")
            }
          >
            {t.tabs.stock}
            {lowStock.length > 0 && (
              <span className="ml-2 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-indigo-50 px-1.5 text-[11px] font-semibold text-indigo-700">
                {lowStock.length}
              </span>
            )}
          </button>
        </div>

        {/* İçerik */}
        <div
          className="flex-1 overflow-auto p-4 select-none"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {tab === "expiry" ? (
            <ExpiryTab
              loading={expiryLoading}
              expired={expired}
              nearExpiry={nearExpiry}
              t={t}
              lang={lang}
            />
          ) : (
            <StockTab loading={levelLoading} lowStock={lowStock} t={t} />
          )}
        </div>

        {/* Footer */}
        <div
          className="border-t px-5 py-3 flex items-center justify-between select-none"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="text-xs text-slate-500">
            {tab === "expiry"
              ? `${t.footer.expiry.totalLabel}: ${expired.length} ${t.footer.expiry.expiredLabel}, ${nearExpiry.length} ${t.footer.expiry.nearLabel}`
              : `${t.footer.stock.totalLabel}: ${lowStock.length} ${t.footer.stock.lowStockLabel}`}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            {t.buttons.close}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ===================================================================
   Miad Tabı
   =================================================================== */

function ExpiryTab({
  loading,
  expired,
  nearExpiry,
  t,
  lang,
}: {
  loading: boolean;
  expired: ExpiryRow[];
  nearExpiry: ExpiryRow[];
  t: StockAlertsLangT;
  lang: Lang;
}) {
  if (loading) {
    return (
      <div className="py-10 text-center text-slate-400 text-sm">
        {t.expiry.loading}
      </div>
    );
  }

  if (expired.length === 0 && nearExpiry.length === 0) {
    return (
      <div className="py-10 text-center text-slate-400 text-sm">
        {t.expiry.empty}
      </div>
    );
  }

  const locale = dateLocales[lang];

  return (
    <div className="space-y-6">
      {/* Miadı geçenler */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
            <span className="text-sm font-semibold text-rose-700">
              {t.expiry.sectionExpiredTitle}
            </span>
          </div>
          {expired.length > 0 && (
            <span className="text-xs text-rose-600">
              {t.expiry.sectionExpiredCountPrefix} <b>{expired.length}</b>
            </span>
          )}
        </div>

        {expired.length > 0 ? (
          <div className="overflow-auto max-h-[260px] rounded border border-rose-100">
            <table className="w-full text-xs">
              <thead className="bg-rose-50/80 sticky top-0">
                <tr>
                  <th className="px-3 py-2 text-left w-32">
                    {t.expiry.colDepot}
                  </th>
                  <th className="px-3 py-2 text-left w-24">
                    {t.expiry.colCode}
                  </th>
                  <th className="px-3 py-2 text-left">
                    {t.expiry.colName}
                  </th>
                  <th className="px-3 py-2 text-right w-20">
                    {t.expiry.colRemaining}
                  </th>
                  <th className="px-3 py-2 text-left w-32">
                    {t.expiry.colExpiry}
                  </th>
                  <th className="px-3 py-2 text-right w-24">
                    {t.expiry.colRemainingDays}
                  </th>
                </tr>
              </thead>
              <tbody>
                {expired.map((r) => {
                  const days =
                    r.remainingDays !== null
                      ? r.remainingDays
                      : diffDays(r.expiryDate);
                  return (
                    <tr
                      key={r.id}
                      className="border-t border-rose-100/60 bg-rose-50/40"
                    >
                      <td className="px-3 py-1.5 truncate">{r.depotName}</td>
                      <td className="px-3 py-1.5 font-mono text-[11px]">
                        {r.code}
                      </td>
                      <td
                        className="px-3 py-1.5 truncate"
                        title={r.name}
                      >
                        {r.name}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        {r.stockQty}
                      </td>
                      <td className="px-3 py-1.5">
                        {r.expiryDate
                          ? new Date(r.expiryDate).toLocaleDateString(locale)
                          : "—"}
                      </td>
                      <td className="px-3 py-1.5 text-right text-rose-700 font-semibold">
                        {days === null ? "—" : days}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-4 text-center text-xs text-slate-400 border border-rose-100 rounded">
            {t.expiry.noExpired}
          </div>
        )}
      </div>

      {/* Miadı yaklaşanlar */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-purple-600" />
            <span className="text-sm font-semibold text-purple-700">
              {t.expiry.sectionSoonTitle}
            </span>
          </div>
          {nearExpiry.length > 0 && (
            <span className="text-xs text-purple-600">
              {t.expiry.sectionSoonCountPrefix} <b>{nearExpiry.length}</b>
            </span>
          )}
        </div>

        {nearExpiry.length > 0 ? (
          <div className="overflow-auto max-h-[260px] rounded border border-purple-100">
            <table className="w-full text-xs">
              <thead className="bg-purple-50/80 sticky top-0">
                <tr>
                  <th className="px-3 py-2 text-left w-32">
                    {t.expiry.colDepot}
                  </th>
                  <th className="px-3 py-2 text-left w-24">
                    {t.expiry.colCode}
                  </th>
                  <th className="px-3 py-2 text-left">
                    {t.expiry.colName}
                  </th>
                  <th className="px-3 py-2 text-right w-20">
                    {t.expiry.colRemaining}
                  </th>
                  <th className="px-3 py-2 text-left w-32">
                    {t.expiry.colExpiry}
                  </th>
                  <th className="px-3 py-2 text-right w-24">
                    {t.expiry.colRemainingDays}
                  </th>
                </tr>
              </thead>
              <tbody>
                {nearExpiry.map((r) => {
                  const days =
                    r.remainingDays !== null
                      ? r.remainingDays
                      : diffDays(r.expiryDate);
                  return (
                    <tr
                      key={r.id}
                      className="border-t border-purple-100/60"
                    >
                      <td className="px-3 py-1.5 truncate">{r.depotName}</td>
                      <td className="px-3 py-1.5 font-mono text-[11px]">
                        {r.code}
                      </td>
                      <td
                        className="px-3 py-1.5 truncate"
                        title={r.name}
                      >
                        {r.name}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        {r.stockQty}
                      </td>
                      <td className="px-3 py-1.5">
                        {r.expiryDate
                          ? new Date(r.expiryDate).toLocaleDateString(locale)
                          : "—"}
                      </td>
                      <td className="px-3 py-1.5 text-right text-purple-700 font-semibold">
                        {days === null ? "—" : days}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-4 text-center text-xs text-slate-400 border border-purple-100 rounded">
            {t.expiry.noSoon}
          </div>
        )}
      </div>
    </div>
  );
}

/* ===================================================================
   Minimum Stok Tabı
   =================================================================== */

function StockTab({
  loading,
  lowStock,
  t,
}: {
  loading: boolean;
  lowStock: LevelRow[];
  t: StockAlertsLangT;
}) {
  if (loading) {
    return (
      <div className="py-10 text-center text-slate-400 text-sm">
        {t.stock.loading}
      </div>
    );
  }

  if (lowStock.length === 0) {
    return (
      <div className="py-10 text-center text-slate-400 text-sm">
        {t.stock.empty}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
          <span className="text-sm font-semibold text-amber-700">
            {t.stock.title}
          </span>
        </div>
        <span className="text-xs text-amber-700">
          {t.stock.totalPrefix} <b>{lowStock.length}</b>
        </span>
      </div>

      <div className="overflow-auto max-h-[520px] rounded border border-amber-100">
        <table className="w-full text-xs">
          <thead className="bg-amber-50/80 sticky top-0">
            <tr>
              <th className="px-3 py-2 text-left w-32">
                {t.stock.colDepot}
              </th>
              <th className="px-3 py-2 text-left w-24">
                {t.stock.colCode}
              </th>
              <th className="px-3 py-2 text-left">
                {t.stock.colName}
              </th>
              <th className="px-3 py-2 text-right w-20">
                {t.stock.colRemaining}
              </th>
              <th className="px-3 py-2 text-right w-20">
                {t.stock.colMin}
              </th>
              <th className="px-3 py-2 text-right w-20">
                {t.stock.colMissing}
              </th>
            </tr>
          </thead>
          <tbody>
            {lowStock.map((r) => {
              const missingQty = r.minQty ? r.minQty - r.stockQty : 0;
              return (
                <tr
                  key={`${r.productId}-${r.depotName}`}
                  className="border-t border-amber-100/60"
                >
                  <td className="px-3 py-1.5 truncate">{r.depotName}</td>
                  <td className="px-3 py-1.5 font-mono text-[11px]">
                    {r.code}
                  </td>
                  <td
                    className="px-3 py-1.5 truncate"
                    title={r.name}
                  >
                    {r.name}
                  </td>
                  <td className="px-3 py-1.5 text-right font-semibold text-rose-600">
                    {r.stockQty}
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    {r.minQty ?? "—"}
                  </td>
                  <td className="px-3 py-1.5 text-right font-semibold text-amber-700">
                    {missingQty > 0 ? missingQty : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
