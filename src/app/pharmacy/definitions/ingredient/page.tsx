"use client";

import { useEffect, useMemo, useState } from "react";

/* ================================
   DİL TIPİ & OKUMA
================================ */
type Lang = "tr" | "en" | "fr" | "ar";

const getInitialLang = (): Lang => {
  if (typeof window === "undefined") return "tr";
  const stored = window.localStorage.getItem("lang");
  if (stored === "tr" || stored === "en" || stored === "fr" || stored === "ar") return stored;
  return "tr";
};

/* ================================
   TÜM METİNLER — 4 DİL
================================ */
const tMap = {
  tr: {
    pageTitle: "Etken Madde Tanımları",
    filters: {
      status: "Durum",
      all: "Hepsi",
      active: "Aktif",
      passive: "Pasif",
      search: "Arama",
      searchPlaceholder: "(en az 3 harf)",
    },
    table: {
      status: "Durum",
      name: "Adı",
      noRecords: "Kayıt yok",
      loading: "Yükleniyor…",
      pageInfo: (start: number, end: number, total: number) =>
        `${start}-${end} / ${total} kayıt`,
      prev: "Önceki",
      next: "Sonraki",
    },
    form: {
      new: "Yeni Etken Madde",
      edit: "Etken Madde Düzenle",
      form: "Form",
      name: "Adı",
      status: "Durum",
      active: "Aktif",
      passive: "Pasif",
    },
    buttons: {
      new: "Yeni Madde",
      save: "Kaydet",
      cancel: "Vazgeç",
      edit: "Düzenle",
    },
    alerts: {
      nameRequired: "Adı zorunlu",
      saveError: "Kaydetme hatası:",
      updateError: "Güncellenemedi:",
    },
  },

  en: {
    pageTitle: "Active Ingredient Definitions",
    filters: {
      status: "Status",
      all: "All",
      active: "Active",
      passive: "Inactive",
      search: "Search",
      searchPlaceholder: "(min 3 chars)",
    },
    table: {
      status: "Status",
      name: "Name",
      noRecords: "No records",
      loading: "Loading…",
      pageInfo: (s, e, t) => `${s}-${e} / ${t} records`,
      prev: "Previous",
      next: "Next",
    },
    form: {
      new: "New Ingredient",
      edit: "Edit Ingredient",
      form: "Form",
      name: "Name",
      status: "Status",
      active: "Active",
      passive: "Inactive",
    },
    buttons: {
      new: "New Ingredient",
      save: "Save",
      cancel: "Cancel",
      edit: "Edit",
    },
    alerts: {
      nameRequired: "Name is required",
      saveError: "Save error:",
      updateError: "Update failed:",
    },
  },

  fr: {
    pageTitle: "Définitions des matières actives",
    filters: {
      status: "Statut",
      all: "Tous",
      active: "Actif",
      passive: "Inactif",
      search: "Recherche",
      searchPlaceholder: "(min 3 lettres)",
    },
    table: {
      status: "Statut",
      name: "Nom",
      noRecords: "Aucun enregistrement",
      loading: "Chargement…",
      pageInfo: (s, e, t) => `${s}-${e} / ${t} enregistrements`,
      prev: "Précédent",
      next: "Suivant",
    },
    form: {
      new: "Nouvelle Matière Active",
      edit: "Modifier la Matière Active",
      form: "Formulaire",
      name: "Nom",
      status: "Statut",
      active: "Actif",
      passive: "Inactif",
    },
    buttons: {
      new: "Nouvelle Matière",
      save: "Enregistrer",
      cancel: "Annuler",
      edit: "Modifier",
    },
    alerts: {
      nameRequired: "Le nom est obligatoire",
      saveError: "Erreur d’enregistrement:",
      updateError: "Échec de la mise à jour:",
    },
  },

  ar: {
    pageTitle: "تعريفات المادة الفعالة",
    filters: {
      status: "الحالة",
      all: "الكل",
      active: "نشط",
      passive: "غير نشط",
      search: "بحث",
      searchPlaceholder: "(3 أحرف على الأقل)",
    },
    table: {
      status: "الحالة",
      name: "الاسم",
      noRecords: "لا توجد سجلات",
      loading: "جارٍ التحميل…",
      pageInfo: (s, e, t) => `${s}-${e} / ${t} سجل`,
      prev: "السابق",
      next: "التالي",
    },
    form: {
      new: "مادة فعالة جديدة",
      edit: "تعديل المادة الفعالة",
      form: "النموذج",
      name: "الاسم",
      status: "الحالة",
      active: "نشط",
      passive: "غير نشط",
    },
    buttons: {
      new: "مادة جديدة",
      save: "حفظ",
      cancel: "إلغاء",
      edit: "تعديل",
    },
    alerts: {
      nameRequired: "الاسم مطلوب",
      saveError: "خطأ في الحفظ:",
      updateError: "فشل التحديث:",
    },
  },
};

