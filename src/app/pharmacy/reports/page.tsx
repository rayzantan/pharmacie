"use client";

import { useEffect, useMemo, useState } from "react";
// Mevcut envanter raporunu içeri alıyoruz
import StockInventoryPage from "./stock-inventory/page";
import { FileSpreadsheet, FileText } from "lucide-react";

/* ===== Tipler ===== */
type Depot = { id: string; name: string };

type ExpiryRow = {
  id: string; // satır id (stockEntryItem veya kendi tablon)
  depotId: string;
  depotName: string;
  code: string;
  name: string;
  stockQty: number;
  expiryDate: string | null; // ISO string veya null
};

type StockFilter = "Hepsi" | "Var" | "Yok";
type ExpiryFilter = "Hepsi" | "Gecen" | "YAKLASAN";

/* ===== Dil tipi ===== */
type Lang = "tr" | "en" | "fr" | "ar";

const getInitialLang = (): Lang => {
  if (typeof window === "undefined") return "tr";
  const stored = window.localStorage.getItem("lang");
  if (stored === "tr" || stored === "en" || stored === "fr" || stored === "ar") {
    return stored;
  }
  return "tr";
};

/* ===== i18n ===== */
const tMap = {
  tr: {
    reports: {
      title: "Raporlarım",
      tabs: {
        inventory: "Stok Envanter",
        expiry: "Stok Miad",
      },
      inventoryTitle: "Stok Envanter",
      expiryTitle: "Stok Miad",
    },
    miad: {
      filters: {
        depotLabel: "Depo",
        depotPlaceholder: "— Depo seçin —",
        stockStatusLabel: "Stok Durumu",
        stockAll: "Hepsi",
        stockHas: "Var",
        stockNone: "Yok",
        expiryStatusLabel: "Miad Durumu",
        expiryAll: "Hepsi",
        expiryExpired: "Miadı Geçenler",
        expirySoon: "Miadı Yaklaşanlar (≤ 180 gün)",
        searchLabel: "Arama",
        searchPlaceholder: "Depo, kod veya malzeme adı...",
        editTitle: "Miad Düzenle",
        saveTitle: "Kaydet",
        cancelTitle: "Vazgeç",
      },
      export: {
        excelButton: "EXCEL",
        pdfButton: "PDF",
        excelError: "Excel dosyası oluşturulurken hata oluştu.",
        reportTitle: "Miad Raporu",
        sheetName: "Miad Raporu",
        fileNameBase: "miad-raporu",
        infoDepot: "Depo:",
        infoFilter: "Filtre:",
        infoCount: "Kayıt Sayısı:",
        infoSearch: "Arama:",
        infoGeneratedAt: "Tarihi :",
        filterExpired: "Miadı Geçenler",
        filterSoon: "Miadı Yaklaşanlar (≤ 180 gün)",
        noDepot: "-",
      },
      searchInfo: {
        prefix: "araması için",
        found: "sonuç bulundu",
        clear: "Temizle",
      },
      legend: {
        expired: "Miadı Geçenler",
        soon: "180 gün içinde bitecek (Miadı Yaklaşanlar)",
      },
      lockedOverlay: "Lütfen önce Depo seçin.",
      table: {
        depot: "Depo",
        code: "Kodu",
        name: "Malzeme Adı",
        remaining: "Kalan",
        expiryDate: "Son Kullanma Tarihi",
        remainingDays: "Kalan Gün",
        loading: "Yükleniyor…",
        noRecords: "Kayıt yok",
        noSearchRecords: "Arama kriterlerinize uygun kayıt bulunamadı.",
      },
      bottom: {
        totalPrefix: "Toplam:",
        filteredSuffix: "(filtrelenmiş)",
      },
      editHint:
        "Düzenleme açık. Son kullanma tarihlerini değiştirin, ardından üstteki mavi disket ikonuna tıklayın.",
      saveAllDone: "Miad güncellemeleri tamamlandı.",
    },
  },
  en: {
    reports: {
      title: "My Reports",
      tabs: {
        inventory: "Stock Inventory",
        expiry: "Stock Expiry",
      },
      inventoryTitle: "Stock Inventory",
      expiryTitle: "Stock Expiry",
    },
    miad: {
      filters: {
        depotLabel: "Depot",
        depotPlaceholder: "— Select depot —",
        stockStatusLabel: "Stock Status",
        stockAll: "All",
        stockHas: "In Stock",
        stockNone: "Out of Stock",
        expiryStatusLabel: "Expiry Status",
        expiryAll: "All",
        expiryExpired: "Expired",
        expirySoon: "Expiring Soon (≤ 180 days)",
        searchLabel: "Search",
        searchPlaceholder: "Depot, code or item name...",
        editTitle: "Edit Expiry Dates",
        saveTitle: "Save",
        cancelTitle: "Cancel",
      },
      export: {
        excelButton: "EXCEL",
        pdfButton: "PDF",
        excelError: "An error occurred while creating the Excel file.",
        reportTitle: "Expiry Report",
        sheetName: "Expiry Report",
        fileNameBase: "expiry-report",
        infoDepot: "Depot:",
        infoFilter: "Filter:",
        infoCount: "Record Count:",
        infoSearch: "Search:",
        infoGeneratedAt: "Date :",
        filterExpired: "Expired",
        filterSoon: "Expiring Soon (≤ 180 days)",
        noDepot: "-",
      },
      searchInfo: {
        prefix: "search returned",
        found: "results",
        clear: "Clear",
      },
      legend: {
        expired: "Expired items",
        soon: "Expiring within 180 days",
      },
      lockedOverlay: "Please select a depot first.",
      table: {
        depot: "Depot",
        code: "Code",
        name: "Item Name",
        remaining: "Remaining",
        expiryDate: "Expiry Date",
        remainingDays: "Remaining Days",
        loading: "Loading…",
        noRecords: "No records",
        noSearchRecords: "No records match your search.",
      },
      bottom: {
        totalPrefix: "Total:",
        filteredSuffix: "(filtered)",
      },
      editHint:
        "Edit mode is active. Change expiry dates, then click the blue disk icon above to save.",
      saveAllDone: "Expiry updates have been completed.",
    },
  },
  fr: {
    reports: {
      title: "Mes Rapports",
      tabs: {
        inventory: "Inventaire de Stock",
        expiry: "Péremption de Stock",
      },
      inventoryTitle: "Inventaire de Stock",
      expiryTitle: "Péremption de Stock",
    },
    miad: {
      filters: {
        depotLabel: "Dépôt",
        depotPlaceholder: "— Choisir un dépôt —",
        stockStatusLabel: "Statut du stock",
        stockAll: "Tous",
        stockHas: "En stock",
        stockNone: "Rupture",
        expiryStatusLabel: "Statut de péremption",
        expiryAll: "Tous",
        expiryExpired: "Périmés",
        expirySoon: "Bientôt périmés (≤ 180 jours)",
        searchLabel: "Recherche",
        searchPlaceholder: "Dépôt, code ou nom de l'article...",
        editTitle: "Modifier les dates de péremption",
        saveTitle: "Enregistrer",
        cancelTitle: "Annuler",
      },
      export: {
        excelButton: "EXCEL",
        pdfButton: "PDF",
        excelError: "Une erreur est survenue lors de la création du fichier Excel.",
        reportTitle: "Rapport de Péremption",
        sheetName: "Rapport de Péremption",
        fileNameBase: "rapport-peremption",
        infoDepot: "Dépôt :",
        infoFilter: "Filtre :",
        infoCount: "Nombre d'enregistrements :",
        infoSearch: "Recherche :",
        infoGeneratedAt: "Date :",
        filterExpired: "Périmés",
        filterSoon: "Bientôt périmés (≤ 180 jours)",
        noDepot: "-",
      },
      searchInfo: {
        prefix: "recherche",
        found: "résultats trouvés",
        clear: "Effacer",
      },
      legend: {
        expired: "Produits périmés",
        soon: "Périmés dans les 180 jours",
      },
      lockedOverlay: "Veuillez d'abord sélectionner un dépôt.",
      table: {
        depot: "Dépôt",
        code: "Code",
        name: "Désignation",
        remaining: "Restant",
        expiryDate: "Date de péremption",
        remainingDays: "Jours restants",
        loading: "Chargement…",
        noRecords: "Aucun enregistrement",
        noSearchRecords: "Aucun enregistrement ne correspond à votre recherche.",
      },
      bottom: {
        totalPrefix: "Total :",
        filteredSuffix: "(filtré)",
      },
      editHint:
        "Mode édition actif. Modifiez les dates de péremption, puis cliquez sur l'icône de disquette bleue pour enregistrer.",
      saveAllDone: "Les mises à jour de péremption sont terminées.",
    },
  },
  ar: {
    reports: {
      title: "تقاريري",
      tabs: {
        inventory: "جرد المخزون",
        expiry: "صلاحية المخزون",
      },
      inventoryTitle: "جرد المخزون",
      expiryTitle: "صلاحية المخزون",
    },
    miad: {
      filters: {
        depotLabel: "المخزن",
        depotPlaceholder: "— اختر مخزناً —",
        stockStatusLabel: "حالة المخزون",
        stockAll: "الكل",
        stockHas: "متوفر",
        stockNone: "غير متوفر",
        expiryStatusLabel: "حالة الصلاحية",
        expiryAll: "الكل",
        expiryExpired: "منتهية الصلاحية",
        expirySoon: "توشك على الانتهاء (≤ 180 يوماً)",
        searchLabel: "بحث",
        searchPlaceholder: "المخزن، الكود أو اسم المادة...",
        editTitle: "تعديل تواريخ الصلاحية",
        saveTitle: "حفظ",
        cancelTitle: "إلغاء",
      },
      export: {
        excelButton: "EXCEL",
        pdfButton: "PDF",
        excelError: "حدث خطأ أثناء إنشاء ملف Excel.",
        reportTitle: "تقرير الصلاحية",
        sheetName: "تقرير الصلاحية",
        fileNameBase: "expiry-report",
        infoDepot: "المخزن:",
        infoFilter: "المرشح:",
        infoCount: "عدد السجلات:",
        infoSearch: "بحث:",
        infoGeneratedAt: "تاريخ الإنشاء:",
        filterExpired: "منتهية الصلاحية",
        filterSoon: "تنتهي خلال 180 يوماً",
        noDepot: "-",
      },
      searchInfo: {
        prefix: "البحث عن",
        found: "نتيجة",
        clear: "مسح",
      },
      legend: {
        expired: "مواد منتهية الصلاحية",
        soon: "ستنتهي خلال 180 يوماً",
      },
      lockedOverlay: "يُرجى اختيار مخزن أولاً.",
      table: {
        depot: "المخزن",
        code: "الكود",
        name: "اسم المادة",
        remaining: "المتبقي",
        expiryDate: "تاريخ الانتهاء",
        remainingDays: "الأيام المتبقية",
        loading: "جارٍ التحميل…",
        noRecords: "لا توجد سجلات",
        noSearchRecords: "لا توجد سجلات مطابقة لبحثك.",
      },
      bottom: {
        totalPrefix: "الإجمالي:",
        filteredSuffix: "(مُرشَّح)",
      },
      editHint:
        "وضع التعديل مفعّل. غيّر تواريخ الانتهاء ثم اضغط على رمز القرص الأزرق في الأعلى للحفظ.",
      saveAllDone: "تم إكمال تحديثات الصلاحية.",
    },
  },
} as const;

