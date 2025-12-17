"use client";

import { useEffect, useMemo, useState } from "react";

/* ============================================
   DİL TİPİ & FONKSİYONLAR
============================================ */
type Lang = "tr" | "en" | "fr" | "ar";

const getInitialLang = (): Lang => {
  if (typeof window === "undefined") return "tr";
  const stored = window.localStorage.getItem("lang");
  if (stored === "tr" || stored === "en" || stored === "fr" || stored === "ar") return stored;
  return "tr";
};

/* ============================================
   ÇEVİRİLER
============================================ */

const tMap = {
  tr: {
    pageTitle: "Depo Tanımları",
    filters: {
      status: "Durum",
      all: "Hepsi",
      active: "Aktif",
      passive: "Pasif",
      group: "Stok Grubu",
      ilac: "İlaç",
      sarf: "Sarf",
    },
    table: {
      status: "Durum",
      name: "Adı",
      group: "Stok Grubu",
      noRecords: "Kayıt yok",
      loading: "Yükleniyor…",
    },
    form: {
      titleNew: "Yeni Depo",
      titleEdit: "Depo Düzenle",
      titleForm: "Depo Formu",
      name: "Adı",
      group: "Stok Grubu",
      active: "Aktif",
      passive: "Pasif",
    },
    buttons: {
      new: "Yeni Depo",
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
    pageTitle: "Depot Definitions",
    filters: {
      status: "Status",
      all: "All",
      active: "Active",
      passive: "Inactive",
      group: "Stock Group",
      ilac: "Medicine",
      sarf: "Consumable",
    },
    table: {
      status: "Status",
      name: "Name",
      group: "Stock Group",
      noRecords: "No records",
      loading: "Loading…",
    },
    form: {
      titleNew: "New Depot",
      titleEdit: "Edit Depot",
      titleForm: "Depot Form",
      name: "Name",
      group: "Stock Group",
      active: "Active",
      passive: "Inactive",
    },
    buttons: {
      new: "New Depot",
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
    pageTitle: "Définitions des dépôts",
    filters: {
      status: "Statut",
      all: "Tous",
      active: "Actif",
      passive: "Inactif",
      group: "Groupe de stock",
      ilac: "Médicament",
      sarf: "Consommable",
    },
    table: {
      status: "Statut",
      name: "Nom",
      group: "Groupe de stock",
      noRecords: "Aucun enregistrement",
      loading: "Chargement…",
    },
    form: {
      titleNew: "Nouveau Dépôt",
      titleEdit: "Modifier le Dépôt",
      titleForm: "Formulaire du Dépôt",
      name: "Nom",
      group: "Groupe de stock",
      active: "Actif",
      passive: "Inactif",
    },
    buttons: {
      new: "Nouveau Dépôt",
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
    pageTitle: "تعريفات المخزن",
    filters: {
      status: "الحالة",
      all: "الكل",
      active: "نشط",
      passive: "غير نشط",
      group: "مجموعة المخزون",
      ilac: "دواء",
      sarf: "مستهلكات",
    },
    table: {
      status: "الحالة",
      name: "الاسم",
      group: "مجموعة المخزون",
      noRecords: "لا توجد سجلات",
      loading: "جارٍ التحميل…",
    },
    form: {
      titleNew: "مخزن جديد",
      titleEdit: "تعديل المخزن",
      titleForm: "نموذج المخزن",
      name: "الاسم",
      group: "مجموعة المخزون",
      active: "نشط",
      passive: "غير نشط",
    },
    buttons: {
      new: "مخزن جديد",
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

/* ============================================
   TİPLER
============================================ */

type DepotRow = {
  id: string;
  name: string;
  group: "ILAC" | "SARF";
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

/* ============================================
   BİLEŞEN
============================================ */

export default function DepotDefinitions() {
  const [lang, setLang] = useState<Lang>("tr");

  useEffect(() => {
    setLang(getInitialLang());
  }, []);

  const t = tMap[lang];

  const [q, setQ] = useState({
    status: "Hepsi",
    group: "Hepsi",
  });

  const [rows, setRows] = useState<DepotRow[]>([]);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState<{ id?: string; name: string; group: "ILAC" | "SARF"; active: boolean }>({
    name: "",
    group: "ILAC",
    active: true,
  });

  const [isAdding, setIsAdding] = useState(false);
  const [editMode, setEditMode] = useState(false);

  const load = async () => {
    setLoading(true);
    const p = new URLSearchParams();
    p.set("group", q.group);
    p.set("status", q.status);
    const res = await fetch(`/api/depot?${p.toString()}`, { cache: "no-store" });
    const data = await res.json();
    setRows(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [q.group, q.status]);

  const filtered = useMemo(() => rows, [rows]);

  async function handleCreate() {
    if (!form.name.trim()) return alert(t.alerts.nameRequired);

    const r = await fetch("/api/depot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name.trim(),
        group: form.group,
        active: form.active,
      }),
    });

    if (!r.ok) {
      const err = await r.json().catch(() => ({}));
      return alert(t.alerts.saveError + " " + (err?.error || r.status));
    }

    await load();
    setForm({ name: "", group: "ILAC", active: true });
    setIsAdding(false);
  }

  async function handleUpdate() {
    if (!form.id) return;

    if (!form.name.trim()) return alert(t.alerts.nameRequired);

    const r = await fetch(`/api/depot/${form.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name.trim(),
        group: form.group,
        active: form.active,
      }),
    });

    if (!r.ok) {
      const err = await r.json().catch(() => ({}));
      return alert(t.alerts.updateError + " " + (err?.error || r.status));
    }

    await load();
    setEditMode(false);
  }

  const selectRow = (r: DepotRow) => {
    setForm({ id: r.id, name: r.name, group: r.group, active: r.active });
    setIsAdding(false);
    setEditMode(false);
  };

  return (
    <div className={`grid grid-cols-12 gap-4 ${lang === "ar" ? "text-right" : "text-left"}`} dir={lang === "ar" ? "rtl" : "ltr"}>
      {/* Sol: Liste + Filtre */}
      <aside className="col-span-12 md:col-span-7">
        <div className="rounded-xl bg-white shadow">
          <div className="border-b px-4 py-3 font-semibold">
            {t.pageTitle}
          </div>

          {/* Filtreler */}
          <div className="px-4 py-3 grid grid-cols-1 md:grid-cols-2 gap-2">
            <label className="text-xs text-slate-500">
              <div className="mb-1 font-medium">{t.filters.status}</div>
              <select
                className="w-full rounded-lg border px-3 py-2"
                value={q.status}
                onChange={(e) => setQ((s) => ({ ...s, status: e.target.value }))}
              >
                <option>{t.filters.all}</option>
                <option>{t.filters.active}</option>
                <option>{t.filters.passive}</option>
              </select>
            </label>

            <label className="text-xs text-slate-500">
              <div className="mb-1 font-medium">{t.filters.group}</div>
              <select
                className="w-full rounded-lg border px-3 py-2"
                value={q.group}
                onChange={(e) => setQ((s) => ({ ...s, group: e.target.value }))}
              >
                <option>{t.filters.all}</option>
                <option value="ILAC">{t.filters.ilac}</option>
                <option value="SARF">{t.filters.sarf}</option>
              </select>
            </label>
          </div>

          {/* Tablo */}
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left px-4 py-2 w-14">{t.table.status}</th>
                  <th className="text-left px-4 py-2">{t.table.name}</th>
                  <th className="text-left px-4 py-2">{t.table.group}</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-slate-400">
                      {t.table.loading}
                    </td>
                  </tr>
                )}

                {!loading &&
                  filtered.map((r) => (
                    <tr
                      key={r.id}
                      className="border-t hover:bg-slate-50 cursor-pointer"
                      onClick={() => selectRow(r)}
                    >
                      <td className="px-4 py-2">
                        <span
                          className={`block h-2.5 w-2.5 rounded-full ${r.active ? "bg-emerald-600" : "bg-rose-600"}`}
                          title={r.active ? t.form.active : t.form.passive}
                        />
                      </td>
                      <td className="px-4 py-2">{r.name}</td>
                      <td className="px-4 py-2">{r.group === "ILAC" ? t.filters.ilac : t.filters.sarf}</td>
                    </tr>
                  ))}

                {!loading && filtered.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-slate-400">
                      {t.table.noRecords}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </aside>

      {/* Sağ: Form */}
      <main className="col-span-12 md:col-span-5">
        <div className="rounded-xl bg-white shadow p-4">
          <div className="font-semibold mb-3">
            {isAdding ? t.form.titleNew : form.id ? t.form.titleEdit : t.form.titleForm}
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-sm mb-1">{t.form.name}</label>
              <input
                className={`w-full rounded-lg border px-3 py-2 ${
                  !(isAdding || editMode) ? "bg-slate-50 text-slate-500 border-slate-200" : "border-slate-300"
                }`}
                value={form.name}
                onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                disabled={!(isAdding || editMode)}
              />
            </div>

            <div>
              <label className="block text-sm mb-1">{t.form.group}</label>
              <select
                className={`w-full rounded-lg border px-3 py-2 ${
                  !(isAdding || editMode) ? "bg-slate-50 text-slate-500 border-slate-200" : "border-slate-300"
                }`}
                value={form.group}
                onChange={(e) => setForm((s) => ({ ...s, group: e.target.value as any }))}
                disabled={!(isAdding || editMode)}
              >
                <option value="ILAC">{t.filters.ilac}</option>
                <option value="SARF">{t.filters.sarf}</option>
              </select>
            </div>

            {/* DURUM SWITCH */}
            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-700">{t.filters.status}:</span>

              <button
                onClick={() => setForm((s) => ({ ...s, active: !s.active }))}
                disabled={!(isAdding || editMode)}
                className={`relative h-6 w-11 rounded-full transition-all duration-300 ${
                  form.active ? "bg-emerald-500" : "bg-rose-500"
                } ${!(isAdding || editMode) ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-md transition-all duration-300 ${
                    form.active ? "left-6" : "left-0.5"
                  }`}
                />
              </button>

              <span className={`text-sm font-medium ${form.active ? "text-emerald-600" : "text-rose-600"}`}>
                {form.active ? t.form.active : t.form.passive}
              </span>
            </div>

            {/* BUTONLAR */}
            <div className="mt-4 flex items-center justify-end gap-2">
              {/* Yeni depo butonu */}
              {!isAdding && !editMode && (
                <button
                  onClick={() => {
                    setForm({ name: "", group: "ILAC", active: true });
                    setIsAdding(true);
                  }}
                  className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700"
                >
                  <span>{t.buttons.new}</span>
                </button>
              )}

              {/* Kaydet & Vazgeç (Ekle modu) */}
              {isAdding && (
                <>
                  <button
                    onClick={handleCreate}
                    className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700"
                  >
                    {t.buttons.save}
                  </button>

                  <button
                    onClick={() => {
                      setIsAdding(false);
                      setForm({ name: "", group: "ILAC", active: true });
                    }}
                    className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2"
                  >
                    {t.buttons.cancel}
                  </button>
                </>
              )}

              {/* Kaydet & Vazgeç (Düzenle modu) */}
              {editMode && (
                <>
                  <button
                    onClick={handleUpdate}
                    className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700"
                  >
                    {t.buttons.save}
                  </button>

                  <button
                    onClick={() => setEditMode(false)}
                    className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2"
                  >
                    {t.buttons.cancel}
                  </button>
                </>
              )}

              {/* Düzenle */}
              {form.id && !isAdding && !editMode && (
                <button
                  onClick={() => setEditMode(true)}
                  className="flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-white hover:bg-amber-600"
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
