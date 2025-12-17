"use client";

import { useEffect, useMemo, useState } from "react";
import { FileSpreadsheet, FileText, Search } from "lucide-react";

/* ================= TYPES ================= */
type ExitRowStatus = "active" | "passive" | "all";

type StockExitRow = {
  id: string;
  code: string;
  name: string;
  depotId: string;
  depotName: string;
  type: string;
  remaining: number;
  totalExit: number;
  status: "active" | "passive";
  lastExitDate?: string;
};

type DepotOption = {
  id: string;
  name: string;
};

/* ================= i18n ================= */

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
    title: "Stok Çıkış Raporu",
    export: {
      excelBtn: "Excel",
      pdfBtn: "PDF",
      reportTitle: "Stok Çıkış Raporu",
      filenameBase: "Stok_Cikis_Raporu",
    },
    filters: {
      depotLabel: "Depo",
      depotAll: "Tümü",
      statusLabel: "Durum",
      statusAll: "Tümü",
      statusActive: "Aktif",
      statusPassive: "Pasif",
      dateFrom: "Başlangıç",
      dateTo: "Bitiş",
      searchLabel: "Arama",
      searchPlaceholder: "Kod / Ad / Depo / Çıkış",
      searchButtonTitle: "Tarihe göre sorgula",
    },
    table: {
      code: "Kodu",
      name: "Malzeme Adı",
      depot: "Depo",
      remaining: "Kalan",
      totalExit: "Çıkış",
      noRecords: "Kayıt bulunamadı",
      recordsLabel: "kayıt",
      rangeLabel: (from: number, to: number, total: number) =>
        `${from}–${to} / ${total} kayıt`,
    },
    error: {
      fetchError: "Veri alınırken hata oluştu.",
    },
  },
  en: {
    title: "Stock Exit Report",
    export: {
      excelBtn: "Excel",
      pdfBtn: "PDF",
      reportTitle: "Stock Exit Report",
      filenameBase: "Stock_Exit_Report",
    },
    filters: {
      depotLabel: "Depot",
      depotAll: "All",
      statusLabel: "Status",
      statusAll: "All",
      statusActive: "Active",
      statusPassive: "Inactive",
      dateFrom: "Start",
      dateTo: "End",
      searchLabel: "Search",
      searchPlaceholder: "Code / Name / Depot / Exit",
      searchButtonTitle: "Query by date",
    },
    table: {
      code: "Code",
      name: "Item Name",
      depot: "Depot",
      remaining: "Remaining",
      totalExit: "Total Exit",
      noRecords: "No records found",
      recordsLabel: "records",
      rangeLabel: (from: number, to: number, total: number) =>
        `${from}–${to} / ${total} records`,
    },
    error: {
      fetchError: "An error occurred while fetching data.",
    },
  },
  fr: {
    title: "Rapport de Sortie de Stock",
    export: {
      excelBtn: "Excel",
      pdfBtn: "PDF",
      reportTitle: "Rapport de Sortie de Stock",
      filenameBase: "Rapport_Sortie_Stock",
    },
    filters: {
      depotLabel: "Dépôt",
      depotAll: "Tous",
      statusLabel: "Statut",
      statusAll: "Tous",
      statusActive: "Actif",
      statusPassive: "Inactif",
      dateFrom: "Début",
      dateTo: "Fin",
      searchLabel: "Recherche",
      searchPlaceholder: "Code / Nom / Dépôt / Sortie",
      searchButtonTitle: "Rechercher par date",
    },
    table: {
      code: "Code",
      name: "Libellé",
      depot: "Dépôt",
      remaining: "Restant",
      totalExit: "Sorties",
      noRecords: "Aucun enregistrement trouvé",
      recordsLabel: "enregistrements",
      rangeLabel: (from: number, to: number, total: number) =>
        `${from}–${to} / ${total} enregistrements`,
    },
    error: {
      fetchError: "Une erreur s'est produite lors du chargement des données.",
    },
  },
  ar: {
    title: "تقرير خروج المخزون",
    export: {
      excelBtn: "Excel",
      pdfBtn: "PDF",
      reportTitle: "تقرير خروج المخزون",
      filenameBase: "Stock_Exit_Report",
    },
    filters: {
      depotLabel: "المخزن",
      depotAll: "الكل",
      statusLabel: "الحالة",
      statusAll: "الكل",
      statusActive: "نشط",
      statusPassive: "غير نشط",
      dateFrom: "البداية",
      dateTo: "النهاية",
      searchLabel: "بحث",
      searchPlaceholder: "الكود / الاسم / المخزن / الخروج",
      searchButtonTitle: "استعلام بالتاريخ",
    },
    table: {
      code: "الكود",
      name: "اسم المادة",
      depot: "المخزن",
      remaining: "المتبقي",
      totalExit: "الخروج",
      noRecords: "لا توجد سجلات",
      recordsLabel: "سجل",
      rangeLabel: (from: number, to: number, total: number) =>
        `${from}–${to} / ${total} سجل`,
    },
    error: {
      fetchError: "حدث خطأ أثناء جلب البيانات.",
    },
  },
} as const;