/* Bugünü gün bazında normalize et - useMemo ile sabit tut */
const useTodayMidnight = () => {
  return useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []); // Boş dependency array ile sabit kalır
};

function diffDays(expiry: string | null, today: Date): number | null {
  if (!expiry) return null;
  const e = new Date(expiry);
  if (Number.isNaN(e.getTime())) return null;
  e.setHours(0, 0, 0, 0);
  const diffMs = e.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

/* ==========================================================
   ANA SAYFA: RAPORLARIM
   ========================================================== */
export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<"envanter" | "miad">("envanter");
  const [lang, setLang] = useState<Lang>("tr");

  useEffect(() => {
    setLang(getInitialLang());
  }, []);

  const t = tMap[lang];

  return (
    <div
      className="min-h-screen p-4"
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      {/* Başlık + Sekmeler */}
      <div className="mb-4 border-b border-slate-200 pb-3">
        <div className="text-xl font-semibold text-white mb-3">
          {t.reports.title}
        </div>

        <div className="inline-flex rounded-lg bg-slate-100 p-1">
          <button
            onClick={() => setActiveTab("envanter")}
            className={
              "px-4 py-2 text-sm font-medium rounded-md transition-colors " +
              (activeTab === "envanter"
                ? "bg-white shadow text-slate-900"
                : "text-slate-600 hover:text-slate-900")
            }
          >
            {t.reports.tabs.inventory}
          </button>
          <button
            onClick={() => setActiveTab("miad")}
            className={
              "px-4 py-2 text-sm font-medium rounded-md transition-colors " +
              (activeTab === "miad"
                ? "bg-white shadow text-slate-900"
                : "text-slate-600 hover:text-slate-900")
            }
          >
            {t.reports.tabs.expiry}
          </button>
        </div>
      </div>

      {/* TAB İÇERİKLERİ */}
      {activeTab === "envanter" && (
        <section className="rounded-xl bg-white shadow p-4">
          <h2 className="text-base font-semibold text-slate-800 mb-3">
            {t.reports.inventoryTitle}
          </h2>

          {/* Mevcut stok envanter sayfan */}
          <div className="mt-2">
            <StockInventoryPage />
          </div>
        </section>
      )}

      {activeTab === "miad" && (
        <section className="rounded-xl bg-white shadow p-4">
          <h2 className="text-base font-semibold text-slate-800 mb-4">
            {t.reports.expiryTitle}
          </h2>
          <StokMuadilTab lang={lang} />
        </section>
      )}
    </div>
  );
}

