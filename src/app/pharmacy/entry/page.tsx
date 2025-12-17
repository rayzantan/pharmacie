"use client";
import { useEffect, useMemo, useRef, useState } from "react";

/* ===== Types ===== */
type Depot = { id: string; name: string };
type Entry = {
  id: string;
  code: string;
  year: number;
  date: string;
  docNo?: string | null;
  note?: string | null;
  depotId: string;
};
type EntryFull = Entry & {
  depot: Depot;
  items: EntryItemFull[];
};
type EntryItemFull = {
  id: string;
  productId: string;
  barcode: string;
  qty: number;
  price: number;
  expiryDate?: string | null;
  product: {
    id: string;
    code: string;
    name: string;
    barcode: string;
  };
};
type ProductRow = {
  id: string;
  code: string;
  name: string;
  barcode: string;
  stockQty: number;
  active: boolean;
};

/* ===== Helpers ===== */
const fmtDateInput = (d: Date) => d.toISOString().slice(0, 10);
const money = (n: number) =>
  new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);



/* ===== i18n ===== */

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
    depot: {
      selectLabel: "Depo Seç",
      selectPlaceholder: "— Depo seçin —",
      listOverlay: "Lütfen önce depo seçin.",
      formOverlay: "Formu kullanmak için önce depo seçin.",
    },
    list: {
      title: "Stok Giriş Fişleri",
      totalPrefix: "Toplam:",
      totalSuffix: "fiş",
      pdfButton: "PDF",
      excelButton: "Excel",
      pdfTitle: "PDF İndir",
      excelTitle: "Excel İndir",
      dateStartLabel: "İlk Tarih",
      dateEndLabel: "Son Tarih",
      searchLabel: "Ara (Kod/Belge No)",
      searchPlaceholder: "Fiş kodu veya belge no...",
      cols: {
        code: "Kodu",
        date: "Fiş Tarihi",
        docNo: "Belge No",
        note: "Açıklama",
      },
      loading: "Yükleniyor…",
      noRecords: "Kayıt yok",
      noSearchResults: "Arama sonucu bulunamadı",
      pageInfo: (from: number, to: number, total: number) =>
        `${from}-${to} / ${total} kayıt`,
      prevTitle: "Önceki",
      nextTitle: "Sonraki",
    },
    detail: {
      newTitle: "Yeni Stok Giriş Fişi",
      editTitle: "Stok Giriş Fişi Düzenle",
      viewTitle: "Stok Giriş Fişi",
      year: "Yıl",
      code: "Kodu",
      date: "Belge Tarihi",
      docNo: "Belge No",
      note: "Açıklama",
    },
    buttons: {
      newEntry: "Yeni Fiş",
      save: "Kaydet",
      cancel: "Vazgeç",
      edit: "Düzenle",
      delete: "Sil",
      deleteTitle: "Fişi sil",
      deleteDisabledHasItems:
        "Bu fişin içinde ürün var. Önce satırları silin.",
      deleteDisabledHasOutbound:
        "İlgili çıkış hareketleri var. Bu fişi silemezsiniz.",
      startEditTitle: "Düzenlemeyi başlat",
      newEntryTitle: "Yeni kayıt ekle",
      saveTitle: "Kaydet",
      cancelTitle: "Vazgeç",
    },
    alerts: {
      needDepot: "Lütfen önce depo seçin.",
      depotRequired: "Depo zorunlu.",
      dateRequired: "Belge tarihi zorunlu.",
      saveErrorPrefix: "Kaydetme hatası: ",
      deleteConfirm: "Bu fişi silmek istediğinize emin misiniz?",
      cannotDeleteDefault:
        "Bu fiş silinemez. İçinde satır var veya ilgili çıkışlar mevcut.",
      deleteErrorPrefix: "Silme hatası: ",
      entryDetailLoadError: "Fiş detay yüklenemedi.",
      pdfNeedEntry: "PDF oluşturmak için önce bir fiş seçin.",
      pdfNotReady: "PDF export özelliği henüz mevcut değil",
      pdfFailed: "PDF oluşturulamadı",
      pdfErrorDefault: "PDF oluşturulurken hata oluştu",
      excelNeedEntry: "Excel oluşturmak için önce bir fiş seçin.",
      excelNotReady: "Excel export özelliği henüz mevcut değil",
      excelFailed: "Excel oluşturulamadı",
      excelErrorDefault: "Excel oluşturulurken hata oluştu",
      qtyZero: "Miktar sıfır olamaz.",
      addItemErrorPrefix: "Hata:",
      addItemErrorSuffix: "eklenemedi -",
      expiryUpdateFailed: "Miad güncellenemedi.",
      itemUpdateFailed: "Ürün güncellenemedi.",
    },
    items: {
      title: "Satırlar",
      headers: {
        date: "Tarih",
        stockCode: "Stok Kodu",
        stockName: "Stok Adı",
        barcode: "Barkod",
        qty: "Miktar",
        price: "Fiyat",
        amount: "Tutar",
        expiry: "SKT",
      },
      noRows: "Satır yok",
      totalLabel: "Toplam",
      addItemTitle: "Yeni ürün ekle",
      deleteItemTitle:
        "Seçili ürünü sil (kaydet butonuna basılana kadar bekler)",
      editItemTitle: "Seçili ürünü düzenle",
    },
    editModal: {
      title: "Ürün Düzenle",
      codeLabel: "Kodu:",
      nameLabel: "Adı:",
      barcodeLabel: "Barkod:",
      qty: "Adet",
      price: "Fiyat",
      expiry: "Son Kullanma Tarihi",
      cancel: "Vazgeç",
      save: "Kaydet",
    },
    picker: {
      mainTitle: "Malzeme Seçimi ve Eklenen Ürünler",
      materialsTitle: "Malzeme Listesi (İlaç / Sarf)",
      searchPlaceholder: "Arama (en az 3 harf)…",
      productsNoRecords: "Kayıt yok",
      loading: "Yükleniyor…",
      cols: {
        code: "Kodu",
        name: "Adı",
        barcode: "Barkod",
        remaining: "Kalan",
        select: "Seç",
      },
      addedTitle: "Eklenen Ürünler",
      addedEmpty: "Henüz ürün eklenmedi",
      addedCols: {
        code: "Kodu",
        name: "Adı",
        qty: "Miktar",
        price: "Fiyat",
        amount: "Tutar",
        expiry: "SKT",
        delete: "Sil",
      },
      totalLabel: "Toplam",
      cancel: "Vazgeç",
      completePrefix: "Tamamla (",
      completeSuffix: " ürün)",
    },
    itemModal: {
      title: "Satır Bilgileri",
      codeLabel: "Kodu:",
      nameLabel: "Adı:",
      barcodeLabel: "Barkod:",
      qty: "Adet",
      price: "Fiyat",
      expiry: "Son Kullanma Tarihi",
      cancel: "Vazgeç",
      add: "Ekle",
    },
    export: {
      title: "STOK GİRİŞ RAPORU",
      sheetName: "Stok Giriş Raporu",
      fileName: "stok-giris-raporu",
      depotLabel: "Depo Adı",
      dateLabel: "Fatura Tarihi",
      docNoLabel: "Belge No",
      totalLabel: "Toplam",
    },
  },
  en: {
    depot: {
      selectLabel: "Select Depot",
      selectPlaceholder: "— Select a depot —",
      listOverlay: "Please select a depot first.",
      formOverlay: "Select a depot first to use the form.",
    },
    list: {
      title: "Stock Entry Vouchers",
      totalPrefix: "Total:",
      totalSuffix: "entries",
      pdfButton: "PDF",
      excelButton: "Excel",
      pdfTitle: "Download PDF",
      excelTitle: "Download Excel",
      dateStartLabel: "Start Date",
      dateEndLabel: "End Date",
      searchLabel: "Search (Code/Doc No)",
      searchPlaceholder: "Voucher code or document no...",
      cols: {
        code: "Code",
        date: "Date",
        docNo: "Doc No",
        note: "Note",
      },
      loading: "Loading…",
      noRecords: "No records",
      noSearchResults: "No results found",
      pageInfo: (from: number, to: number, total: number) =>
        `${from}-${to} / ${total} records`,
      prevTitle: "Previous",
      nextTitle: "Next",
    },
    detail: {
      newTitle: "New Stock Entry Voucher",
      editTitle: "Edit Stock Entry Voucher",
      viewTitle: "Stock Entry Voucher",
      year: "Year",
      code: "Code",
      date: "Document Date",
      docNo: "Document No",
      note: "Description",
    },
    buttons: {
      newEntry: "New Voucher",
      save: "Save",
      cancel: "Cancel",
      edit: "Edit",
      delete: "Delete",
      deleteTitle: "Delete voucher",
      deleteDisabledHasItems:
        "This voucher has items. Delete the rows first.",
      deleteDisabledHasOutbound:
        "There are related outbound movements. You cannot delete this voucher.",
      startEditTitle: "Start editing",
      newEntryTitle: "Add new record",
      saveTitle: "Save",
      cancelTitle: "Cancel",
    },
    alerts: {
      needDepot: "Please select a depot first.",
      depotRequired: "Depot is required.",
      dateRequired: "Document date is required.",
      saveErrorPrefix: "Save error: ",
      deleteConfirm: "Are you sure you want to delete this voucher?",
      cannotDeleteDefault:
        "This voucher cannot be deleted. It has rows or related outbound movements.",
      deleteErrorPrefix: "Delete error: ",
      entryDetailLoadError: "Could not load voucher details.",
      pdfNeedEntry: "Select a voucher first to create a PDF.",
      pdfNotReady: "PDF export is not available yet",
      pdfFailed: "PDF could not be created",
      pdfErrorDefault: "An error occurred while creating the PDF",
      excelNeedEntry: "Select a voucher first to create an Excel file.",
      excelNotReady: "Excel export is not available yet",
      excelFailed: "Excel could not be created",
      excelErrorDefault: "An error occurred while creating the Excel file",
      qtyZero: "Quantity cannot be zero.",
      addItemErrorPrefix: "Error:",
      addItemErrorSuffix: "could not be added -",
      expiryUpdateFailed: "Expiry date could not be updated.",
      itemUpdateFailed: "Item could not be updated.",
    },
    items: {
      title: "Lines",
      headers: {
        date: "Date",
        stockCode: "Stock Code",
        stockName: "Stock Name",
        barcode: "Barcode",
        qty: "Qty",
        price: "Price",
        amount: "Amount",
        expiry: "Expiry",
      },
      noRows: "No lines",
      totalLabel: "Total",
      addItemTitle: "Add new item",
      deleteItemTitle:
        "Delete selected item (waits until you click save)",
      editItemTitle: "Edit selected item",
    },
    editModal: {
      title: "Edit Item",
      codeLabel: "Code:",
      nameLabel: "Name:",
      barcodeLabel: "Barcode:",
      qty: "Quantity",
      price: "Price",
      expiry: "Expiry Date",
      cancel: "Cancel",
      save: "Save",
    },
    picker: {
      mainTitle: "Material Selection and Added Items",
      materialsTitle: "Material List (Medicine / Consumable)",
      searchPlaceholder: "Search (min. 3 characters)…",
      productsNoRecords: "No records",
      loading: "Loading…",
      cols: {
        code: "Code",
        name: "Name",
        barcode: "Barcode",
        remaining: "Remaining",
        select: "Select",
      },
      addedTitle: "Added Items",
      addedEmpty: "No items added yet",
      addedCols: {
        code: "Code",
        name: "Name",
        qty: "Qty",
        price: "Price",
        amount: "Amount",
        expiry: "Expiry",
        delete: "Delete",
      },
      totalLabel: "Total",
      cancel: "Cancel",
      completePrefix: "Complete (",
      completeSuffix: " items)",
    },
    itemModal: {
      title: "Line Details",
      codeLabel: "Code:",
      nameLabel: "Name:",
      barcodeLabel: "Barcode:",
      qty: "Quantity",
      price: "Price",
      expiry: "Expiry Date",
      cancel: "Cancel",
      add: "Add",
    },
    export: {
      title: "STOCK ENTRY REPORT",
      sheetName: "Stock Entry Report",
      fileName: "stock-entry-report",
      depotLabel: "Depot",
      dateLabel: "Invoice Date",
      docNoLabel: "Document No",
      totalLabel: "Total",
    },
  },
  fr: {
    depot: {
      selectLabel: "Sélectionner un dépôt",
      selectPlaceholder: "— Choisissez un dépôt —",
      listOverlay: "Veuillez d'abord sélectionner un dépôt.",
      formOverlay: "Sélectionnez un dépôt pour utiliser le formulaire.",
    },
    list: {
      title: "Bons d'entrée en stock",
      totalPrefix: "Total :",
      totalSuffix: "bons",
      pdfButton: "PDF",
      excelButton: "Excel",
      pdfTitle: "Télécharger le PDF",
      excelTitle: "Télécharger l'Excel",
      dateStartLabel: "Date de début",
      dateEndLabel: "Date de fin",
      searchLabel: "Rechercher (Code/N° Doc)",
      searchPlaceholder: "Code du bon ou n° de document...",
      cols: {
        code: "Code",
        date: "Date",
        docNo: "N° Doc",
        note: "Remarque",
      },
      loading: "Chargement…",
      noRecords: "Aucun enregistrement",
      noSearchResults: "Aucun résultat trouvé",
      pageInfo: (from: number, to: number, total: number) =>
        `${from}-${to} / ${total} enregistrements`,
      prevTitle: "Précédent",
      nextTitle: "Suivant",
    },
    detail: {
      newTitle: "Nouveau bon d'entrée en stock",
      editTitle: "Modifier le bon d'entrée",
      viewTitle: "Bon d'entrée en stock",
      year: "Année",
      code: "Code",
      date: "Date du document",
      docNo: "N° du document",
      note: "Description",
    },
    buttons: {
      newEntry: "Nouveau bon",
      save: "Enregistrer",
      cancel: "Annuler",
      edit: "Modifier",
      delete: "Supprimer",
      deleteTitle: "Supprimer le bon",
      deleteDisabledHasItems:
        "Ce bon contient des lignes. Supprimez-les d'abord.",
      deleteDisabledHasOutbound:
        "Des mouvements de sortie y sont liés. Vous ne pouvez pas supprimer ce bon.",
      startEditTitle: "Commencer la modification",
      newEntryTitle: "Ajouter un nouvel enregistrement",
      saveTitle: "Enregistrer",
      cancelTitle: "Annuler",
    },
    alerts: {
      needDepot: "Veuillez d'abord sélectionner un dépôt.",
      depotRequired: "Le dépôt est obligatoire.",
      dateRequired: "La date du document est obligatoire.",
      saveErrorPrefix: "Erreur d'enregistrement : ",
      deleteConfirm: "Voulez-vous vraiment supprimer ce bon ?",
      cannotDeleteDefault:
        "Ce bon ne peut pas être supprimé. Il contient des lignes ou des sorties associées.",
      deleteErrorPrefix: "Erreur de suppression : ",
      entryDetailLoadError:
        "Impossible de charger les détails du bon.",
      pdfNeedEntry:
        "Sélectionnez un bon pour générer un PDF.",
      pdfNotReady: "L'export PDF n'est pas encore disponible",
      pdfFailed: "Le PDF n'a pas pu être créé",
      pdfErrorDefault:
        "Une erreur s'est produite lors de la création du PDF",
      excelNeedEntry:
        "Sélectionnez un bon pour générer un fichier Excel.",
      excelNotReady: "L'export Excel n'est pas encore disponible",
      excelFailed: "L'Excel n'a pas pu être créé",
      excelErrorDefault:
        "Une erreur s'est produite lors de la création de l'Excel",
      qtyZero: "La quantité ne peut pas être zéro.",
      addItemErrorPrefix: "Erreur :",
      addItemErrorSuffix: "n'a pas pu être ajouté -",
      expiryUpdateFailed:
        "La date d'expiration n'a pas pu être mise à jour.",
      itemUpdateFailed:
        "L'article n'a pas pu être mis à jour.",
    },
    items: {
      title: "Lignes",
      headers: {
        date: "Date",
        stockCode: "Code stock",
        stockName: "Nom stock",
        barcode: "Code-barres",
        qty: "Qté",
        price: "Prix",
        amount: "Montant",
        expiry: "DLU",
      },
      noRows: "Aucune ligne",
      totalLabel: "Total",
      addItemTitle: "Ajouter un nouvel article",
      deleteItemTitle:
        "Supprimer l'article sélectionné (en attente jusqu'à l'enregistrement)",
      editItemTitle: "Modifier l'article sélectionné",
    },
    editModal: {
      title: "Modifier l'article",
      codeLabel: "Code :",
      nameLabel: "Nom :",
      barcodeLabel: "Code-barres :",
      qty: "Quantité",
      price: "Prix",
      expiry: "Date d'expiration",
      cancel: "Annuler",
      save: "Enregistrer",
    },
    picker: {
      mainTitle: "Sélection de matériaux et articles ajoutés",
      materialsTitle:
        "Liste des matériaux (Médicament / Consommable)",
      searchPlaceholder: "Recherche (min. 3 caractères)…",
      productsNoRecords: "Aucun enregistrement",
      loading: "Chargement…",
      cols: {
        code: "Code",
        name: "Nom",
        barcode: "Code-barres",
        remaining: "Restant",
        select: "Choisir",
      },
      addedTitle: "Articles ajoutés",
      addedEmpty: "Aucun article ajouté pour l'instant",
      addedCols: {
        code: "Code",
        name: "Nom",
        qty: "Qté",
        price: "Prix",
        amount: "Montant",
        expiry: "DLU",
        delete: "Suppr.",
      },
      totalLabel: "Total",
      cancel: "Annuler",
      completePrefix: "Valider (",
      completeSuffix: " articles)",
    },
    itemModal: {
      title: "Détails de la ligne",
      codeLabel: "Code :",
      nameLabel: "Nom :",
      barcodeLabel: "Code-barres :",
      qty: "Quantité",
      price: "Prix",
      expiry: "Date d'expiration",
      cancel: "Annuler",
      add: "Ajouter",
    },
    export: {
      title: "RAPPORT D'ENTRÉE DE STOCK",
      sheetName: "Rapport d'entrée de stock",
      fileName: "rapport-entree-stock",
      depotLabel: "Dépôt",
      dateLabel: "Date de facture",
      docNoLabel: "N° de document",
      totalLabel: "Total",
    },
  },
  ar: {
    depot: {
      selectLabel: "اختر المخزن",
      selectPlaceholder: "— اختر مخزناً —",
      listOverlay: "يُرجى اختيار مخزن أولاً.",
      formOverlay: "اختر مخزناً أولاً لاستخدام النموذج.",
    },
    list: {
      title: "سندات إدخال المخزون",
      totalPrefix: "الإجمالي:",
      totalSuffix: "سند",
      pdfButton: "PDF",
      excelButton: "Excel",
      pdfTitle: "تنزيل PDF",
      excelTitle: "تنزيل Excel",
      dateStartLabel: "تاريخ البدء",
      dateEndLabel: "تاريخ الانتهاء",
      searchLabel: "بحث (الكود/رقم المستند)",
      searchPlaceholder: "كود السند أو رقم المستند...",
      cols: {
        code: "الكود",
        date: "التاريخ",
        docNo: "رقم المستند",
        note: "الوصف",
      },
      loading: "جارٍ التحميل…",
      noRecords: "لا توجد سجلات",
      noSearchResults: "لا توجد نتائج",
      pageInfo: (from: number, to: number, total: number) =>
        `${from}-${to} / ${total} سجل`,
      prevTitle: "السابق",
      nextTitle: "التالي",
    },
    detail: {
      newTitle: "سند إدخال مخزون جديد",
      editTitle: "تعديل سند إدخال المخزون",
      viewTitle: "سند إدخال المخزون",
      year: "السنة",
      code: "الكود",
      date: "تاريخ المستند",
      docNo: "رقم المستند",
      note: "الوصف",
    },
    buttons: {
      newEntry: "سند جديد",
      save: "حفظ",
      cancel: "إلغاء",
      edit: "تعديل",
      delete: "حذف",
      deleteTitle: "حذف السند",
      deleteDisabledHasItems:
        "هذا السند يحتوي على بنود. احذف البنود أولاً.",
      deleteDisabledHasOutbound:
        "هناك حركات خروج مرتبطة. لا يمكنك حذف هذا السند.",
      startEditTitle: "بدء التعديل",
      newEntryTitle: "إضافة سجل جديد",
      saveTitle: "حفظ",
      cancelTitle: "إلغاء",
    },
    alerts: {
      needDepot: "يُرجى اختيار مخزن أولاً.",
      depotRequired: "المخزن مطلوب.",
      dateRequired: "تاريخ المستند مطلوب.",
      saveErrorPrefix: "خطأ في الحفظ: ",
      deleteConfirm: "هل أنت متأكد أنك تريد حذف هذا السند؟",
      cannotDeleteDefault:
        "لا يمكن حذف هذا السند. يحتوي على بنود أو حركات خروج مرتبطة.",
      deleteErrorPrefix: "خطأ في الحذف: ",
      entryDetailLoadError: "تعذر تحميل تفاصيل السند.",
      pdfNeedEntry: "اختر سنداً أولاً لإنشاء ملف PDF.",
      pdfNotReady: "ميزة تصدير PDF غير متاحة بعد",
      pdfFailed: "تعذر إنشاء ملف PDF",
      pdfErrorDefault: "حدث خطأ أثناء إنشاء ملف PDF",
      excelNeedEntry: "اختر سنداً أولاً لإنشاء ملف Excel.",
      excelNotReady: "ميزة تصدير Excel غير متاحة بعد",
      excelFailed: "تعذر إنشاء ملف Excel",
      excelErrorDefault: "حدث خطأ أثناء إنشاء ملف Excel",
      qtyZero: "لا يمكن أن تكون الكمية صفر.",
      addItemErrorPrefix: "خطأ:",
      addItemErrorSuffix: "تعذر إضافته -",
      expiryUpdateFailed: "تعذر تحديث تاريخ الانتهاء.",
      itemUpdateFailed: "تعذر تحديث البند.",
    },
    items: {
      title: "البنود",
      headers: {
        date: "التاريخ",
        stockCode: "كود المخزون",
        stockName: "اسم المخزون",
        barcode: "الباركود",
        qty: "الكمية",
        price: "السعر",
        amount: "القيمة",
        expiry: "الصلاحية",
      },
      noRows: "لا توجد بنود",
      totalLabel: "الإجمالي",
      addItemTitle: "إضافة بند جديد",
      deleteItemTitle:
        "حذف البند المحدد (يتم التنفيذ عند الضغط على حفظ)",
      editItemTitle: "تعديل البند المحدد",
    },
    editModal: {
      title: "تعديل البند",
      codeLabel: "الكود:",
      nameLabel: "الاسم:",
      barcodeLabel: "الباركود:",
      qty: "الكمية",
      price: "السعر",
      expiry: "تاريخ الانتهاء",
      cancel: "إلغاء",
      save: "حفظ",
    },
    picker: {
      mainTitle: "اختيار المواد والبنود المضافة",
      materialsTitle: "قائمة المواد (دواء / مستهلكات)",
      searchPlaceholder: "بحث (3 أحرف على الأقل)…",
      productsNoRecords: "لا توجد سجلات",
      loading: "جارٍ التحميل…",
      cols: {
        code: "الكود",
        name: "الاسم",
        barcode: "الباركود",
        remaining: "المتبقي",
        select: "اختر",
      },
      addedTitle: "البنود المضافة",
      addedEmpty: "لم تتم إضافة أي بنود بعد",
      addedCols: {
        code: "الكود",
        name: "الاسم",
        qty: "الكمية",
        price: "السعر",
        amount: "القيمة",
        expiry: "الصلاحية",
        delete: "حذف",
      },
      totalLabel: "الإجمالي",
      cancel: "إلغاء",
      completePrefix: "إتمام (",
      completeSuffix: " بند)",
    },
    itemModal: {
      title: "بيانات البند",
      codeLabel: "الكود:",
      nameLabel: "الاسم:",
      barcodeLabel: "الباركود:",
      qty: "الكمية",
      price: "السعر",
      expiry: "تاريخ الانتهاء",
      cancel: "إلغاء",
      add: "إضافة",
    },
    export: {
      title: "تقرير إدخال المخزون",
      sheetName: "تقرير إدخال المخزون",
      fileName: "stock-entry-report",
      depotLabel: "المخزن",
      dateLabel: "تاريخ الفاتورة",
      docNoLabel: "رقم المستند",
      totalLabel: "الإجمالي",
    },
  },
} as const;

