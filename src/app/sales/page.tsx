"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

/** ===== Types ===== */
type Depot = { id: string; name: string };
type Product = {
  id: string;
  code: string;
  name: string;
  barcode: string;
  stockQty: number;
  salePrice: number;
  active: boolean;
};
type SaleItem = {
  id: string;
  productId: string;
  qty: number;
  price: number;
  product: { id: string; code: string; name: string; barcode: string };
};
type Sale = {
  id: string;
  docNo: string;
  date: string;
  depotId: string;
  items: SaleItem[];
  totalAmount: number;
  itemsCount: number;
};

type Refund = {
  id: string;
  docNo: string;
  originalSaleDocNo: string;
  date: string;
  depotId: string;
  items: SaleItem[];
  totalAmount: number;
  itemsCount: number;
  cancelledBy: string;
  cancelledByUser: {
    id: string;
    fullName: string;
    username: string;
  };
};

type CollectionRow = {
  id: string;
  productId: string;
  code: string;
  name: string;
  barcode: string;
  price: number;
  total: number;
  saleDocNo: string;
  saleDate: string;
  qty: number;
};

/** ===== Constants ===== */
const PANEL_PAGE_SIZE = 20;
const MODAL_PAGE_SIZE = 20;
const COLLECTION_PAGE_SIZE = 20;

/** Tarih yardımcıları */
const fmtDateInput = (d: Date) => d.toISOString().slice(0, 10);
const todayStr = () => fmtDateInput(new Date());
const fmtDateTimeLocal = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
};
const money = (n: number) =>
  new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(n);

