"use client";

import { useEffect, useMemo, useState } from "react";

type Depot = { id: string; name: string };

type Row = {
  /** ÜRÜN kimliği (satır id) */
  id: string;              // = productId
  /** Seviye kaydının id'si (varsa) */
  levelId: string | null;  // = stockLevel.id
  code: string;
  name: string;
  barcode: string;
  active: boolean;
  stockQty: number;
  /** Seviye alanları */
  minQty: number | null;
  maxQty: number | null;
  hasLevel: boolean;
};

/* ===== Dil tipi & yardımcılar ===== */

type Lang = "tr" | "en" | "fr" | "ar";

const getInitialLang = (): Lang => {
  if (typeof window === "undefined") return "tr";
  const stored = window.localStorage.getItem("lang");
  if (stored === "tr" || stored === "en" || stored === "fr" || stored === "ar") {
    return stored;
  }
  return "tr";
};

const tMap = {
  tr: {
    header: {
      depotLabel: "Depo Seç",
      depotPlaceholder: "— Depo seçin —",
      requireDepotOverlay: "Lütfen önce Depo seçin.",
    },
    title: "Stok Seviye Tanımları",
    filters: {
      statusLabel: "Durum",
      statusAll: "Hepsi",
      statusActive: "Aktif",
      statusPassive: "Pasif",
      stockLabel: "Stok Durumu",
      stockAll: "Hepsi",
      stockHas: "Var",
      stockNone: "Yok",
      searchPlaceholder: "Ürün adı / kod / barkod…",
    },
    table: {
      status: "Durum",
      code: "Kodu",
      name: "Adı",
      barcode: "Barkod",
      remaining: "Kalan",
      min: "Min",
      max: "Max",
      loading: "Yükleniyor…",
      noRecords: "Kayıt yok",
      pageInfo: (start: number, end: number, total: number) =>
        `${start}-${end} / ${total} kayıt`,
      prevTitle: "Önceki sayfa",
      nextTitle: "Sonraki sayfa",
    },
    alerts: {
      noChanges: "Değişiklik yok.",
      someFailed: "Bazı satırlar kaydedilemedi.",
      saved: "Kaydedildi.",
    },
    edit: {
      editTitle: "Düzenle",
      saveTitle: "Kaydet",
      cancelTitle: "Vazgeç",
      hint: "Düzenleme açık. Min/Max alanlarını değiştirin, ardından üstteki mavi disket ikonuna tıklayın.",
    },
  },
  en: {
    header: {
      depotLabel: "Select Depot",
      depotPlaceholder: "— Select a depot —",
      requireDepotOverlay: "Please select a depot first.",
    },
    title: "Stock Level Definitions",
    filters: {
      statusLabel: "Status",
      statusAll: "All",
      statusActive: "Active",
      statusPassive: "Inactive",
      stockLabel: "Stock Status",
      stockAll: "All",
      stockHas: "In Stock",
      stockNone: "Out of Stock",
      searchPlaceholder: "Product name / code / barcode…",
    },
    table: {
      status: "Status",
      code: "Code",
      name: "Name",
      barcode: "Barcode",
      remaining: "Remaining",
      min: "Min",
      max: "Max",
      loading: "Loading…",
      noRecords: "No records",
      pageInfo: (start: number, end: number, total: number) =>
        `${start}-${end} / ${total} records`,
      prevTitle: "Previous page",
      nextTitle: "Next page",
    },
    alerts: {
      noChanges: "No changes.",
      someFailed: "Some rows could not be saved.",
      saved: "Saved.",
    },
    edit: {
      editTitle: "Edit",
      saveTitle: "Save",
      cancelTitle: "Cancel",
      hint: "Edit mode is active. Change Min/Max values, then click the blue disk icon above.",
    },
  },
  fr: {
    header: {
      depotLabel: "Sélectionner un dépôt",
      depotPlaceholder: "— Choisissez un dépôt —",
      requireDepotOverlay: "Veuillez d'abord sélectionner un dépôt.",
    },
    title: "Définitions des niveaux de stock",
    filters: {
      statusLabel: "Statut",
      statusAll: "Tous",
      statusActive: "Actif",
      statusPassive: "Inactif",
      stockLabel: "État du stock",
      stockAll: "Tous",
      stockHas: "En stock",
      stockNone: "Rupture",
      searchPlaceholder: "Nom du produit / code / code-barres…",
    },
    table: {
      status: "Statut",
      code: "Code",
      name: "Nom",
      barcode: "Code-barres",
      remaining: "Restant",
      min: "Min",
      max: "Max",
      loading: "Chargement…",
      noRecords: "Aucun enregistrement",
      pageInfo: (start: number, end: number, total: number) =>
        `${start}-${end} / ${total} enregistrements`,
      prevTitle: "Page précédente",
      nextTitle: "Page suivante",
    },
    alerts: {
      noChanges: "Aucun changement.",
      someFailed: "Certains enregistrements n'ont pas pu être enregistrés.",
      saved: "Enregistré.",
    },
    edit: {
      editTitle: "Modifier",
      saveTitle: "Enregistrer",
      cancelTitle: "Annuler",
      hint: "Mode édition actif. Modifiez les valeurs Min/Max puis cliquez sur l'icône de disquette bleue ci-dessus.",
    },
  },
  ar: {
    header: {
      depotLabel: "اختر المخزن",
      depotPlaceholder: "— اختر مخزناً —",
      requireDepotOverlay: "يرجى اختيار مخزن أولاً.",
    },
    title: "تعريفات مستوى المخزون",
    filters: {
      statusLabel: "الحالة",
      statusAll: "الكل",
      statusActive: "نشط",
      statusPassive: "غير نشط",
      stockLabel: "حالة المخزون",
      stockAll: "الكل",
      stockHas: "متوفر",
      stockNone: "غير متوفر",
      searchPlaceholder: "اسم المنتج / الكود / الباركود…",
    },
    table: {
      status: "الحالة",
      code: "الكود",
      name: "الاسم",
      barcode: "الباركود",
      remaining: "المتبقي",
      min: "الحد الأدنى",
      max: "الحد الأقصى",
      loading: "جارٍ التحميل…",
      noRecords: "لا توجد سجلات",
      pageInfo: (start: number, end: number, total: number) =>
        `${start}-${end} / ${total} سجل`,
      prevTitle: "الصفحة السابقة",
      nextTitle: "الصفحة التالية",
    },
    alerts: {
      noChanges: "لا توجد تغييرات.",
      someFailed: "تعذر حفظ بعض الصفوف.",
      saved: "تم الحفظ.",
    },
    edit: {
      editTitle: "تعديل",
      saveTitle: "حفظ",
      cancelTitle: "إلغاء",
      hint: "وضع التعديل مُفعّل. غيّر قيم الحد الأدنى/الأقصى ثم اضغط على أيقونة القرص الأزرق بالأعلى.",
    },
  },
} as const;