/* ===== Page ===== */
export default function StockEntriesPage() {
  const [lang, setLang] = useState<Lang>("tr");

  useEffect(() => {
    setLang(getInitialLang());
  }, []);

  const t = tMap[lang];

  /* Depo seçimi */
  const [depots, setDepots] = useState<Depot[]>([]);
  const [depotId, setDepotId] = useState("");

  /* Sol liste - Sayfalama state'leri */
  const [rangeStart, setRangeStart] = useState(
    fmtDateInput(new Date(new Date().getFullYear(), 0, 1))
  );
  const [rangeEnd, setRangeEnd] = useState(fmtDateInput(new Date()));
  const [entries, setEntries] = useState<Entry[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 20;

  /* Arama state */
  const [searchQuery, setSearchQuery] = useState("");

  /* Sağ form */
  const [current, setCurrent] = useState<EntryFull | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [editMode, setEditMode] = useState(false);

  /* Seçili ürün state */
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [itemsToDelete, setItemsToDelete] = useState<string[]>([]);
  const [itemsToUpdate, setItemsToUpdate] = useState<{
    [key: string]: { qty: number; price: number; expiryDate: string | null };
  }>({});


  /* PDF önizleme state */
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

  /* Düzenleme modal state */
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingItem, setEditingItem] = useState<EntryItemFull | null>(null);
  const [editForm, setEditForm] = useState<{
    qty: number;
    price: number;
    expiryDate: string;
  }>({
    qty: 0,
    price: 0,
    expiryDate: "",
  });

  /* Silme kontrolü */
  const [hasOutbound, setHasOutbound] = useState(false);

  /* Form referansları */
  const dateRef = useRef<HTMLInputElement>(null);
  const docNoRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLInputElement>(null);

  /* Ürün ekleme modalı */
  const [showPicker, setShowPicker] = useState(false);
  const [showItemModal, setShowItemModal] = useState(false);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [prodLoading, setProdLoading] = useState(false);
  const [prodQ, setProdQ] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<ProductRow | null>(
    null
  );
  const [itemDraft, setItemDraft] = useState<{
    qty: number;
    price: number;
    expiryDate: string;
  }>({
    qty: 1,
    price: 0,
    expiryDate: "",
  });

  /* Eklenen ürünleri takip etmek için */
  const [addedItems, setAddedItems] = useState<
    Array<{
      product: ProductRow;
      qty: number;
      price: number;
      expiryDate: string;
    }>
  >([]);

  /* PDF ve Excel export state */
  const [exportLoading, setExportLoading] = useState<"pdf" | "excel" | null>(
    null
  );

  /* Silme butonu kontrolü */
  const hasItems = (current?.items?.length ?? 0) > 0;

  // Fiş değiştikçe çıkış var mı backend'den kontrol et
  useEffect(() => {
    if (!current?.id) {
      setHasOutbound(false);
      return;
    }

    fetch(`/api/stock-entry/${current.id}/can-delete`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { canDelete: true }))
      .then((d) =>
        setHasOutbound(d?.hasOutbound === true || d?.canDelete === false)
      )
      .catch(() => setHasOutbound(false));
  }, [current?.id]);

  const canDelete = !!current?.id && !isAdding && !editMode && !hasItems && !hasOutbound;

  /* Export butonları için kontrol - sadece fiş seçiliyse aktif */
  const canExport = !!current?.id && !isAdding && !editMode;

  /* Filtrelenmiş girişler */
  const filteredEntries = useMemo(() => {
    if (!searchQuery.trim()) return entries;

    const query = searchQuery.toLowerCase().trim();
    return entries.filter(
      (entry) =>
        entry.code.toLowerCase().includes(query) ||
        (entry.docNo && entry.docNo.toLowerCase().includes(query))
    );
  }, [entries, searchQuery]);

  /* Sayfalı veri */
  const paginatedEntries = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredEntries.slice(startIndex, endIndex);
  }, [filteredEntries, currentPage]);

  /* İlk veri */
  useEffect(() => {
    (async () => {
      const d = await fetch("/api/depot?status=Aktif").then((r) => r.json());
      setDepots(d.map((x: any) => ({ id: x.id, name: x.name })));
    })();
  }, []);

  /* Fiş listesi yükle */
  const loadEntries = async () => {
    if (!depotId) {
      setEntries([]);
      setTotalCount(0);
      setTotalPages(1);
      setCurrentPage(1);
      return;
    }
    setListLoading(true);
    const p = new URLSearchParams();
    p.set("depotId", depotId);
    if (rangeStart && rangeEnd) {
      p.set("start", rangeStart);
      p.set("end", rangeEnd);
    }

    try {
      const res = await fetch(`/api/stock-entry?${p.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();

      // API pagination desteği için
      if (data.entries && data.pagination) {
        setEntries(data.entries);
        setTotalCount(data.pagination.totalCount);
        setTotalPages(data.pagination.totalPages);
      } else {
        // Fallback: client-side pagination
        const allEntries = Array.isArray(data) ? data : [];
        setEntries(allEntries);
        setTotalCount(allEntries.length);
        setTotalPages(Math.ceil(allEntries.length / pageSize));
      }
    } catch (error) {
      console.error("Fiş listesi yüklenirken hata:", error);
      setEntries([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setListLoading(false);
    }
  };

  useEffect(() => {
    loadEntries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depotId, rangeStart, rangeEnd]);

  // Arama yapıldığıda sayfayı sıfırla
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);
/* PDF export – açıklama kısmı çevirisi eklendi */
const exportToPDF = async () => {
  if (!canExport || !current) {
    alert(t.alerts.pdfNeedEntry);
    return;
  }

  setExportLoading("pdf");
  try {
    const jsPDF = (await import("jspdf")).default;
    const autoTable = (await import("jspdf-autotable")).default as any;

    const doc = new jsPDF({
      unit: "pt",
      format: "a4",
    });

    doc.setFont("helvetica");

    // Dil bazlı tarih formatı
    let locale = "tr-TR";
    if (lang === "en") locale = "en-GB";
    else if (lang === "fr") locale = "fr-FR";
    else if (lang === "ar") locale = "ar-EG";

    const dateObj = current.date ? new Date(current.date) : new Date();
    const dateStr = dateObj.toLocaleDateString(locale);

    // Türkçe karakterleri düzelt
    const fixTurkishChars = (text: string) => {
      return text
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

    const depotName = fixTurkishChars(
      (current.depot?.name || t.export.depotLabel)
    );
    const docNo = fixTurkishChars(current.docNo || "-");

    const noteLabel =
      lang === "tr"
        ? "Açıklama"
        : lang === "en"
        ? "Description"
        : lang === "fr"
        ? "Description"
        : "الوصف";

    const note = fixTurkishChars(current.note || "-");

    // Başlık
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(40, 40, 40);
    doc.text(fixTurkishChars(t.export.title), 297.5, 40, {
      align: "center",
    });

    // Rapor bilgileri
    doc.setFontSize(10);
    let infoY = 65;

    // Depo
    doc.setFont("helvetica", "bold");
    doc.text(fixTurkishChars(`${t.export.depotLabel}:`), 40, infoY);
    doc.setFont("helvetica", "normal");
    doc.text(depotName, 120, infoY);

    infoY += 15;

    // Tarih
    doc.setFont("helvetica", "bold");
    doc.text(fixTurkishChars(`${t.export.dateLabel}:`), 40, infoY);
    doc.setFont("helvetica", "normal");
    doc.text(dateStr, 120, infoY);

    infoY += 15;

    // Belge No
    doc.setFont("helvetica", "bold");
    doc.text(fixTurkishChars(`${t.export.docNoLabel}:`), 40, infoY);
    doc.setFont("helvetica", "normal");
    doc.text(docNo, 120, infoY);

    // Açıklama
    if (note && note !== "-") {
      infoY += 15;
      doc.setFont("helvetica", "bold");
      doc.text(fixTurkishChars(`${noteLabel}:`), 40, infoY);
      doc.setFont("helvetica", "normal");
      const noteLines = doc.splitTextToSize(note, 400);
      doc.text(noteLines, 120, infoY);
      infoY += (noteLines.length - 1) * 12;
    }

    const items = current.items || [];
    const filteredItems = items.filter((it) => !itemsToDelete.includes(it.id));

    const body = filteredItems.map((it) => {
      const qty = it.qty;
      const price = it.price;
      const amount = qty * price;
      return [
        fixTurkishChars(it.product.code),
        fixTurkishChars(it.product.name),
        qty.toString(),
        money(price),
        money(amount),
      ];
    });

    const totalAmount = filteredItems.reduce(
      (sum, it) => sum + it.qty * it.price,
      0
    );

    // Tablo
    autoTable(doc, {
      startY: infoY + 25,
      head: [
        [
          fixTurkishChars(t.items.headers.stockCode),
          fixTurkishChars(t.items.headers.stockName),
          fixTurkishChars(t.items.headers.qty),
          fixTurkishChars(t.items.headers.price),
          fixTurkishChars(t.items.headers.amount),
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
        fontStyle: "normal",
      },
      headStyles: {
        fillColor: [75, 85, 99],
        textColor: 255,
        halign: "center",
        fontStyle: "bold",
        fontSize: 9,
        font: "helvetica",
      },
      bodyStyles: {
        halign: "left",
        font: "helvetica",
        fontStyle: "normal",
      },
      columnStyles: {
        0: { cellWidth: 80, font: "helvetica" },
        1: { cellWidth: 220, font: "helvetica" },
        2: { cellWidth: 60, halign: "right", font: "helvetica" },
        3: { cellWidth: 70, halign: "right", font: "helvetica" },
        4: { cellWidth: 80, halign: "right", font: "helvetica" },
      },
      margin: { left: 40, right: 40 },
      foot: [["", "", "", fixTurkishChars(t.export.totalLabel), money(totalAmount)]],
      footStyles: {
        fillColor: [240, 240, 240],
        fontStyle: "bold",
        halign: "right",
        textColor: [40, 40, 40],
        font: "helvetica",
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      didDrawPage: function () {
        doc.setFont("helvetica");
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
        ` ${i} / ${pageCount}`,
        doc.internal.pageSize.width / 2,
        doc.internal.pageSize.height - 20,
        { align: "center" }
      );
    }

    // ⬇⬇⬇ ARTIK İNDİRMİYORUZ, ÖNİZLEME İÇİN BLOB URL OLUŞTURUYORUZ ⬇⬇⬇
    const pdfUrl = doc.output("bloburl"); // "datauristring" de kullanılabilir
    // Eski URL varsa temizle
    if (pdfPreviewUrl) {
      URL.revokeObjectURL(pdfPreviewUrl);
    }
    setPdfPreviewUrl(pdfUrl);
    setShowPdfPreview(true);
  } catch (error) {
    console.error("PDF export error:", error);
    alert(t.alerts.pdfErrorDefault);
  } finally {
    setExportLoading(null);
  }
};


/* Excel export – açıklama kısmı çevirisi eklendi */
const exportToExcel = async () => {
  if (!canExport || !current) {
    alert(t.alerts.excelNeedEntry);
    return;
  }

  setExportLoading("excel");
  try {
    const { utils, writeFile } = await import("xlsx");

    let locale = "tr-TR";
    if (lang === "en") locale = "en-GB";
    else if (lang === "fr") locale = "fr-FR";
    else if (lang === "ar") locale = "ar-EG";

    const dateObj = current.date ? new Date(current.date) : new Date();
    const dateStr = dateObj.toLocaleDateString(locale);

    const depotName = current.depot?.name || t.export.noDepot;
    const docNo = current.docNo || "-";
    
    // AÇIKLAMA KISMI ÇEVİRİSİ EKLENDİ
    const noteLabel = lang === "tr" ? "Açıklama" : 
                     lang === "en" ? "Description" :
                     lang === "fr" ? "Description" :
                     "الوصف"; // Arapça
    const note = current.note || "-";

    const sheetData: any[] = [];

    // Başlık satırı
    sheetData.push([t.export.title]);
    sheetData.push([]); // Boş satır

    // Rapor bilgileri - alt alta
    sheetData.push([t.export.depotLabel, depotName]);
    sheetData.push([t.export.dateLabel, dateStr]);
    sheetData.push([t.export.docNoLabel, docNo]);
    
    // AÇIKLAMA KISMI ÇEVİRİSİ EKLENDİ
    if (note && note !== "-") {
      sheetData.push([noteLabel, note]);
    }
    sheetData.push([]); // Boş satır

    // Tablo başlığı
    sheetData.push([
      t.items.headers.stockCode,
      t.items.headers.stockName,
      t.items.headers.qty,
      t.items.headers.price,
      t.items.headers.amount,
    ]);

    const items = current.items || [];
    const filteredItems = items.filter((it) => !itemsToDelete.includes(it.id));
    let totalAmount = 0;

    filteredItems.forEach((it) => {
      const qty = it.qty;
      const price = it.price;
      const amount = qty * price;
      totalAmount += amount;

      sheetData.push([
        it.product.code,
        it.product.name,
        qty,
        price,
        amount,
      ]);
    });

    // Toplam satırı
    sheetData.push([]);
    sheetData.push([
      "", "", "", t.export.totalLabel, totalAmount,
    ]);

    const wb = utils.book_new();
    const ws = utils.aoa_to_sheet(sheetData);

    // Sütun genişlikleri
    (ws as any)["!cols"] = [
      { wch: 15 }, // Stok Kodu
      { wch: 40 }, // Stok Adı
      { wch: 10 }, // Miktar
      { wch: 12 }, // Fiyat
      { wch: 15 }, // Tutar
    ];

    // Stil uygulamaları
    const headerRowIndex = sheetData.findIndex(row => 
      row.includes(t.items.headers.stockCode)
    );
    
    if (headerRowIndex !== -1) {
      const headerCells = ["A", "B", "C", "D", "E"];
      
      // Başlık stili
      headerCells.forEach((col) => {
        const cell = ws[`${col}${headerRowIndex + 1}`];
        if (!cell) return;
        cell.s = {
          font: { 
            bold: true, 
            color: { rgb: "FFFFFFFF" },
            sz: 10
          },
          fill: { 
            fgColor: { rgb: "FF4B5563" } // slate-600
          },
          alignment: { 
            horizontal: "center",
            vertical: "center"
          },
          border: {
            top: { style: "thin", color: { rgb: "FF374151" } },
            bottom: { style: "thin", color: { rgb: "FF374151" } },
            left: { style: "thin", color: { rgb: "FF374151" } },
            right: { style: "thin", color: { rgb: "FF374151" } }
          }
        };
      });
    }

    // Toplam satırı stili
    const totalRowIndex = sheetData.length;
    const totalCell = ws[`E${totalRowIndex}`];
    if (totalCell) {
      totalCell.s = {
        font: { 
          bold: true,
          sz: 10
        },
        fill: { 
          fgColor: { rgb: "FFF3F4F6" } // slate-100
        }
      };
    }

    // Başlık stili
    const titleCell = ws["A1"];
    if (titleCell) {
      titleCell.s = {
        font: { 
          bold: true, 
          sz: 14,
          color: { rgb: "FF1F2937" } // slate-900
        }
      };
    }

    // Bilgi satırları stil
    for (let i = 3; i <= 6; i++) {
      const labelCell = ws[`A${i}`];
      const valueCell = ws[`B${i}`];
      
      if (labelCell) {
        labelCell.s = {
          font: { 
            bold: true,
            sz: 10
          }
        };
      }
      if (valueCell) {
        valueCell.s = {
          font: { 
            sz: 10
          }
        };
      }
    }

    utils.book_append_sheet(wb, ws, t.export.sheetName);
    writeFile(wb, `${t.export.fileName}-${current.code || current.id}.xlsx`);
  } catch (error) {
    console.error("Excel export error:", error);
    alert(t.alerts.excelErrorDefault);
  } finally {
    setExportLoading(null);
  }
};

  /* Sayfa değiştirme */
  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  /* Sayfa numaralarını hesapla */
  const pageNumbers = useMemo(() => {
    const pages = [];
    const maxVisiblePages = 5;

    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  }, [currentPage, totalPages]);

  /* Fiş detayını yükle */
  const loadEntryDetail = async (id: string) => {
    try {
      const ts = Date.now();
      const res = await fetch(`/api/stock-entry/${id}?ts=${ts}`, {
        cache: "no-store",
      });

      if (res.status === 404) {
        setCurrent(null);
        setIsAdding(false);
        setEditMode(false);
        return;
      }

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`HTTP ${res.status} ${text}`);
      }

      const data = await res.json();
      setCurrent(data);
      setIsAdding(false);
      setEditMode(false);
      setSelectedItemId(null);
      setItemsToDelete([]);
      setItemsToUpdate({});
    } catch (err) {
      console.error(err);
      alert(t.alerts.entryDetailLoadError);
      setCurrent(null);
    }
  };

  /* Yeni fiş başlat */
  const startCreate = async () => {
    if (!depotId) return alert(t.alerts.needDepot);
    setIsAdding(true);
    setEditMode(false);
    setCurrent(null);
    setSelectedItemId(null);
    setItemsToDelete([]);
    setItemsToUpdate({});

    if (dateRef.current) dateRef.current.value = fmtDateInput(new Date());
    if (docNoRef.current) docNoRef.current.value = "";
    if (noteRef.current) noteRef.current.value = "";
  };

  /* Fişi kaydet */
  const saveEntry = async () => {
    if (!depotId) return alert(t.alerts.depotRequired);

    const date = dateRef.current?.value;
    const docNo = docNoRef.current?.value || "";
    const note = noteRef.current?.value || "";

    if (!date) return alert(t.alerts.dateRequired);

    setAddedItems([]);

    let res: Response;

    if (isAdding) {
      res = await fetch("/api/stock-entry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          depotId,
          date,
          docNo,
          note,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return alert(t.alerts.saveErrorPrefix + (err?.error || res.status));
      }

      const created = await res.json();
      await loadEntries();
      await loadEntryDetail(created.id);
    } else if (editMode && current?.id) {
      res = await fetch(`/api/stock-entry/${current.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          docNo,
          note,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return alert(t.alerts.saveErrorPrefix + (err?.error || res.status));
      }

      // Silinecek ürünleri sil
      for (const itemId of itemsToDelete) {
        await fetch(`/api/stock-entry-item/${itemId}`, { method: "DELETE" });
      }

      // Güncellenecek ürünleri güncelle
      for (const [itemId, updates] of Object.entries(itemsToUpdate)) {
        await fetch(`/api/stock-entry-item/${itemId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            qty: Number(updates.qty) || 0,
            price: Number(updates.price) || 0,
            expiryDate: updates.expiryDate || null,
          }),
        });
      }

      await loadEntries();
      await loadEntryDetail(current.id);
    }
  };

  /* Fişi sil */
  const deleteEntry = async () => {
    if (!current?.id) return;
    if (!confirm(t.alerts.deleteConfirm)) return;

    const res = await fetch(`/api/stock-entry/${current.id}`, {
      method: "DELETE",
    });

    if (res.status === 409) {
      const data = (await res.json().catch(
        () => ({} as any)
      )) as any;
      alert(data?.reason || t.alerts.cannotDeleteDefault);
      return;
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      alert(t.alerts.deleteErrorPrefix + (err?.error || res.status));
      return;
    }

    setIsAdding(false);
    setEditMode(false);
    setCurrent(null);
    setSelectedItemId(null);
    setItemsToDelete([]);
    setItemsToUpdate({});
    await loadEntries();
  };

  /* Ürün listesi */
  const loadProducts = async () => {
    if (!depotId) {
      setProducts([]);
      return;
    }
    setProdLoading(true);
    try {
      const p = new URLSearchParams();
      p.set("status", "Aktif");
      p.set("depotId", depotId);
      if (prodQ.trim().length >= 3) p.set("q", prodQ.trim());

      const res = await fetch(`/api/product?${p.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => []);
      setProducts(Array.isArray(data) ? data : []);
    } catch (e) {
      console.warn("loadProducts failed:", e);
      setProducts([]);
    } finally {
      setProdLoading(false);
    }
  };

  useEffect(() => {
    if (showPicker) loadProducts();
  }, [showPicker, prodQ, depotId]);

  /* Ürün ekleme işlevleri */
  const addToCart = () => {
    if (!selectedProduct) return;

    const newItem = {
      product: selectedProduct,
      qty: Number(itemDraft.qty) || 0,
      price: Number(itemDraft.price) || 0,
      expiryDate: itemDraft.expiryDate || "",
    };

    if (newItem.qty <= 0) return alert(t.alerts.qtyZero);

    setAddedItems((prev) => [...prev, newItem]);

    setSelectedProduct(null);
    setItemDraft({ qty: 1, price: 0, expiryDate: "" });
    setShowItemModal(false);
  };

  const removeFromCart = (index: number) => {
    setAddedItems((prev) => prev.filter((_, i) => i !== index));
  };

  const saveAllItems = async () => {
    if (!current?.id) return;

    for (const item of addedItems) {
      const body = {
        entryId: current.id,
        productId: item.product.id,
        qty: item.qty,
        price: item.price,
        expiryDate: item.expiryDate || null,
        barcode: item.product.barcode,
      };

      const res = await fetch("/api/stock-entry-item", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(
          `${t.alerts.addItemErrorPrefix} ${item.product.name} ${t.alerts.addItemErrorSuffix} ${
            err?.error || res.status
          }`
        );
      }
    }

    if (current.id) await loadEntryDetail(current.id);
    setAddedItems([]);
    setShowPicker(false);
  };

  /* Ürün düzenleme modalını aç */
  const openEditModal = (item: EntryItemFull) => {
    setEditingItem(item);
    setEditForm({
      qty: item.qty,
      price: item.price,
      expiryDate: item.expiryDate || "",
    });
    setShowEditModal(true);
  };

  /* Ürün düzenlemeyi kaydet */
  const saveItemEdit = async () => {
    if (!editingItem) return;

    const body = {
      qty: Number(editForm.qty) || 0,
      price: Number(editForm.price) || 0,
      expiryDate: editForm.expiryDate || null,
    };

    // Miad değişikliği için özel endpoint
    if (editForm.expiryDate !== (editingItem.expiryDate || "")) {
      const r = await fetch(
        `/api/stock-entry-item/${editingItem.id}/expiry`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            expiryDate: editForm.expiryDate || null,
          }),
        }
      );

      if (!r.ok) {
        alert(t.alerts.expiryUpdateFailed);
        return;
      }
    }

    // Miktar/fiyat değişikliği için normal endpoint
    if (
      editForm.qty !== editingItem.qty ||
      editForm.price !== editingItem.price
    ) {
      const r = await fetch(`/api/stock-entry-item/${editingItem.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!r.ok) {
        alert(t.alerts.itemUpdateFailed);
        return;
      }
    }

    setItemsToUpdate((prev) => ({ ...prev, [editingItem.id]: body }));
    setShowEditModal(false);

    if (current?.id) {
      await loadEntryDetail(current.id);
    }
    setEditingItem(null);
    setSelectedItemId(null);
  };

  /* Satırı silmek için işaretle */
  const markItemForDeletion = (id: string) => {
    setItemsToDelete((prev) => (prev.includes(id) ? prev : [...prev, id]));
    if (selectedItemId === id) {
      setSelectedItemId(null);
    }
  };

  /* Toplamlar - silinecek ürünleri hariç tut */
  const totals = useMemo(() => {
    const items =
      current?.items?.filter((item) => !itemsToDelete.includes(item.id)) ?? [];
    const sumQty = items.reduce((a, b) => {
      const updated = itemsToUpdate[b.id];
      return a + (updated ? updated.qty : b.qty);
    }, 0);
    const sumAmount = items.reduce((a, b) => {
      const updated = itemsToUpdate[b.id];
      const qty = updated ? updated.qty : b.qty;
      const price = updated ? updated.price : b.price;
      return a + qty * price;
    }, 0);
    return { sumQty, sumAmount };
  }, [current, itemsToDelete, itemsToUpdate]);

  const cartTotals = useMemo(() => {
    const sumQty = addedItems.reduce((a, b) => a + b.qty, 0);
    const sumAmount = addedItems.reduce(
      (a, b) => a + b.qty * b.price,
      0
    );
    return { sumQty, sumAmount };
  }, [addedItems]);

  const locked = !depotId;

  const startIndex = (currentPage - 1) * pageSize + 1;
  const endIndex = Math.min(currentPage * pageSize, totalCount);

  return (
    <div
      className={`grid grid-cols-12 gap-4 ${
        lang === "ar" ? "text-right" : "text-left"
      }`}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      {/* Üst: Depo seçimi */}
      <div className="col-span-12">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <label className="text-xs">
            <div className="mb-1 font-medium text-white">
              {t.depot.selectLabel}
            </div>
            <select
              className="rounded-lg border px-3 py-2 min-w-[220px]"
              value={depotId}
              onChange={(e) => {
                setDepotId(e.target.value);
                setIsAdding(false);
                setEditMode(false);
                setCurrent(null);
                setSelectedItemId(null);
                setItemsToDelete([]);
                setItemsToUpdate({});
                setCurrentPage(1);
              }}
            >
              <option value="">{t.depot.selectPlaceholder}</option>
              {depots.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Sol: Fiş listesi */}
      <aside className="col-span-12 md:col-span-6 relative">
        {locked && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-white/70 backdrop-blur-sm">
            <div className="rounded-lg border bg-white px-4 py-3 text-sm">
              {t.depot.listOverlay}
            </div>
          </div>
        )}

        <div className="rounded-xl bg-white shadow">
          <div className="border-b px-4 py-3 font-semibold flex justify-between items-center">
            <span>{t.list.title}</span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-normal text-slate-600">
                {t.list.totalPrefix} <b>{totalCount}</b>{" "}
                {t.list.totalSuffix}
              </span>

              {/* PDF ve Excel butonları */}
              <div className="flex gap-1 ml-2">
                <button
                  onClick={exportToPDF}
                  disabled={exportLoading === "pdf" || !canExport}
                  className="flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-white hover:bg-rose-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors duration-200 text-xs"
                  title={
                    canExport ? t.list.pdfTitle : t.alerts.pdfNeedEntry
                  }
                >
                  {exportLoading === "pdf" ? (
                    <svg
                      className="w-3 h-3 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                  ) : (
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
                        d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  )}
                  {t.list.pdfButton}
                </button>

                <button
                  onClick={exportToExcel}
                  disabled={exportLoading === "excel" || !canExport}
                  className="flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-white hover:bg-green-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors duration-200 text-xs"
                  title={
                    canExport ? t.list.excelTitle : t.alerts.excelNeedEntry
                  }
                >
                  {exportLoading === "excel" ? (
                    <svg
                      className="w-3 h-3 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                  ) : (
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
                        d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  )}
                  {t.list.excelButton}
                </button>
              </div>
            </div>
          </div>

          {/* Tarih aralığı ve Arama */}
          <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <label className="text-xs text-slate-500">
              <div className="mb-1 font-medium">
                {t.list.dateStartLabel}
              </div>
              <input
                type="date"
                className="w-full rounded-lg border px-3 py-2"
                value={rangeStart}
                onChange={(e) => setRangeStart(e.target.value)}
              />
            </label>
            <label className="text-xs text-slate-500">
              <div className="mb-1 font-medium">
                {t.list.dateEndLabel}
              </div>
              <input
                type="date"
                className="w-full rounded-lg border px-3 py-2"
                value={rangeEnd}
                onChange={(e) => setRangeEnd(e.target.value)}
              />
            </label>
            <label className="text-xs text-slate-500">
              <div className="mb-1 font-medium">
                {t.list.searchLabel}
              </div>
              <input
                type="text"
                className="w-full rounded-lg border px-3 py-2"
                placeholder={t.list.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </label>
          </div>

          {/* Liste */}
          <div className="overflow-auto">
            <table className="w-full text-sm table-fixed">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left px-4 py-2 w-28">
                    {t.list.cols.code}
                  </th>
                  <th className="text-left px-4 py-2 w-36">
                    {t.list.cols.date}
                  </th>
                  <th className="text-left px-4 py-2 w-32">
                    {t.list.cols.docNo}
                  </th>
                  <th className="text-left px-4 py-2">
                    {t.list.cols.note}
                  </th>
                </tr>
              </thead>
              <tbody>
                {listLoading && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-6 text-center text-slate-400"
                    >
                      {t.list.loading}
                    </td>
                  </tr>
                )}
                {!listLoading &&
                  paginatedEntries.map((e) => (
                    <tr
                      key={e.id}
                      className={`border-t hover:bg-slate-50 cursor-pointer ${
                        current?.id === e.id ? "bg-slate-50" : ""
                      }`}
                      onClick={() => loadEntryDetail(e.id)}
                    >
                      <td className="px-4 py-2 truncate font-mono">
                        {e.code}
                      </td>
                      <td className="px-4 py-2">
                        {e.date?.slice(0, 10)}
                      </td>
                      <td className="px-4 py-2 truncate">
                        {e.docNo || "—"}
                      </td>
                      <td className="px-4 py-2 truncate">
                        {e.note || "—"}
                      </td>
                    </tr>
                  ))}

                {!listLoading && paginatedEntries.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-8 text-center text-slate-400"
                    >
                      {searchQuery
                        ? t.list.noSearchResults
                        : t.list.noRecords}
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
                {totalCount === 0
                  ? t.list.pageInfo(0, 0, 0)
                  : t.list.pageInfo(startIndex, endIndex, totalCount)}
              </span>

              <div className="flex items-center gap-1">
                <button
                  className="rounded border px-2 py-1 text-sm disabled:opacity-40"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage <= 1}
                  title={t.list.prevTitle}
                >
                  ‹
                </button>

                <span className="text-xs text-slate-700 px-2 font-medium">
                  {currentPage}/{totalPages}
                </span>

                <button
                  className="rounded border px-2 py-1 text-sm disabled:opacity-40"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  title={t.list.nextTitle}
                >
                  ›
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Sağ: Detay formu + satırlar */}
      <main className="col-span-12 md:col-span-6 relative">
        {locked && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-white/70 backdrop-blur-sm">
            <div className="rounded-lg border bg-white px-4 py-3 text-sm">
              {t.depot.formOverlay}
            </div>
          </div>
        )}

        <div className="rounded-xl bg-white shadow p-4">
          <div className="font-semibold mb-3">
            {isAdding
              ? t.detail.newTitle
              : current?.id
              ? t.detail.editTitle
              : t.detail.viewTitle}
          </div>

          {/* Üst bilgiler */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm mb-1">
                {t.detail.year}
              </label>
              <input
                className="w-full rounded-lg border px-3 py-2 bg-slate-50"
                readOnly
                value={current?.year ?? new Date().getFullYear()}
              />
            </div>
            <div>
              <label className="block text-sm mb-1">
                {t.detail.code}
              </label>
              <input
                className="w-full rounded-lg border px-3 py-2 bg-slate-50"
                readOnly
                value={current?.code ?? "Kaydedince atanır"}
              />
            </div>
            <div>
              <label className="block text-sm mb-1">
                {t.detail.date}
              </label>
              <input
                ref={dateRef}
                type="date"
                className={`w-full rounded-lg border px-3 py-2 ${
                  !(isAdding || editMode)
                    ? "bg-slate-50 text-slate-500 border-slate-200"
                    : "border-slate-300"
                }`}
                defaultValue={
                  current?.date?.slice(0, 10) ?? fmtDateInput(new Date())
                }
                disabled={!(isAdding || editMode)}
              />
            </div>
            <div>
              <label className="block text-sm mb-1">
                {t.detail.docNo}
              </label>
              <input
                ref={docNoRef}
                className={`w-full rounded-lg border px-3 py-2 ${
                  !(isAdding || editMode)
                    ? "bg-slate-50 text-slate-500 border-slate-200"
                    : "border-slate-300"
                }`}
                defaultValue={current?.docNo ?? ""}
                disabled={!(isAdding || editMode)}
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm mb-1">
                {t.detail.note}
              </label>
              <input
                ref={noteRef}
                className={`w-full rounded-lg border px-3 py-2 ${
                  !(isAdding || editMode)
                    ? "bg-slate-50 text-slate-500 border-slate-200"
                    : "border-slate-300"
                }`}
                defaultValue={current?.note ?? ""}
                disabled={!(isAdding || editMode)}
              />
            </div>
          </div>

          {/* Butonlar */}
          <div className="mt-4 flex items-center justify-end gap-2">
            {!isAdding && !editMode && (
              <button
                onClick={startCreate}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700 transition-colors duration-200 shadow-sm"
                title={t.buttons.newEntryTitle}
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
                <span>{t.buttons.newEntry}</span>
              </button>
            )}

            {isAdding && (
              <>
                <button
                  onClick={saveEntry}
                  className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700 transition-colors duration-200 shadow-sm"
                  title={t.buttons.saveTitle}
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
                    setCurrent(null);
                    setSelectedItemId(null);
                  }}
                  className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-slate-700 hover:bg-slate-50 transition-colors duration-200"
                  title={t.buttons.cancelTitle}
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

            {editMode && (
              <>
                <button
                  onClick={saveEntry}
                  className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700 transition-colors duration-200 shadow-sm"
                  title={t.buttons.saveTitle}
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
                    setEditMode(false);
                    setItemsToDelete([]);
                    setItemsToUpdate({});
                    if (current?.id) loadEntryDetail(current.id);
                  }}
                  className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-slate-700 hover:bg-slate-50 transition-colors duration-200"
                  title={t.buttons.cancelTitle}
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

            {current?.id && !isAdding && !editMode && (
              <button
                onClick={() => setEditMode(true)}
                className="flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-white hover:bg-amber-600 transition-colors duration-200 shadow-sm"
                title={t.buttons.startEditTitle}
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

            {current?.id && !isAdding && !editMode && (
              <button
                onClick={deleteEntry}
                disabled={!canDelete}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-white transition-colors duration-200 shadow-sm ${
                  canDelete
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-rose-400 cursor-not-allowed opacity-60"
                }`}
                title={
                  !canDelete
                    ? hasItems
                      ? t.buttons.deleteDisabledHasItems
                      : t.buttons.deleteDisabledHasOutbound
                    : t.buttons.deleteTitle
                }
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
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                <span>{t.buttons.delete}</span>
              </button>
            )}
          </div>

          {/* Satır listesi */}
          <div className="mt-4">
            <div className="flex items-center justify-between mb-3">
              <div className="font-semibold">{t.items.title}</div>
              {current?.id && (isAdding || editMode) && (
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setShowPicker(true);
                      setAddedItems([]);
                    }}
                    className="rounded-full bg-emerald-600 text-white p-2 hover:bg-emerald-700 transition-all duration-200 shadow-sm"
                    title={t.items.addItemTitle}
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
                  </button>

                  {selectedItemId &&
                    !itemsToDelete.includes(selectedItemId) && (
                      <button
                        onClick={() => markItemForDeletion(selectedItemId)}
                        className="rounded-full bg-rose-600 text-white p-2 hover:bg-rose-700 transition-all duration-200 shadow-sm"
                        title={t.items.deleteItemTitle}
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
                            d="M20 12H4"
                          />
                        </svg>
                      </button>
                    )}

                  {selectedItemId &&
                    !itemsToDelete.includes(selectedItemId) && (
                      <button
                        onClick={() => {
                          const item = current?.items.find(
                            (it) => it.id === selectedItemId
                          );
                          if (item) openEditModal(item);
                        }}
                        className="rounded-full bg-amber-600 text-white p-2 hover:bg-amber-700 transition-all duration-200 shadow-sm"
                        title={t.items.editItemTitle}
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
                      </button>
                    )}
                </div>
              )}
            </div>

            <div
              className="mt-2 overflow-auto"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setSelectedItemId(null);
                }
              }}
            >
              <table className="w-full text-sm table-fixed">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left px-4 py-2 w-28">
                      {t.items.headers.date}
                    </th>
                    <th className="text-left px-4 py-2 w-28">
                      {t.items.headers.stockCode}
                    </th>
                    <th className="text-left px-4 py-2 w-[260px]">
                      {t.items.headers.stockName}
                    </th>
                    <th className="text-left px-4 py-2 w-[160px]">
                      {t.items.headers.barcode}
                    </th>
                    <th className="text-right px-4 py-2 w-20">
                      {t.items.headers.qty}
                    </th>
                    <th className="text-right px-4 py-2 w-24">
                      {t.items.headers.price}
                    </th>
                    <th className="text-right px-4 py-2 w-28">
                      {t.items.headers.amount}
                    </th>
                    <th className="text-left px-4 py-2 w-32">
                      {t.items.headers.expiry}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(current?.items ?? [])
                    .filter((item) => !itemsToDelete.includes(item.id))
                    .map((it) => {
                      const updated = itemsToUpdate[it.id];
                      const isSelected = selectedItemId === it.id;
                      const displayQty = updated ? updated.qty : it.qty;
                      const displayPrice = updated
                        ? updated.price
                        : it.price;
                      const displayExpiryDate = updated
                        ? updated.expiryDate
                        : it.expiryDate || "";

                      return (
                        <tr
                          key={it.id}
                          className={`border-t cursor-pointer transition-all duration-200 ${
                            isSelected
                              ? "bg-emerald-50 border-emerald-200"
                              : updated
                              ? "bg-amber-50/70 border-amber-200"
                              : itemsToDelete.includes(it.id)
                              ? "bg-rose-50/70 border-rose-200 line-through text-rose-600"
                              : "hover:bg-slate-50"
                          }`}
                          onClick={() =>
                            !itemsToDelete.includes(it.id) &&
                            setSelectedItemId(it.id)
                          }
                        >
                          <td className="px-4 py-2">
                            {current?.date?.slice(0, 10)}
                          </td>
                          <td className="px-4 py-2 font-mono truncate">
                            {it.product.code}
                          </td>
                          <td
                            className="px-4 py-2 truncate"
                            title={it.product.name}
                          >
                            {it.product.name}
                          </td>
                          <td className="px-4 py-2 font-mono truncate">
                            {it.barcode}
                          </td>
                          <td className="px-4 py-2 text-right">
                            {displayQty}
                          </td>
                          <td className="px-4 py-2 text-right">
                            {money(displayPrice)}
                          </td>
                          <td className="px-4 py-2 text-right">
                            {money(displayQty * displayPrice)}
                          </td>
                          <td className="px-4 py-2">
                            {displayExpiryDate
                              ? displayExpiryDate.slice(0, 10)
                              : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  {(current?.items?.length ?? 0) === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-4 py-8 text-center text-slate-400"
                      >
                        {t.items.noRows}
                      </td>
                    </tr>
                  )}
                </tbody>
                {current &&
                  current.items.filter(
                    (item) => !itemsToDelete.includes(item.id)
                  ).length > 0 && (
                    <tfoot>
                      <tr className="border-t bg-slate-50">
                        <td className="px-4 py-2" colSpan={4}>
                          {t.items.totalLabel}
                        </td>
                        <td className="px-4 py-2 text-right">
                          {totals.sumQty}
                        </td>
                        <td className="px-4 py-2"></td>
                        <td className="px-4 py-2 text-right">
                          {money(totals.sumAmount)}
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  )}
              </table>
            </div>
          </div>
        </div>
      </main>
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


      {/* Modal: Ürün düzenleme */}
      {showEditModal && editingItem && (
        <div className="fixed inset-0 z-30 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-white shadow p-4">
            <div className="font-semibold">
              {t.editModal.title}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              <div>
                <b>{t.editModal.codeLabel}</b>{" "}
                {editingItem.product.code}
              </div>
              <div>
                <b>{t.editModal.nameLabel}</b>{" "}
                {editingItem.product.name}
              </div>
              <div>
                <b>{t.editModal.barcodeLabel}</b>{" "}
                {editingItem.barcode}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-sm mb-1">
                  {t.editModal.qty}
                </span>
                <input
                  type="number"
                  className="w-full rounded-lg border px-3 py-2"
                  value={editForm.qty}
                  onChange={(e) =>
                    setEditForm((s) => ({
                      ...s,
                      qty: Number(e.target.value),
                    }))
                  }
                />
              </label>
              <label className="block">
                <span className="block text-sm mb-1">
                  {t.editModal.price}
                </span>
                <input
                  type="number"
                  step="0.01"
                  className="w-full rounded-lg border px-3 py-2"
                  value={editForm.price}
                  onChange={(e) =>
                    setEditForm((s) => ({
                      ...s,
                      price: Number(e.target.value),
                    }))
                  }
                />
              </label>
              <label className="block col-span-2">
                <span className="block text-sm mb-1">
                  {t.editModal.expiry}
                </span>
                <input
                  type="date"
                  className="w-full rounded-lg border px-3 py-2"
                  value={editForm.expiryDate}
                  onChange={(e) =>
                    setEditForm((s) => ({
                      ...s,
                      expiryDate: e.target.value,
                    }))
                  }
                />
              </label>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setShowEditModal(false)}
                className="rounded-lg border px-3 py-2 hover:bg-slate-50"
              >
                {t.editModal.cancel}
              </button>
              <button
                onClick={saveItemEdit}
                className="rounded-lg bg-emerald-600 text-white px-3 py-2 hover:bg-emerald-700"
              >
                {t.editModal.save}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Ürün seçici ve eklenen ürünler */}
      {showPicker && (
        <div className="fixed inset-0 z-20 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-7xl h-[95vh] rounded-xl bg-white shadow flex flex-col">
            <div className="flex items-center justify-between p-4 border-b">
              <div className="font-semibold text-lg">
                {t.picker.mainTitle}
              </div>
              <button
                onClick={() => setShowPicker(false)}
                className="text-slate-500 hover:text-slate-700 text-2xl"
              >
                ×
              </button>
            </div>

            <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
              <div className="flex-1 p-4 border-r overflow-hidden flex flex-col">
                <div className="font-semibold mb-3">
                  {t.picker.materialsTitle}
                </div>

                <div className="mb-3 flex gap-2">
                  <input
                    className="flex-1 rounded-lg border px-3 py-2"
                    placeholder={t.picker.searchPlaceholder}
                    value={prodQ}
                    onChange={(e) => setProdQ(e.target.value)}
                  />
                </div>

                <div className="flex-1 overflow-auto rounded border">
                  {prodLoading ? (
                    <div className="p-6 text-center text-slate-400">
                      {t.picker.loading}
                    </div>
                  ) : products.length === 0 ? (
                    <div className="p-6 text-center text-slate-400">
                      {t.picker.productsNoRecords}
                    </div>
                  ) : (
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 sticky top-0">
                        <tr>
                          <th className="text-left px-3 py-2 w-28">
                            {t.picker.cols.code}
                          </th>
                          <th className="text-left px-3 py-2">
                            {t.picker.cols.name}
                          </th>
                          <th className="text-left px-3 py-2 w-32">
                            {t.picker.cols.barcode}
                          </th>
                          <th className="text-right px-3 py-2 w-20">
                            {t.picker.cols.remaining}
                          </th>
                          <th className="text-right px-3 py-2 w-20">
                            {t.picker.cols.select}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {products.map((p) => (
                          <tr
                            key={p.id}
                            className="border-t hover:bg-slate-50"
                          >
                            <td className="px-3 py-2 font-mono truncate">
                              {p.code}
                            </td>
                            <td
                              className="px-3 py-2 truncate"
                              title={p.name}
                            >
                              {p.name}
                            </td>
                            <td className="px-3 py-2 font-mono truncate">
                              {p.barcode}
                            </td>
                            <td className="px-3 py-2 text-right">
                              {p.stockQty}
                            </td>
                            <td className="px-3 py-2 text-right">
                              <button
                                onClick={() => {
                                  setSelectedProduct(p);
                                  setItemDraft({
                                    qty: 1,
                                    price: 0,
                                    expiryDate: "",
                                  });
                                  setShowItemModal(true);
                                }}
                                className="rounded bg-emerald-600 text-white px-2 py-1 hover:bg-emerald-700"
                              >
                                {t.picker.cols.select}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              <div className="flex-1 p-4 overflow-hidden flex flex-col">
                <div className="font-semibold mb-3">
                  {t.picker.addedTitle}
                </div>

                <div className="flex-1 overflow-auto rounded border">
                  {addedItems.length === 0 ? (
                    <div className="p-6 text-center text-slate-400">
                      {t.picker.addedEmpty}
                    </div>
                  ) : (
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 sticky top-0">
                        <tr>
                          <th className="text-left px-3 py-2 w-28">
                            {t.picker.addedCols.code}
                          </th>
                          <th className="text-left px-3 py-2">
                            {t.picker.addedCols.name}
                          </th>
                          <th className="text-right px-3 py-2 w-20">
                            {t.picker.addedCols.qty}
                          </th>
                          <th className="text-right px-3 py-2 w-24">
                            {t.picker.addedCols.price}
                          </th>
                          <th className="text-right px-3 py-2 w-28">
                            {t.picker.addedCols.amount}
                          </th>
                          <th className="text-left px-3 py-2 w-32">
                            {t.picker.addedCols.expiry}
                          </th>
                          <th className="text-right px-3 py-2 w-20">
                            {t.picker.addedCols.delete}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {addedItems.map((item, index) => (
                          <tr
                            key={index}
                            className="border-t hover:bg-slate-50"
                          >
                            <td className="px-3 py-2 font-mono truncate">
                              {item.product.code}
                            </td>
                            <td
                              className="px-3 py-2 truncate"
                              title={item.product.name}
                            >
                              {item.product.name}
                            </td>
                            <td className="px-3 py-2 text-right">
                              {item.qty}
                            </td>
                            <td className="px-3 py-2 text-right">
                              {money(item.price)}
                            </td>
                            <td className="px-3 py-2 text-right">
                              {money(item.qty * item.price)}
                            </td>
                            <td className="px-3 py-2">
                              {item.expiryDate
                                ? item.expiryDate.slice(0, 10)
                                : "—"}
                            </td>
                            <td className="px-3 py-2 text-right">
                              <button
                                onClick={() => removeFromCart(index)}
                                className="rounded bg-rose-600 text-white px-2 py-1 hover:bg-rose-700"
                              >
                                {t.picker.addedCols.delete}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="sticky bottom-0 bg-slate-50">
                        <tr className="border-t font-semibold">
                          <td
                            className="px-3 py-2"
                            colSpan={2}
                          >
                            {t.picker.totalLabel}
                          </td>
                          <td className="px-3 py-2 text-right">
                            {cartTotals.sumQty}
                          </td>
                          <td className="px-3 py-2"></td>
                          <td className="px-3 py-2 text-right">
                            {money(cartTotals.sumAmount)}
                          </td>
                          <td colSpan={2}></td>
                        </tr>
                      </tfoot>
                    </table>
                  )}
                </div>

                <div className="mt-4 flex justify-end gap-2">
                  <button
                    onClick={() => setShowPicker(false)}
                    className="rounded-lg border px-4 py-2 hover:bg-slate-50"
                  >
                    {t.picker.cancel}
                  </button>
                  <button
                    onClick={saveAllItems}
                    disabled={addedItems.length === 0}
                    className="rounded-lg bg-blue-600 text-white px-4 py-2 hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed"
                  >
                    {t.picker.completePrefix}
                    {addedItems.length}
                    {t.picker.completeSuffix}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Ürün detay formu */}
      {showItemModal && selectedProduct && (
        <div className="fixed inset-0 z-30 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-white shadow p-4">
            <div className="font-semibold">
              {t.itemModal.title}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              <div>
                <b>{t.itemModal.codeLabel}</b>{" "}
                {selectedProduct.code}
              </div>
              <div>
                <b>{t.itemModal.nameLabel}</b>{" "}
                {selectedProduct.name}
              </div>
              <div>
                <b>{t.itemModal.barcodeLabel}</b>{" "}
                {selectedProduct.barcode}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-sm mb-1">
                  {t.itemModal.qty}
                </span>
                <input
                  type="number"
                  className="w-full rounded-lg border px-3 py-2"
                  value={itemDraft.qty}
                  onChange={(e) =>
                    setItemDraft((s) => ({
                      ...s,
                      qty: Number(e.target.value),
                    }))
                  }
                />
              </label>
              <label className="block">
                <span className="block text-sm mb-1">
                  {t.itemModal.price}
                </span>
                <input
                  type="number"
                  step="0.01"
                  className="w-full rounded-lg border px-3 py-2"
                  value={itemDraft.price}
                  onChange={(e) =>
                    setItemDraft((s) => ({
                      ...s,
                      price: Number(e.target.value),
                    }))
                  }
                />
              </label>
              <label className="block col-span-2">
                <span className="block text-sm mb-1">
                  {t.itemModal.expiry}
                </span>
                <input
                  type="date"
                  className="w-full rounded-lg border px-3 py-2"
                  value={itemDraft.expiryDate}
                  onChange={(e) =>
                    setItemDraft((s) => ({
                      ...s,
                      expiryDate: e.target.value,
                    }))
                  }
                />
              </label>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setShowItemModal(false)}
                className="rounded-lg border px-3 py-2"
              >
                {t.itemModal.cancel}
              </button>
              <button
                onClick={addToCart}
                className="rounded-lg bg-emerald-600 text-white px-3 py-2 hover:bg-emerald-700"
              >
                {t.itemModal.add}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}