/** ===== i18n ===== */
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
    },
    header: {
      title: "ECZANE • Satış Modülü",
      invoices: "Faturalar",
      collections: "Tahsilat Listesi",
      refunds: "İadeler",
      modules: "Modüllere Git",
      logout: "Çıkış Yap",
    },
    products: {
      searchPlaceholder: "Ürün ara (en az 2 harf / barkod / kod)…",
      code: "Kodu",
      name: "Adı",
      barcode: "Barkod",
      stock: "Kalan",
      price: "Fiyat",
      add: "Ekle",
      refresh: "Yenile",
      pageInfo: "Sayfa: {page} / {totalPages}",
      listInfo: "Liste: {count} • Sayfa {page}/{totalPages}",
      loading: "Ürünler yükleniyor…",
      noRecords: "Kayıt yok",
      refreshing: "Yenileniyor…",
    },
    cart: {
      title: "Sepet",
      itemsCount: "{count} ürün",
      empty: "Sepet boş",
      product: "Adı",
      qty: "Adet",
      price: "Fiyat",
      total: "Toplam",
      delete: "Sil",
      saleTotal: "Toplam Satış",
      items: "adet",
      received: "Alınan Para",
      change: "Para Üstü",
      deficit: "Eksik: {amount}",
      save: "Satışı Kaydet",
      saving: "Kaydediliyor…",
    },
    invoices: {
      lastTitle: "Son Faturalar",
      dateTitle: "Faturalar (Tarih Bazlı)",
      docNo: "Belge No",
      dateTime: "Tarih/Saat",
      amount: "Tutar",
      itemsCount: "Ürün",
      pdf: "PDF",
      delete: "Sil",
      total: "Toplam: {count} fatura",
      expand: "Detay",
      product: "Ürün",
      qty: "Adet",
      price: "Fiyat",
      lineTotal: "Tutar",
      noItems: "Kalem yok",
      loading: "Yükleniyor…",
      noRecords: "Kayıt yok",
      deleteConfirm: '"{docNo}" numaralı faturayı silmek istediğinizden emin misiniz?',
      deleteItemConfirm: "Bu kalemi silmek istiyor musunuz?",
      deleteError: "Fatura silinemedi: {error}",
      deleteItemError: "Kalem silinemedi: {error}",
      deleteSuccess: "Fatura başarıyla silindi.",
    },
    refunds: {
      title: "İadeler (Silinen Faturalar)",
      docNo: "Fiş No",
      originalDocNo: "Orijinal Fiş",
      dateTime: "Tarih/Saat",
      amount: "Tutar",
      itemsCount: "Ürün",
      cancelledBy: "İptal Eden",
      loading: "İadeler yükleniyor…",
      noRecords: "İade kaydı bulunamadı",
    },
    collections: {
      title: "Tahsilat Listesi",
      subtitle: "Tarih / saat + kullanıcı bazlı, ürün satırları ve genel toplam.",
      startDate: "Başlangıç Tarih/Saat",
      endDate: "Bitiş Tarih/Saat",
      user: "Kullanıcı (Vezne)",
      allUsers: "Tüm Kullanıcılar",
      code: "Kodu",
      name: "Adı",
      barcode: "Barkod",
      qty: "Adet",
      price: "Fiyat",
      total: "Toplam Fiyat",
      totalRows: "Toplam Satır: {count}",
      grandTotal: "Genel Toplam: {amount}",
      pdf: "PDF Tahsilat",
      loading: "Tahsilat listesi yükleniyor…",
      noRecords: "Kayıt yok",
      pageInfo: "Sayfa {page}/{totalPages} • Toplam Satır: {count}",
    },
    filters: {
      startDate: "Başlangıç",
      endDate: "Bitiş",
      today: "Bugün",
      last7: "Son 7 Gün",
      last30: "Son 30 Gün",
      thisMonth: "Bu Ay",
      search: "Sorgula",
      searching: "Sorgulanıyor…",
      total: "Toplam: {count}",
      pdfExport: "PDF Al",
    },
    alerts: {
      noDepot: "Depo seçilmedi.",
      emptyCart: "Sepet boş.",
      insufficientStock: "Bu üründe stok yok.",
      stockExceeded: "Stok yetersiz. Kalan: {stock}",
      receivedLess: "Alınan para toplamdan düşük görünüyor.\nEksik: {amount}\nYine de kaydedilsin mi?",
      saveError: "Kaydedilemedi: {error}",
      saveSuccess: "Satış kaydedildi.",
    },
    modals: {
      close: "Kapat",
    },
  },
  en: {
    depot: {
      selectLabel: "Select Depot",
      selectPlaceholder: "— Select a depot —",
    },
    header: {
      title: "PHARMACY • Sales Module",
      invoices: "Invoices",
      collections: "Collections List",
      refunds: "Refunds",
      modules: "Go to Modules",
      logout: "Logout",
    },
    products: {
      searchPlaceholder: "Search product (min. 2 chars / barcode / code)…",
      code: "Code",
      name: "Name",
      barcode: "Barcode",
      stock: "Stock",
      price: "Price",
      add: "Add",
      refresh: "Refresh",
      pageInfo: "Page: {page} / {totalPages}",
      listInfo: "List: {count} • Page {page}/{totalPages}",
      loading: "Loading products…",
      noRecords: "No records",
      refreshing: "Refreshing…",
    },
    cart: {
      title: "Cart",
      itemsCount: "{count} items",
      empty: "Cart is empty",
      product: "Product",
      qty: "Qty",
      price: "Price",
      total: "Total",
      delete: "Delete",
      saleTotal: "Total Sale",
      items: "items",
      received: "Received Amount",
      change: "Change",
      deficit: "Deficit: {amount}",
      save: "Save Sale",
      saving: "Saving…",
    },
    invoices: {
      lastTitle: "Last Invoices",
      dateTitle: "Invoices (Date Based)",
      docNo: "Doc No",
      dateTime: "Date/Time",
      amount: "Amount",
      itemsCount: "Items",
      pdf: "PDF",
      delete: "Delete",
      total: "Total: {count} invoices",
      expand: "Details",
      product: "Product",
      qty: "Qty",
      price: "Price",
      lineTotal: "Amount",
      noItems: "No items",
      loading: "Loading…",
      noRecords: "No records",
      deleteConfirm: 'Are you sure you want to delete invoice "{docNo}"?',
      deleteItemConfirm: "Do you want to delete this item?",
      deleteError: "Invoice could not be deleted: {error}",
      deleteItemError: "Item could not be deleted: {error}",
      deleteSuccess: "Invoice deleted successfully.",
    },
    refunds: {
      title: "Refunds (Deleted Invoices)",
      docNo: "Refund No",
      originalDocNo: "Original Doc",
      dateTime: "Date/Time",
      amount: "Amount",
      itemsCount: "Items",
      cancelledBy: "Cancelled By",
      loading: "Loading refunds…",
      noRecords: "No refund records found",
    },
    collections: {
      title: "Collections List",
      subtitle: "Date/time + user based, product lines and grand total.",
      startDate: "Start Date/Time",
      endDate: "End Date/Time",
      user: "User (Cashier)",
      allUsers: "All Users",
      code: "Code",
      name: "Name",
      barcode: "Barcode",
      qty: "Qty",
      price: "Price",
      total: "Total Price",
      totalRows: "Total Rows: {count}",
      grandTotal: "Grand Total: {amount}",
      pdf: "PDF Collections",
      loading: "Loading collections list…",
      noRecords: "No records",
      pageInfo: "Page {page}/{totalPages} • Total Rows: {count}",
    },
    filters: {
      startDate: "Start",
      endDate: "End",
      today: "Today",
      last7: "Last 7 Days",
      last30: "Last 30 Days",
      thisMonth: "This Month",
      search: "Search",
      searching: "Searching…",
      total: "Total: {count}",
      pdfExport: "PDF Export",
    },
    alerts: {
      noDepot: "Depot not selected.",
      emptyCart: "Cart is empty.",
      insufficientStock: "This product is out of stock.",
      stockExceeded: "Insufficient stock. Remaining: {stock}",
      receivedLess: "Received amount is less than total.\nDeficit: {amount}\nSave anyway?",
      saveError: "Could not save: {error}",
      saveSuccess: "Sale saved successfully.",
    },
    modals: {
      close: "Close",
    },
  },
  fr: {
    depot: {
      selectLabel: "Sélectionner un dépôt",
      selectPlaceholder: "— Choisissez un dépôt —",
    },
    header: {
      title: "PHARMACIE • Module de Vente",
      invoices: "Factures",
      collections: "Liste des Encaissements",
      refunds: "Remboursements",
      modules: "Aller aux Modules",
      logout: "Déconnexion",
    },
    products: {
      searchPlaceholder: "Rechercher un produit (min. 2 caractères / code-barres / code)…",
      code: "Code",
      name: "Nom",
      barcode: "Code-barres",
      stock: "Stock",
      price: "Prix",
      add: "Ajouter",
      refresh: "Actualiser",
      pageInfo: "Page : {page} / {totalPages}",
      listInfo: "Liste : {count} • Page {page}/{totalPages}",
      loading: "Chargement des produits…",
      noRecords: "Aucun enregistrement",
      refreshing: "Actualisation…",
    },
    cart: {
      title: "Panier",
      itemsCount: "{count} articles",
      empty: "Panier vide",
      product: "Produit",
      qty: "Qté",
      price: "Prix",
      total: "Total",
      delete: "Supprimer",
      saleTotal: "Vente Totale",
      items: "articles",
      received: "Montant Reçu",
      change: "Monnaie",
      deficit: "Déficit : {amount}",
      save: "Enregistrer la Vente",
      saving: "Enregistrement…",
    },
    invoices: {
      lastTitle: "Dernières Factures",
      dateTitle: "Factures (Par Date)",
      docNo: "N° Doc",
      dateTime: "Date/Heure",
      amount: "Montant",
      itemsCount: "Articles",
      pdf: "PDF",
      delete: "Supprimer",
      total: "Total : {count} factures",
      expand: "Détails",
      product: "Produit",
      qty: "Qté",
      price: "Prix",
      lineTotal: "Montant",
      noItems: "Aucun article",
      loading: "Chargement…",
      noRecords: "Aucun enregistrement",
      deleteConfirm: 'Voulez-vous vraiment supprimer la facture "{docNo}" ?',
      deleteItemConfirm: "Voulez-vous supprimer cet article ?",
      deleteError: "La facture n'a pas pu être supprimée : {error}",
      deleteItemError: "L'article n'a pas pu être supprimé : {error}",
      deleteSuccess: "Facture supprimée avec succès.",
    },
    refunds: {
      title: "Remboursements (Factures Supprimées)",
      docNo: "N° Remboursement",
      originalDocNo: "Document Original",
      dateTime: "Date/Heure",
      amount: "Montant",
      itemsCount: "Articles",
      cancelledBy: "Annulé Par",
      loading: "Chargement des remboursements…",
      noRecords: "Aucun remboursement trouvé",
    },
    collections: {
      title: "Liste des Encaissements",
      subtitle: "Date/heure + par utilisateur, lignes de produits et total général.",
      startDate: "Date/Heure de Début",
      endDate: "Date/Heure de Fin",
      user: "Utilisateur (Caisse)",
      allUsers: "Tous les Utilisateurs",
      code: "Code",
      name: "Nom",
      barcode: "Code-barres",
      qty: "Qté",
      price: "Prix",
      total: "Prix Total",
      totalRows: "Lignes Total : {count}",
      grandTotal: "Total Général : {amount}",
      pdf: "PDF Encaissements",
      loading: "Chargement de la liste…",
      noRecords: "Aucun enregistrement",
      pageInfo: "Page {page}/{totalPages} • Lignes Total : {count}",
    },
    filters: {
      startDate: "Début",
      endDate: "Fin",
      today: "Aujourd'hui",
      last7: "7 Derniers Jours",
      last30: "30 Derniers Jours",
      thisMonth: "Ce Mois",
      search: "Rechercher",
      searching: "Recherche…",
      total: "Total : {count}",
      pdfExport: "PDF Export",
    },
    alerts: {
      noDepot: "Dépôt non sélectionné.",
      emptyCart: "Le panier est vide.",
      insufficientStock: "Ce produit est en rupture de stock.",
      stockExceeded: "Stock insuffisant. Restant : {stock}",
      receivedLess: "Le montant reçu est inférieur au total.\nDéficit : {amount}\nEnregistrer quand même ?",
      saveError: "Impossible d'enregistrer : {error}",
      saveSuccess: "Vente enregistrée avec succès.",
    },
    modals: {
      close: "Fermer",
    },
  },
  ar: {
    depot: {
      selectLabel: "اختر المخزن",
      selectPlaceholder: "— اختر مخزناً —",
    },
    header: {
      title: "صيدلية • وحدة المبيعات",
      invoices: "الفواتير",
      collections: "قائمة التحصيل",
      refunds: "المرتجعات",
      modules: "الذهاب إلى الوحدات",
      logout: "تسجيل الخروج",
    },
    products: {
      searchPlaceholder: "ابحث عن منتج (حرفين على الأقل / باركود / كود)…",
      code: "الكود",
      name: "الاسم",
      barcode: "الباركود",
      stock: "المخزون",
      price: "السعر",
      add: "إضافة",
      refresh: "تحديث",
      pageInfo: "الصفحة: {page} / {totalPages}",
      listInfo: "القائمة: {count} • الصفحة {page}/{totalPages}",
      loading: "جارٍ تحميل المنتجات…",
      noRecords: "لا توجد سجلات",
      refreshing: "جارٍ التحديث…",
    },
    cart: {
      title: "عربة التسوق",
      itemsCount: "{count} عنصر",
      empty: "عربة التسوق فارغة",
      product: "المنتج",
      qty: "الكمية",
      price: "السعر",
      total: "المجموع",
      delete: "حذف",
      saleTotal: "إجمالي البيع",
      items: "عناصر",
      received: "المبلغ المستلم",
      change: "الباقي",
      deficit: "النقص: {amount}",
      save: "حفظ البيع",
      saving: "جارٍ الحفظ…",
    },
    invoices: {
      lastTitle: "آخر الفواتير",
      dateTitle: "الفواتير (حسب التاريخ)",
      docNo: "رقم المستند",
      dateTime: "التاريخ/الوقت",
      amount: "المبلغ",
      itemsCount: "المنتجات",
      pdf: "PDF",
      delete: "حذف",
      total: "الإجمالي: {count} فاتورة",
      expand: "التفاصيل",
      product: "المنتج",
      qty: "الكمية",
      price: "السعر",
      lineTotal: "المبلغ",
      noItems: "لا توجد عناصر",
      loading: "جارٍ التحميل…",
      noRecords: "لا توجد سجلات",
      deleteConfirm: 'هل أنت متأكد من رغبتك في حذف الفاتورة "{docNo}"؟',
      deleteItemConfirm: "هل تريد حذف هذا العنصر؟",
      deleteError: "تعذر حذف الفاتورة: {error}",
      deleteItemError: "تعذر حذف العنصر: {error}",
      deleteSuccess: "تم حذف الفاتورة بنجاح.",
    },
    refunds: {
      title: "المرتجعات (الفواتير المحذوفة)",
      docNo: "رقم الإرجاع",
      originalDocNo: "المستند الأصلي",
      dateTime: "التاريخ/الوقت",
      amount: "المبلغ",
      itemsCount: "المنتجات",
      cancelledBy: "ألغى بواسطة",
      loading: "جارٍ تحميل المرتجعات…",
      noRecords: "لم يتم العثور على سجلات مرتجعات",
    },
    collections: {
      title: "قائمة التحصيل",
      subtitle: "تاريخ/وقت + حسب المستخدم، بنود المنتجات والمجموع الكلي.",
      startDate: "تاريخ/وقت البدء",
      endDate: "تاريخ/وقت الانتهاء",
      user: "المستخدم (الخزنة)",
      allUsers: "جميع المستخدمين",
      code: "الكود",
      name: "الاسم",
      barcode: "الباركود",
      qty: "الكمية",
      price: "السعر",
      total: "السعر الإجمالي",
      totalRows: "إجمالي الصفوف: {count}",
      grandTotal: "المجموع الكلي: {amount}",
      pdf: "PDF التحصيل",
      loading: "جارٍ تحميل قائمة التحصيل…",
      noRecords: "لا توجد سجلات",
      pageInfo: "الصفحة {page}/{totalPages} • إجمالي الصفوف: {count}",
    },
    filters: {
      startDate: "البداية",
      endDate: "النهاية",
      today: "اليوم",
      last7: "آخر 7 أيام",
      last30: "آخر 30 يوم",
      thisMonth: "هذا الشهر",
      search: "بحث",
      searching: "جارٍ البحث…",
      total: "الإجمالي: {count}",
      pdfExport: "تصدير PDF",
    },
    alerts: {
      noDepot: "لم يتم اختيار مخزن.",
      emptyCart: "عربة التسوق فارغة.",
      insufficientStock: "هذا المنتج غير متوفر في المخزون.",
      stockExceeded: "المخزون غير كاف. المتبقي: {stock}",
      receivedLess: "المبلغ المستلم أقل من الإجمالي.\nالنقص: {amount}\nهل تريد الحفظ على أي حال؟",
      saveError: "تعذر الحفظ: {error}",
      saveSuccess: "تم حفظ البيع بنجاح.",
    },
    modals: {
      close: "إغلاق",
    },
  },
} as const;

