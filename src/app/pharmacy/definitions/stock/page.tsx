"use client";

import { useEffect, useMemo, useState } from "react";

type Depot = { id: string; name: string };
type Ingredient = { id: string; name: string; active: boolean };
type Row = {
  id: string;
  code: string;
  name: string;
  group: "ILAC" | "SARF";
  barcode: string;
  active: boolean;
  stockQty: number;
  salePrice: number;
  boxQty: number;
  boxSalePrice: number;
  lastPurchasePrice: number;
  depot: { id: string; name: string };
  ingredients: { id: string; name: string }[]; // ✅ çoklu etken madde
};

// Stok Hareketleri Tipi
type MovementRow = {
  id: string;
  date: string;
  type: "IN" | "OUT";
  refCode: string;
  qty: number;
  source: "Giriş" | "Satış";
};

/* ===========================
   DİL TİPİ & YARDIMCI
=========================== */

type Lang = "tr" | "en" | "fr" | "ar";

const getInitialLang = (): Lang => {
  if (typeof window === "undefined") return "tr";
  const stored = window.localStorage.getItem("lang");
  if (stored === "tr" || stored === "en" || stored === "fr" || stored === "ar") {
    return stored;
  }
  return "tr";
};

const localeMap: Record<Lang, string> = {
  tr: "tr-TR",
  en: "en-US",
  fr: "fr-FR",
  ar: "ar-EG",
};

/* ===========================
   ÇEVİRİLER
=========================== */