/* ================================
   TYPES
================================ */
type Ingredient = {
  id: string;
  name: string;
  active: boolean;
};

/* ================================
   COMPONENT
================================ */
export default function IngredientDefinitions() {
  const [lang, setLang] = useState<Lang>("tr");
  useEffect(() => setLang(getInitialLang()), []);

  const t = tMap[lang];

  // Filtreler
  const [status, setStatus] = useState<"Hepsi" | "Aktif" | "Pasif">("Hepsi");
  const [q, setQ] = useState("");

  // Liste
  const [rows, setRows] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(false);

  // Sayfalama
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;

  // Form
  const [form, setForm] = useState<{ id?: string; name: string; active: boolean }>({
    name: "",
    active: true,
  });

  const [isAdding, setIsAdding] = useState(false);
  const [editMode, setEditMode] = useState(false);

  /* ================================
     YÜKLE
  ================================ */
  const load = async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      p.set("status", status);
      const res = await fetch(`/api/ingredient?${p.toString()}`, { cache: "no-store" });
      const data = await res.json().catch(() => []);
      setRows(Array.isArray(data) ? data : []);
      setCurrentPage(1);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status]);

  /* ================================
     ARA + SAYFALAMA
  ================================ */
  const filtered = useMemo(() => {
    if (q.trim().length < 3) return rows;
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => r.name.toLowerCase().includes(needle));
  }, [rows, q]);

  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage]);

  const totalPages = Math.ceil(filtered.length / pageSize);

  const goToPage = (p: number) => {
    if (p >= 1 && p <= totalPages) setCurrentPage(p);
  };

  /* ================================
     CRUD
  ================================ */
  async function handleCreate() {
    const body = {
      name: form.name.trim(),
      active: form.active,
    };

    if (!body.name) return alert(t.alerts.nameRequired);

    const r = await fetch("/api/ingredient", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!r.ok) {
      const err = await r.json().catch(() => ({}));
      return alert(t.alerts.saveError + " " + (err?.error || r.status));
    }

    await load();
    setForm({ name: "", active: true });
    setIsAdding(false);
  }

  async function handleUpdate() {
    if (!form.id) return;

    const body = {
      name: form.name.trim(),
      active: form.active,
    };

    if (!body.name) return alert(t.alerts.nameRequired);

    const r = await fetch(`/api/ingredient/${form.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!r.ok) {
      const err = await r.json().catch(() => ({}));
      return alert(t.alerts.updateError + " " + (err?.error || r.status));
    }

    await load();
    setEditMode(false);
  }

  const selectRow = (r: Ingredient) => {
    setForm({ id: r.id, name: r.name, active: r.active });
    setIsAdding(false);
    setEditMode(false);
  };

  /* ================================
     RENDER
  ================================ */

  return (
    <div
      className={`grid grid-cols-12 gap-4 ${lang === "ar" ? "text-right" : ""}`}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      {/* SOL TARAF */}
      <aside className="col-span-12 md:col-span-7">
        <div className="rounded-xl bg-white shadow">
          <div className="border-b px-4 py-3 font-semibold">{t.pageTitle}</div>

          {/* Filtreler */}
          <div className="px-4 py-3 grid grid-cols-1 md:grid-cols-2 gap-2">
            <label className="text-xs text-slate-500">
              <div className="mb-1 font-medium">{t.filters.status}</div>
              <select
                className="w-full rounded-lg border px-3 py-2"
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
              >
                <option>{t.filters.all}</option>
                <option>{t.filters.active}</option>
                <option>{t.filters.passive}</option>
              </select>
            </label>

            <label className="text-xs text-slate-500">
              <div className="mb-1 font-medium">{t.filters.search}</div>
              <input
                className="w-full rounded-lg border px-3 py-2"
                placeholder={t.filters.searchPlaceholder}
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
          </div>

          {/* Tablo */}
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left px-4 py-2 w-14">{t.table.status}</th>
                  <th className="text-left px-4 py-2">{t.table.name}</th>
                </tr>
              </thead>

              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={2} className="px-4 py-6 text-center text-slate-400">
                      {t.table.loading}
                    </td>
                  </tr>
                )}

                {!loading &&
                  paginatedRows.map((r) => (
                    <tr
                      key={r.id}
                      className="border-t hover:bg-slate-50 cursor-pointer"
                      onClick={() => selectRow(r)}
                    >
                      <td className="px-4 py-2">
                        <span
                          className={`block h-2.5 w-2.5 rounded-full ${
                            r.active ? "bg-emerald-600" : "bg-rose-600"
                          }`}
                          title={r.active ? t.form.active : t.form.passive}
                        />
                      </td>

                      <td className="px-4 py-2">{r.name}</td>
                    </tr>
                  ))}

                {!loading && paginatedRows.length === 0 && (
                  <tr>
                    <td colSpan={2} className="px-4 py-8 text-center text-slate-400">
                      {t.table.noRecords}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* SAYFALAMA */}
          {totalPages > 1 && (
            <div className="border-t px-4 py-3 bg-slate-50 flex items-center justify-between">
              <span className="text-sm text-slate-700">
                {
                  t.table.pageInfo(
                    (currentPage - 1) * pageSize + 1,
                    Math.min(currentPage * pageSize, filtered.length),
                    filtered.length
                  )
                }
              </span>

              <div className="flex items-center gap-1">
                <button
                  className="flex items-center justify-center rounded-lg border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage <= 1}
                >
                  ← {t.table.prev}
                </button>

                <span className="text-sm text-slate-700 px-3 font-medium">
                  {currentPage}/{totalPages}
                </span>

                <button
                  className="flex items-center justify-center rounded-lg border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                >
                  {t.table.next} →
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* SAĞ FORM */}
      <main className="col-span-12 md:col-span-5">
        <div className="rounded-xl bg-white shadow p-4">
          <div className="font-semibold mb-3">
            {isAdding
              ? t.form.new
              : form.id
              ? t.form.edit
              : t.form.form}
          </div>

          <div className="space-y-3">
            {/* Adı */}
            <div>
              <label className="block text-sm mb-1">{t.form.name}</label>
              <input
                className={`w-full rounded-lg border px-3 py-2 ${
                  !(isAdding || editMode)
                    ? "bg-slate-50 text-slate-500 border-slate-200"
                    : "border-slate-300"
                }`}
                value={form.name}
                onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                disabled={!(isAdding || editMode)}
              />
            </div>

            {/* DURUM */}
            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-700">{t.form.status}:</span>

              <button
                onClick={() => setForm((s) => ({ ...s, active: !s.active }))}
                disabled={!(isAdding || editMode)}
                className={`relative h-6 w-11 rounded-full transition-all duration-300 ${
                  form.active ? "bg-emerald-500" : "bg-rose-500"
                } ${!(isAdding || editMode) ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-md transition-all duration-300 ${
                    form.active ? "left-6" : "left-0.5"
                  }`}
                />
              </button>

              <span
                className={`text-sm font-medium ${
                  form.active ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {form.active ? t.form.active : t.form.passive}
              </span>
            </div>

            {/* BUTONLAR */}
            <div className="mt-4 flex items-center justify-end gap-2">
              {/* Ekle butonu */}
              {!isAdding && !editMode && (
                <button
                  onClick={() => {
                    setForm({ name: "", active: true });
                    setIsAdding(true);
                  }}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700"
                >
                  {t.buttons.new}
                </button>
              )}

              {/* Kaydet & Vazgeç - Yeni ekleme */}
              {isAdding && (
                <>
                  <button
                    onClick={handleCreate}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700"
                  >
                    {t.buttons.save}
                  </button>

                  <button
                    onClick={() => {
                      setIsAdding(false);
                      setForm({ name: "", active: true });
                    }}
                    className="rounded-lg border border-slate-300 px-4 py-2"
                  >
                    {t.buttons.cancel}
                  </button>
                </>
              )}

              {/* Kaydet & Vazgeç - Düzenleme */}
              {editMode && (
                <>
                  <button
                    onClick={handleUpdate}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700"
                  >
                    {t.buttons.save}
                  </button>

                  <button
                    onClick={() => setEditMode(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2"
                  >
                    {t.buttons.cancel}
                  </button>
                </>
              )}

              {/* Düzenle butonu */}
              {form.id && !isAdding && !editMode && (
                <button
                  onClick={() => setEditMode(true)}
                  className="rounded-lg bg-amber-500 px-4 py-2 text-white hover:bg-amber-600"
                >
                  {t.buttons.edit}
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