export default function SalesPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const userRole = (session?.user as any)?.role;

  // Dil state'i
  const [lang, setLang] = useState<Lang>("tr");

  useEffect(() => {
    setLang(getInitialLang());
  }, []);

  const t = tMap[lang];

  // Dil değiştirme fonksiyonu
  const changeLanguage = (newLang: Lang) => {
    setLang(newLang);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("lang", newLang);
    }
  };

  /** Header / Depo */
  const [depots, setDepots] = useState<Depot[]>([]);
  const [depotId, setDepotId] = useState("");

  /** Ürün arama/listesi */
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<Product[]>([]);
  const [productPage, setProductPage] = useState(1);
  const [productTotalPages, setProductTotalPages] = useState(1);
  const [refreshing, setRefreshing] = useState(false);

  /** Sepet */
  const [cart, setCart] = useState<
    { productId: string; code: string; name: string; barcode: string; qty: number; price: number }[]
  >([]);

  /** Ödeme alanı */
  const [receivedText, setReceivedText] = useState("");

  /** Son Faturalar */
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [invoices, setInvoices] = useState<Sale[]>([]);
  const [page, setPage] = useState(1);

  /** Kaydet state */
  const [saving, setSaving] = useState(false);

  /** Faturalar Modal */
  const [showInvoicesModal, setShowInvoicesModal] = useState(false);
  const [rangeStart, setRangeStart] = useState<string>(todayStr());
  const [rangeEnd, setRangeEnd] = useState<string>(todayStr());
  const [rangeLoading, setRangeLoading] = useState(false);
  const [rangePage, setRangePage] = useState(1);
  const [rangeTotalPages, setRangeTotalPages] = useState(1);
  const [rangeTotalCount, setRangeTotalCount] = useState(0);
  const [selectedFilter, setSelectedFilter] = useState<string>("bugun");
  const [rangeInvoices, setRangeInvoices] = useState<Sale[]>([]);
  const [rangeServerPaged, setRangeServerPaged] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  /** İadeler Modal */
  const [showRefundsModal, setShowRefundsModal] = useState(false);
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [refundsLoading, setRefundsLoading] = useState(false);
  const [refundsPage, setRefundsPage] = useState(1);
  const [refundsTotalPages, setRefundsTotalPages] = useState(1);
  const [refundsTotalCount, setRefundsTotalCount] = useState(0);
  const [refundsRangeStart, setRefundsRangeStart] = useState<string>(todayStr());
  const [refundsRangeEnd, setRefundsRangeEnd] = useState<string>(todayStr());
  const [refundsSelectedFilter, setRefundsSelectedFilter] = useState<string>("bugun");
  const [refundsServerPaged, setRefundsServerPaged] = useState(false);
  const [expandedRefunds, setExpandedRefunds] = useState<Record<string, boolean>>({});

  /** Tahsilat Listesi Modal */
  const [showCollectionsModal, setShowCollectionsModal] = useState(false);
  const [collectionStart, setCollectionStart] = useState<string>(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return fmtDateTimeLocal(d);
  });
  const [collectionEnd, setCollectionEnd] = useState<string>(() => fmtDateTimeLocal(new Date()));
  const [collectionUserId, setCollectionUserId] = useState<string>("ALL");
  const [collectionRows, setCollectionRows] = useState<CollectionRow[]>([]);
  const [collectionLoading, setCollectionLoading] = useState(false);
  const [collectionPage, setCollectionPage] = useState(1);
  const [collectionTotalPages, setCollectionTotalPages] = useState(1);
  const [collectionTotalCount, setCollectionTotalCount] = useState(0);
  const [collectionGrandTotal, setCollectionGrandTotal] = useState(0);
  const [cashierUsers, setCashierUsers] = useState<
    { id: string; fullName: string; username: string }[]
  >([]);

  const exportUrl =
    depotId && rangeStart && rangeEnd
      ? `/api/sale/export?depotId=${encodeURIComponent(
          depotId,
        )}&start=${encodeURIComponent(rangeStart)}&end=${encodeURIComponent(rangeEnd)}`
      : "";

  const collectionsExportUrl =
    depotId && collectionStart && collectionEnd
      ? `/api/sale/collections/export?depotId=${encodeURIComponent(
          depotId,
        )}&start=${encodeURIComponent(collectionStart)}&end=${encodeURIComponent(collectionEnd)}${
          collectionUserId && collectionUserId !== "ALL"
            ? `&userId=${encodeURIComponent(collectionUserId)}`
            : ""
        }`
      : "";

  /** ilk depolar - sadece bilgi amaçlı */
  useEffect(() => {
    (async () => {
      const res = await fetch("/api/depot?status=Aktif");
      const data = (await res.json()) as any[];
      setDepots(data.map((d) => ({ id: d.id, name: d.name })));
      // İlk depoyu otomatik seç
      if (data.length > 0) {
        setDepotId(data[0].id);
      }
    })();
  }, []);

  /** Tahsilat için kullanıcı listesi */
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/users", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        const list =
          (data || []).map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            username: u.username,
          })) ?? [];
        setCashierUsers(list);
      } catch (err) {
        console.warn("Kullanıcı listesi alınamadı (tahsilat için):", err);
      }
    })();
  }, []);

  /** depo değişince reset + load */
  useEffect(() => {
    if (!depotId) {
      setRows([]);
      setCart([]);
      setInvoices([]);
      setPage(1);
      return;
    }
    void loadProducts(1);
    void loadLastInvoices(1);
  }, [depotId]);

  /** ürünler - depo filtresi kaldırıldı */
  const loadProducts = async (nextPage = 1) => {
    setLoading(true);
    const p = new URLSearchParams();
    p.set("status", "Aktif");
    p.set("page", String(nextPage));
    p.set("pageSize", "20");
    if (q.trim().length >= 2) p.set("q", q.trim());

    const res = await fetch(`/api/product?${p.toString()}`, { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      const data = Array.isArray(json.items) ? json.items : Array.isArray(json) ? json : [];
      setRows(
        data.map((d: any) => ({
          id: d.id,
          code: d.code,
          name: d.name,
          barcode: d.barcode,
          stockQty: Number(d.stockQty || 0),
          salePrice: Number(d.salePrice || 0),
          active: !!d.active,
        })),
      );
      setProductTotalPages(Number(json.totalPages || 1));
      setProductPage(Number(json.page || nextPage));
    } else {
      setRows([]);
      setProductTotalPages(1);
      setProductPage(1);
    }
    setLoading(false);
  };

  /** Manuel yenileme */
  const manualRefresh = async () => {
    setRefreshing(true);
    try {
      await loadProducts(productPage);
    } finally {
      setRefreshing(false);
    }
  };

  /** arama debounce */
  useEffect(() => {
    const t = setTimeout(() => {
      void loadProducts(1);
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  /** SON 50 — sağ panel */
  async function loadLastInvoices(nextPage = 1) {
    if (!depotId) return;
    setInvoiceLoading(true);
    const p = new URLSearchParams({
      depotId,
      scope: "last50",
      page: String(nextPage),
      pageSize: "50",
    });
    const res = await fetch(`/api/sale/list?${p.toString()}`, { cache: "no-store" });

    if (res.ok) {
      const json = await res.json();
      const list: Sale[] = Array.isArray(json.items) ? json.items : Array.isArray(json) ? json : [];
      setInvoices(list);
      setPage(Math.max(1, Math.min(nextPage, Math.max(1, Math.ceil(list.length / PANEL_PAGE_SIZE)))));
    } else {
      setInvoices([]);
      setPage(1);
    }
    setInvoiceLoading(false);
  }

  /** Tarih bazlı — modal */
  const loadInvoicesByRange = async (nextPage = 1) => {
    if (!depotId || !rangeStart || !rangeEnd) return;
    setRangeLoading(true);

    const p = new URLSearchParams({
      depotId,
      start: rangeStart,
      end: rangeEnd,
      page: String(nextPage),
      pageSize: String(MODAL_PAGE_SIZE),
    });

    const res = await fetch(`/api/sale/list?${p.toString()}`, { cache: "no-store" });

    if (res.ok) {
      const j: any = await res.json().catch(() => ({}));
      const list: Sale[] = Array.isArray(j?.items) ? j.items : Array.isArray(j) ? j : [];

      const serverPaged =
        Number.isFinite(j?.totalPages) ||
        (Number.isFinite(j?.totalCount) && Number(j.totalCount) > list.length);

      setRangeServerPaged(!!serverPaged);

      if (serverPaged) {
        const totalCount = Number(j.totalCount || list.length || 0);
        const totalPages =
          Number(j.totalPages) || Math.max(1, Math.ceil(totalCount / MODAL_PAGE_SIZE));

        setRangeInvoices(list);
        setRangeTotalCount(totalCount);
        setRangeTotalPages(totalPages);
        setRangePage(Math.min(nextPage, totalPages));
      } else {
        const totalCount = list.length;
        const totalPages = Math.max(1, Math.ceil(totalCount / MODAL_PAGE_SIZE));

        setRangeInvoices(list);
        setRangeTotalCount(totalCount);
        setRangeTotalPages(totalPages);
        setRangePage(Math.min(nextPage, totalPages));
      }
    } else {
      setRangeInvoices([]);
      setRangeTotalPages(1);
      setRangePage(1);
      setRangeTotalCount(0);
      setRangeServerPaged(false);
    }
    setRangeLoading(false);
  };

  /** Tarih bazlı iadeleri yükle */
  const loadRefundsByRange = async (nextPage = 1) => {
    if (!depotId || !refundsRangeStart || !refundsRangeEnd) return;
    setRefundsLoading(true);

    const p = new URLSearchParams({
      depotId,
      start: refundsRangeStart,
      end: refundsRangeEnd,
      page: String(nextPage),
      pageSize: String(MODAL_PAGE_SIZE),
    });

    try {
      const res = await fetch(`/api/sale/refunds?${p.toString()}`, {
        cache: "no-store",
      });

      if (res.ok) {
        const data = await res.json();
        const refundsList: Refund[] = data.refunds || [];

        const serverPaged =
          Number.isFinite(data?.totalPages) ||
          (Number.isFinite(data?.totalCount) && Number(data.totalCount) > refundsList.length);

        setRefundsServerPaged(!!serverPaged);

        if (serverPaged) {
          const totalCount = Number(data.totalCount || refundsList.length || 0);
          const totalPages =
            Number(data.totalPages) || Math.max(1, Math.ceil(totalCount / MODAL_PAGE_SIZE));

          setRefunds(refundsList);
          setRefundsTotalCount(totalCount);
          setRefundsTotalPages(totalPages);
          setRefundsPage(Math.min(nextPage, totalPages));
        } else {
          const totalCount = refundsList.length;
          const totalPages = Math.max(1, Math.ceil(totalCount / MODAL_PAGE_SIZE));

          setRefunds(refundsList);
          setRefundsTotalCount(totalCount);
          setRefundsTotalPages(totalPages);
          setRefundsPage(Math.min(nextPage, totalPages));
        }
      } else {
        setRefunds([]);
        setRefundsTotalPages(1);
        setRefundsPage(1);
        setRefundsTotalCount(0);
        setRefundsServerPaged(false);
      }
    } catch (error) {
      console.error("İadeler yüklenirken hata:", error);
      setRefunds([]);
      setRefundsTotalPages(1);
      setRefundsPage(1);
      setRefundsTotalCount(0);
    }
    setRefundsLoading(false);
  };

  /** Tahsilat Listesi - API çağrısı */
  const loadCollections = async (nextPage = 1) => {
    if (!depotId || !collectionStart || !collectionEnd) return;
    setCollectionLoading(true);
    try {
      const p = new URLSearchParams({
        depotId,
        start: collectionStart,
        end: collectionEnd,
        page: String(nextPage),
        pageSize: String(COLLECTION_PAGE_SIZE),
      });
      if (collectionUserId && collectionUserId !== "ALL") {
        p.set("userId", collectionUserId);
      }

      const res = await fetch(`/api/sale/collections?${p.toString()}`, {
        cache: "no-store",
      });

      if (!res.ok) {
        setCollectionRows([]);
        setCollectionTotalCount(0);
        setCollectionTotalPages(1);
        setCollectionGrandTotal(0);
        setCollectionPage(1);
        return;
      }

      const j: any = await res.json().catch(() => ({}));
      const list: CollectionRow[] = (j.items || []).map((it: any) => ({
        id: it.id,
        productId: it.productId,
        code: it.productCode,
        name: it.productName,
        barcode: it.productBarcode,
        price: Number(it.price || 0),
        total: Number(it.total || 0),
        saleDocNo: it.saleDocNo,
        saleDate: it.saleDate,
        qty: Number(it.qty || 0),
      }));

      const totalCount = Number(j.totalCount || list.length || 0);
      const totalPages =
        Number(j.totalPages) ||
        Math.max(1, Math.ceil(totalCount / COLLECTION_PAGE_SIZE));
      const grandTotal = Number(j.grandTotal || 0);

      setCollectionRows(list);
      setCollectionTotalCount(totalCount);
      setCollectionTotalPages(totalPages);
      setCollectionGrandTotal(grandTotal);
      setCollectionPage(j.page || nextPage);
    } catch (err) {
      console.error("Tahsilat listesi yüklenirken hata:", err);
      setCollectionRows([]);
      setCollectionTotalCount(0);
      setCollectionTotalPages(1);
      setCollectionGrandTotal(0);
      setCollectionPage(1);
    } finally {
      setCollectionLoading(false);
    }
  };

  /** İadeler modal hızlı filtre */
  const applyRefundsFilter = (filterType: string) => {
    setRefundsSelectedFilter(filterType);
    const now = new Date();
    switch (filterType) {
      case "bugun":
        setRefundsRangeStart(todayStr());
        setRefundsRangeEnd(todayStr());
        break;
      case "son7": {
        const sevenDaysAgo = new Date(now);
        sevenDaysAgo.setDate(now.getDate() - 6);
        setRefundsRangeStart(fmtDateInput(sevenDaysAgo));
        setRefundsRangeEnd(todayStr());
        break;
      }
      case "son30": {
        const thirtyDaysAgo = new Date(now);
        thirtyDaysAgo.setDate(now.getDate() - 29);
        setRefundsRangeStart(fmtDateInput(thirtyDaysAgo));
        setRefundsRangeEnd(todayStr());
        break;
      }
      case "ay": {
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        setRefundsRangeStart(fmtDateInput(firstDayOfMonth));
        setRefundsRangeEnd(todayStr());
        break;
      }
    }
    setTimeout(() => void loadRefundsByRange(1), 0);
  };

  /** Faturalar modal hızlı filtre */
  const applyFilter = (filterType: string) => {
    setSelectedFilter(filterType);
    const now = new Date();
    switch (filterType) {
      case "bugun":
        setRangeStart(todayStr());
        setRangeEnd(todayStr());
        break;
      case "son7": {
        const sevenDaysAgo = new Date(now);
        sevenDaysAgo.setDate(now.getDate() - 6);
        setRangeStart(fmtDateInput(sevenDaysAgo));
        setRangeEnd(todayStr());
        break;
      }
      case "son30": {
        const thirtyDaysAgo = new Date(now);
        thirtyDaysAgo.setDate(now.getDate() - 29);
        setRangeStart(fmtDateInput(thirtyDaysAgo));
        setRangeEnd(todayStr());
        break;
      }
      case "ay": {
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        setRangeStart(fmtDateInput(firstDayOfMonth));
        setRangeEnd(todayStr());
        break;
      }
    }
    setTimeout(() => void loadInvoicesByRange(1), 0);
  };

  /** Silme */
  const deleteSale = async (saleId: string, docNo: string) => {
    if (!confirm(t.invoices.deleteConfirm.replace("{docNo}", docNo))) return;
    const res = await fetch(`/api/sale/${saleId}`, { method: "DELETE" });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      alert(t.invoices.deleteError.replace("{error}", err?.error || res.status));
      return;
    }
    alert(t.invoices.deleteSuccess);
    await loadLastInvoices(1);
    if (showInvoicesModal) await loadInvoicesByRange(rangeServerPaged ? rangePage : 1);
    await loadProducts(productPage);
  };

  const deleteSaleItemInline = async (saleId: string, itemId: string) => {
    if (!confirm(t.invoices.deleteItemConfirm)) return;
    const res = await fetch(`/api/sale/${saleId}/item/${itemId}`, { method: "DELETE" });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      alert(t.invoices.deleteItemError.replace("{error}", err?.error || res.status));
      return;
    }
    await loadInvoicesByRange(rangeServerPaged ? rangePage : 1);
    await loadLastInvoices(page);
    await loadProducts(productPage);
  };

  /** Sepet */
  const addToCart = (p: Product) => {
    if (p.stockQty <= 0) return alert(t.alerts.insufficientStock);
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.productId === p.id);
      const inCartQty = idx >= 0 ? prev[idx].qty : 0;
      if (inCartQty + 1 > p.stockQty) {
        alert(t.alerts.stockExceeded.replace("{stock}", String(p.stockQty)));
        return prev;
      }
      if (idx === -1)
        return [
          ...prev,
          { productId: p.id, code: p.code, name: p.name, barcode: p.barcode, qty: 1, price: p.salePrice },
        ];
      const copy = prev.slice();
      copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 };
      return copy;
    });
  };
  const changeQty = (productId: string, nextQty: number) => {
    const row = rows.find((r) => r.id === productId);
    if (!row) return;
    if (nextQty < 1) nextQty = 1;
    if (nextQty > row.stockQty) {
      alert(t.alerts.stockExceeded.replace("{stock}", String(row.stockQty)));
      nextQty = row.stockQty;
    }
    setCart((prev) => prev.map((c) => (c.productId === productId ? { ...c, qty: nextQty } : c)));
  };
  const removeFromCart = (productId: string) =>
    setCart((p) => p.filter((x) => x.productId !== productId));

  /** Toplamlar */
  const totals = useMemo(() => {
    const totalQty = cart.reduce((a, b) => a + b.qty, 0);
    const totalAmount = cart.reduce((a, b) => a + b.qty * b.price, 0);
    return { totalQty, totalAmount };
  }, [cart]);

  /** Ödeme */
  const received = Number(receivedText.replace(",", ".") || 0);
  const changeAmt = Math.max(0, received - totals.totalAmount);
  const deficitAmt = Math.max(0, totals.totalAmount - received);

  /** Satışı Kaydet */
  const saveSale = async () => {
    if (!depotId) return alert(t.alerts.noDepot);
    if (cart.length === 0) return alert(t.alerts.emptyCart);
    if (receivedText && deficitAmt > 0) {
      const ok = confirm(t.alerts.receivedLess.replace("{amount}", money(deficitAmt)));
      if (!ok) return;
    }
    setSaving(true);
    const res = await fetch("/api/sale/list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        depotId,
        items: cart.map((c) => ({ productId: c.productId, qty: c.qty, price: c.price })),
      }),
    });

    if (!res.ok) {
      setSaving(false);
      const err = await res.json().catch(() => ({}));
      return alert(t.alerts.saveError.replace("{error}", err?.error || res.status));
    }
    setCart([]);
    setReceivedText("");
    await loadProducts(productPage);
    await loadLastInvoices(1);
    setSaving(false);
    alert(t.alerts.saveSuccess);
  };

  const toggleExpand = (s: Sale) =>
    setExpanded((e) => ({
      ...e,
      [s.id]: !e[s.id],
    }));

  /** Modal render için page satırları */
  const rangePageRows = React.useMemo(() => {
    if (rangeServerPaged) return rangeInvoices;
    const start = (rangePage - 1) * MODAL_PAGE_SIZE;
    return rangeInvoices.slice(start, start + MODAL_PAGE_SIZE);
  }, [rangeInvoices, rangePage, rangeServerPaged]);

  /** İadeler için sayfa satırları */
  const refundsPageRows = React.useMemo(() => {
    if (refundsServerPaged) return refunds;
    const start = (refundsPage - 1) * MODAL_PAGE_SIZE;
    return refunds.slice(start, start + MODAL_PAGE_SIZE);
  }, [refunds, refundsPage, refundsServerPaged]);

  const goPrevRange = () => {
    if (rangePage <= 1) return;
    if (rangeServerPaged) void loadInvoicesByRange(rangePage - 1);
    else setRangePage((p) => Math.max(1, p - 1));
  };
  const goNextRange = () => {
    if (rangePage >= (rangeTotalPages || 1)) return;
    if (rangeServerPaged) void loadInvoicesByRange(rangePage + 1);
    else setRangePage((p) => Math.min(rangeTotalPages || 1, p + 1));
  };

  /** İadeler sayfalama */
  const goPrevRefunds = () => {
    if (refundsPage <= 1) return;
    if (refundsServerPaged) void loadRefundsByRange(refundsPage - 1);
    else setRefundsPage((p) => Math.max(1, p - 1));
  };

  const goNextRefunds = () => {
    if (refundsPage >= (refundsTotalPages || 1)) return;
    if (refundsServerPaged) void loadRefundsByRange(refundsPage + 1);
    else setRefundsPage((p) => Math.min(refundsTotalPages || 1, p + 1));
  };

  /** Tahsilat sayfalama */
  const goPrevCollections = () => {
    if (collectionPage <= 1 || collectionLoading) return;
    void loadCollections(collectionPage - 1);
  };

  const goNextCollections = () => {
    if (collectionPage >= (collectionTotalPages || 1) || collectionLoading) return;
    void loadCollections(collectionPage + 1);
  };

  /** UI */
  return (
    <div 
      className={`min-h-screen bg-gradient-to-br from-purple-700 via-violet-500 to-orange-400 relative overflow-hidden ${
        lang === "ar" ? "text-right" : "text-left"
      }`}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      

      {/* ÜST BAR - Minimal */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-slate-200/60">
        <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between">
          <div className="font-semibold text-slate-700 text-lg">{t.header.title}</div>

          <div className="flex items-center gap-4">
            {/* Faturalar Butonu */}
            <button
              onClick={() => {
                setShowInvoicesModal(true);
                setSelectedFilter("bugun");
                setRangeStart(todayStr());
                setRangeEnd(todayStr());
                setTimeout(() => void loadInvoicesByRange(1), 0);
              }}
              className="flex items-center gap-2 rounded-lg bg-white border border-slate-300 hover:border-slate-400 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors duration-200 shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <span>{t.header.invoices}</span>
            </button>

            {/* Tahsilat Listesi Butonu – Herkes görebilir */}
            <button
              onClick={() => {
                setShowCollectionsModal(true);
                setCollectionPage(1);
                setTimeout(() => void loadCollections(1), 0);
              }}
              className="flex items-center gap-2 rounded-lg bg-white border border-emerald-300 hover:border-emerald-400 px-4 py-2 text-sm text-emerald-700 hover:bg-emerald-50 transition-colors duration-200 shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8c-1.657 0-3 .843-3 2.5 0 1.38 1.343 2.5 3 2.5s3 .843 3 2.5S13.657 18 12 18m0-10V4m0 14v-2"
                />
              </svg>
              <span>{t.header.collections}</span>
            </button>

            {/* İadeler Butonu - Sadece Admin görebilir */}
            {userRole === "Admin" && (
              <button
                onClick={() => {
                  setShowRefundsModal(true);
                  setRefundsSelectedFilter("bugun");
                  setRefundsRangeStart(todayStr());
                  setRefundsRangeEnd(todayStr());
                  setTimeout(() => void loadRefundsByRange(1), 0);
                }}
                className="flex items-center gap-2 rounded-lg bg-white border border-slate-300 hover:border-slate-400 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors duration-200 shadow-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                  />
                </svg>
                <span>{t.header.refunds}</span>
              </button>
            )}

            {/* Dikey Çizgi */}
            <div className="h-8 w-px bg-slate-300"></div>

            {/* Modüllere Git Butonu - Mavi Ton */}
            <button
              onClick={() => router.push("/modules")}
              className="p-3 rounded-2xl bg-gradient-to-br from-blue-500/80 to-blue-400/60 backdrop-blur-md border border-blue-300/40 text-white shadow-lg hover:scale-105 hover:bg-blue-600/70 transform transition-all duration-300 active:scale-95 flex items-center justify-center group"
              title={t.header.modules}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6 group-hover:scale-110 transition-transform duration-200"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h4a2 2 0 012 2v4a2 2 0 01-2 2h-4a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h4a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-4z"
                />
              </svg>
            </button>

            {/* Çıkış İkonu - Kırmızı Ton */}
            <button
              onClick={() => router.push("/login")}
              className="p-3 rounded-2xl bg-gradient-to-br from-red-500/80 to-red-400/60 backdrop-blur-md border border-red-300/40 text-white shadow-lg hover:scale-105 hover:bg-red-600/70 transform transition-all duration-300 active:scale-95 flex items-center justify-center group"
              title={t.header.logout}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6 group-hover:scale-110 transition-transform duration-200"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 grid grid-cols-12 gap-6">
        {/* SOL: Arama + Ürünler */}
        <section className="col-span-12 lg:col-span-7 space-y-6">
          {/* Ürün Listesi */}
          <div className="rounded-xl bg-white shadow-sm border border-slate-200 overflow-hidden">
            {/* Arama */}
            <div className="p-4 border-b border-slate-200">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t.products.searchPlaceholder}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-700 placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
              />
            </div>

            {/* Ürün sayfalama */}
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
              <div className="text-sm text-slate-600">
                {t.products.pageInfo.replace("{page}", String(productPage)).replace("{totalPages}", String(productTotalPages))}
              </div>
              <div className="flex items-center gap-1">
                <button
                  className="flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
                  onClick={() => loadProducts(Math.max(1, productPage - 1))}
                  disabled={productPage <= 1 || loading}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                <span className="text-sm text-slate-700 px-3 font-medium min-w-[60px] text-center">
                  {productPage}
                  <span className="text-slate-400">/</span>
                  {productTotalPages}
                </span>

                <button
                  className="flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
                  onClick={() => loadProducts(Math.min(productTotalPages, productPage + 1))}
                  disabled={productPage >= productTotalPages || loading}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Ürün listesi */}
            <div className="overflow-auto max-h-[60vh]">
              <table className="w-full text-sm table-fixed">
                <colgroup>
                  <col className="w-28" />
                  <col />
                  <col className="w-36" />
                  <col className="w-24" />
                  <col className="w-28" />
                  <col className="w-24" />
                </colgroup>
                <thead className="bg-slate-50/80 sticky top-0">
                  <tr className="whitespace-nowrap">
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">{t.products.code}</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">{t.products.name}</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">{t.products.barcode}</th>
                    <th className="text-right px-4 py-3 text-slate-600 font-medium">{t.products.stock}</th>
                    <th className="text-right px-4 py-3 text-slate-600 font-medium">{t.products.price}</th>
                    <th className="text-right px-4 py-3 text-slate-600 font-medium">{t.products.add}</th>
                  </tr>
                </thead>
                <tbody className="whitespace-nowrap">
                  {loading && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        <div className="flex items-center justify-center gap-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent"></div>
                          {t.products.loading}
                        </div>
                      </td>
                    </tr>
                  )}
                  {!loading &&
                    rows.map((r) => (
                      <tr
                        key={r.id}
                        className="border-t border-slate-200 hover:bg-slate-50/50 transition-colors duration-150"
                      >
                        <td className="px-4 py-3 font-mono text-slate-700 text-xs">{r.code}</td>
                        <td className="px-4 py-3 truncate text-slate-700" title={r.name}>
                          {r.name}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-600 text-xs">{r.barcode}</td>
                        <td className="px-4 py-3 text-right font-medium text-slate-700">{r.stockQty}</td>
                        <td className="px-4 py-3 text-right font-semibold text-blue-600">
                          {money(r.salePrice)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => addToCart(r)}
                            className="flex items-center gap-1 rounded-lg bg-blue-600 text-white px-3 py-1.5 hover:bg-blue-700 disabled:opacity-50 transition-colors duration-200 shadow-sm text-xs font-medium"
                            disabled={r.stockQty <= 0}
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            <span>{t.products.add}</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  {!loading && rows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                        {t.products.noRecords}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Yenile butonu */}
            <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between">
              <button
                onClick={manualRefresh}
                disabled={loading || refreshing}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-600 text-white px-3 py-1.5 text-sm hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 font-medium"
              >
                {refreshing ? (
                  <>
                    <div className="animate-spin rounded-full h-3 w-3 border-2 border-white border-t-transparent"></div>
                    {t.products.refreshing}
                  </>
                ) : (
                  <>
                    <span>↻</span>
                    {t.products.refresh}
                  </>
                )}
              </button>

              <div className="text-xs text-slate-600">
                {t.products.listInfo
                  .replace("{count}", String(rows.length))
                  .replace("{page}", String(productPage))
                  .replace("{totalPages}", String(productTotalPages))}
              </div>
            </div>
          </div>
        </section>

        {/* SAĞ: Sepet + Son Faturalar */}
        <aside className="col-span-12 lg:col-span-5 space-y-6">
          {/* Sepet */}
          <div className="rounded-xl bg-white shadow-sm border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="font-semibold text-slate-700">{t.cart.title}</div>
              {cart.length > 0 && (
                <div className="text-xs text-slate-600 bg-slate-100 rounded px-2 py-1">
                  {t.cart.itemsCount.replace("{count}", String(cart.length))}
                </div>
              )}
            </div>

            <div className="overflow-auto max-h-[40vh]">
              {cart.length === 0 ? (
                <div className="text-center py-8 text-slate-400">{t.cart.empty}</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-slate-50/80 sticky top-0">
                    <tr className="whitespace-nowrap">
                      <th className="text-left px-3 py-2 text-slate-600 font-medium">{t.cart.product}</th>
                      <th className="text-right px-3 py-2 text-slate-600 font-medium w-20">{t.cart.qty}</th>
                      <th className="text-right px-3 py-2 text-slate-600 font-medium w-24">{t.cart.price}</th>
                      <th className="text-right px-3 py-2 text-slate-600 font-medium w-28">{t.cart.total}</th>
                      <th className="text-right px-3 py-2 text-slate-600 font-medium w-16">{t.cart.delete}</th>
                    </tr>
                  </thead>
                  <tbody className="whitespace-nowrap">
                    {cart.map((c) => {
                      const refRow = rows.find((r) => r.id === c.productId);
                      const maxQty = refRow?.stockQty ?? 0;
                      return (
                        <tr
                          key={c.productId}
                          className="border-t border-slate-200 hover:bg-slate-50/50"
                        >
                          <td className="px-3 py-2 truncate text-slate-700" title={c.name}>
                            {c.name}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <input
                              type="number"
                              min={1}
                              max={maxQty}
                              value={c.qty}
                              onChange={(e) => changeQty(c.productId, Number(e.target.value))}
                              className="w-20 rounded border border-slate-300 bg-white px-2 py-1 text-right text-sm"
                            />
                          </td>
                          <td className="px-3 py-2 text-right font-medium text-blue-600">
                            {money(c.price)}
                          </td>
                          <td className="px-3 py-2 text-right font-semibold text-green-600">
                            {money(c.qty * c.price)}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <button
                              className="flex items-center gap-1 rounded-lg bg-rose-600 text-white px-2 py-1 hover:bg-rose-700 transition-colors duration-200 shadow-sm text-xs font-medium"
                              onClick={() => removeFromCart(c.productId)}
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
                                  d="M6 18L18 6M6 6l12 12"
                                />
                              </svg>
                              <span>{t.cart.delete}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Toplam ve Ödeme */}
            {cart.length > 0 && (
              <div className="mt-4 space-y-4">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
                  <div className="grid grid-cols-2 gap-4 items-center">
                    <div>
                      <div className="text-sm text-slate-600 mb-1">{t.cart.saleTotal}</div>
                      <div className="text-xl font-semibold text-slate-700">
                        {money(totals.totalAmount)}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">{totals.totalQty} {t.cart.items}</div>
                    </div>

                    <div className="space-y-2">
                      <label className="block">
                        <span className="block text-sm text-slate-600 mb-1">{t.cart.received}</span>
                        <input
                          inputMode="decimal"
                          placeholder="0"
                          value={receivedText}
                          onChange={(e) => setReceivedText(e.target.value)}
                          className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-right font-medium text-slate-700 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors duration-200"
                        />
                      </label>

                      <div className="text-right">
                        <div className="text-sm text-slate-600">{t.cart.change}</div>
                        <div className="text-lg font-semibold text-green-600">
                          {money(changeAmt)}
                        </div>
                        {deficitAmt > 0 && (
                          <div className="text-xs text-rose-600 mt-1">
                            {t.cart.deficit.replace("{amount}", money(deficitAmt))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={saveSale}
                  disabled={saving || cart.length === 0 || !depotId}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 text-white px-4 py-3 hover:bg-blue-700 disabled:opacity-50 transition-colors duration-200 shadow-sm font-semibold"
                >
                  {saving ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      <span>{t.cart.saving}</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span>{t.cart.save}</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Son Faturalar */}
          <div className="rounded-xl bg-white shadow-sm border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <div className="font-semibold text-slate-700">{t.invoices.lastTitle}</div>
            </div>

            {invoiceLoading ? (
              <div className="p-6 text-center text-slate-400">
                <div className="flex items-center justify-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent"></div>
                  {t.invoices.loading}
                </div>
              </div>
            ) : invoices.length === 0 ? (
              <div className="p-6 text-center text-slate-400">{t.invoices.noRecords}</div>
            ) : (
              <>
                <div className="max-h-[35vh] overflow-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50/80 sticky top-0">
                      <tr>
                        <th className="text-left px-4 py-2 text-slate-600 font-medium w-24">{t.invoices.docNo}</th>
                        <th className="text-left px-4 py-2 text-slate-600 font-medium w-40">
                          {t.invoices.dateTime}
                        </th>
                        <th className="text-right px-4 py-2 text-slate-600 font-medium w-20">{t.invoices.amount}</th>
                        <th className="text-right px-4 py-2 text-slate-600 font-medium w-20">{t.invoices.itemsCount}</th>
                        <th className="text-right px-4 py-2 text-slate-600 font-medium w-14">{t.invoices.pdf}</th>
                        {userRole === "Admin" && (
                          <th className="text-right px-4 py-2 text-slate-600 font-medium w-14">
                            {t.invoices.delete}
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {invoices
                        .slice((page - 1) * PANEL_PAGE_SIZE, page * PANEL_PAGE_SIZE)
                        .map((s) => (
                          <tr
                            key={s.id}
                            className="border-t border-slate-200 hover:bg-slate-50/50"
                          >
                            <td className="px-4 py-2 font-mono text-blue-600 font-medium text-xs">
                              {s.docNo}
                            </td>
                            <td className="px-4 py-2 font-mono text-slate-600 text-xs">
                              {(s.date || "").slice(0, 16).replace("T", " ")}
                            </td>
                            <td className="px-4 py-2 text-right font-semibold text-green-600">
                              {money(s.totalAmount)}
                            </td>
                            <td className="px-4 py-2 text-right text-slate-700 font-medium">
                              {s.itemsCount}
                            </td>
                            <td className="px-4 py-2 text-right">
                              <a
                                href={`/api/sale/${s.id}/receipt?lang=${lang}&paper=80`}

                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 hover:bg-slate-50 transition-colors duration-200 text-xs font-medium"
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
                                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                  />
                                </svg>
                                <span>{t.invoices.pdf}</span>
                              </a>
                            </td>
                            {userRole === "Admin" && (
                              <td className="px-4 py-2 text-right">
                                <button
                                  onClick={() => deleteSale(s.id, s.docNo)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 text-white px-2 py-1 hover:bg-rose-700 transition-colors duration-200 shadow-sm text-xs font-medium"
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
                                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                    />
                                  </svg>
                                  <span>{t.invoices.delete}</span>
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>

                {/* Sayfalama */}
                <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between">
                  <div className="text-xs text-slate-600">
                    {t.invoices.total.replace("{count}", String(invoices.length))}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      className="flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page <= 1}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>

                    <span className="text-sm text-slate-700 px-3 font-medium min-w-[60px] text-center">
                      {page}
                      <span className="text-slate-400">/</span>
                      {Math.max(1, Math.ceil(invoices.length / PANEL_PAGE_SIZE))}
                    </span>

                    <button
                      className="flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
                      onClick={() =>
                        setPage((p) =>
                          Math.min(Math.max(1, Math.ceil(invoices.length / PANEL_PAGE_SIZE)), p + 1),
                        )
                      }
                      disabled={page >= Math.max(1, Math.ceil(invoices.length / PANEL_PAGE_SIZE))}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* ======= Faturalar Modal ======= */}
      {showInvoicesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setShowInvoicesModal(false)}
          />
          <div className="relative z-10 w-full max-w-6xl max-h-[90vh] bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
            {/* Başlık */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <div className="font-semibold text-slate-700">{t.invoices.dateTitle}</div>
              <button
                onClick={() => setShowInvoicesModal(false)}
                className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50 transition-colors duration-200 text-sm font-medium"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                <span>{t.modals.close}</span>
              </button>
            </div>

            {/* Filtreler */}
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50 space-y-4">
              <div className="flex flex-wrap items-end gap-4">
                <div>
                  <label className="text-sm text-slate-600 block mb-1">{t.filters.startDate}</label>
                  <input
                    type="date"
                    value={rangeStart}
                    onChange={(e) => setRangeStart(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                  />
                </div>
                <div>
                  <label className="text-sm text-slate-600 block mb-1">{t.filters.endDate}</label>
                  <input
                    type="date"
                    value={rangeEnd}
                    onChange={(e) => setRangeEnd(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { k: "bugun", t: t.filters.today },
                    { k: "son7", t: t.filters.last7 },
                    { k: "son30", t: t.filters.last30 },
                    { k: "ay", t: t.filters.thisMonth },
                  ].map(({ k, t }) => (
                    <button
                      key={k}
                      onClick={() => applyFilter(k)}
                      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors duration-200 ${
                        selectedFilter === k
                          ? "bg-blue-600 text-white shadow-sm"
                          : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <span>{t}</span>
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => loadInvoicesByRange(1)}
                  disabled={!depotId || rangeLoading}
                  className="flex items-center gap-2 rounded-lg bg-green-600 text-white px-4 py-2 hover:bg-green-700 disabled:opacity-50 transition-colors duration-200 shadow-sm font-medium"
                >
                  {rangeLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      <span>{t.filters.searching}</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                        />
                      </svg>
                      <span>{t.filters.search}</span>
                    </>
                  )}
                </button>

                <div className="ml-auto flex items-center gap-3">
                  <span className="text-sm text-slate-600">
                    {t.filters.total.replace("{count}", String(rangeTotalCount))}
                  </span>
                  <a
                    href={exportUrl || "#"}
                    target="_blank"
                    rel="noreferrer"
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors duration-200 ${
                      exportUrl
                        ? "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
                        : "bg-slate-200 text-slate-500 cursor-not-allowed"
                    }`}
                    onClick={(e) => {
                      if (!exportUrl) e.preventDefault();
                    }}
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
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    <span>{t.filters.pdfExport}</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Liste */}
            <div className="p-6 max-h-[50vh] overflow-auto">
              {rangeLoading ? (
                <div className="p-8 text-center text-slate-400">
                  <div className="flex items-center justify-center gap-2">
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-500 border-t-transparent"></div>
                    {t.invoices.loading}
                  </div>
                </div>
              ) : rangeTotalCount === 0 ? (
                <div className="p-8 text-center text-slate-400">{t.invoices.noRecords}</div>
              ) : (
                <table className="w-full text-sm table-fixed">
                  <colgroup>
                    <col className="w-32" />
                    <col className="w-40" />
                    <col className="w-24" />
                    <col className="w-20" />
                    <col className="w-20" />
                    {userRole === "Admin" && <col className="w-20" />}
                  </colgroup>
                  <thead className="bg-slate-50/80 sticky top-0">
                    <tr>
                      <th className="text-left px-4 py-3 text-slate-600 font-medium">{t.invoices.docNo}</th>
                      <th className="text-left px-4 py-3 text-slate-600 font-medium">{t.invoices.dateTime}</th>
                      <th className="text-right px-4 py-3 text-slate-600 font-medium">{t.invoices.amount}</th>
                      <th className="text-right px-4 py-3 text-slate-600 font-medium">{t.invoices.itemsCount}</th>
                      <th className="text-right px-4 py-3 text-slate-600 font-medium">{t.invoices.pdf}</th>
                      {userRole === "Admin" && (
                        <th className="text-right px-4 py-3 text-slate-600 font-medium">{t.invoices.delete}</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="whitespace-nowrap">
                    {rangePageRows.map((s) => (
                      <React.Fragment key={s.id}>
                        <tr className="border-t border-slate-200 hover:bg-slate-50/50">
                          <td
                            className="px-4 py-3 font-mono text-blue-600 font-medium cursor-pointer hover:text-blue-700 transition-colors duration-150 text-xs"
                            onClick={() => toggleExpand(s)}
                          >
                            {s.docNo} {expanded[s.id] ? "▾" : "▸"}
                          </td>
                          <td className="px-4 py-3 text-slate-600 text-xs">
                            {(s.date || "").slice(0, 16).replace("T", " ")}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-green-600">
                            {money(s.totalAmount)}
                          </td>
                          <td className="px-4 py-3 text-right text-slate-700 font-medium">
                            {s.itemsCount}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <a
                              href={`/api/sale/${s.id}/receipt?lang=${lang}&paper=80`}

                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 hover:bg-slate-50 transition-colors duration-200 text-xs font-medium"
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
                                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                />
                              </svg>
                              <span>{t.invoices.pdf}</span>
                            </a>
                          </td>
                          {userRole === "Admin" && (
                            <td className="px-4 py-3 text-right">
                              <button
                                onClick={() => deleteSale(s.id, s.docNo)}
                                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 text-white px-2 py-1 hover:bg-rose-700 transition-colors duration-200 shadow-sm text-xs font-medium"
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
                                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                  />
                                </svg>
                                <span>{t.invoices.delete}</span>
                              </button>
                            </td>
                          )}
                        </tr>

                        {expanded[s.id] && (
                          <tr className="bg-slate-50/50">
                            <td colSpan={userRole === "Admin" ? 6 : 5} className="px-4 py-3">
                              {(s.items || []).length === 0 ? (
                                <div className="text-sm text-slate-400 text-center py-2">
                                  {t.invoices.noItems}
                                </div>
                              ) : (
                                <div className="overflow-x-auto">
                                  <table className="w-full text-xs table-fixed min-w-[520px]">
                                    <colgroup>
                                      <col />
                                      <col className="w-16" />
                                      <col className="w-24" />
                                      <col className="w-28" />
                                      {userRole === "Admin" && <col className="w-16" />}
                                    </colgroup>
                                    <thead className="bg-slate-100">
                                      <tr>
                                        <th className="text-left py-2 px-3 text-slate-600 font-medium">
                                          {t.invoices.product}
                                        </th>
                                        <th className="text-right py-2 px-3 text-slate-600 font-medium">
                                          {t.invoices.qty}
                                        </th>
                                        <th className="text-right py-2 px-3 text-slate-600 font-medium">
                                          {t.invoices.price}
                                        </th>
                                        <th className="text-right py-2 px-3 text-slate-600 font-medium">
                                          {t.invoices.lineTotal}
                                        </th>
                                        {userRole === "Admin" && (
                                          <th className="text-right py-2 px-3 text-slate-600 font-medium">
                                            {t.invoices.delete}
                                          </th>
                                        )}
                                      </tr>
                                    </thead>
                                    <tbody className="whitespace-nowrap">
                                      {s.items.map((it) => (
                                        <tr key={it.id} className="border-t border-slate-200">
                                          <td
                                            className="py-2 px-3 truncate text-slate-700"
                                            title={it.product?.name}
                                          >
                                            {it.product?.name}
                                          </td>
                                          <td className="py-2 px-3 text-right font-medium text-slate-700">
                                            {it.qty}
                                          </td>
                                          <td className="py-2 px-3 text-right font-medium text-blue-600">
                                            {money(it.price)}
                                          </td>
                                          <td className="py-2 px-3 text-right font-semibold text-green-600">
                                            {money(it.qty * it.price)}
                                          </td>
                                          {userRole === "Admin" && (
                                            <td className="py-2 px-3 text-right">
                                              <button
                                                onClick={() => deleteSaleItemInline(s.id, it.id)}
                                                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 text-white px-2 py-1 hover:bg-rose-700 transition-colors duration-200 shadow-sm text-xs font-medium"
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
                                                    d="M6 18L18 6M6 6l12 12"
                                                  />
                                                </svg>
                                                <span>{t.invoices.delete}</span>
                                              </button>
                                            </td>
                                          )}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Sayfalama */}
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/50 flex items-center justify-end">
              <div className="flex items-center gap-1">
                <button
                  className="flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
                  onClick={goPrevRange}
                  disabled={rangePage <= 1 || rangeLoading}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                <span className="text-sm text-slate-700 px-3 font-medium min-w-[60px] text-center">
                  {rangePage}
                  <span className="text-slate-400">/</span>
                  {Math.max(1, rangeTotalPages)}
                </span>

                <button
                  className="flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
                  onClick={goNextRange}
                  disabled={rangePage >= rangeTotalPages || rangeLoading}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======= İadeler Modal ======= */}
      {showRefundsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setShowRefundsModal(false)}
          />
          <div className="relative z-10 w-full max-w-6xl max-h-[90vh] bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
            {/* Başlık */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <div className="font-semibold text-slate-700">{t.refunds.title}</div>
              <button
                onClick={() => setShowRefundsModal(false)}
                className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50 transition-colors duration-200 text-sm font-medium"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                <span>{t.modals.close}</span>
              </button>
            </div>

            {/* Filtreler */}
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50 space-y-4">
              <div className="flex flex-wrap items-end gap-4">
                <div>
                  <label className="text-sm text-slate-600 block mb-1">{t.filters.startDate}</label>
                  <input
                    type="date"
                    value={refundsRangeStart}
                    onChange={(e) => setRefundsRangeStart(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                  />
                </div>
                <div>
                  <label className="text-sm text-slate-600 block mb-1">{t.filters.endDate}</label>
                  <input
                    type="date"
                    value={refundsRangeEnd}
                    onChange={(e) => setRefundsRangeEnd(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { k: "bugun", t: t.filters.today },
                    { k: "son7", t: t.filters.last7 },
                    { k: "son30", t: t.filters.last30 },
                    { k: "ay", t: t.filters.thisMonth },
                  ].map(({ k, t }) => (
                    <button
                      key={k}
                      onClick={() => applyRefundsFilter(k)}
                      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors duration-200 ${
                        refundsSelectedFilter === k
                          ? "bg-blue-600 text-white shadow-sm"
                          : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <span>{t}</span>
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => loadRefundsByRange(1)}
                  disabled={!depotId || refundsLoading}
                  className="flex items-center gap-2 rounded-lg bg-green-600 text-white px-4 py-2 hover:bg-green-700 disabled:opacity-50 transition-colors duration-200 shadow-sm font-medium"
                >
                  {refundsLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      <span>{t.filters.searching}</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                        />
                      </svg>
                      <span>{t.filters.search}</span>
                    </>
                  )}
                </button>

                <div className="ml-auto flex items-center gap-3">
                  <span className="text-sm text-slate-600">
                    {t.filters.total.replace("{count}", String(refundsTotalCount))}
                  </span>
                </div>
              </div>
            </div>

            {/* İade Listesi */}
            <div className="p-6 max-h-[50vh] overflow-auto">
              {refundsLoading ? (
                <div className="p-8 text-center text-slate-400">
                  <div className="flex items-center justify-center gap-2">
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-500 border-t-transparent"></div>
                    {t.refunds.loading}
                  </div>
                </div>
              ) : refundsPageRows.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  {t.refunds.noRecords}
                </div>
              ) : (
                <table className="w-full text-sm table-fixed">
                  <colgroup>
                    <col className="w-32" />
                    <col className="w-40" />
                    <col className="w-40" />
                    <col className="w-24" />
                    <col className="w-20" />
                    <col className="w-40" />
                  </colgroup>
                  <thead className="bg-slate-50/80 sticky top-0">
                    <tr>
                      <th className="text-left px-4 py-3 text-slate-600 font-medium">{t.refunds.docNo}</th>
                      <th className="text-left px-4 py-3 text-slate-600 font-medium">
                        {t.refunds.originalDocNo}
                      </th>
                      <th className="text-left px-4 py-3 text-slate-600 font-medium">
                        {t.refunds.dateTime}
                      </th>
                      <th className="text-right px-4 py-3 text-slate-600 font-medium">{t.refunds.amount}</th>
                      <th className="text-right px-4 py-3 text-slate-600 font-medium">{t.refunds.itemsCount}</th>
                      <th className="text-left px-4 py-3 text-slate-600 font-medium">{t.refunds.cancelledBy}</th>
                    </tr>
                  </thead>
                  <tbody className="whitespace-nowrap">
                    {refundsPageRows.map((refund) => (
                      <React.Fragment key={refund.id}>
                        <tr className="border-t border-slate-200 hover:bg-slate-50/50">
                          <td
                            className="px-4 py-3 font-mono text-rose-600 font-medium cursor-pointer hover:text-rose-700 transition-colors duration-150 text-xs"
                            onClick={() =>
                              setExpandedRefunds((prev) => ({
                                ...prev,
                                [refund.id]: !prev[refund.id],
                              }))
                            }
                          >
                            {refund.docNo} {expandedRefunds[refund.id] ? "▾" : "▸"}
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-600 text-xs">
                            {refund.originalSaleDocNo}
                          </td>
                          <td className="px-4 py-3 text-slate-600 text-xs">
                            {(refund.date || "").slice(0, 16).replace("T", " ")}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-rose-600">
                            {money(refund.totalAmount)}
                          </td>
                          <td className="px-4 py-3 text-right text-slate-700 font-medium">
                            {refund.itemsCount}
                          </td>
                          <td className="px-4 py-3 text-slate-600 text-xs">
                            {refund.cancelledByUser?.fullName || refund.cancelledBy}
                          </td>
                        </tr>

                        {expandedRefunds[refund.id] && (
                          <tr className="bg-slate-50/50">
                            <td colSpan={6} className="px-4 py-3">
                              {(refund.items || []).length === 0 ? (
                                <div className="text-sm text-slate-400 text-center py-2">
                                  {t.invoices.noItems}
                                </div>
                              ) : (
                                <div className="overflow-x-auto">
                                  <table className="w-full text-xs table-fixed min-w-[400px]">
                                    <colgroup>
                                      <col />
                                      <col className="w-16" />
                                      <col className="w-24" />
                                      <col className="w-28" />
                                    </colgroup>
                                    <thead className="bg-slate-100">
                                      <tr>
                                        <th className="text-left py-2 px-3 text-slate-600 font-medium">
                                          {t.invoices.product}
                                        </th>
                                        <th className="text-right py-2 px-3 text-slate-600 font-medium">
                                          {t.invoices.qty}
                                        </th>
                                        <th className="text-right py-2 px-3 text-slate-600 font-medium">
                                          {t.invoices.price}
                                        </th>
                                        <th className="text-right py-2 px-3 text-slate-600 font-medium">
                                          {t.invoices.lineTotal}
                                        </th>
                                      </tr>
                                    </thead>
                                    <tbody className="whitespace-nowrap">
                                      {refund.items.map((it) => (
                                        <tr key={it.id} className="border-t border-slate-200">
                                          <td
                                            className="py-2 px-3 truncate text-slate-700"
                                            title={it.product?.name}
                                          >
                                            {it.product?.name}
                                          </td>
                                          <td className="py-2 px-3 text-right font-medium text-slate-700">
                                            {it.qty}
                                          </td>
                                          <td className="py-2 px-3 text-right font-medium text-rose-600">
                                            {money(it.price)}
                                          </td>
                                          <td className="py-2 px-3 text-right font-semibold text-rose-600">
                                            {money(it.qty * it.price)}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Sayfalama */}
            {refundsPageRows.length > 0 && (
              <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/50 flex items-center justify-end">
                <div className="flex items-center gap-1">
                  <button
                    className="flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
                    onClick={goPrevRefunds}
                    disabled={refundsPage <= 1 || refundsLoading}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>

                  <span className="text-sm text-slate-700 px-3 font-medium min-w-[60px] text-center">
                    {refundsPage}
                    <span className="text-slate-400">/</span>
                    {Math.max(1, refundsTotalPages)}
                  </span>

                  <button
                    className="flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
                    onClick={goNextRefunds}
                    disabled={refundsPage >= refundsTotalPages || refundsLoading}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======= Tahsilat Listesi Modal ======= */}
      {showCollectionsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setShowCollectionsModal(false)}
          />
          <div className="relative z-10 w-full max-w-6xl max-h-[90vh] bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
            {/* Başlık */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <div className="flex flex-col">
                <span className="font-semibold text-slate-700">{t.collections.title}</span>
                <span className="text-xs text-slate-500">
                  {t.collections.subtitle}
                </span>
              </div>
              <button
                onClick={() => setShowCollectionsModal(false)}
                className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50 transition-colors duration-200 text-sm font-medium"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                <span>{t.modals.close}</span>
              </button>
            </div>

            {/* Filtreler */}
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50 space-y-4">
              <div className="flex flex-wrap items-end gap-4">
                <div>
                  <label className="text-sm text-slate-600 block mb-1">{t.collections.startDate}</label>
                  <input
                    type="datetime-local"
                    value={collectionStart}
                    onChange={(e) => setCollectionStart(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                  />
                </div>
                <div>
                  <label className="text-sm text-slate-600 block mb-1">{t.collections.endDate}</label>
                  <input
                    type="datetime-local"
                    value={collectionEnd}
                    onChange={(e) => setCollectionEnd(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                  />
                </div>

                <div>
                  <label className="text-sm text-slate-600 block mb-1">{t.collections.user}</label>
                  <select
                    value={collectionUserId}
                    onChange={(e) => {
                      setCollectionUserId(e.target.value);
                      setCollectionPage(1);
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 min-w-[220px]"
                  >
                    <option value="ALL">{t.collections.allUsers}</option>
                    {cashierUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName} ({u.username})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={() => loadCollections(1)}
                  disabled={!depotId || collectionLoading}
                  className="flex items-center gap-2 rounded-lg bg-emerald-600 text-white px-4 py-2 hover:bg-emerald-700 disabled:opacity-50 transition-colors duration-200 shadow-sm font-medium"
                >
                  {collectionLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      <span>{t.filters.searching}</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                        />
                      </svg>
                      <span>{t.filters.search}</span>
                    </>
                  )}
                </button>

                <div className="ml-auto flex flex-col items-end gap-1">
                  <div className="text-sm text-slate-600">
                    {t.collections.totalRows.replace("{count}", String(collectionTotalCount))}
                  </div>
                  <div className="text-sm text-slate-700">
                    {t.collections.grandTotal.replace("{amount}", money(collectionGrandTotal))}
                  </div>
                  <a
                    href={collectionsExportUrl || "#"}
                    target="_blank"
                    rel="noreferrer"
                    className={`mt-1 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs transition-colors duration-200 ${
                      collectionsExportUrl
                        ? "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
                        : "bg-slate-200 text-slate-500 cursor-not-allowed"
                    }`}
                    onClick={(e) => {
                      if (!collectionsExportUrl) e.preventDefault();
                    }}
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
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    <span>{t.collections.pdf}</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Liste */}
            <div className="p-6 max-h-[50vh] overflow-auto">
              {collectionLoading ? (
                <div className="p-8 text-center text-slate-400">
                  <div className="flex items-center justify-center gap-2">
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-emerald-500 border-t-transparent"></div>
                    {t.collections.loading}
                  </div>
                </div>
              ) : collectionTotalCount === 0 ? (
                <div className="p-8 text-center text-slate-400">{t.collections.noRecords}</div>
              ) : (
                <table className="w-full text-sm table-fixed">
                  <colgroup>
                    <col className="w-32" />
                    <col />
                    <col className="w-40" />
                    <col className="w-20" />
                    <col className="w-28" />
                    <col className="w-28" />
                  </colgroup>
                  <thead className="bg-slate-50/80 sticky top-0">
                    <tr>
                      <th className="text-left px-4 py-3 text-slate-600 font-medium">{t.collections.code}</th>
                      <th className="text-left px-4 py-3 text-slate-600 font-medium">{t.collections.name}</th>
                      <th className="text-left px-4 py-3 text-slate-600 font-medium">{t.collections.barcode}</th>
                      <th className="text-right px-4 py-3 text-slate-600 font-medium">{t.collections.qty}</th>
                      <th className="text-right px-4 py-3 text-slate-600 font-medium">{t.collections.price}</th>
                      <th className="text-right px-4 py-3 text-slate-600 font-medium">
                        {t.collections.total}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="whitespace-nowrap">
                    {collectionRows.map((r) => (
                      <tr
                        key={r.id}
                        className="border-t border-slate-200 hover:bg-slate-50/50"
                      >
                        <td className="px-4 py-2 font-mono text-xs text-slate-700">
                          {r.code}
                        </td>
                        <td className="px-4 py-2 truncate text-slate-700" title={r.name}>
                          {r.name}
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {r.saleDocNo} • {(r.saleDate || "").slice(0, 16).replace("T", " ")}
                          </div>
                        </td>
                        <td className="px-4 py-2 font-mono text-xs text-slate-600">
                          {r.barcode}
                        </td>
                        
                        <td className="px-4 py-2 text-right font-medium text-slate-700">
                          {r.qty}
                        </td>
                        <td className="px-4 py-2 text-right font-medium text-blue-600">
                          {money(r.price)}
                        </td>
                        <td className="px-4 py-2 text-right font-semibold text-emerald-700">
                          {money(r.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Sayfalama */}
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between">
              <div className="text-xs text-slate-600">
                {t.collections.pageInfo
                  .replace("{page}", String(collectionPage))
                  .replace("{totalPages}", String(collectionTotalPages))
                  .replace("{count}", String(collectionTotalCount))}
              </div>
              <div className="flex items-center gap-1">
                <button
                  className="flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
                  onClick={goPrevCollections}
                  disabled={collectionPage <= 1 || collectionLoading}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                <span className="text-sm text-slate-700 px-3 font-medium min-w-[60px] text-center">
                  {collectionPage}
                  <span className="text-slate-400">/</span>
                  {Math.max(1, collectionTotalPages)}
                </span>

                <button
                  className="flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200"
                  onClick={goNextCollections}
                  disabled={
                    collectionPage >= (collectionTotalPages || 1) || collectionLoading
                  }
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}