/* ==========================================================
   STOK MIAD TAB
   ========================================================== */
function StokMuadilTab({ lang }: { lang: Lang }) {
  const t = tMap[lang].miad;

  const [depots, setDepots] = useState<Depot[]>([]);
  const [depotId, setDepotId] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState(""); // Yeni arama state'i

  const [stockFilter, setStockFilter] = useState<StockFilter>("Hepsi");
  const [expiryFilter, setExpiryFilter] = useState<ExpiryFilter>("Hepsi");

  const [rows, setRows] = useState<ExpiryRow[]>([]);
  const [loading, setLoading] = useState(false);

  /* ===== Toplu düzenleme mod & değişiklikler ===== */
  const [editMode, setEditMode] = useState(false);
  // Miad değişiklikleri (id -> yeni tarih)
  const [editedExpiry, setEditedExpiry] = useState<Record<string, string>>({});

  // Sayfalama
  const pageSize = 20;
  const [page, setPage] = useState(1);

  // Hydration hatasını önlemek için bugünü sabit tut
  const today = useTodayMidnight();

  /* PDF Önizleme */
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  
  useEffect(() => {
    if (!showPdfPreview) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Esc") {
        if (pdfPreviewUrl) {
          URL.revokeObjectURL(pdfPreviewUrl);
        }
        setPdfPreviewUrl(null);
        setShowPdfPreview(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showPdfPreview, pdfPreviewUrl]);

  /* Depo listesi */
  useEffect(() => {
    (async () => {
      try {
        const d = await fetch("/api/depot?status=Aktif").then((r) => r.json());
        setDepots(d.map((x: any) => ({ id: x.id, name: x.name })));
      } catch {
        setDepots([]);
      }
    })();
  }, []);

  /* Sorgu parametreleri */
  const buildQS = () => {
    const p = new URLSearchParams();
    if (!depotId) return p;
    p.set("depotId", depotId);
    if (stockFilter !== "Hepsi") p.set("stock", stockFilter); // backend destekliyorsa
    return p;
  };

  /* Veri yükle */
  const load = async () => {
    if (!depotId) {
      setRows([]);
      return;
    }
    setLoading(true);
    try {
      const qs = buildQS().toString();
      const res = await fetch(`/api/stock-expiry?${qs}`, { cache: "no-store" });
      const data = res.ok ? await res.json() : [];
      const mapped: ExpiryRow[] = (Array.isArray(data) ? data : []).map(
        (r: any) => ({
          id: String(r.id),
          depotId: r.depotId,
          depotName: r.depotName ?? r.depot?.name ?? "",
          code: r.code ?? "",
          name: r.name ?? "",
          stockQty: Number(r.stockQty ?? 0),
          expiryDate: r.expiryDate ?? null,
        })
      );
      setRows(mapped);
      setPage(1);
      setEditedExpiry({});
      setEditMode(false);
      setSearchTerm(""); // Yeni veri yüklendiğinde aramayı temizle
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  // depo & stok durumu değişince yükle
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depotId, stockFilter]);

  /* Miad filtreli ve arama filtrelenmiş liste */
  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      // Miad filtresi
      const d = diffDays(row.expiryDate, today);
      if (expiryFilter === "Gecen") {
        if (d === null || d > 0) return false;
      } else if (expiryFilter === "YAKLASAN") {
        if (d === null || d <= 0 || d > 180) return false;
      }

      // Arama filtresi
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase().trim();
        return (
          row.depotName.toLowerCase().includes(term) ||
          row.code.toLowerCase().includes(term) ||
          row.name.toLowerCase().includes(term)
        );
      }

      return true;
    });
  }, [rows, expiryFilter, today, searchTerm]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(filteredRows.length / pageSize)),
    [filteredRows.length]
  );

  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, page, pageSize]);

  /* ======= Edit helpers ======= */
  const startEdit = () => {
    setEditedExpiry({});
    setEditMode(true);
  };

  const cancelEdit = () => {
    setEditedExpiry({});
    setEditMode(false);
  };

  const changeExpiry = (productId: string, value: string) => {
    setEditedExpiry((prev) => ({
      ...prev,
      [productId]: value,
    }));
  };

  /* ======= Rapor Fonksiyonları ======= */
  const exportToExcel = async () => {
    if (filteredRows.length === 0) return;

    try {
      // XLSX kütüphanesini dynamic import et
      const { utils, writeFile } = await import("xlsx");

      // Başlıklar ve verileri hazırla
      const headers = [
        t.table.depot,
        t.table.code,
        t.table.name,
        t.table.remaining,
        t.table.expiryDate,
        t.table.remainingDays,
      ];
      const data = filteredRows.map((row) => {
        const days = diffDays(row.expiryDate, today);
        const expiryDate = row.expiryDate
          ? new Date(row.expiryDate).toLocaleDateString(
              lang === "fr" ? "fr-FR" : lang === "en" ? "en-GB" : "tr-TR"
            )
          : "";

        return [
          row.depotName,
          row.code,
          row.name,
          row.stockQty,
          expiryDate,
          days !== null ? days : "",
        ];
      });

      // Workbook oluştur
      const wb = utils.book_new();
      const ws = utils.aoa_to_sheet([headers, ...data]);

      // Sütun genişliklerini ayarla
      const colWidths = [
        { wch: 20 }, // Depo
        { wch: 15 }, // Kodu
        { wch: 40 }, // Malzeme Adı
        { wch: 10 }, // Kalan
        { wch: 20 }, // Son Kullanma Tarihi
        { wch: 12 }, // Kalan Gün
      ];
      (ws as any)["!cols"] = colWidths;

      // Sayfayı workbook'a ekle
      utils.book_append_sheet(wb, ws, t.export.sheetName);

      // Dosyayı indir
      writeFile(
        wb,
        `${t.export.fileNameBase}-${new Date()
          .toISOString()
          .split("T")[0]}.xlsx`
      );
    } catch (error) {
      console.error("Excel export hatası:", error);
      alert(t.export.excelError);
    }
  };

   const exportToPDF = async () => {
    if (filteredRows.length === 0) return;

    try {
      const jsPDFMod = await import("jspdf");
      const autoTableMod = await import("jspdf-autotable");
      const jsPDF = jsPDFMod.default;
      const autoTable = (autoTableMod as any).default || (autoTableMod as any);

      // Türkçe karakter fix – İ vs 0/1 saçmalığını engelle
      const fixTurkishChars = (text: string) => {
        return (text || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/İ/g, "I")
          .replace(/ı/g, "i")
          .replace(/Ş/g, "S")
          .replace(/ş/g, "s")
          .replace(/Ğ/g, "G")
          .replace(/ğ/g, "g")
          .replace(/Ü/g, "U")
          .replace(/ü/g, "u")
          .replace(/Ö/g, "O")
          .replace(/ö/g, "o")
          .replace(/Ç/g, "C")
          .replace(/ç/g, "c");
      };

      // Dil / tarih formatı
      const locale =
        lang === "fr"
          ? "fr-FR"
          : lang === "en"
          ? "en-GB"
          : lang === "ar"
          ? "ar-EG"
          : "tr-TR";

      const now = new Date();
      const nowDate = now.toLocaleDateString(locale); // SADECE TARİH

      // Dikey A4
      const doc = new jsPDF({
        unit: "pt",
        format: "a4",
        orientation: "portrait",
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      const depotNameRaw =
        depots.find((d) => d.id === depotId)?.name || t.export.noDepot;
      const depotName = fixTurkishChars(depotNameRaw);

      // BAŞLIK
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(40, 40, 40);
      doc.text(
        fixTurkishChars(t.export.reportTitle),
        pageWidth / 2,
        40,
        { align: "center" }
      );

      // META BİLGİLER (Depo + (Varsa) Arama + Tarih)
      doc.setFontSize(10);
      const labelX = 40;
      const valueX = 140;
      let infoY = 65;

      const addInfoLine = (label: string, value: string) => {
        doc.setFont("helvetica", "bold");
        doc.text(fixTurkishChars(label), labelX, infoY);
        doc.setFont("helvetica", "normal");
        doc.text(fixTurkishChars(value || "-"), valueX, infoY);
        infoY += 14;
      };

      addInfoLine(t.export.infoDepot, depotName);
      if (searchTerm.trim()) {
        addInfoLine(
          t.export.infoSearch,
          `"${searchTerm.trim()}"`
        );
      }
      addInfoLine(t.export.infoGeneratedAt, nowDate);

      // TABLO BAŞLIKLARI
      const headers = [
        fixTurkishChars(t.table.depot),
        fixTurkishChars(t.table.code),
        fixTurkishChars(t.table.name),
        fixTurkishChars(t.table.remaining),
        fixTurkishChars(t.table.expiryDate),
        fixTurkishChars(t.table.remainingDays),
      ];

      // TABLO SATIRLARI
      const body = filteredRows.map((row) => {
        const days = diffDays(row.expiryDate, today);
        const expiryDate = row.expiryDate
          ? new Date(row.expiryDate).toLocaleDateString(locale)
          : "-";

        return [
          fixTurkishChars(row.depotName),
          fixTurkishChars(row.code),
          fixTurkishChars(row.name),
          row.stockQty ?? 0,
          fixTurkishChars(expiryDate),
          days !== null ? days : "",
        ];
      });

      autoTable(doc, {
        startY: infoY + 20,
        head: [headers],
        body,
        styles: {
          fontSize: 9,
          cellPadding: 4,
          lineColor: [200, 200, 200],
          lineWidth: 0.3,
          textColor: [40, 40, 40],
          font: "helvetica",
          halign: "center",          // ✅ TÜM HÜCRELER ORTA
          valign: "middle",
        },
        headStyles: {
          fillColor: [75, 85, 99],
          textColor: 255,
          halign: "center",          // ✅ BAŞLIKLAR ORTA
          fontStyle: "bold",
          fontSize: 9,
          font: "helvetica",
        },
        bodyStyles: {
          halign: "center",          // ✅ SATIRLAR ORTA
          font: "helvetica",
        },
        // Tüm kolonlar default center olacak, özel halign yok
        margin: { left: 40, right: 40 }, // SAĞ-SOL BOŞLUK
        tableWidth: "full",
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
      });

      // SAYFA NUMARALARI
      const pageCount = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFont("helvetica");
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(
          fixTurkishChars(` ${i} / ${pageCount}`),
          pageWidth / 2,
          pageHeight - 20,
          { align: "center" }
        );
      }

      // Blob + object URL => modalda iframe ile göster
      const blob = doc.output("blob");
      const url = URL.createObjectURL(blob);

      if (pdfPreviewUrl) {
        URL.revokeObjectURL(pdfPreviewUrl);
      }

      setPdfPreviewUrl(url);
      setShowPdfPreview(true);
    } catch (err) {
      console.error("PDF export hatası:", err);
    }
  };



  /* Toplu miad güncelleme */
  const saveAll = async () => {
    if (!depotId || !editMode) return;

    for (const row of rows) {
      const newDate = editedExpiry[row.id];
      // Eğer değişiklik yoksa veya boşsa atla
      if (
        !newDate ||
        newDate === (row.expiryDate ? row.expiryDate.slice(0, 10) : "")
      )
        continue;

      try {
        const res = await fetch(
          `/api/stock-expiry/${encodeURIComponent(row.id)}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ expiryDate: newDate }),
          }
        );

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          console.error(
            `Miad güncellenemedi (${row.id}):`,
            err?.error || res.status
          );
          // Hata olsa bile devam et, diğerlerini kaydetmeye çalış
        } else {
          // Başarılı ise local state'i güncelle
          setRows((prev) =>
            prev.map((r) =>
              r.id === row.id ? { ...r, expiryDate: newDate } : r
            )
          );
        }
      } catch (error) {
        console.error(`Miad güncelleme hatası (${row.id}):`, error);
      }
    }

    setEditedExpiry({});
    setEditMode(false);
    alert(t.saveAllDone);
  };

  const Locked = !depotId;

  return (
    <div className={`space-y-4 ${lang === "ar" ? "text-right" : "text-left"}`}>
      {/* Filtreler */}
      <div className="flex flex-wrap items-end gap-3">
        {/* Depo - Daha da daraltılmış */}
        <label className="text-sm text-slate-600">
          <div className="mb-1 font-medium">{t.filters.depotLabel}</div>
          <select
            className="rounded-lg border px-3 py-2.5 w-40 border-slate-300"
            value={depotId}
            onChange={(e) => {
              setDepotId(e.target.value);
              if (editMode) {
                setEditMode(false);
                setEditedExpiry({});
              }
            }}
          >
            <option value="">{t.filters.depotPlaceholder}</option>
            {depots.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>

        {/* Stok Durumu - Daha da daraltılmış */}
        <label className="text-sm text-slate-600">
          <div className="mb-1 font-medium">{t.filters.stockStatusLabel}</div>
          <select
            className="rounded-lg border px-3 py-2.5 w-36 border-slate-300"
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as StockFilter)}
          >
            <option value="Hepsi">{t.filters.stockAll}</option>
            <option value="Var">{t.filters.stockHas}</option>
            <option value="Yok">{t.filters.stockNone}</option>
          </select>
        </label>

        {/* Miad Durumu - Daraltılmış */}
        <label className="text-sm text-slate-600">
          <div className="mb-1 font-medium">{t.filters.expiryStatusLabel}</div>
          <select
            className="rounded-lg border px-3 py-2.5 w-44 border-slate-300"
            value={expiryFilter}
            onChange={(e) =>
              setExpiryFilter(e.target.value as ExpiryFilter)
            }
          >
            <option value="Hepsi">{t.filters.expiryAll}</option>
            <option value="Gecen">{t.filters.expiryExpired}</option>
            <option value="YAKLASAN">{t.filters.expirySoon}</option>
          </select>
        </label>

        {/* Arama Kutusu */}
        <label className="text-sm text-slate-600">
          <div className="mb-1 font-medium">{t.filters.searchLabel}</div>
          <div className="relative">
            <input
              type="text"
              placeholder={t.filters.searchPlaceholder}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2.5 w-52 text-sm placeholder-slate-400"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M18 6L6 18M6 6l12 12"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            )}
          </div>
        </label>

        {/* Düzenleme Butonları */}
        <div className="flex items-end gap-2">
          {!editMode ? (
            <button
              title={t.filters.editTitle}
              onClick={startEdit}
              className="h-[42px] w-10 grid place-items-center rounded-lg text-white"
              style={{ backgroundColor: "#F04A23" }}
              disabled={Locked}
            >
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
            // Kaydet ve İptal butonları
            <div className="flex items-center gap-1 flex-nowrap">
              <button
                title={t.filters.saveTitle}
                onClick={saveAll}
                className="h-10 w-10 grid place-items-center rounded-lg text-white bg-blue-600 hover:bg-blue-700"
              >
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
              <button
                title={t.filters.cancelTitle}
                onClick={cancelEdit}
                className="h-10 w-10 grid place-items-center rounded-lg text-slate-700 border hover:bg-slate-50"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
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
        </div>

        {/* Excel ve PDF Butonları - EN SAĞDA SABİT */}
        <div className="flex items-end gap-2 ml-auto">
          {/* Dikey çizgi */}
          <div className="h-10 w-px bg-slate-300 mr-2"></div>
          <button
            onClick={exportToExcel}
            disabled={filteredRows.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 text-xs bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed font-medium h-[42px]"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {t.export.excelButton}
          </button>

          <button
            onClick={exportToPDF}
            disabled={filteredRows.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 text-xs bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed font-medium h-[42px]"
          >
            <FileText className="w-4 h-4" />
            {t.export.pdfButton}
          </button>
        </div>
      </div>

      {/* Arama sonuç bilgisi */}
      {searchTerm && (
        <div className="text-sm text-slate-600 bg-blue-50 px-3 py-2 rounded-lg border border-blue-200">
          <span className="font-medium">"{searchTerm}"</span>{" "}
          {t.searchInfo.prefix}{" "}
          <span className="font-semibold mx-1">
            {filteredRows.length}
          </span>{" "}
          {t.searchInfo.found}
          <button
            onClick={() => setSearchTerm("")}
            className="ml-2 text-blue-600 hover:text-blue-800 text-xs underline"
          >
            {t.searchInfo.clear}
          </button>
        </div>
      )}

      {/* Legend */}
      <div className="text-xs text-slate-500">
        <span className="inline-flex items-center gap-1 mr-4">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500" />{" "}
          {t.legend.expired}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-purple-500" />{" "}
          {t.legend.soon}
        </span>
      </div>

      {/* Tablo */}
      <div className="relative rounded-xl border border-slate-200">
        {Locked && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/70 backdrop-blur-sm">
            <div className="rounded-lg border bg-white px-4 py-3 text-sm">
              {t.lockedOverlay}
            </div>
          </div>
        )}

        <div className="overflow-hidden">
          <table className="w-full text-sm table-fixed">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4 py-2 w-40">
                  {t.table.depot}
                </th>
                <th className="text-left px-4 py-2 w-28">
                  {t.table.code}
                </th>
                <th className="text-left px-4 py-2 w-[260px]">
                  {t.table.name}
                </th>
                <th className="text-right px-4 py-2 w-20">
                  {t.table.remaining}
                </th>
                <th className="text-left px-4 py-2 w-40">
                  {t.table.expiryDate}
                </th>
                <th className="text-right px-4 py-2 w-28">
                  {t.table.remainingDays}
                </th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-slate-400"
                  >
                    {t.table.loading}
                  </td>
                </tr>
              )}

              {!loading &&
                paged.map((row) => {
                  const d = diffDays(row.expiryDate, today);
                  const isExpired = d !== null && d <= 0;
                  const isSoon = d !== null && d > 0 && d <= 180;

                  const editedValue =
                    editedExpiry[row.id] ??
                    (row.expiryDate ? row.expiryDate.slice(0, 10) : "");

                  const colorClass = isExpired
                    ? "text-red-600"
                    : isSoon
                    ? "text-purple-600"
                    : "text-slate-700";

                  return (
                    <tr key={row.id} className="border-t hover:bg-slate-50">
                      <td className="px-4 py-2 truncate">
                        {row.depotName}
                      </td>
                      <td className="px-4 py-2 font-mono truncate">
                        {row.code}
                      </td>
                      <td
                        className="px-4 py-2 truncate"
                        title={row.name}
                      >
                        {row.name}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {row.stockQty}
                      </td>

                      {/* Son Kullanma Tarihi (edit) */}
                      <td className="px-4 py-2">
                        <input
                          type="date"
                          className={
                            "w-full rounded border px-2 py-1 text-xs " +
                            (isExpired
                              ? "border-red-400"
                              : isSoon
                              ? "border-purple-400"
                              : "border-slate-300")
                          }
                          value={editedValue}
                          onChange={(e) =>
                            changeExpiry(row.id, e.target.value)
                          }
                          disabled={!editMode}
                        />
                      </td>

                      {/* Kalan Gün */}
                      <td
                        className={
                          "px-4 py-2 text-right font-medium " + colorClass
                        }
                      >
                        {d === null ? "—" : d}
                      </td>
                    </tr>
                  );
                })}

              {!loading && paged.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-slate-400"
                  >
                    {searchTerm
                      ? t.table.noSearchRecords
                      : t.table.noRecords}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Alt Kısım: Sayfalama */}
        <div className="border-t px-4 py-3 bg-slate-50 flex items-center justify-between text-xs">
          <span className="text-slate-600">
            {t.bottom.totalPrefix}{" "}
            <span className="font-semibold">
              {filteredRows.length}
            </span>
            {searchTerm && (
              <span className="ml-2 text-blue-600">
                {t.bottom.filteredSuffix}
              </span>
            )}
          </span>

          {/* Sayfalama */}
          <div className="flex items-center gap-1">
            <button
              className="flex items-center justify-center rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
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

            <span className="px-3 font-medium text-slate-700">
              {page}
              <span className="text-slate-400"> / </span>
              {totalPages}
            </span>

            <button
              className="flex items-center justify-center rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
              onClick={() =>
                setPage((p) => Math.min(totalPages, p + 1))
              }
              disabled={page >= totalPages}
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

        {/* Edit mode ipucu */}
        {editMode && (
          <div className="px-4 py-3 text-xs text-slate-500 border-t bg-yellow-50">
            {t.editHint}
          </div>
        )}
      </div>

      {/* PDF Önizleme Modali */}
      {showPdfPreview && pdfPreviewUrl && (
        <div className="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-5xl h-[90vh] bg-white rounded-xl shadow flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <div className="font-semibold text-sm">
                {t.export.reportTitle}
              </div>
              <button
                onClick={() => {
                  if (pdfPreviewUrl) {
                    URL.revokeObjectURL(pdfPreviewUrl);
                  }
                  setPdfPreviewUrl(null);
                  setShowPdfPreview(false);
                }}
                className="text-slate-500 hover:text-slate-700 text-xl leading-none"
              >
                ×
              </button>
            </div>
            <div className="flex-1">
              <iframe
                src={pdfPreviewUrl}
                className="w-full h-full rounded-b-xl"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}