export default function StockLevelsPage() {
  /* ===== Dil state ===== */
  const [lang, setLang] = useState<Lang>("tr");
  useEffect(() => {
    setLang(getInitialLang());
  }, []);
  const t = tMap[lang];

  /* ===== Depo seçimi ===== */
  const [depots, setDepots] = useState<Depot[]>([]);
  const [depotId, setDepotId] = useState("");

  /* ===== Filtreler ===== */
  const [status, setStatus] = useState<"Hepsi" | "Aktif" | "Pasif">("Hepsi");
  const [stock, setStock] = useState<"Hepsi" | "Var" | "Yok">("Hepsi");
  const [q, setQ] = useState("");

  /* ===== Liste state ===== */
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);

  /* ===== Sayfalama ===== */
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;

  /* ===== Toplu düzenleme mod & değişiklikler ===== */
  const [editMode, setEditMode] = useState(false);
  // edited map: productId -> { minQty, maxQty }
  const [edited, setEdited] = useState<
    Record<string, { minQty: number | null; maxQty: number | null }>
  >({});

  /* === ilk depo listesi === */
  useEffect(() => {
    (async () => {
      const d = await fetch("/api/depot?status=Aktif").then((r) => r.json());
      setDepots(d.map((x: any) => ({ id: x.id, name: x.name })));
    })();
  }, []);

  /* === QS === */
  const buildQS = () => {
    const p = new URLSearchParams();
    if (!depotId) return p;
    p.set("depotId", depotId);
    if (status !== "Hepsi") p.set("status", status);
    if (stock !== "Hepsi") p.set("stock", stock);
    if (q.trim().length >= 1) p.set("q", q.trim());
    return p;
  };

  /* === Listeyi yükle === */
  const load = async () => {
    if (!depotId) {
      setRows([]);
      return;
    }
    setLoading(true);
    try {
      const qs = buildQS().toString();
      const res = await fetch(`/api/stock-level?${qs}`, { cache: "no-store" });
      const data = res.ok ? await res.json() : [];

      const mapped: Row[] = (Array.isArray(data) ? data : []).map((r: any) => ({
        id: r.productId ?? r.id,
        levelId: r.id ?? null,
        code: String(r.code ?? ""),
        name: String(r.name ?? ""),
        barcode: String(r.barcode ?? ""),
        active: !!r.active,
        stockQty: Number(r.stockQty ?? 0),
        minQty: typeof r.minQty === "number" ? r.minQty : null,
        maxQty: typeof r.maxQty === "number" ? r.maxQty : null,
        hasLevel: !!r.id,
      }));

      setRows(mapped);
      setCurrentPage(1); // Yeni yüklemede ilk sayfaya dön
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  // filtre değişince getir
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depotId, status, stock]);

  // arama debounce
  useEffect(() => {
    const tmr = setTimeout(() => load(), 300);
    return () => clearTimeout(tmr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const filtered = useMemo(() => rows, [rows]);

  /* ======= Sayfalama ======= */
  const totalPages = useMemo(() => {
    return Math.ceil(filtered.length / pageSize) || 1;
  }, [filtered.length]);

  const paginatedRows = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filtered.slice(startIndex, endIndex);
  }, [filtered, currentPage]);

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  /* ======= Edit helpers ======= */
  const startEdit = () => {
    setEdited({});
    setEditMode(true);
  };

  const cancelEdit = () => {
    setEdited({});
    setEditMode(false);
  };

  const getRow = (id: string) => rows.find((r) => r.id === id);

  const changeCell = (
    productId: string,
    field: "minQty" | "maxQty",
    value: string
  ) => {
    const numeric = value === "" ? null : Number(value);
    if (numeric !== null && (Number.isNaN(numeric) || numeric < 0)) return;
    setEdited((prev) => {
      const base = getRow(productId);
      const prevRow = prev[productId] || {
        minQty: base?.minQty ?? null,
        maxQty: base?.maxQty ?? null,
      };
      return { ...prev, [productId]: { ...prevRow, [field]: numeric } };
    });
  };

  const saveAll = async () => {
    if (!depotId || !editMode) return;

    const tasks: Promise<any>[] = [];
    for (const r of rows) {
      const changes = edited[r.id];
      if (!changes) continue;

      const nextMin = changes.minQty ?? null;
      const nextMax = changes.maxQty ?? null;

      if (nextMin === r.minQty && nextMax === r.maxQty) continue;

      const payload = {
        depotId,
        productId: r.id,
        minQty: Number(nextMin || 0),
        maxQty: nextMax === null ? null : Number(nextMax),
      };

      if (r.levelId) {
        tasks.push(
          fetch(`/api/stock-level/${r.levelId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        );
      } else {
        tasks.push(
          fetch(`/api/stock-level`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        );
      }
    }

    if (tasks.length === 0) {
      alert(t.alerts.noChanges);
      setEditMode(false);
      setEdited({});
      return;
    }

    const res = await Promise.all(tasks);
    const anyFail = res.some((r) => !r.ok);
    if (anyFail) {
      alert(t.alerts.someFailed);
    } else {
      alert(t.alerts.saved);
    }

    await load();
    setEditMode(false);
    setEdited({});
  };

  const Locked = !depotId;

  const startIndex = (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, filtered.length);

  return (
    <div
      className={`grid grid-cols-12 gap-4 ${
        lang === "ar" ? "text-right" : "text-left"
      }`}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      {/* Üst: Depo seçimi */}
      <div className="col-span-12">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs text-slate-500">
            <div className="mb-1 font-medium text-white">{t.header.depotLabel}</div>
            <select
              className="rounded-lg border px-3 py-2 min-w-[220px]"
              value={depotId}
              onChange={(e) => {
                setDepotId(e.target.value);
                if (editMode) {
                  setEditMode(false);
                  setEdited({});
                }
              }}
            >
              <option value="">{t.header.depotPlaceholder}</option>
              {depots.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Sol: Liste + Filtre */}
      <aside className="col-span-12 md:col-span-12 relative">
        {Locked && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-white/70 backdrop-blur-sm">
            <div className="rounded-lg border bg-white px-4 py-3 text-sm">
              {t.header.requireDepotOverlay}
            </div>
          </div>
        )}

        <div className="rounded-xl bg-white shadow">
          {/* Başlık satırı + sol üst ikonlar */}
          <div className="border-b px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {!editMode ? (
                // Düzenle (turuncu) — sadece ikon
                <button
                  title={t.edit.editTitle}
                  onClick={startEdit}
                  className="h-9 w-9 grid place-items-center rounded-lg text-white"
                  style={{ backgroundColor: "#F04A23" }}
                  disabled={Locked}
                >
                  {/* ✎ */}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25z"
                      fill="currentColor"
                    />
                    <path
                      d="M20.71 7.04a1.003 1.003 0 000-1.42l-2.34-2.34a1.003 1.003 0 00-1.42 0l-1.83 1.83 3.75 3.75 1.84-1.82z"
                      fill="currentColor"
                    />
                  </svg>
                </button>
              ) : (
                // Kaydet (mavi) + İptal (gri)
                <div className="flex items-center gap-2">
                  <button
                    title={t.edit.saveTitle}
                    onClick={saveAll}
                    className="h-9 w-9 grid place-items-center rounded-lg text-white bg-blue-600 hover:bg-blue-700"
                  >
                    {/* 💾 */}
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M17 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V7l-4-4z"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        fill="currentColor"
                      />
                      <path
                        d="M7 3v6h10V7l-2-2H7z"
                        fill="white"
                        opacity=".25"
                      />
                    </svg>
                  </button>
                  {/* İptal */}
                  <button
                    title={t.edit.cancelTitle}
                    onClick={cancelEdit}
                    className="h-9 w-9 grid place-items-center rounded-lg text-slate-700 border hover:bg-slate-50"
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <path
                        d="M18 6L6 18M6 6l12 12"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </div>
              )}
              <div className="font-semibold">{t.title}</div>
            </div>

            {/* Filtreler (sağda) */}
            <div className="flex gap-2">
              <label className="flex items-center gap-1 text-xs">
                <span className="font-medium text-slate-700">
                  {t.filters.statusLabel}
                </span>
                <select
                  className="rounded-lg border px-3 py-2 text-xs"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                >
                  <option value="Hepsi">{t.filters.statusAll}</option>
                  <option value="Aktif">{t.filters.statusActive}</option>
                  <option value="Pasif">{t.filters.statusPassive}</option>
                </select>
              </label>

              <label className="flex items-center gap-1 text-xs">
                <span className="font-medium text-slate-700">
                  {t.filters.stockLabel}
                </span>
                <select
                  className="rounded-lg border px-3 py-2 text-xs"
                  value={stock}
                  onChange={(e) => setStock(e.target.value as any)}
                >
                  <option value="Hepsi">{t.filters.stockAll}</option>
                  <option value="Var">{t.filters.stockHas}</option>
                  <option value="Yok">{t.filters.stockNone}</option>
                </select>
              </label>

              <input
                className="rounded-lg border px-3 py-2 text-xs"
                placeholder={t.filters.searchPlaceholder}
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          </div>

          {/* Tablo */}
          <div className="overflow-auto">
            <table className="w-full text-sm table-fixed">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left px-4 py-2 w-14">
                    {t.table.status}
                  </th>
                  <th className="text-left px-4 py-2 w-28">{t.table.code}</th>
                  <th className="text-left px-4 py-2 w-[280px]">
                    {t.table.name}
                  </th>
                  <th className="text-left px-4 py-2 w-[160px]">
                    {t.table.barcode}
                  </th>
                  <th className="text-right px-4 py-2 w-24">
                    {t.table.remaining}
                  </th>
                  <th className="text-right px-4 py-2 w-28">{t.table.min}</th>
                  <th className="text-right px-4 py-2 w-28">{t.table.max}</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-6 text-center text-slate-400"
                    >
                      {t.table.loading}
                    </td>
                  </tr>
                )}

                {!loading &&
                  paginatedRows.map((r) => {
                    const e = edited[r.id];
                    const showMin = e ? e.minQty : r.minQty;
                    const showMax = e ? e.maxQty : r.maxQty;

                    return (
                      <tr key={r.id} className="border-t hover:bg-slate-50">
                        <td className="px-4 py-2">
                          <span
                            className={`block h-2.5 w-2.5 rounded-full ${
                              r.active ? "bg-emerald-600" : "bg-rose-600"
                            }`}
                          />
                        </td>
                        <td className="px-4 py-2 truncate">{r.code}</td>
                        <td
                          className="px-4 py-2 truncate"
                          title={r.name}
                        >
                          {r.name}
                        </td>
                        <td className="px-4 py-2 truncate font-mono tracking-wider">
                          {r.barcode}
                        </td>
                        <td className="px-4 py-2 text-right">
                          {r.stockQty}
                        </td>

                        {/* Min */}
                        <td className="px-4 py-2 text-right">
                          {!editMode ? (
                            <span>{showMin ?? "—"}</span>
                          ) : (
                            <input
                              type="number"
                              min={0}
                              className="w-24 rounded border px-2 py-1 text-right"
                              value={showMin ?? ""}
                              onChange={(e) =>
                                changeCell(r.id, "minQty", e.target.value)
                              }
                            />
                          )}
                        </td>

                        {/* Max */}
                        <td className="px-4 py-2 text-right">
                          {!editMode ? (
                            <span>{showMax ?? "—"}</span>
                          ) : (
                            <input
                              type="number"
                              min={0}
                              className="w-24 rounded border px-2 py-1 text-right"
                              value={showMax ?? ""}
                              onChange={(e) =>
                                changeCell(r.id, "maxQty", e.target.value)
                              }
                            />
                          )}
                        </td>
                      </tr>
                    );
                  })}

                {!loading && paginatedRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-slate-400"
                    >
                      {t.table.noRecords}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Sayfalama */}
          {totalPages > 1 && (
            <div className="border-t px-4 py-3 bg-slate-50 flex items-center justify-between">
              <span className="text-sm text-slate-700">
                {t.table.pageInfo(
                  filtered.length === 0 ? 0 : startIndex,
                  filtered.length === 0 ? 0 : endIndex,
                  filtered.length
                )}
              </span>

              <div className="flex items-center gap-1">
                <button
                  className="flex items-center justify-center rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage <= 1}
                  title={t.table.prevTitle}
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
                      d="M15 19l-7-7 7-7"
                    />
                  </svg>
                </button>

                <span className="text-sm text-slate-700 px-3 font-medium min-w-[60px] text-center">
                  {currentPage}
                  <span className="text-slate-400">/</span>
                  {totalPages}
                </span>

                <button
                  className="flex items-center justify-center rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  title={t.table.nextTitle}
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
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {/* Edit mode ipucu */}
          {editMode && (
            <div className="px-4 py-3 text-xs text-slate-500 border-t">
              {t.edit.hint}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