const tMap = {
  tr: {
    header: {
      depotLabel: "Depo Seç",
      depotPlaceholder: "— Depo seçin —",
      requireDepotList: "Lütfen önce Depo seçin.",
      requireDepotForm: "Formu kullanmak için önce Depo seçin.",
    },
    listTitle: "İlaç / Sarf Tanımları",
    filters: {
      statusLabel: "Durum",
      all: "Hepsi",
      active: "Aktif",
      passive: "Pasif",
      stockStatusLabel: "Stok Durumu",
      stockAll: "Hepsi",
      stockHas: "Var",
      stockNone: "Yok",
      groupLabel: "Stok Grubu",
      groupAll: "Hepsi",
      groupDrug: "İlaç",
      groupConsumable: "Sarf",
      ingredientLabel: "Etken Madde",
      ingredientAll: "Hepsi",
      searchLabel: "Arama",
      searchPlaceholder: "Ürün adı / barkod / kod / etken madde…",
    },
    table: {
      status: "Durum",
      code: "Kodu",
      name: "Adı",
      barcode: "Barkod",
      remaining: "Kalan",
      price: "Fiyat",
      boxPrice: "Kutu Fiyat",
      loading: "Yükleniyor…",
      noRecords: "Kayıt yok",
      totalPrefix: "Toplam",
      pagePrevTitle: "Önceki sayfa",
      pageNextTitle: "Sonraki sayfa",
    },
    form: {
      title: "Kayıt Formu",
      codeLabel: "Kodu",
      codePlaceholder: "Kaydedince atanır",
      groupLabel: "Stok Grubu",
      groupDrug: "İlaç",
      groupConsumable: "Sarf",
      nameLabel: "Adı",
      barcodeLabel: "Barkod",
      ingredientsLabel: "Etken Madde(ler)",
      ingredientsPlaceholder: "Etken madde seçin…",
      noIngredients: "Tanımlı etken madde yok.",
      priceLabel: "Fiyat",
      boxQtyLabel: "Kutu Adet",
      boxPriceLabel: "Kutu Fiyat",
      statusLabel: "Durum",
      active: "Aktif",
      passive: "Pasif",
    },
    movements: {
      title: "Stok Hareketleri",
      pageLabel: "Sayfa",
      infoEmptySelection:
        "Listeden bir ürün seçtiğinizde bu ürünün stok giriş ve satış hareketleri burada görünecek.",
      loading: "Yükleniyor…",
      noRecords: "Bu ürün için stok hareketi bulunamadı.",
      date: "Tarih",
      type: "Tür",
      ref: "Fiş / Satış",
      qty: "Miktar",
      inLabel: "Giriş",
      outLabel: "Çıkış",
      pagerPrevTitle: "Önceki sayfa",
      pagerNextTitle: "Sonraki sayfa",
      totalIn: "Toplam Giriş:",
      totalOut: "Toplam Çıkış:",
      total: "Toplam:",
    },
    buttons: {
      new: "Yeni Ürün",
      newTitle: "Yeni kayıt ekle",
      save: "Kaydet",
      cancel: "Vazgeç",
      edit: "Düzenle",
      editTitle: "Düzenlemeyi başlat",
    },
    alerts: {
      depotRequired: "Depo seçmeden kayıt yapamazsınız.",
      nameRequired: "Ad zorunlu",
      barcodeRequired: "Barkod zorunlu",
      saveErrorPrefix: "Kaydetme hatası:",
      saveSuccess: "Kayıt başarıyla eklendi.",
      selectRowFirst: "Önce listeden bir kayıt seçin.",
      updateErrorPrefix: "Güncellenemedi:",
      updateSuccess: "Kayıt güncellendi.",
    },
  },

  en: {
    header: {
      depotLabel: "Select Depot",
      depotPlaceholder: "— Select a depot —",
      requireDepotList: "Please select a depot first.",
      requireDepotForm: "Select a depot before using the form.",
    },
    listTitle: "Medicine / Consumable Definitions",
    filters: {
      statusLabel: "Status",
      all: "All",
      active: "Active",
      passive: "Inactive",
      stockStatusLabel: "Stock Status",
      stockAll: "All",
      stockHas: "In Stock",
      stockNone: "Out of Stock",
      groupLabel: "Stock Group",
      groupAll: "All",
      groupDrug: "Medicine",
      groupConsumable: "Consumable",
      ingredientLabel: "Active Ingredient",
      ingredientAll: "All",
      searchLabel: "Search",
      searchPlaceholder: "Product name / barcode / code / ingredient…",
    },
    table: {
      status: "Status",
      code: "Code",
      name: "Name",
      barcode: "Barcode",
      remaining: "Remaining",
      price: "Price",
      boxPrice: "Box Price",
      loading: "Loading…",
      noRecords: "No records",
      totalPrefix: "Total",
      pagePrevTitle: "Previous page",
      pageNextTitle: "Next page",
    },
    form: {
      title: "Record Form",
      codeLabel: "Code",
      codePlaceholder: "Assigned after save",
      groupLabel: "Stock Group",
      groupDrug: "Medicine",
      groupConsumable: "Consumable",
      nameLabel: "Name",
      barcodeLabel: "Barcode",
      ingredientsLabel: "Active Ingredient(s)",
      ingredientsPlaceholder: "Select ingredient(s)…",
      noIngredients: "No defined ingredients.",
      priceLabel: "Price",
      boxQtyLabel: "Units per Box",
      boxPriceLabel: "Box Price",
      statusLabel: "Status",
      active: "Active",
      passive: "Inactive",
    },
    movements: {
      title: "Stock Movements",
      pageLabel: "Page",
      infoEmptySelection:
        "When you select a product from the list, its stock entries and sales will appear here.",
      loading: "Loading…",
      noRecords: "No stock movements found for this product.",
      date: "Date",
      type: "Type",
      ref: "Receipt / Sale",
      qty: "Quantity",
      inLabel: "In",
      outLabel: "Out",
      pagerPrevTitle: "Previous page",
      pagerNextTitle: "Next page",
      totalIn: "Total In:",
      totalOut: "Total Out:",
      total: "Net:",
    },
    buttons: {
      new: "New Product",
      newTitle: "Add new record",
      save: "Save",
      cancel: "Cancel",
      edit: "Edit",
      editTitle: "Start editing",
    },
    alerts: {
      depotRequired: "You must select a depot before saving.",
      nameRequired: "Name is required.",
      barcodeRequired: "Barcode is required.",
      saveErrorPrefix: "Save error:",
      saveSuccess: "Record successfully added.",
      selectRowFirst: "Select a record from the list first.",
      updateErrorPrefix: "Update failed:",
      updateSuccess: "Record updated.",
    },
  },

  fr: {
    header: {
      depotLabel: "Sélectionner un dépôt",
      depotPlaceholder: "— Choisissez un dépôt —",
      requireDepotList: "Veuillez d'abord sélectionner un dépôt.",
      requireDepotForm: "Sélectionnez un dépôt avant d'utiliser le formulaire.",
    },
    listTitle: "Définitions Médicament / Consommable",
    filters: {
      statusLabel: "Statut",
      all: "Tous",
      active: "Actif",
      passive: "Inactif",
      stockStatusLabel: "État du stock",
      stockAll: "Tous",
      stockHas: "En stock",
      stockNone: "Rupture",
      groupLabel: "Groupe de stock",
      groupAll: "Tous",
      groupDrug: "Médicament",
      groupConsumable: "Consommable",
      ingredientLabel: "Principe actif",
      ingredientAll: "Tous",
      searchLabel: "Recherche",
      searchPlaceholder: "Nom / code-barres / code / principe actif…",
    },
    table: {
      status: "Statut",
      code: "Code",
      name: "Nom",
      barcode: "Code-barres",
      remaining: "Restant",
      price: "Prix",
      boxPrice: "Prix boîte",
      loading: "Chargement…",
      noRecords: "Aucun enregistrement",
      totalPrefix: "Total",
      pagePrevTitle: "Page précédente",
      pageNextTitle: "Page suivante",
    },
    form: {
      title: "Formulaire d'enregistrement",
      codeLabel: "Code",
      codePlaceholder: "Attribué après l'enregistrement",
      groupLabel: "Groupe de stock",
      groupDrug: "Médicament",
      groupConsumable: "Consommable",
      nameLabel: "Nom",
      barcodeLabel: "Code-barres",
      ingredientsLabel: "Principe(s) actif(s)",
      ingredientsPlaceholder: "Sélectionnez le(s) principe(s)…",
      noIngredients: "Aucun principe actif défini.",
      priceLabel: "Prix",
      boxQtyLabel: "Unités / boîte",
      boxPriceLabel: "Prix boîte",
      statusLabel: "Statut",
      active: "Actif",
      passive: "Inactif",
    },
    movements: {
      title: "Mouvements de stock",
      pageLabel: "Page",
      infoEmptySelection:
        "En sélectionnant un produit, ses entrées et sorties de stock s'afficheront ici.",
      loading: "Chargement…",
      noRecords: "Aucun mouvement de stock pour ce produit.",
      date: "Date",
      type: "Type",
      ref: "Bon / Vente",
      qty: "Quantité",
      inLabel: "Entrée",
      outLabel: "Sortie",
      pagerPrevTitle: "Page précédente",
      pagerNextTitle: "Page suivante",
      totalIn: "Total Entrées :",
      totalOut: "Total Sorties :",
      total: "Net :",
    },
    buttons: {
      new: "Nouveau Produit",
      newTitle: "Ajouter un enregistrement",
      save: "Enregistrer",
      cancel: "Annuler",
      edit: "Modifier",
      editTitle: "Commencer la modification",
    },
    alerts: {
      depotRequired: "Vous devez sélectionner un dépôt avant d'enregistrer.",
      nameRequired: "Le nom est obligatoire.",
      barcodeRequired: "Le code-barres est obligatoire.",
      saveErrorPrefix: "Erreur d’enregistrement :",
      saveSuccess: "Enregistrement ajouté avec succès.",
      selectRowFirst: "Sélectionnez d'abord un enregistrement dans la liste.",
      updateErrorPrefix: "Échec de la mise à jour :",
      updateSuccess: "Enregistrement mis à jour.",
    },
  },

  ar: {
    header: {
      depotLabel: "اختر المخزن",
      depotPlaceholder: "— اختر مخزناً —",
      requireDepotList: "يرجى اختيار مخزن أولاً.",
      requireDepotForm: "اختر مخزناً قبل استخدام النموذج.",
    },
    listTitle: "تعريفات الأدوية / المستهلكات",
    filters: {
      statusLabel: "الحالة",
      all: "الكل",
      active: "نشط",
      passive: "غير نشط",
      stockStatusLabel: "حالة المخزون",
      stockAll: "الكل",
      stockHas: "متوفر",
      stockNone: "غير متوفر",
      groupLabel: "مجموعة المخزون",
      groupAll: "الكل",
      groupDrug: "دواء",
      groupConsumable: "مستهلكات",
      ingredientLabel: "المادة الفعالة",
      ingredientAll: "الكل",
      searchLabel: "بحث",
      searchPlaceholder: "اسم المنتج / الباركود / الكود / المادة الفعالة…",
    },
    table: {
      status: "الحالة",
      code: "الكود",
      name: "الاسم",
      barcode: "الباركود",
      remaining: "المتبقي",
      price: "السعر",
      boxPrice: "سعر العلبة",
      loading: "جارٍ التحميل…",
      noRecords: "لا توجد سجلات",
      totalPrefix: "الإجمالي",
      pagePrevTitle: "الصفحة السابقة",
      pageNextTitle: "الصفحة التالية",
    },
    form: {
      title: "نموذج التسجيل",
      codeLabel: "الكود",
      codePlaceholder: "يُعيَّن بعد الحفظ",
      groupLabel: "مجموعة المخزون",
      groupDrug: "دواء",
      groupConsumable: "مستهلكات",
      nameLabel: "الاسم",
      barcodeLabel: "الباركود",
      ingredientsLabel: "المادة/المواد الفعالة",
      ingredientsPlaceholder: "اختر المادة الفعالة…",
      noIngredients: "لا توجد مواد فعالة معرفة.",
      priceLabel: "السعر",
      boxQtyLabel: "الكمية في العلبة",
      boxPriceLabel: "سعر العلبة",
      statusLabel: "الحالة",
      active: "نشط",
      passive: "غير نشط",
    },
    movements: {
      title: "حركات المخزون",
      pageLabel: "الصفحة",
      infoEmptySelection:
        "عند اختيار منتج من القائمة ستظهر حركات الإدخال والبيع الخاصة به هنا.",
      loading: "جارٍ التحميل…",
      noRecords: "لا توجد حركات مخزون لهذا المنتج.",
      date: "التاريخ",
      type: "النوع",
      ref: "سند / بيع",
      qty: "الكمية",
      inLabel: "إدخال",
      outLabel: "إخراج",
      pagerPrevTitle: "الصفحة السابقة",
      pagerNextTitle: "الصفحة التالية",
      totalIn: "إجمالي الإدخال:",
      totalOut: "إجمالي الإخراج:",
      total: "الصافي:",
    },
    buttons: {
      new: "منتج جديد",
      newTitle: "إضافة سجل جديد",
      save: "حفظ",
      cancel: "إلغاء",
      edit: "تعديل",
      editTitle: "بدء التعديل",
    },
    alerts: {
      depotRequired: "يجب اختيار مخزن قبل الحفظ.",
      nameRequired: "الاسم مطلوب.",
      barcodeRequired: "الباركود مطلوب.",
      saveErrorPrefix: "خطأ في الحفظ:",
      saveSuccess: "تمت إضافة السجل بنجاح.",
      selectRowFirst: "يرجى اختيار سجل من القائمة أولاً.",
      updateErrorPrefix: "فشل في التحديث:",
      updateSuccess: "تم تحديث السجل.",
    },
  },
} as const;