/* ================= PAGE ================= */
export default function PharmacyExitPage() {
  const [lang, setLang] = useState<Lang>("tr");

  useEffect(() => {
    setLang(getInitialLang());
  }, []);

  const t = tMap[lang];

  const [rows, setRows] = useState<StockExitRow[]>([]);
  const [depots, setDepots] = useState<DepotOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedDepot, setSelectedDepot] = useState("all");
  const [status, setStatus] = useState<ExitRowStatus>("all");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const pageSize = 20;
  const [currentPage, setCurrentPage] = useState(1);

  /* ================= API - SADECE SORGULA BUTONU ================= */
  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);

      const qs = params.toString();
      const res = await fetch(`/api/pharmacy/exit${qs ? `?${qs}` : ""}`);

      if (!res.ok) throw new Error("API Error");

      const data = await res.json();
      setDepots(data.depots || []);
      setRows(data.rows || []);
      setCurrentPage(1);
    } catch (e) {
      setError(t.error.fetchError);
    } finally {
      setLoading(false);
    }
  };
  
  /* ============== PDF ÖNİZLEME STATE ============== */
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

  /* ================= EXPORT KONTROLÜ ================= */
  const isExportDisabled = !dateFrom || !dateTo;

  /* ================= FİLTRELEME ================= */
  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();

    return rows.filter((row) => {
      if (selectedDepot !== "all" && row.depotId !== selectedDepot) return false;
      if (status !== "all" && row.status !== status) return false;

      if (q) {
        const text = `${row.code} ${row.name} ${row.depotName} ${row.remaining} ${row.totalExit}`.toLowerCase();
        if (!text.includes(q)) return false;
      }

      return true;
    });
  }, [rows, selectedDepot, status, search]);

  /* ================= SAYFALAMA ================= */
  const totalCount = filteredRows.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedDepot, status]);

  const goToPage = (p: number) => {
    if (p >= 1 && p <= totalPages) setCurrentPage(p);
  };

  /* ================= EXCEL EXPORT ================= */
  const handleExportExcel = () => {
    if (isExportDisabled) return;
    
    const header = [
      t.table.code,
      t.table.name,
      t.table.depot,
      t.table.remaining,
      t.table.totalExit,
    ];

    let csv = "\uFEFF"; // UTF-8 BOM
    csv += `${t.export.reportTitle}\n\n`;

    csv += header.map((h) => `"${h}"`).join(";") + "\n";

    filteredRows.forEach((r) => {
      csv += [
        `"${r.code}"`,
        `"${r.name}"`,
        `"${r.depotName}"`,
        `"${r.remaining}"`,
        `"${r.totalExit}"`,
      ].join(";") + "\n";
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `${t.export.filenameBase}.csv`;
    a.click();
  };

  /* ================= PDF EXPORT (MODAL ÖNİZLEME) ================= */
  /* ================= PDF EXPORT (MODAL ÖNİZLEME) ================= */
  /* ================= PDF EXPORT (MODAL ÖNİZLEME) ================= */
  const handleExportPDF = async () => {
    if (isExportDisabled || filteredRows.length === 0) return;

    try {
      const jsPDFMod = await import("jspdf");
      const autoTableMod = await import("jspdf-autotable");
      const jsPDF = (jsPDFMod as any).jsPDF || jsPDFMod.default;
      const autoTable = (autoTableMod as any).default || (autoTableMod as any);

      // Türkçe karakterleri sadeleştir, 0/1 saçmalığını engelle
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
      let locale = "tr-TR";
      if (lang === "en") locale = "en-GB";
      else if (lang === "fr") locale = "fr-FR";
      else if (lang === "ar") locale = "ar-EG";

      const fromDateStr = dateFrom
        ? new Date(dateFrom).toLocaleDateString(locale)
        : "-";
      const toDateStr = dateTo
        ? new Date(dateTo).toLocaleDateString(locale)
        : "-";

      const dateRangeLabel =
        lang === "tr"
          ? "Tarih Aralığı"
          : lang === "en"
          ? "Date Range"
          : lang === "fr"
          ? "Période"
          : "النطاق الزمني";

      const depotLabel = t.filters.depotLabel;
      const dateLabel = dateRangeLabel;

      const depotName =
        selectedDepot === "all"
          ? t.filters.depotAll
          : depots.find((d) => d.id === selectedDepot)?.name || t.filters.depotAll;

      // 📄 Dikey A4, pt birim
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
        fixTurkishChars(t.export.reportTitle),
        pageWidth / 2,
        40,
        { align: "center" }
      );

      // Üst bilgi: Depo + Tarih Aralığı (label bold, değer normal)
      doc.setFontSize(10);
      const labelX = 40;
      const valueX = 130;
      let infoY = 65;

      // Depo
      doc.setFont("helvetica", "bold");
      doc.text(
        fixTurkishChars(`${depotLabel}:`),
        labelX,
        infoY
      );
      doc.setFont("helvetica", "normal");
      doc.text(
        fixTurkishChars(depotName),
        valueX,
        infoY
      );
      infoY += 15;

      // Tarih Aralığı
      doc.setFont("helvetica", "bold");
      doc.text(
        fixTurkishChars(`${dateLabel}:`),
        labelX,
        infoY
      );
      doc.setFont("helvetica", "normal");
      doc.text(
        fixTurkishChars(`${fromDateStr} - ${toDateStr}`),
        valueX,
        infoY
      );

      // Tablo gövdesi
      const body = filteredRows.map((r) => [
        fixTurkishChars(r.code || ""),
        fixTurkishChars(r.name || ""),
        fixTurkishChars(r.depotName || ""),
        r.remaining ?? 0,
        r.totalExit ?? 0,
      ]);

      autoTable(doc, {
        startY: infoY + 20,
        head: [
          [
            fixTurkishChars(t.table.code),
            fixTurkishChars(t.table.name),
            fixTurkishChars(t.table.depot),
            fixTurkishChars(t.table.remaining),
            fixTurkishChars(t.table.totalExit),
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
          halign: "center",   // ✅ TÜM HÜCRELER ORTALI
          valign: "middle",
        },
        headStyles: {
          fillColor: [75, 85, 99],
          textColor: 255,
          halign: "center",   // ✅ BAŞLIKLAR ORTALI
          fontStyle: "bold",
          fontSize: 9,
          font: "helvetica",
        },
        bodyStyles: {
          halign: "center",   // ✅ SATIRLAR ORTALI
          font: "helvetica",
        },
        margin: { left: 40, right: 40 }, // sağ–sol boşluk, sayfaya güzel otursun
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

      // Modal için URL
      const url = doc.output("bloburl");

      if (pdfPreviewUrl) {
        try {
          URL.revokeObjectURL(pdfPreviewUrl);
        } catch {
          // eski url data-uri ise önemli değil
        }
      }

      setPdfPreviewUrl(url);
      setShowPdfPreview(true);
    } catch (err) {
      console.error("PDF export error:", err);
      alert("PDF oluşturulurken hata oluştu.");
    }
  };


  /* ================= UI ================= */
  const startIndex = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIndex = totalCount === 0 ? 0 : Math.min(currentPage * pageSize, totalCount);

  return (
    <div
      className={`flex flex-col gap-4 p-6 ${
        lang === "ar" ? "text-right" : "text-left"
      }`}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      {/* Başlık + Export */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-white">
          {t.title}
        </h1>

        <div className="flex gap-2">
          <button
            onClick={handleExportExcel}
            disabled={isExportDisabled}
            className={`flex items-center gap-2 px-3 py-1.5 rounded ${
              isExportDisabled
                ? "bg-gray-400 cursor-not-allowed text-gray-200"
                : "bg-emerald-600 hover:bg-emerald-700 text-white"
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" />
            {t.export.excelBtn}
          </button>

          <button
            onClick={handleExportPDF}
            disabled={isExportDisabled}
            className={`flex items-center gap-2 px-3 py-1.5 rounded ${
              isExportDisabled
                ? "bg-gray-400 cursor-not-allowed text-gray-200"
                : "bg-red-600 hover:bg-red-700 text-white"
            }`}
          >
            <FileText className="h-4 w-4" />
            {t.export.pdfBtn}
          </button>
        </div>
      </div>

      {/* Filtreler */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 bg-slate-50 rounded p-4">
        {/* Depo */}
        <div>
          <label className="text-xs font-medium text-slate-600">
            {t.filters.depotLabel}
          </label>
          <select
            value={selectedDepot}
            onChange={(e) => setSelectedDepot(e.target.value)}
            className="border rounded px-2 py-1 text-sm w-full"
          >
            <option value="all">{t.filters.depotAll}</option>
            {depots.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Durum */}
        <div>
          <label className="text-xs font-medium text-slate-600">
            {t.filters.statusLabel}
          </label>
          <select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as ExitRowStatus)
            }
            className="border rounded px-2 py-1 text-sm w-full"
          >
            <option value="all">{t.filters.statusAll}</option>
            <option value="active">{t.filters.statusActive}</option>
            <option value="passive">{t.filters.statusPassive}</option>
          </select>
        </div>

        {/* Başlangıç Tarihi */}
        <div>
          <label className="text-xs font-medium text-slate-600">
            {t.filters.dateFrom}
          </label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="border rounded px-2 py-1 text-sm w-full"
          />
        </div>

        {/* Bitiş Tarihi */}
        <div>
          <label className="text-xs font-medium text-slate-600">
            {t.filters.dateTo}
          </label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="border rounded px-2 py-1 text-sm w-full"
          />
        </div>

        {/* Arama + Sorgula Butonu */}
        <div>
          <label className="text-xs font-medium text-slate-600">
            {t.filters.searchLabel}
          </label>

          <div className="flex items-center gap-2">
            {/* Arama Kutusu */}
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.filters.searchPlaceholder}
              className="border rounded px-2 py-1 text-sm w-full"
            />

            {/* Dikey çizgi */}
            <div className="w-px h-6 bg-slate-300" />

            {/* SADECE İKON SORGULA BUTONU */}
            <button
              onClick={fetchData}
              disabled={loading || (!dateFrom && !dateTo)}
              className="bg-green-600 hover:bg-green-700 text-white p-2 rounded-full shadow-sm disabled:opacity-40 transition-all"
              title={t.filters.searchButtonTitle}
            >
              <Search className="h-4 w-4 text-white" />
            </button>
          </div>
        </div>
      </div>

      {/* Hata mesajı */}
      {error && (
        <div className="text-sm text-red-500">
          {error}
        </div>
      )}

      {/* Tablo */}
      <div className="overflow-auto border rounded bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-100 text-xs uppercase font-semibold">
            <tr>
              <th className="px-3 py-2">{t.table.code}</th>
              <th className="px-3 py-2">{t.table.name}</th>
              <th className="px-3 py-2">{t.table.depot}</th>
              <th className="px-3 py-2 text-right">
                {t.table.remaining}
              </th>
              <th className="px-3 py-2 text-right">
                {t.table.totalExit}
              </th>
            </tr>
          </thead>

          <tbody>
            {paginated.map((r) => (
              <tr key={r.id} className="border-t hover:bg-slate-50">
                <td className="px-3 py-2">{r.code}</td>
                <td className="px-3 py-2">{r.name}</td>
                <td className="px-3 py-2">{r.depotName}</td>
                <td className="px-3 py-2 text-right">
                  {r.remaining}
                </td>
                <td className="px-3 py-2 text-right">
                  {r.totalExit}
                </td>
              </tr>
            ))}

            {!loading && paginated.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="py-6 text-center text-slate-500"
                >
                  {t.table.noRecords}
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Sayfalama */}
        {totalPages > 1 && (
          <div className="flex justify-between items-center bg-slate-50 border-t px-4 py-2 text-sm">
            <span>
              {t.table.rangeLabel(startIndex, endIndex, totalCount)}
            </span>

            <div className="flex items-center gap-1">
              <button
                disabled={currentPage <= 1}
                onClick={() => goToPage(currentPage - 1)}
                className="px-2 py-1 border rounded disabled:opacity-40"
              >
                ‹
              </button>
              <span>
                {currentPage}/{totalPages}
              </span>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => goToPage(currentPage + 1)}
                className="px-2 py-1 border rounded disabled:opacity-40"
              >
                ›
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal: PDF Önizleme */}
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