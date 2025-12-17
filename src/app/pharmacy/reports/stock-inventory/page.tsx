"use client";

import { useEffect, useMemo, useState } from "react";
import { FileSpreadsheet, FileText } from "lucide-react";

/* Types */
type Depot = { id: string; name: string };
type Row = {
  id: string;
  code: string;
  name: string;
  barcode: string;
  group: "ILAC" | "SARF";
  depotId: string;
  depotName: string;
  incoming: number; // Giren - from stock entries
  outgoing: number; // Çıkan - from sales/exits
  remaining: number; // Kalan
  active: boolean;
  ingredientName?: string | null;
};

/* === Dil tipi === */
type Lang = "tr" | "en" | "fr" | "ar";

const getInitialLang = (): Lang => {
  if (typeof window === "undefined") return "tr";
  const stored = window.localStorage.getItem("lang");
  if (stored === "tr" || stored === "en" || stored === "fr" || stored === "ar") {
    return stored;
  }
  return "tr";
};

/* === i18n === */
const tMap = {
  tr: {
    pageTitle: "Stok Envanteri",
    filters: {
      depotLabel: "Depo Adı",
      depotPlaceholder: "— Depo seçin —",
      groupLabel: "Stok Grubu",
      groupAll: "Hepsi",
      groupDrug: "İlaç",
      groupConsumable: "Sarf",
      statusLabel: "Stok Durumu",
      statusAll: "Hepsi",
      statusHas: "Var",
      statusNone: "Yok",
      searchLabel: "Arama",
      searchPlaceholder: "Depo, kod, malzeme adı...",
    },
    searchInfo: {
      text1: "araması için",
      text2: "sonuç bulundu",
      clear: "Temizle",
    },
    table: {
      statusDotActive: "Aktif",
      statusDotPassive: "Pasif",
      code: "Kodu",
      name: "Adı",
      type: "Türü",
      incoming: "Giren",
      outgoing: "Çıkan",
      remaining: "Kalan",
      groupDrug: "İlaç",
      groupConsumable: "Sarf",
      loading: "Yükleniyor…",
      noRecords: "Kayıt yok",
      noSearchRecords: "Arama kriterlerinize uygun kayıt bulunamadı.",
      status: "Durum",
      active: "Aktif",
      passive: "Pasif",
    },
    summary: {
      top: {
        recordLabel: "Kayıt",
        totalIncomingLabel: "Toplam Giren",
        totalOutgoingLabel: "Toplam Çıkan",
        totalRemainingLabel: "Toplam Kalan",
        filteredSuffix: "(filtrelenmiş)",
      },
      bottom: {
        recordLabel: "Kayıt",
        totalLabel: "Toplam",
      },
    },
    export: {
      excelButton: "EXCEL",
      pdfButton: "PDF",
      title: "STOK ENVANTER RAPORU",
      sheetName: "Stok Envanteri",
      fileName: "stok-envanteri",
      excelError: "Excel dosyası oluşturulurken hata oluştu.",
      dateTimeLabel: "Tarih/saat",
    },
    rebuild: {
      button: "Stokları Yeniden Hesapla",
      loading: "Hesaplanıyor…",
      confirm:
        "Tüm ürünlerin stoklarını giriş/çıkış hareketlerine göre yeniden hesaplamak istiyor musunuz? Bu işlem biraz sürebilir.",
      done: "Stok hesaplama tamamlandı.\nGüncellenen ürün sayısı: ",
      errorPrefix: "Stok hesaplama hatası: ",
    },
    lockedOverlay: "Lütfen önce Depo seçin.",
  },
  en: {
    pageTitle: "Stock Inventory",
    filters: {
      depotLabel: "Depot",
      depotPlaceholder: "— Select depot —",
      groupLabel: "Stock Group",
      groupAll: "All",
      groupDrug: "Medicine",
      groupConsumable: "Consumable",
      statusLabel: "Stock Status",
      statusAll: "All",
      statusHas: "In Stock",
      statusNone: "Out of Stock",
      searchLabel: "Search",
      searchPlaceholder: "Depot, code, item name...",
    },
    searchInfo: {
      text1: "search returned",
      text2: "results",
      clear: "Clear",
    },
    table: {
      statusDotActive: "Active",
      statusDotPassive: "Inactive",
      code: "Code",
      name: "Name",
      type: "Type",
      incoming: "Incoming",
      outgoing: "Outgoing",
      remaining: "Remaining",
      groupDrug: "Medicine",
      groupConsumable: "Consumable",
      loading: "Loading…",
      noRecords: "No records",
      noSearchRecords: "No records match your search.",
      status: "Status",
      active: "Active",
      passive: "Inactive",
    },
    summary: {
      top: {
        recordLabel: "Records",
        totalIncomingLabel: "Total Incoming",
        totalOutgoingLabel: "Total Outgoing",
        totalRemainingLabel: "Total Remaining",
        filteredSuffix: "(filtered)",
      },
      bottom: {
        recordLabel: "Records",
        totalLabel: "Total",
      },
    },
    export: {
      excelButton: "EXCEL",
      pdfButton: "PDF",
      title: "STOCK INVENTORY REPORT",
      sheetName: "Stock Inventory",
      fileName: "stock-inventory",
      excelError: "An error occurred while creating the Excel file.",
      dateTimeLabel: "Date/Time",
    },
    rebuild: {
      button: "Rebuild Stocks",
      loading: "Rebuilding…",
      confirm:
        "Do you want to recalculate all product stocks according to stock movements? This may take some time.",
      done: "Stock rebuilding completed.\nUpdated products count: ",
      errorPrefix: "Stock rebuild error: ",
    },
    lockedOverlay: "Please select a depot first.",
  },
  fr: {
    pageTitle: "Inventaire de Stock",
    filters: {
      depotLabel: "Dépôt",
      depotPlaceholder: "— Choisir un dépôt —",
      groupLabel: "Groupe de stock",
      groupAll: "Tous",
      groupDrug: "Médicament",
      groupConsumable: "Consommable",
      statusLabel: "Statut du stock",
      statusAll: "Tous",
      statusHas: "En stock",
      statusNone: "Rupture",
      searchLabel: "Recherche",
      searchPlaceholder: "Dépôt, code, nom de l'article...",
    },
    searchInfo: {
      text1: "a retourné",
      text2: "résultats",
      clear: "Effacer",
    },
    table: {
      statusDotActive: "Actif",
      statusDotPassive: "Inactif",
      code: "Code",
      name: "Nom",
      type: "Type",
      incoming: "Entrée",
      outgoing: "Sortie",
      remaining: "Restant",
      groupDrug: "Médicament",
      groupConsumable: "Consommable",
      loading: "Chargement…",
      noRecords: "Aucun enregistrement",
      noSearchRecords: "Aucun enregistrement ne correspond à votre recherche.",
      status: "Statut",
      active: "Actif",
      passive: "Inactif",
    },
    summary: {
      top: {
        recordLabel: "Enregistrements",
        totalIncomingLabel: "Quantité entrée",
        totalOutgoingLabel: "Quantité sortie",
        totalRemainingLabel: "Quantité restante",
        filteredSuffix: "(filtré)",
      },
      bottom: {
        recordLabel: "Enregistrements",
        totalLabel: "Total",
      },
    },
    export: {
      excelButton: "EXCEL",
      pdfButton: "PDF",
      title: "RAPPORT D’INVENTAIRE DE STOCK",
      sheetName: "Inventaire de Stock",
      fileName: "inventaire-stock",
      excelError:
        "Une erreur est survenue lors de la création du fichier Excel.",
      dateTimeLabel: "Date/heure",
    },
    rebuild: {
      button: "Recalculer les stocks",
      loading: "Recalcul…",
      confirm:
        "Voulez-vous recalculer les stocks de tous les produits à partir des mouvements d'entrée/sortie ? Cette opération peut prendre du temps.",
      done: "Recalcul des stocks terminé.\nNombre de produits mis à jour : ",
      errorPrefix: "Erreur de recalcul des stocks : ",
    },
    lockedOverlay: "Veuillez d'abord sélectionner un dépôt.",
  },
  ar: {
    pageTitle: "جرد المخزون",
    filters: {
      depotLabel: "المخزن",
      depotPlaceholder: "— اختر مخزناً —",
      groupLabel: "مجموعة المخزون",
      groupAll: "الكل",
      groupDrug: "دواء",
      groupConsumable: "مستهلكات",
      statusLabel: "حالة المخزون",
      statusAll: "الكل",
      statusHas: "متوفر",
      statusNone: "غير متوفر",
      searchLabel: "بحث",
      searchPlaceholder: "المخزن، الكود، اسم المادة...",
    },
    searchInfo: {
      text1: "نتج عنه",
      text2: "نتائج",
      clear: "مسح",
    },
    table: {
      statusDotActive: "فعّال",
      statusDotPassive: "غير فعّال",
      code: "الكود",
      name: "الاسم",
      type: "النوع",
      incoming: "الداخل",
      outgoing: "الخارج",
      remaining: "المتبقي",
      groupDrug: "دواء",
      groupConsumable: "مستهلكات",
      loading: "جارٍ التحميل…",
      noRecords: "لا توجد سجلات",
      noSearchRecords: "لا توجد سجلات مطابقة لبحثك.",
      status: "الحالة",
      active: "فعّال",
      passive: "غير فعّال",
    },
    summary: {
      top: {
        recordLabel: "السجلات",
        totalIncomingLabel: "إجمالي الداخل",
        totalOutgoingLabel: "إجمالي الخارج",
        totalRemainingLabel: "إجمالي المتبقي",
        filteredSuffix: "(مُرشَّح)",
      },
      bottom: {
        recordLabel: "السجلات",
        totalLabel: "الإجمالي",
      },
    },
    export: {
      excelButton: "EXCEL",
      pdfButton: "PDF",
      title: "تقرير جرد المخزون",
      sheetName: "جرد المخزون",
      fileName: "stock-inventory",
      excelError: "حدث خطأ أثناء إنشاء ملف Excel.",
      dateTimeLabel: "التاريخ/الوقت",
    },
    rebuild: {
      button: "إعادة احتساب المخزون",
      loading: "جارٍ الاحتساب…",
      confirm:
        "هل تريد إعادة احتساب مخزون جميع المنتجات بناءً على حركات الدخول/الخروج؟ قد تستغرق هذه العملية بعض الوقت.",
      done: "تم إكمال احتساب المخزون.\nعدد المنتجات المحدَّثة: ",
      errorPrefix: "خطأ في احتساب المخزون: ",
    },
    lockedOverlay: "يُرجى اختيار مخزن أولاً.",
  },
} as const;