/* === ActiveSwitch Component === */
function ActiveSwitch({
  value,
  onChange,
  disabled = false,
  labels,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  labels: { active: string; passive: string };
}) {
  return (
    <button
      type="button"
      onClick={() => !disabled && onChange(!value)}
      className={
        "relative inline-flex h-6 w-11 items-center rounded-full transition-all duration-300 " +
        (value ? "bg-emerald-500" : "bg-rose-500") +
        (disabled ? " opacity-50 cursor-not-allowed" : " cursor-pointer hover:opacity-90")
      }
      aria-pressed={value}
      title={value ? labels.active : labels.passive}
      disabled={disabled}
    >
      <span
        className={
          "inline-block h-4 w-4 transform rounded-full bg-white shadow-lg transition-all duration-300 " +
          (value ? "translate-x-6" : "translate-x-1")
        }
      />
    </button>
  );
}

export default function StockDefinitions() {
  const [lang, setLang] = useState<Lang>("tr");
  useEffect(() => {
    setLang(getInitialLang());
  }, []);
  const t = tMap[lang];
  const locale = localeMap[lang];

  // Depo seçimi (zorunlu)
  const [depots, setDepots] = useState<Depot[]>([]);
  const [selectedDepotId, setSelectedDepotId] = useState<string>("");

  // dropdown kaynakları
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [showIngredientDropdown, setShowIngredientDropdown] = useState(false);

  // filtreler
  const [status, setStatus] = useState<"Hepsi" | "Aktif" | "Pasif">("Hepsi");
  const [stock, setStock] = useState<"Hepsi" | "Var" | "Yok">("Hepsi");
  const [group, setGroup] = useState<"Hepsi" | "ILAC" | "SARF">("Hepsi");
  const [ingId, setIngId] = useState<string>("Hepsi");
  const [q, setQ] = useState("");

  // liste & form
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);

  // --- STOK HAREKETLERİ ---
  const [movements, setMovements] = useState<MovementRow[]>([]);
  const [movLoading, setMovLoading] = useState(false);

  // --- STOK HAREKETLERİ SAYFALAMA ---
  const MOVEMENT_PAGE_SIZE = 10;
  const [movPage, setMovPage] = useState(1);
  const movTotalPages = Math.max(1, Math.ceil(movements.length / MOVEMENT_PAGE_SIZE));

  // --- SAYFALAMA STATE ---
  const PRODUCT_PAGE_SIZE = 10;
  const [prodPage, setProdPage] = useState(1);
  const totalProducts = rows.length;
  const prodTotalPages = Math.max(1, Math.ceil(totalProducts / PRODUCT_PAGE_SIZE));

  // --- FORM STATE ---
  const EMPTY_FORM = {
    id: "",
    code: "",
    name: "",
    group: "ILAC" as "ILAC" | "SARF",
    barcode: "",
    ingredientIds: [] as string[], // ✅ çoklu id
    active: true,
    salePrice: 0,
    boxQty: 1,
    boxSalePrice: 0,
    lastPurchasePrice: 0,
  };

  const [form, setForm] = useState(EMPTY_FORM);
  const [isAdding, setIsAdding] = useState(false);
  const [editMode, setEditMode] = useState(false);

  // Son düzenlenen alanı hatırla: "sale" | "boxSale"
  const [lastEdited, setLastEdited] = useState<"sale" | "boxSale" | null>(null);

  // Filtre/arama değişince ilk sayfaya dön
  useEffect(() => {
    setProdPage(1);
  }, [q, status, stock, group, ingId, selectedDepotId]);

  // Sayfalanmış veri
  const pagedRows = useMemo(() => {
    const start = (prodPage - 1) * PRODUCT_PAGE_SIZE;
    return rows.slice(start, start + PRODUCT_PAGE_SIZE);
  }, [rows, prodPage]);

  // Sayfalanmış hareketler
  const pagedMovements = useMemo(() => {
    const start = (movPage - 1) * MOVEMENT_PAGE_SIZE;
    return movements.slice(start, start + MOVEMENT_PAGE_SIZE);
  }, [movements, movPage]);

  // Toplam hareket hesaplamaları
  const movementTotals = useMemo(() => {
    const totalIn = movements
      .filter((m) => m.type === "IN")
      .reduce((sum, m) => sum + m.qty, 0);

    const totalOut = movements
      .filter((m) => m.type === "OUT")
      .reduce((sum, m) => sum + m.qty, 0);

    return { totalIn, totalOut };
  }, [movements]);

  // Seçili depo + ürün değişince stok hareketlerini getir
  useEffect(() => {
    if (!selectedDepotId || !form.id) {
      setMovements([]);
      setMovPage(1);
      return;
    }

    const loadMovements = async () => {
      setMovLoading(true);
      try {
        const p = new URLSearchParams();
        p.set("depotId", selectedDepotId);
        p.set("productId", form.id);

        const res = await fetch(`/api/stock-movements?${p.toString()}`, {
          cache: "no-store",
        });

        if (!res.ok) {
          setMovements([]);
          return;
        }

        const data = await res.json().catch(() => []);
        setMovements(Array.isArray(data) ? data : []);
        setMovPage(1); // Veri değişince 1. sayfaya dön
      } catch {
        setMovements([]);
      } finally {
        setMovLoading(false);
      }
    };

    loadMovements();
  }, [selectedDepotId, form.id]);

  // --- HELPER: çift yönlü hesaplama ---
  function recalc(
    next: typeof form,
    source: "sale" | "boxSale" | "boxQty"
  ): typeof form {
    const qty = Math.max(1, Number(next.boxQty || 1));
    let sale = Number(next.salePrice || 0);
    let box = Number(next.boxSalePrice || 0);

    if (source === "sale") {
      box = sale * qty;
    } else if (source === "boxSale") {
      sale = qty ? box / qty : 0;
    } else {
      if (lastEdited === "boxSale") {
        sale = qty ? box / qty : 0;
      } else {
        box = sale * qty;
      }
    }

    return { ...next, salePrice: sale, boxSalePrice: box, boxQty: qty };
  }

  // ilk veri: depo & etken madde
  useEffect(() => {
    (async () => {
      const d = await fetch("/api/depot?status=Aktif").then((r) => r.json());
      setDepots(d.map((x: any) => ({ id: x.id, name: x.name })));
      const i = await fetch("/api/ingredient?status=Aktif").then((r) => r.json());
      setIngredients(i);
    })();
  }, []);

  const buildQS = () => {
    const p = new URLSearchParams();
    if (!selectedDepotId) return p;
    p.set("depotId", selectedDepotId);
    if (status !== "Hepsi") p.set("status", status);
    if (stock !== "Hepsi") p.set("stock", stock);
    if (group !== "Hepsi") p.set("group", group);
    if (ingId !== "Hepsi") p.set("ingredientId", ingId);
    if (q.trim().length >= 2) p.set("q", q.trim());
    return p;
  };

  const load = async () => {
    if (!selectedDepotId) {
      setRows([]);
      return;
    }

    setLoading(true);
    try {
      const qs = buildQS().toString();
      const res = await fetch(`/api/product?${qs}`, { cache: "no-store" });
      const data = await res.json().catch(() => []);
      setRows(Array.isArray(data) ? data : []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  // filtreler değişince hemen getir
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, stock, group, ingId, selectedDepotId]);

  // arama kutusu: yazdıkça 300ms sonra getir
  useEffect(() => {
    const tmr = setTimeout(() => {
      load();
    }, 300);
    return () => clearTimeout(tmr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const handleCreate = async () => {
    if (!selectedDepotId) return alert(t.alerts.depotRequired);

    const payload = {
      name: form.name.trim(),
      group: form.group,
      barcode: form.barcode.trim(),
      depotId: selectedDepotId,
      ingredientIds: form.ingredientIds, // ✅ çoklu
      active: form.active,
      salePrice: form.salePrice,
      boxQty: form.boxQty,
      boxSalePrice: form.boxSalePrice,
      lastPurchasePrice: form.lastPurchasePrice,
    };

    if (!payload.name) return alert(t.alerts.nameRequired);
    if (!payload.barcode) return alert(t.alerts.barcodeRequired);

    const res = await fetch("/api/product", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return alert(t.alerts.saveErrorPrefix + " " + (err?.error || res.status));
    }

    // Başarılı kayıt
    setForm(EMPTY_FORM);
    setIsAdding(false);
    await load();
    alert(t.alerts.saveSuccess);
  };

  const handleUpdate = async () => {
    if (!form.id) return alert(t.alerts.selectRowFirst);
    if (!selectedDepotId) return alert(t.alerts.depotRequired);

    const payload = {
      name: form.name.trim(),
      group: form.group,
      barcode: form.barcode.trim(),
      depotId: selectedDepotId,
      ingredientIds: form.ingredientIds, // ✅ çoklu
      active: form.active,
      salePrice: form.salePrice,
      boxQty: form.boxQty,
      boxSalePrice: form.boxSalePrice,
      lastPurchasePrice: form.lastPurchasePrice,
    };

    if (!payload.name) return alert(t.alerts.nameRequired);
    if (!payload.barcode) return alert(t.alerts.barcodeRequired);

    const res = await fetch(`/api/product/${encodeURIComponent(form.id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return alert(t.alerts.updateErrorPrefix + " " + (err?.error || res.status));
    }

    setEditMode(false);
    await load();
    alert(t.alerts.updateSuccess);
  };

  const selectRow = (r: Row) => {
    setForm({
      id: r.id,
      code: r.code,
      name: r.name,
      group: r.group,
      barcode: r.barcode,
      ingredientIds: (r.ingredients || []).map((ing) => ing.id), // ✅ seçili etken maddeler
      active: r.active,
      salePrice: Number(r.salePrice),
      boxQty: Number(r.boxQty),
      boxSalePrice: Number(r.boxSalePrice),
      lastPurchasePrice: Number(r.lastPurchasePrice),
    });
    setLastEdited(null);
    setIsAdding(false);
    setEditMode(false);
  };

  const Locked = !selectedDepotId;

  // Fiyat format helper (dile göre)
  const formatPrice = (price: number) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(price);

  return (
    <div
      className={`grid grid-cols-12 gap-6 ${lang === "ar" ? "text-right" : ""}`}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      {/* Üst bar: Depo Seç (zorunlu) */}
      <div className="col-span-12">
        <div className="flex flex-wrap items-center gap-4">
          <label className="text-sm">
            <div className="mb-2 font-medium text-white">{t.header.depotLabel}</div>
            <select
              className="rounded-lg border px-4 py-2.5 min-w-[240px] border-slate-300"
              value={selectedDepotId}
              onChange={(e) => setSelectedDepotId(e.target.value)}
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

      {/* Sol Liste + Filtreler */}
      <aside className="col-span-12 md:col-span-7 relative">
        {/* Kilit ekranı */}
        {Locked && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-white/70 backdrop-blur-sm">
            <div className="rounded-lg border bg-white px-4 py-3 text-sm">
              {t.header.requireDepotList}
            </div>
          </div>
        )}

        <div className="rounded-xl bg-white shadow">
          <div className="border-b px-6 py-4 font-semibold text-slate-800">
            {t.listTitle}
          </div>

          {/* Filtreler — etiketli */}
          <div className="px-6 py-4 grid grid-cols-1 md:grid-cols-5 gap-4">
            <label className="text-sm text-slate-600">
              <div className="mb-2 font-medium">{t.filters.statusLabel}</div>
              <select
                className="w-full rounded-lg border px-3 py-2.5 border-slate-300"
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
              >
                <option>{t.filters.all}</option>
                <option>{t.filters.active}</option>
                <option>{t.filters.passive}</option>
              </select>
            </label>

            <label className="text-sm text-slate-600">
              <div className="mb-2 font-medium">{t.filters.stockStatusLabel}</div>
              <select
                className="w-full rounded-lg border px-3 py-2.5 border-slate-300"
                value={stock}
                onChange={(e) => setStock(e.target.value as any)}
              >
                <option>{t.filters.stockAll}</option>
                <option>{t.filters.stockHas}</option>
                <option>{t.filters.stockNone}</option>
              </select>
            </label>

            <label className="text-sm text-slate-600">
              <div className="mb-2 font-medium">{t.filters.groupLabel}</div>
              <select
                className="w-full rounded-lg border px-3 py-2.5 border-slate-300"
                value={group}
                onChange={(e) => setGroup(e.target.value as any)}
              >
                <option>{t.filters.groupAll}</option>
                <option value="ILAC">{t.filters.groupDrug}</option>
                <option value="SARF">{t.filters.groupConsumable}</option>
              </select>
            </label>

            <label className="text-sm text-slate-600">
              <div className="mb-2 font-medium">{t.filters.ingredientLabel}</div>
              <select
                className="w-full rounded-lg border px-3 py-2.5 border-slate-300"
                value={ingId}
                onChange={(e) => setIngId(e.target.value)}
              >
                <option value="Hepsi">{t.filters.ingredientAll}</option>
                {ingredients.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm text-slate-600">
              <div className="mb-2 font-medium">{t.filters.searchLabel}</div>
              <input
                className="w-full rounded-lg border px-3 py-2.5 border-slate-300"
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
                  <th className="text-left px-6 py-4 w-16">{t.table.status}</th>
                  <th className="text-left px-6 py-4 w-32">{t.table.code}</th>
                  <th className="text-left px-6 py-4 w-[400px]">{t.table.name}</th>
                  <th className="text-left px-6 py-4 w-[180px]">{t.table.barcode}</th>
                  <th className="text-center px-6 py-4 w-24">{t.table.remaining}</th>
                  <th className="text-right px-6 py-4 w-32">{t.table.price}</th>
                  <th className="text-right px-6 py-4 w-32">{t.table.boxPrice}</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-8 text-center text-slate-400"
                    >
                      {t.table.loading}
                    </td>
                  </tr>
                )}

                {!loading &&
                  pagedRows.map((r) => (
                    <tr
                      key={r.id}
                      className="border-t hover:bg-slate-50 cursor-pointer transition-colors"
                      onClick={() => selectRow(r)}
                    >
                      <td className="px-6 py-4">
                        <span
                          className={`block h-3 w-3 rounded-full ${
                            r.active ? "bg-emerald-600" : "bg-rose-600"
                          }`}
                          title={r.active ? t.form.active : t.form.passive}
                        />
                      </td>

                      <td className="px-6 py-4 font-mono text-sm">{r.code}</td>
                      <td className="px-6 py-4" title={r.name}>
                        <div className="line-clamp-2 leading-relaxed">
                          {r.name}
                        </div>

                        {/* ✅ Etken madde listesi – soluk yazı ile altta */}
                        {r.ingredients && r.ingredients.length > 0 && (
                          <div className="mt-1 text-xs text-slate-400 line-clamp-1">
                            {r.ingredients.map((ing) => ing.name).join(", ")}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 font-mono tracking-wider text-sm">
                        {r.barcode}
                      </td>
                      <td className="px-6 py-4 text-center text-slate-700">
                        {r.stockQty}
                      </td>
                      <td className="px-6 py-4 text-right font-mono text-sm">
                        {formatPrice(Number(r.salePrice))}
                      </td>
                      <td className="px-6 py-4 text-right font-mono text-sm">
                        {formatPrice(Number(r.boxSalePrice))}
                      </td>
                    </tr>
                  ))}

                {!loading && pagedRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-12 text-center text-slate-400"
                    >
                      {t.table.noRecords}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Alt bar: Toplam + sayfalama */}
            <div className="px-6 py-3 border-t bg-slate-50 flex items-center justify-between">
              <span className="text-sm text-slate-800">
                {t.table.totalPrefix}:{" "}
                <span className="font-semibold">{totalProducts}</span>
              </span>

              <div className="flex items-center gap-1">
                <button
                  className="flex items-center justify-center rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
                  onClick={() => setProdPage((p) => Math.max(1, p - 1))}
                  disabled={prodPage <= 1}
                  title={t.table.pagePrevTitle}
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
                  {prodPage}
                  <span className="text-slate-400">/</span>
                  {prodTotalPages}
                </span>

                <button
                  className="flex items-center justify-center rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
                  onClick={() => setProdPage((p) => Math.min(prodTotalPages, p + 1))}
                  disabled={prodPage >= prodTotalPages}
                  title={t.table.pageNextTitle}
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
          </div>
        </div>
      </aside>

      {/* Sağ Form */}
      <main className="col-span-12 md:col-span-5 relative">
        {Locked && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-white/70 backdrop-blur-sm">
            <div className="rounded-lg border bg-white px-4 py-3 text-sm">
              {t.header.requireDepotForm}
            </div>
          </div>
        )}

        <div className="rounded-xl bg-white shadow p-6">
          <div className="font-semibold mb-4 text-slate-800 text-lg">
            {t.form.title}
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm mb-2 font-medium text-slate-600">
                  {t.form.codeLabel}
                </label>
                <input
                  className={`w-full rounded-lg border px-4 py-2.5 ${
                    !(isAdding || editMode)
                      ? "bg-slate-50 text-slate-500 border-slate-200"
                      : "border-slate-300"
                  }`}
                  value={form.code || t.form.codePlaceholder}
                  readOnly
                />
              </div>
              <div>
                <label className="block text-sm mb-2 font-medium text-slate-600">
                  {t.form.groupLabel}
                </label>
                <select
                  className={`w-full rounded-lg border px-4 py-2.5 ${
                    !(isAdding || editMode)
                      ? "bg-slate-50 text-slate-500 border-slate-200"
                      : "border-slate-300"
                  }`}
                  value={form.group}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, group: e.target.value as any }))
                  }
                  disabled={!(isAdding || editMode)}
                >
                  <option value="ILAC">{t.form.groupDrug}</option>
                  <option value="SARF">{t.form.groupConsumable}</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm mb-2 font-medium text-slate-600">
                {t.form.nameLabel}
              </label>
              <input
                className={`w-full rounded-lg border px-4 py-2.5 ${
                  !(isAdding || editMode)
                    ? "bg-slate-50 text-slate-500 border-slate-200"
                    : "border-slate-300"
                }`}
                value={form.name}
                onChange={(e) =>
                  setForm((s) => ({ ...s, name: e.target.value }))
                }
                disabled={!(isAdding || editMode)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm mb-2 font-medium text-slate-600">
                  {t.form.barcodeLabel}
                </label>
                <input
                  className={`w-full rounded-lg border px-4 py-2.5 ${
                    !(isAdding || editMode)
                      ? "bg-slate-50 text-slate-500 border-slate-200"
                      : "border-slate-300"
                  }`}
                  value={form.barcode}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, barcode: e.target.value }))
                  }
                  disabled={!(isAdding || editMode)}
                />
              </div>
              <div>
                {/* Etken Madde(ler) */}
                <label className="block text-sm mb-2 font-medium text-slate-600">
                  {t.form.ingredientsLabel}
                </label>

                <div className="relative">
                  {/* Açılan buton */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!(isAdding || editMode)) return;
                      setShowIngredientDropdown((v) => !v);
                    }}
                    className={
                      "w-full flex items-center justify-between rounded-lg border px-3 py-2.5 text-sm transition-colors " +
                      (isAdding || editMode
                        ? "border-slate-300 bg-white hover:bg-slate-50"
                        : "border-slate-200 bg-slate-50 text-slate-500 cursor-default")
                    }
                  >
                    <span className="truncate text-left">
                      {form.ingredientIds.length === 0
                        ? t.form.ingredientsPlaceholder
                        : ingredients
                            .filter((i) => form.ingredientIds.includes(i.id))
                            .map((i) => i.name)
                            .join(", ")}
                    </span>
                    <svg
                      className={
                        "w-4 h-4 ml-2 flex-shrink-0 transition-transform " +
                        (showIngredientDropdown && (isAdding || editMode)
                          ? "rotate-180"
                          : "")
                      }
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </button>

                  {/* Dropdown */}
                  {showIngredientDropdown && (isAdding || editMode) && (
                    <div className="absolute z-20 mt-1 w-full rounded-lg border border-slate-200 bg-white shadow-lg max-h-60 overflow-auto">
                      {ingredients.length === 0 && (
                        <div className="px-3 py-2 text-xs text-slate-400">
                          {t.form.noIngredients}
                        </div>
                      )}

                      {ingredients.map((ing) => {
                        const checked = form.ingredientIds.includes(ing.id);
                        return (
                          <label
                            key={ing.id}
                            className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-slate-50 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              className="h-4 w-4 rounded border-slate-300"
                              checked={checked}
                              onChange={() => {
                                setForm((prev) => {
                                  const exists = prev.ingredientIds.includes(ing.id);
                                  const nextIds = exists
                                    ? prev.ingredientIds.filter((id) => id !== ing.id)
                                    : [...prev.ingredientIds, ing.id];
                                  return { ...prev, ingredientIds: nextIds };
                                });
                              }}
                            />
                            <span className="text-slate-700">{ing.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Fiyat alanları */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200">
              <label className="text-sm">
                <div className="mb-2 font-medium text-slate-600">
                  {t.form.priceLabel}
                </div>
                <input
                  type="number"
                  className={`w-full border rounded px-4 py-2.5 ${
                    !(isAdding || editMode)
                      ? "bg-slate-50 text-slate-500 border-slate-200"
                      : "border-slate-300"
                  }`}
                  value={form.salePrice}
                  onChange={(e) => {
                    const v = Number(e.target.value || 0);
                    setLastEdited("sale");
                    setForm((prev) => recalc({ ...prev, salePrice: v }, "sale"));
                  }}
                  disabled={!(isAdding || editMode)}
                />
              </label>

              <label className="text-sm">
                <div className="mb-2 font-medium text-slate-600">
                  {t.form.boxQtyLabel}
                </div>
                <input
                  type="number"
                  className={`w-full border rounded px-4 py-2.5 ${
                    !(isAdding || editMode)
                      ? "bg-slate-50 text-slate-500 border-slate-200"
                      : "border-slate-300"
                  }`}
                  value={form.boxQty}
                  onChange={(e) => {
                    const v = Number(e.target.value || 1);
                    setForm((prev) =>
                      recalc({ ...prev, boxQty: v }, "boxQty")
                    );
                  }}
                  disabled={!(isAdding || editMode)}
                />
              </label>

              <label className="text-sm">
                <div className="mb-2 font-medium text-slate-600">
                  {t.form.boxPriceLabel}
                </div>
                <input
                  type="number"
                  className={`w-full border rounded px-4 py-2.5 ${
                    !(isAdding || editMode)
                      ? "bg-slate-50 text-slate-500 border-slate-200"
                      : "border-slate-300"
                  }`}
                  value={form.boxSalePrice}
                  onChange={(e) => {
                    const v = Number(e.target.value || 0);
                    setLastEdited("boxSale");
                    setForm((prev) =>
                      recalc({ ...prev, boxSalePrice: v }, "boxSale")
                    );
                  }}
                  disabled={!(isAdding || editMode)}
                />
              </label>
            </div>

            {/* STOK HAREKETLERİ BLOĞU */}
            <div className="mt-4 pt-4 border-t border-slate-200">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700">
                  {t.movements.title}
                </span>
                {form.id && movements.length > 0 && (
                  <span className="text-xs text-slate-500">
                    {t.movements.pageLabel} {movPage} / {movTotalPages}
                  </span>
                )}
              </div>

              {!form.id ? (
                <div className="text-xs text-slate-400">
                  {t.movements.infoEmptySelection}
                </div>
              ) : movLoading ? (
                <div className="text-xs text-slate-400">
                  {t.movements.loading}
                </div>
              ) : movements.length === 0 ? (
                <div className="text-xs text-slate-400">
                  {t.movements.noRecords}
                </div>
              ) : (
                <>
                  <div className="max-h-40 overflow-auto rounded border border-slate-200">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-3 py-1.5 text-left w-28">
                            {t.movements.date}
                          </th>
                          <th className="px-3 py-1.5 text-left w-20">
                            {t.movements.type}
                          </th>
                          <th className="px-3 py-1.5 text-left w-32">
                            {t.movements.ref}
                          </th>
                          <th className="px-3 py-1.5 text-right w-20">
                            {t.movements.qty}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {pagedMovements.map((m) => (
                          <tr key={m.id} className="border-t">
                            <td className="px-3 py-1.5">{m.date.slice(0, 10)}</td>
                            <td className="px-3 py-1.5">
                              <span
                                className={
                                  "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium " +
                                  (m.type === "IN"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-rose-50 text-rose-700")
                                }
                              >
                                {m.type === "IN"
                                  ? t.movements.inLabel
                                  : t.movements.outLabel}
                              </span>
                            </td>
                            <td className="px-3 py-1.5">
                              <span className="font-mono">{m.refCode}</span>
                            </td>
                            <td className="px-3 py-1.5 text-right">
                              {m.type === "OUT" ? "-" : "+"}
                              {m.qty}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* STOK HAREKETLERİ SAYFALAMA */}
                  {movTotalPages > 1 && (
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <button
                          className="flex items-center justify-center rounded border border-slate-300 px-2 py-1 text-[10px] hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
                          onClick={() => setMovPage((p) => Math.max(1, p - 1))}
                          disabled={movPage <= 1}
                          title={t.movements.pagerPrevTitle}
                        >
                          <svg
                            className="w-3 h-3"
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

                        <span className="text-[10px] text-slate-700 px-2 font-medium">
                          {movPage}
                          <span className="text-slate-400">/</span>
                          {movTotalPages}
                        </span>

                        <button
                          className="flex items-center justify-center rounded border border-slate-300 px-2 py-1 text-[10px] hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
                          onClick={() =>
                            setMovPage((p) => Math.min(movTotalPages, p + 1))
                          }
                          disabled={movPage >= movTotalPages}
                          title={t.movements.pagerNextTitle}
                        >
                          <svg
                            className="w-3 h-3"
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

                  {/* TOPLAM BİLGİLERİ */}
                  <div className="mt-2 pt-2 border-t border-slate-200 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">{t.movements.totalIn}</span>
                      <span className="font-bold text-emerald-600">
                        +{movementTotals.totalIn}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-slate-600">{t.movements.totalOut}</span>
                      <span className="font-bold text-rose-600">
                        -{movementTotals.totalOut}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-1 pt-1 border-t border-slate-100">
                      <span className="text-slate-800">{t.movements.total}</span>
                      <span className="font-medium text-slate-800">
                        {movementTotals.totalIn - movementTotals.totalOut}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Durum anahtarı */}
            <div className="mt-4 flex items-center gap-3 pt-4 border-t border-slate-200">
              <span className="text-sm text-slate-600">{t.form.statusLabel}:</span>
              <ActiveSwitch
                value={form.active}
                onChange={(v) => setForm((s) => ({ ...s, active: v }))}
                disabled={!(isAdding || editMode)}
                labels={{ active: t.form.active, passive: t.form.passive }}
              />
              <span
                className={`text-sm font-medium ${
                  form.active ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {form.active ? t.form.active : t.form.passive}
              </span>
            </div>

            {/* Butonlar */}
            <div className="mt-6 flex items-center justify-end gap-2">
              {/* EKLE MODU YOKKEN */}
              {!isAdding && !editMode && (
                <button
                  onClick={() => {
                    setForm(EMPTY_FORM);
                    setIsAdding(true);
                    setEditMode(false);
                  }}
                  className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-white hover:bg-emerald-700 transition-colors duration-200 shadow-sm"
                  title={t.buttons.newTitle}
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
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                  <span>{t.buttons.new}</span>
                </button>
              )}

              {/* EKLE MODU */}
              {isAdding && (
                <>
                  <button
                    onClick={handleCreate}
                    className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-white hover:bg-emerald-700 transition-colors duration-200 shadow-sm"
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
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <span>{t.buttons.save}</span>
                  </button>

                  <button
                    onClick={() => {
                      setIsAdding(false);
                      setForm(EMPTY_FORM);
                    }}
                    className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors duration-200"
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
                    <span>{t.buttons.cancel}</span>
                  </button>
                </>
              )}

              {/* DÜZENLE MODU */}
              {editMode && (
                <>
                  <button
                    onClick={handleUpdate}
                    className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-white hover:bg-emerald-700 transition-colors duration-200 shadow-sm"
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
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <span>{t.buttons.save}</span>
                  </button>
                  <button
                    onClick={() => setEditMode(false)}
                    className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-slate-700 hover:bg-slate-50 transition-colors duration-200"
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
                    <span>{t.buttons.cancel}</span>
                  </button>
                </>
              )}

              {/* DÜZENLE BUTONU (seçili kayıt varken, ekleme/düzenleme yokken) */}
              {form.id && !isAdding && !editMode && (
                <button
                  onClick={() => setEditMode(true)}
                  className="flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-white hover:bg-amber-600 transition-colors duration-200 shadow-sm"
                  title={t.buttons.editTitle}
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
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                    />
                  </svg>
                  <span>{t.buttons.edit}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