const dot = (on: boolean, label: string) => (
  <span className={`inline-flex items-center gap-1`} title={label}>
    <span
      className={`inline-block h-2.5 w-2.5 rounded-full ${
        on ? "bg-emerald-500" : "bg-rose-500"
      }`}
    />
  </span>
);

export default function StockInventoryReportPage() {
  const [lang, setLang] = useState<Lang>("tr");

  useEffect(() => {
    setLang(getInitialLang());
  }, []);

  const t = tMap[lang];

  /* Depo ve filtreler */
  const [depots, setDepots] = useState<Depot[]>([]);
  const [depotId, setDepotId] = useState<string>("");
  const [q, setQ] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [group, setGroup] = useState<"" | "ILAC" | "SARF">("");
  const [status, setStatus] = useState<"" | "VAR" | "YOK">("");
  const [loading, setLoading] = useState(false);

  /* Veri */
  const [rows, setRows] = useState<Row[]>([]);

  /* Stok yeniden hesaplama */
  const [rebuildLoading, setRebuildLoading] = useState(false);

  /* Sayfalama */
  const pageSize = 20;
  const [page, setPage] = useState(1);
  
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
  

  const Locked = !depotId; // Depo seçilmediyse kilitli durumda

  /* İlk yükleme: depolar */
  useEffect(() => {
    (async () => {
      const d = await fetch("/api/depot?status=Aktif").then((r) => r.json());
      setDepots(d.map((x: any) => ({ id: x.id, name: x.name })));
    })();
  }, []);

  /* Listeyi getir */
  const loadData = async () => {
    if (!depotId) {
      setRows([]);
      return;
    }

    setLoading(true);
    const p = new URLSearchParams();
    if (depotId) p.set("depotId", depotId);
    if (q.trim().length >= 2) p.set("q", q.trim());
    if (group) p.set("group", group);
    if (status) p.set("status", status);

    const res = await fetch(`/api/report/stock-inventory?${p.toString()}`, {
      cache: "no-store",
    });
    const data = res.ok ? await res.json() : [];

    // API'den gelen veriyi yeni yapıya uygun hale getir
    const formattedData = Array.isArray(data)
      ? data.map((item: any) => ({
          ...item,
          incoming: item.incoming || 0,
          outgoing: item.outgoing || 0,
          remaining: item.remaining || item.stockQty || 0,
        }))
      : [];

    setRows(formattedData);
    setPage(1);
    setSearchTerm("");
    setLoading(false);
  };

  /* Filtreler değiştiğinde anında getir */
  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depotId, group, status]);

  /* Arama kutusu: yazdıkça 300ms debounce ile getir */
  useEffect(() => {
    const tmr = setTimeout(() => {
      if (q.trim().length >= 2 || q.trim().length === 0) {
        loadData();
      }
    }, 300);
    return () => clearTimeout(tmr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  /* Arama filtrelenmiş liste (searchTerm client-side filtre) */
  const filteredRows = useMemo(() => {
    if (!searchTerm.trim()) return rows;

    const term = searchTerm.toLowerCase().trim();
    return rows.filter(
      (row) =>
        row.depotName.toLowerCase().includes(term) ||
        row.code.toLowerCase().includes(term) ||
        row.name.toLowerCase().includes(term) ||
        row.barcode.toLowerCase().includes(term)
    );
  }, [rows, searchTerm]);

  /* Sayfalı veri */
  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(filteredRows.length / pageSize)),
    [filteredRows.length]
  );

  const pagedRows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, page, pageSize]);

  /* Stokları yeniden hesapla */
  const handleRebuildStocks = async () => {
    if (!depotId) {
      alert(t.lockedOverlay);
      return;
    }

    const ok = confirm(t.rebuild.confirm);
    if (!ok) return;

    setRebuildLoading(true);
    try {
      const res = await fetch("/api/inventory/rebuild", {
        method: "POST",
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(json?.error || `HTTP ${res.status}`);
      }

      alert(t.rebuild.done + (json.updated ?? "?"));

      // 🟢 Envanter listesini yeniden yükle:
      await loadData();
    } catch (e: any) {
      alert(t.rebuild.errorPrefix + (e?.message || e));
    } finally {
      setRebuildLoading(false);
    }
  };

  /* Excel dışa aktar - Şablon tasarımına uygun */
  const exportExcel = async () => {
    if (filteredRows.length === 0) return;

    try {
      const { utils, writeFile } = await import("xlsx");

      // Depo adı ve tarih/saat
      const depotName =
        depots.find((d) => d.id === depotId)?.name ||
        filteredRows[0]?.depotName ||
        "";
      let locale = "tr-TR";
      if (lang === "en") locale = "en-GB";
      else if (lang === "fr") locale = "fr-FR";
      else if (lang === "ar") locale = "ar-EG";

      const now = new Date();
      const dateTimeStr = now.toLocaleString(locale);

      const sheetData: any[] = [];

      // 1. satır: büyük başlık
      sheetData.push([t.export.title]);
      // 2. satır: depo adı
      sheetData.push([`${t.filters.depotLabel}: ${depotName || ""}`]);
      // 3. satır: tarih/saat
      sheetData.push([`${t.export.dateTimeLabel}: ${dateTimeStr}`]);
      // 4. satır: boş
      sheetData.push([]);

      // 5. satır: tablo başlığı
      const header = [
        t.table.code,
        t.table.name,
        t.table.incoming,
        t.table.outgoing,
        t.table.remaining,
      ];
      sheetData.push(header);

      filteredRows.forEach((r) => {
        sheetData.push([
          r.code,
          r.name,
          r.incoming ?? 0,
          r.outgoing ?? 0,
          r.remaining ?? 0,
        ]);
      });

      const wb = utils.book_new();
      const ws = utils.aoa_to_sheet(sheetData);

      // Sütun genişlikleri
      (ws as any)["!cols"] = [
        { wch: 15 }, // Kodu
        { wch: 40 }, // Adı
        { wch: 12 }, // Giren
        { wch: 12 }, // Çıkan
        { wch: 12 }, // Kalan
      ];

      utils.book_append_sheet(wb, ws, t.export.sheetName);
      writeFile(wb, `${t.export.fileName}.xlsx`);
    } catch (error) {
      console.error("Excel export hatası:", error);
      alert(t.export.excelError);
    }
  };

  
    /* PDF dışa aktar - jsPDF + modal önizleme (dikey A4, sadece tarih, TR fix, tablo ortalı) */
    const exportPDF = async () => {
    if (filteredRows.length === 0 || Locked) return;

    try {
      const jsPDFMod = await import("jspdf");
      const autoTableMod = await import("jspdf-autotable");
      const jsPDF = jsPDFMod.default;
      const autoTable = (autoTableMod as any).default || (autoTableMod as any);

      // Türkçe karakter fix – İ -> I vs 0/1 saçmalığını engelle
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

      // Dil bazlı tarih ve "Tarih" label'ı
      let locale = "tr-TR";
      if (lang === "en") locale = "en-GB";
      else if (lang === "fr") locale = "fr-FR";
      else if (lang === "ar") locale = "ar-EG";

      const now = new Date();
      const nowDate = now.toLocaleDateString(locale); // SADECE TARİH

      const dateLabel =
        lang === "tr"
          ? "Tarih"
          : lang === "en"
          ? "Date"
          : lang === "fr"
          ? "Date"
          : "التاريخ";

      const rawDepotName =
        depots.find((d) => d.id === depotId)?.name ||
        filteredRows[0]?.depotName ||
        "";
      const depotName = fixTurkishChars(rawDepotName);

      // 📄 Dikey A4
      const doc = new jsPDF({
        unit: "pt",
        format: "a4",
        orientation: "portrait",
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      doc.setFont("helvetica");

      // Başlık
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(40, 40, 40);
      doc.text(
        fixTurkishChars(t.export.title),
        pageWidth / 2,
        40,
        { align: "center" }
      );

      // Meta bilgiler – label bold, değer normal ve hizalı
      doc.setFontSize(10);
      const labelX = 40;
      const valueX = 120;
      let infoY = 65;

      // Depo Adı
      doc.setFont("helvetica", "bold");
      doc.text(
        fixTurkishChars(`${t.filters.depotLabel}:`),
        labelX,
        infoY
      );
      doc.setFont("helvetica", "normal");
      doc.text(depotName || "-", valueX, infoY);

      infoY += 15;

      // Tarih
      doc.setFont("helvetica", "bold");
      doc.text(
        fixTurkishChars(`${dateLabel}:`),
        labelX,
        infoY
      );
      doc.setFont("helvetica", "normal");
      doc.text(
        fixTurkishChars(nowDate),
        valueX,
        infoY
      );

      // Tablo gövdesi
      const body = filteredRows.map((r) => [
        fixTurkishChars(r.code),
        fixTurkishChars(r.name),
        r.incoming ?? 0,
        r.outgoing ?? 0,
        r.remaining ?? 0,
      ]);

      autoTable(doc, {
        startY: infoY + 20,
        head: [
          [
            fixTurkishChars(t.table.code),
            fixTurkishChars(t.table.name),
            fixTurkishChars(t.table.incoming),
            fixTurkishChars(t.table.outgoing),
            fixTurkishChars(t.table.remaining),
          ],
        ],
        body,
        styles: {
          fontSize: 9,
          cellPadding: 4,
          lineColor: [200, 200, 200],
          lineWidth: 0.3,
          textColor: [40, 40, 40],
          font: "helvetica",
          halign: "center",     // ✅ TÜM HÜCRELER ORTALI
          valign: "middle",
        },
        headStyles: {
          fillColor: [75, 85, 99],
          textColor: 255,
          halign: "center",     // ✅ BAŞLIKLAR ORTALI
          fontStyle: "bold",
          fontSize: 9,
          font: "helvetica",
        },
        bodyStyles: {
          halign: "center",     // ✅ SATIRLAR ORTALI
          font: "helvetica",
        },
        // Kolonları ayrıca sağa sola yaslamıyoruz, hepsi center
        margin: { left: 40, right: 40 }, // SAĞ-SOL BOŞLUK
        tableWidth: "full",
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
      });

      // Sayfa numarası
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

      // Modal için URL üret
      const url = doc.output("bloburl");

      if (pdfPreviewUrl) {
        try {
          URL.revokeObjectURL(pdfPreviewUrl);
        } catch {
          // bloburl değilse önemli değil
        }
      }

      setPdfPreviewUrl(url);
      setShowPdfPreview(true);
    } catch (err) {
      console.error("PDF export error:", err);
    }
  };







  const totalCount = filteredRows.length;
  const totalIncoming = useMemo(
    () => filteredRows.reduce((a, b) => a + (b.incoming || 0), 0),
    [filteredRows]
  );
  const totalOutgoing = useMemo(
    () => filteredRows.reduce((a, b) => a + (b.outgoing || 0), 0),
    [filteredRows]
  );
  const totalRemaining = useMemo(
    () => filteredRows.reduce((a, b) => a + (b.remaining || 0), 0),
    [filteredRows]
  );

  return (
    <div className="space-y-4" dir={lang === "ar" ? "rtl" : "ltr"}>
      {/* Filtreler */}
      <div className="rounded-xl bg-white shadow p-4">
        <div className="font-semibold mb-3">{t.pageTitle}</div>

        <div className="flex flex-wrap items-end gap-3">
          {/* Depo - ZORUNLU */}
          <label className="text-sm text-slate-600">
            <div className="mb-1 font-medium">{t.filters.depotLabel}</div>
            <select
              className="rounded-lg border px-3 py-2.5 w-45 border-slate-300"
              value={depotId}
              onChange={(e) => setDepotId(e.target.value)}
            >
              <option value="">{t.filters.depotPlaceholder}</option>
              {depots.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>

          {/* Stok Grubu */}
          <label className="text-sm text-slate-600">
            <div className="mb-1 font-medium">{t.filters.groupLabel}</div>
            <select
              className="rounded-lg border px-3 py-2.5 w-45 border-slate-300"
              value={group}
              onChange={(e) => setGroup(e.target.value as any)}
            >
              <option value="">{t.filters.groupAll}</option>
              <option value="ILAC">{t.filters.groupDrug}</option>
              <option value="SARF">{t.filters.groupConsumable}</option>
            </select>
          </label>

          {/* Stok Durumu */}
          <label className="text-sm text-slate-600">
            <div className="mb-1 font-medium">{t.filters.statusLabel}</div>
            <select
              className="rounded-lg border px-3 py-2.5 w-45 border-slate-300"
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
            >
              <option value="">{t.filters.statusAll}</option>
              <option value="VAR">{t.filters.statusHas}</option>
              <option value="YOK">{t.filters.statusNone}</option>
            </select>
          </label>

          {/* Arama Kutusu (client-side filtre) */}
          <label className="text-sm text-slate-700">
            <div className="mb-1 font-medium">{t.filters.searchLabel}</div>
            <div className="relative">
              <input
                type="text"
                placeholder={t.filters.searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2.5 w-65 text-sm placeholder-slate-400"
                disabled={Locked}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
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

          {/* Excel ve PDF Butonları */}
          <div className="flex items-end gap-2 ml-auto">
            <div className="h-10 w-px bg-slate-300 mr-2"></div>
            <button
              onClick={exportExcel}
              disabled={filteredRows.length === 0 || Locked}
              className="flex items-center gap-2 px-4 py-2.5 text-xs bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed font-medium h-[42px]"
            >
              <FileSpreadsheet className="w-4 h-4" />
              {t.export.excelButton}
            </button>

            <button
              onClick={exportPDF}
              disabled={filteredRows.length === 0 || Locked}
              className="flex items-center gap-2 px-4 py-2.5 text-xs bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed font-medium h-[42px]"
            >
              <FileText className="w-4 h-4" />
              {t.export.pdfButton}
            </button>
          </div>
        </div>

        {/* Arama sonuç bilgisi */}
        {searchTerm && (
          <div className="text-sm text-slate-600 bg-blue-50 px-3 py-2 rounded-lg border border-blue-200 mt-3">
            <span className="font-medium">"{searchTerm}"</span>{" "}
            {t.searchInfo.text1}{" "}
            <span className="font-semibold mx-1">
              {filteredRows.length}
            </span>{" "}
            {t.searchInfo.text2}
            <button
              onClick={() => setSearchTerm("")}
              className="ml-2 text-blue-600 hover:text-blue-800 text-xs underline"
            >
              {t.searchInfo.clear}
            </button>
          </div>
        )}

        {/* Özet Bilgiler */}
        <div className="mt-3 text-xs text-slate-500">
          {t.summary.top.recordLabel}: <b>{totalCount}</b> •{" "}
          {t.summary.top.totalIncomingLabel}: <b>{totalIncoming}</b> •{" "}
          {t.summary.top.totalOutgoingLabel}: <b>{totalOutgoing}</b> •{" "}
          {t.summary.top.totalRemainingLabel}: <b>{totalRemaining}</b>
          {searchTerm && (
            <span className="ml-2 text-blue-600">
              {t.summary.top.filteredSuffix}
            </span>
          )}
        </div>
      </div>

      {/* Liste */}
      <div className="rounded-xl bg-white shadow overflow-auto relative">
        {Locked && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/70 backdrop-blur-sm">
            <div className="rounded-lg border bg-white px-4 py-3 text-sm">
              {t.lockedOverlay}
            </div>
          </div>
        )}

        <table className="w-full text-sm table-fixed">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left px-4 py-2 w-10"> </th>
              <th className="text-left px-4 py-2 w-28">
                {t.table.code}
              </th>
              <th className="text-left px-4 py-2 w-[280px]">
                {t.table.name}
              </th>
              <th className="text-left px-4 py-2 w-24">
                {t.table.type}
              </th>
              <th className="text-right px-4 py-2 w-24">
                {t.table.incoming}
              </th>
              <th className="text-right px-4 py-2 w-24">
                {t.table.outgoing}
              </th>
              <th className="text-right px-4 py-2 w-24">
                {t.table.remaining}
              </th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-slate-400"
                >
                  {t.table.loading}
                </td>
              </tr>
            )}
            {!loading && filteredRows.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-slate-400"
                >
                  {searchTerm
                    ? t.table.noSearchRecords
                    : Locked
                    ? t.lockedOverlay
                    : t.table.noRecords}
                </td>
              </tr>
            )}
            {!loading &&
              pagedRows.map((r) => (
                <tr
                  key={r.id}
                  className="border-t hover:bg-slate-50"
                >
                  <td className="px-4 py-2">
                    {dot(
                      r.active,
                      r.active
                        ? t.table.statusDotActive
                        : t.table.statusDotPassive
                    )}
                  </td>
                  <td className="px-4 py-2 font-mono truncate">{r.code}</td>
                  <td className="px-4 py-2 truncate" title={r.name}>
                    {r.name}
                  </td>
                  <td className="px-4 py-2">
                    {r.group === "ILAC"
                      ? t.table.groupDrug
                      : t.table.groupConsumable}
                  </td>
                  <td className="px-4 py-2 text-right">{r.incoming}</td>
                  <td className="px-4 py-2 text-right">{r.outgoing}</td>
                  <td className="px-4 py-2 text-right">{r.remaining}</td>
                </tr>
              ))}
          </tbody>
        </table>

        {/* Footer - Stokları Yeniden Hesapla Butonu ve Sayfalama */}
        <div className="px-4 py-3 border-t bg-slate-50 flex items-center justify-between">
          {/* SOL: Stokları Hesapla butonu */}
          <button
            onClick={handleRebuildStocks}
            disabled={rebuildLoading || Locked}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 text-white px-4 py-2.5 text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 shadow-sm"
          >
            {rebuildLoading ? (
              <>
                <svg
                  className="w-4 h-4 animate-spin"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                <span>{t.rebuild.loading}</span>
              </>
            ) : (
              <>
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
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                <span>{t.rebuild.button}</span>
              </>
            )}
          </button>

          {/* ORTA: Sayfalama */}
          <div className="flex items-center gap-1">
            <button
              className="flex items-center justify-center rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || Locked}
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
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || Locked}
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
		        {/* Modal: PDF Önizleme */}
      {showPdfPreview && pdfPreviewUrl && (
        <div className="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-5xl h-[90vh] bg-white rounded-xl shadow flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <div className="font-semibold text-sm">
                {t.export.title}
              </div>
              <button
                onClick={() => {
                  if (pdfPreviewUrl) {
                    try {
                      URL.revokeObjectURL(pdfPreviewUrl);
                    } catch {
                      // bloburl değilse sorun etme
                    }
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


          {/* SAĞ: Özet bilgiler */}
          <div className="flex items-center gap-3 text-sm text-slate-600">
            <span className="font-semibold">
              {t.summary.bottom.recordLabel}: {totalCount}
            </span>
            <span className="text-slate-300">•</span>
            <span className="font-semibold">
              {t.summary.bottom.totalLabel}: {totalRemaining}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
