"use client";

import { useEffect, useState } from "react";

/* ===== Types ===== */
type User = {
  id: string;
  fullName: string;
  username: string;
};

type LogActionType =
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "REFUND"
  | "EXPIRY_CHANGE"
  | "STOCK_IN"
  | "STOCK_OUT";

type LogModule =
  | "USER"
  | "PRODUCT"
  | "SALE"
  | "STOCK_ENTRY"
  | "STOCK_EXPIRY"
  | "REFUND";

type LogEntry = {
  id: string;
  timestamp: string;
  actionType: LogActionType;
  module: LogModule;
  userId: string;
  user: User;
  description: string;
  details: {
    // Ortak alanlar
    productId?: string;
    productCode?: string;
    productName?: string;
    saleId?: string;
    saleDocNo?: string;
    stockEntryId?: string;
    stockEntryCode?: string;
    previousValue?: any;
    newValue?: any;
    fieldChanged?: string;
    refundId?: string;
    refundDocNo?: string;

    // USER modülü için
    targetUserId?: string;
    targetUsername?: string;
    targetUserFullName?: string;
    changedFields?: string[];
    previousValues?: any;
    newValues?: any;
    updatedBy?: string;
    passwordChanged?: boolean;
    role?: string;
    active?: boolean;

    // REFUND modülü için
    originalSaleId?: string;
    originalSaleDocNo?: string;
    depotId?: string;
    depotName?: string;
    items?: any[];
    totalItems?: number;
    totalAmount?: number;
    originalSaleUser?: User;
  };
};

type LogFilter = {
  startDate: string;
  endDate: string;
  actionType: string;
  module: string;
  userId: string;
  searchQuery: string;
};

type LogsResponse = {
  logs: LogEntry[];
  totalCount: number;
  page: number;
  totalPages: number;
};

type Lang = "tr" | "fr" | "en" | "ar";

/* ===== Helpers ===== */
const fmtDateInput = (d: Date) => d.toISOString().slice(0, 10);
const todayStr = () => fmtDateInput(new Date());

/** Dil tespit */
const detectInitialLang = (): Lang => {
  if (typeof window === "undefined") return "tr";

  const stored =
    (window.localStorage.getItem("appLang") ||
      window.localStorage.getItem("language") ||
      window.localStorage.getItem("lang")) as Lang | null;

  if (stored && ["tr", "fr", "en", "ar"].includes(stored)) {
    return stored;
  }

  const nav = navigator.language.toLowerCase();
  if (nav.startsWith("fr")) return "fr";
  if (nav.startsWith("en")) return "en";
  if (nav.startsWith("ar")) return "ar";
  if (nav.startsWith("tr")) return "tr";

  return "tr";
};

/* ===== UI Çevirileri ===== */
const uiTexts: Record<
  Lang,
  {
    title: string;
    subtitle: string;
    startDate: string;
    endDate: string;
    actionType: string;
    module: string;
    user: string;
    search: string;
    searchPlaceholder: string;
    quickFilter: string;
    quickToday: string;
    quick7: string;
    quick30: string;
    quick90: string;
    filterButton: string;
    loading: string;
    noResults: string;
    changedFields: string;
    changedField: string;
    dateTimeHeader: string;
    actionHeader: string;
    moduleHeader: string;
    descriptionHeader: string;
    userHeader: string;
    detailsHeader: string;
    detailsButton: string;
    totalPrefix: string;
    totalLogs: string;
    pageWord: string;
    ofWord: string;
    allUsers: string;
  }
> = {
  tr: {
    title: "Sistem Logları",
    subtitle: "Sistemde yapılan tüm işlemlerin kayıtları",
    startDate: "Başlangıç Tarihi",
    endDate: "Bitiş Tarihi",
    actionType: "İşlem Türü",
    module: "Modül",
    user: "Kullanıcı",
    search: "Arama",
    searchPlaceholder:
      "Ürün adı, fiş numarası, açıklama, kullanıcı adı...",
    quickFilter: "Hızlı Filtre:",
    quickToday: "Bugün",
    quick7: "Son 7 Gün",
    quick30: "Son 30 Gün",
    quick90: "Son 90 Gün",
    filterButton: "Filtrele",
    loading: "Loglar yükleniyor...",
    noResults: "Filtre kriterlerinize uygun log kaydı bulunamadı.",
    changedFields: "Değişen alanlar:",
    changedField: "Değişen alan:",
    dateTimeHeader: "Tarih/Saat",
    actionHeader: "İşlem",
    moduleHeader: "Modül",
    descriptionHeader: "Açıklama",
    userHeader: "Kullanıcı",
    detailsHeader: "Detaylar",
    detailsButton: "Detayları Gör",
    totalPrefix: "Toplam",
    totalLogs: "log kaydı",
    pageWord: "Sayfa",
    ofWord: "/",
    allUsers: "Tüm Kullanıcılar",
  },
  fr: {
    title: "Journaux Système",
    subtitle: "Enregistrements de toutes les opérations du système",
    startDate: "Date de Début",
    endDate: "Date de Fin",
    actionType: "Type d'Action",
    module: "Module",
    user: "Utilisateur",
    search: "Rechercher",
    searchPlaceholder:
      "Nom du produit, n° document, description, utilisateur…",
    quickFilter: "Filtre rapide :",
    quickToday: "Aujourd'hui",
    quick7: "7 derniers jours",
    quick30: "30 derniers jours",
    quick90: "90 derniers jours",
    filterButton: "Filtrer",
    loading: "Chargement des journaux...",
    noResults: "Aucun journal ne correspond à vos critères de filtre.",
    changedFields: "Champs modifiés :",
    changedField: "Champ modifié :",
    dateTimeHeader: "Date / Heure",
    actionHeader: "Action",
    moduleHeader: "Module",
    descriptionHeader: "Description",
    userHeader: "Utilisateur",
    detailsHeader: "Détails",
    detailsButton: "Voir les détails",
    totalPrefix: "Total",
    totalLogs: "journaux",
    pageWord: "Page",
    ofWord: "/",
    allUsers: "Tous les utilisateurs",
  },
  en: {
    title: "System Logs",
    subtitle: "Records of all operations in the system",
    startDate: "Start Date",
    endDate: "End Date",
    actionType: "Action Type",
    module: "Module",
    user: "User",
    search: "Search",
    searchPlaceholder:
      "Product name, document no, description, username...",
    quickFilter: "Quick Filter:",
    quickToday: "Today",
    quick7: "Last 7 Days",
    quick30: "Last 30 Days",
    quick90: "Last 90 Days",
    filterButton: "Apply Filters",
    loading: "Loading logs...",
    noResults: "No log records match your filter criteria.",
    changedFields: "Changed fields:",
    changedField: "Changed field:",
    dateTimeHeader: "Date/Time",
    actionHeader: "Action",
    moduleHeader: "Module",
    descriptionHeader: "Description",
    userHeader: "User",
    detailsHeader: "Details",
    detailsButton: "View Details",
    totalPrefix: "Total",
    totalLogs: "log records",
    pageWord: "Page",
    ofWord: "of",
    allUsers: "All Users",
  },
  ar: {
    title: "سجلات النظام",
    subtitle: "تسجيل جميع العمليات في النظام",
    startDate: "تاريخ البداية",
    endDate: "تاريخ النهاية",
    actionType: "نوع العملية",
    module: "الوحدة",
    user: "المستخدم",
    search: "بحث",
    searchPlaceholder:
      "اسم المنتج، رقم الفاتورة، الوصف، اسم المستخدم...",
    quickFilter: "فلتر سريع:",
    quickToday: "اليوم",
    quick7: "آخر 7 أيام",
    quick30: "آخر 30 يومًا",
    quick90: "آخر 90 يومًا",
    filterButton: "تصفية",
    loading: "جاري تحميل السجلات...",
    noResults: "لا توجد سجلات مطابقة لمعايير التصفية.",
    changedFields: "الحقول التي تم تغييرها:",
    changedField: "الحقل الذي تم تغييره:",
    dateTimeHeader: "التاريخ / الوقت",
    actionHeader: "العملية",
    moduleHeader: "الوحدة",
    descriptionHeader: "الوصف",
    userHeader: "المستخدم",
    detailsHeader: "التفاصيل",
    detailsButton: "عرض التفاصيل",
    totalPrefix: "الإجمالي",
    totalLogs: "من السجلات",
    pageWord: "صفحة",
    ofWord: "من",
    allUsers: "جميع المستخدمين",
  },
};

/* ===== İşlem / Modül etiketleri ===== */

const ACTION_LABELS: Record<
  Lang,
  { value: string; label: string }[]
> = {
  tr: [
    { value: "ALL", label: "Tüm İşlemler" },
    { value: "CREATE", label: "Oluşturma" },
    { value: "UPDATE", label: "Güncelleme" },
    { value: "DELETE", label: "Silme" },
    { value: "REFUND", label: "İade" },
    { value: "EXPIRY_CHANGE", label: "Miad Değişikliği" },
    { value: "STOCK_IN", label: "Stok Giriş" },
    { value: "STOCK_OUT", label: "Stok Çıkış" },
  ],
  fr: [
    { value: "ALL", label: "Toutes les actions" },
    { value: "CREATE", label: "Création" },
    { value: "UPDATE", label: "Mise à jour" },
    { value: "DELETE", label: "Suppression" },
    { value: "REFUND", label: "Remboursement" },
    { value: "EXPIRY_CHANGE", label: "Changement de péremption" },
    { value: "STOCK_IN", label: "Entrée de stock" },
    { value: "STOCK_OUT", label: "Sortie de stock" },
  ],
  en: [
    { value: "ALL", label: "All Actions" },
    { value: "CREATE", label: "Create" },
    { value: "UPDATE", label: "Update" },
    { value: "DELETE", label: "Delete" },
    { value: "REFUND", label: "Refund" },
    { value: "EXPIRY_CHANGE", label: "Expiry Change" },
    { value: "STOCK_IN", label: "Stock In" },
    { value: "STOCK_OUT", label: "Stock Out" },
  ],
  ar: [
    { value: "ALL", label: "جميع العمليات" },
    { value: "CREATE", label: "إنشاء" },
    { value: "UPDATE", label: "تحديث" },
    { value: "DELETE", label: "حذف" },
    { value: "REFUND", label: "استرجاع" },
    { value: "EXPIRY_CHANGE", label: "تغيير تاريخ الانتهاء" },
    { value: "STOCK_IN", label: "إدخال مخزون" },
    { value: "STOCK_OUT", label: "إخراج مخزون" },
  ],
};

const MODULE_LABELS: Record<
  Lang,
  { value: string; label: string }[]
> = {
  tr: [
    { value: "ALL", label: "Tüm Modüller" },
    { value: "USER", label: "Kullanıcı" },
    { value: "PRODUCT", label: "İlaç/Sarf" },
    { value: "SALE", label: "Satış" },
    { value: "STOCK_ENTRY", label: "Stok Giriş Fişi" },
    { value: "STOCK_EXPIRY", label: "Stok Miad" },
    { value: "REFUND", label: "İadeler" },
  ],
  fr: [
    { value: "ALL", label: "Tous les modules" },
    { value: "USER", label: "Utilisateur" },
    { value: "PRODUCT", label: "Médicament / Consommable" },
    { value: "SALE", label: "Vente" },
    { value: "STOCK_ENTRY", label: "Bon d'entrée de stock" },
    { value: "STOCK_EXPIRY", label: "Péremption du stock" },
    { value: "REFUND", label: "Remboursements" },
  ],
  en: [
    { value: "ALL", label: "All Modules" },
    { value: "USER", label: "User" },
    { value: "PRODUCT", label: "Drug / Consumable" },
    { value: "SALE", label: "Sale" },
    { value: "STOCK_ENTRY", label: "Stock Entry Slip" },
    { value: "STOCK_EXPIRY", label: "Stock Expiry" },
    { value: "REFUND", label: "Refunds" },
  ],
  ar: [
    { value: "ALL", label: "جميع الوحدات" },
    { value: "USER", label: "المستخدم" },
    { value: "PRODUCT", label: "دواء / مستهلكات" },
    { value: "SALE", label: "المبيعات" },
    { value: "STOCK_ENTRY", label: "سند إدخال مخزون" },
    { value: "STOCK_EXPIRY", label: "انتهاء المخزون" },
    { value: "REFUND", label: "الإرجاعات" },
  ],
};

/* ===== Log açıklama şablonları ===== */

const logTemplates = {
  tr: {
    unknownUser: "Bilinmeyen Kullanıcı",
    unknownProduct: "Bilinmeyen Ürün",
    unknownReceipt: "Bilinmeyen Fiş",
    unknownRefund: "Bilinmeyen İade",
    userCreated: '"{user}" kullanıcısı oluşturuldu',
    userUpdated: '"{user}" kullanıcısı güncellendi',
    userDeleted: '"{user}" kullanıcısı silindi',
    userGeneric: '"{user}" kullanıcı işlemi',
    productCreated: '"{product}" ürünü oluşturuldu',
    productUpdated: '"{product}" ürünü güncellendi',
    productDeleted: '"{product}" ürünü silindi',
    productExpiryChanged: '"{product}" ürününün miadı değiştirildi',
    productGeneric: '"{product}" ürün işlemi',
    saleCreated: '"{doc}" numaralı satış fişi oluşturuldu',
    saleDeleted: '"{doc}" numaralı satış fişi silindi',
    saleGeneric: '"{doc}" satış işlemi',
    stockEntryCreated: '"{doc}" numaralı stok giriş fişi oluşturuldu',
    stockEntryUpdated: '"{doc}" numaralı stok giriş fişi güncellendi',
    stockEntryDeleted: '"{doc}" numaralı stok giriş fişi silindi',
    stockEntryGeneric: '"{doc}" stok giriş işlemi',
    refundCreated: '"{doc}" numaralı iade fişi oluşturuldu',
    stockExpiryChanged: '"{product}" ürününün miad tarihi değiştirildi',
    generic: "Sistem işlemi: {action}",
  },
  fr: {
    unknownUser: "Utilisateur inconnu",
    unknownProduct: "Produit inconnu",
    unknownReceipt: "Document inconnu",
    unknownRefund: "Remboursement inconnu",
    userCreated: 'L\'utilisateur "{user}" a été créé',
    userUpdated: 'L\'utilisateur "{user}" a été mis à jour',
    userDeleted: 'L\'utilisateur "{user}" a été supprimé',
    userGeneric: 'Action sur l\'utilisateur "{user}"',
    productCreated: 'Le produit "{product}" a été créé',
    productUpdated: 'Le produit "{product}" a été mis à jour',
    productDeleted: 'Le produit "{product}" a été supprimé',
    productExpiryChanged: 'La date de péremption du produit "{product}" a été modifiée',
    productGeneric: 'Action sur le produit "{product}"',
    saleCreated: 'Le ticket de vente "{doc}" a été créé',
    saleDeleted: 'Le ticket de vente "{doc}" a été supprimé',
    saleGeneric: 'Action de vente "{doc}"',
    stockEntryCreated: 'Le bon d\'entrée "{doc}" a été créé',
    stockEntryUpdated: 'Le bon d\'entrée "{doc}" a été mis à jour',
    stockEntryDeleted: 'Le bon d\'entrée "{doc}" a été supprimé',
    stockEntryGeneric: 'Action sur le bon d\'entrée "{doc}"',
    refundCreated: 'Le ticket de remboursement "{doc}" a été créé',
    stockExpiryChanged: 'La date de péremption du produit "{product}" a été modifiée',
    generic: "Opération système : {action}",
  },
  en: {
    unknownUser: "Unknown User",
    unknownProduct: "Unknown Product",
    unknownReceipt: "Unknown Receipt",
    unknownRefund: "Unknown Refund",
    userCreated: 'User "{user}" has been created',
    userUpdated: 'User "{user}" has been updated',
    userDeleted: 'User "{user}" has been deleted',
    userGeneric: 'User action for "{user}"',
    productCreated: 'Product "{product}" has been created',
    productUpdated: 'Product "{product}" has been updated',
    productDeleted: 'Product "{product}" has been deleted',
    productExpiryChanged: 'Expiry date changed for product "{product}"',
    productGeneric: 'Product action for "{product}"',
    saleCreated: 'Sale receipt "{doc}" has been created',
    saleDeleted: 'Sale receipt "{doc}" has been deleted',
    saleGeneric: 'Sale action for "{doc}"',
    stockEntryCreated: 'Stock entry slip "{doc}" has been created',
    stockEntryUpdated: 'Stock entry slip "{doc}" has been updated',
    stockEntryDeleted: 'Stock entry slip "{doc}" has been deleted',
    stockEntryGeneric: 'Stock entry action for "{doc}"',
    refundCreated: 'Refund receipt "{doc}" has been created',
    stockExpiryChanged: 'Expiry date changed for product "{product}"',
    generic: "System operation: {action}",
  },
  ar: {
    unknownUser: "مستخدم غير معروف",
    unknownProduct: "منتج غير معروف",
    unknownReceipt: "إيصال غير معروف",
    unknownRefund: "استرجاع غير معروف",
    userCreated: 'تم إنشاء المستخدم "{user}"',
    userUpdated: 'تم تحديث المستخدم "{user}"',
    userDeleted: 'تم حذف المستخدم "{user}"',
    userGeneric: 'عملية على المستخدم "{user}"',
    productCreated: 'تم إنشاء المنتج "{product}"',
    productUpdated: 'تم تحديث المنتج "{product}"',
    productDeleted: 'تم حذف المنتج "{product}"',
    productExpiryChanged: 'تم تغيير تاريخ انتهاء المنتج "{product}"',
    productGeneric: 'عملية على المنتج "{product}"',
    saleCreated: 'تم إنشاء إيصال البيع "{doc}"',
    saleDeleted: 'تم حذف إيصال البيع "{doc}"',
    saleGeneric: 'عملية بيع للإيصال "{doc}"',
    stockEntryCreated: 'تم إنشاء سند إدخال المخزون "{doc}"',
    stockEntryUpdated: 'تم تحديث سند إدخال المخزون "{doc}"',
    stockEntryDeleted: 'تم حذف سند إدخال المخزون "{doc}"',
    stockEntryGeneric: 'عملية على سند إدخال المخزون "{doc}"',
    refundCreated: 'تم إنشاء إيصال الاسترجاع "{doc}"',
    stockExpiryChanged: 'تم تغيير تاريخ انتهاء المنتج "{product}"',
    generic: "عملية نظام: {action}",
  },
};

const ACTION_ICONS: Record<LogActionType, string> = {
  CREATE: "🟢",
  UPDATE: "🔵",
  DELETE: "🔴",
  REFUND: "🟠",
  EXPIRY_CHANGE: "🟣",
  STOCK_IN: "📥",
  STOCK_OUT: "📤",
};

const MODULE_COLORS: Record<LogModule, string> = {
  USER: "bg-indigo-100 text-indigo-800",
  PRODUCT: "bg-blue-100 text-blue-800",
  SALE: "bg-green-100 text-green-800",
  STOCK_ENTRY: "bg-purple-100 text-purple-800",
  STOCK_EXPIRY: "bg-orange-100 text-orange-800",
  REFUND: "bg-red-100 text-red-800",
};

/* ===== Yardımcı fonksiyon: şablon doldurma ===== */
const fillTemplate = (
  template: string,
  vars: Record<string, string>
): string => {
  let text = template;
  Object.entries(vars).forEach(([k, v]) => {
    text = text.replaceAll(`{${k}}`, v);
  });
  return text;
};

/* ===== Page Component ===== */
export default function AdminLogsPage() {
  const [lang, setLang] = useState<Lang>("tr");

  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [totalCount, setTotalCount] = useState(0);

  const [filters, setFilters] = useState<LogFilter>({
    startDate: todayStr(),
    endDate: todayStr(),
    actionType: "ALL",
    module: "ALL",
    userId: "ALL",
    searchQuery: "",
  });

  const PAGE_SIZE = 20;
  const [currentPage, setCurrentPage] = useState(1);

  /* Dil tespiti */
  useEffect(() => {
    const detectedLang = detectInitialLang();
    setLang(detectedLang);
    console.log("Detected language:", detectedLang);
  }, []);

  const tUI = uiTexts[lang];
  const actionOptions = ACTION_LABELS[lang];
  const moduleOptions = MODULE_LABELS[lang];

  /* İlk yükleme */
  useEffect(() => {
    loadUsers();
    loadLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Kullanıcıları çek */
  const loadUsers = async () => {
    try {
      const res = await fetch("/api/user?status=Aktif");
      if (res.ok) {
        const data = await res.json();
        setUsers(
          data.map((u: any) => ({
            id: u.id,
            fullName: u.fullName,
            username: u.username,
          }))
        );
      }
    } catch (error) {
      console.error("Kullanıcılar yüklenirken hata:", error);
    }
  };

  /* Logları çek */
  const loadLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();

      if (filters.startDate) params.set("startDate", filters.startDate);
      if (filters.endDate) params.set("endDate", filters.endDate);
      if (filters.actionType !== "ALL")
        params.set("actionType", filters.actionType);
      if (filters.module !== "ALL") params.set("module", filters.module);
      if (filters.userId !== "ALL") params.set("userId", filters.userId);
      if (filters.searchQuery) params.set("search", filters.searchQuery);

      params.set("page", currentPage.toString());
      params.set("pageSize", PAGE_SIZE.toString());

      const res = await fetch(`/api/admin/logs?${params.toString()}`, {
        cache: "no-store",
      });

      if (res.ok) {
        const data: LogsResponse = await res.json();
        setLogs(data.logs || []);
        setTotalCount(data.totalCount || 0);
        
        // DEBUG: Logları kontrol et
        if (data.logs && data.logs.length > 0) {
          console.log("Loaded logs:", data.logs);
          console.log("First log details:", data.logs[0].details);
        }
      } else {
        setLogs([]);
        setTotalCount(0);
      }
    } catch (error) {
      console.error("Loglar yüklenirken hata:", error);
      setLogs([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  };

  /* Filtre değişince logları çek */
  useEffect(() => {
    setCurrentPage(1);
    loadLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  /* Sayfa değişince logları çek */
  useEffect(() => {
    loadLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage]);

  // Dil değiştiğinde logları yeniden yükle
  useEffect(() => {
    loadLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const handleFilterChange = (key: keyof LogFilter, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const applyQuickFilter = (days: number) => {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);

    setFilters((prev) => ({
      ...prev,
      startDate: fmtDateInput(startDate),
      endDate: fmtDateInput(endDate),
    }));
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  /* Log açıklaması – çok dilli */
  const formatLogDescription = (log: LogEntry): string => {
    // DEBUG: Fonksiyon çağrılıyor mu kontrol et
    console.log("formatLogDescription called with lang:", lang);
    
    if (log.description && log.description.trim() !== "") {
      return log.description;
    }

    const templates = logTemplates[lang];
    const { actionType, module, details } = log;

    // DEBUG: Detayları kontrol et
    console.log("Log details:", details);

    // Her dilde ortak fallback label (işlem adı)
    const actionLabel =
      actionOptions.find((a) => a.value === actionType)?.label || actionType;

    let result = "";

    switch (module) {
      case "USER": {
        const baseName =
          details.targetUsername?.trim() ||
          details.targetUserFullName?.trim() ||
          templates.unknownUser;

        switch (actionType) {
          case "CREATE":
            result = fillTemplate(templates.userCreated, { user: baseName });
            break;
          case "UPDATE":
            if (details.changedFields && details.changedFields.length > 0) {
              const baseText = fillTemplate(templates.userUpdated, { user: baseName });
              result = `${baseText} (${details.changedFields.join(", ")})`;
            } else {
              result = fillTemplate(templates.userUpdated, { user: baseName });
            }
            break;
          case "DELETE":
            result = fillTemplate(templates.userDeleted, { user: baseName });
            break;
          default:
            result = fillTemplate(templates.userGeneric, { user: baseName });
        }
        break;
      }

      case "PRODUCT": {
        const productName =
          details.productName?.trim() || templates.unknownProduct;

        if (actionType === "CREATE") {
          result = fillTemplate(templates.productCreated, {
            product: productName,
          });
        } else if (actionType === "UPDATE") {
          if (details.fieldChanged === "expiryDate") {
            result = fillTemplate(templates.productExpiryChanged, {
              product: productName,
            });
          } else {
            result = fillTemplate(templates.productUpdated, {
              product: productName,
            });
          }
        } else if (actionType === "DELETE") {
          result = fillTemplate(templates.productDeleted, {
            product: productName,
          });
        } else {
          result = fillTemplate(templates.productGeneric, {
            product: productName,
          });
        }
        break;
      }

      case "SALE": {
        const saleDocNo =
          details.saleDocNo?.trim() || templates.unknownReceipt;

        if (actionType === "CREATE") {
          result = fillTemplate(templates.saleCreated, { doc: saleDocNo });
        } else if (actionType === "DELETE") {
          result = fillTemplate(templates.saleDeleted, { doc: saleDocNo });
        } else {
          result = fillTemplate(templates.saleGeneric, { doc: saleDocNo });
        }
        break;
      }

      case "STOCK_ENTRY": {
        const code =
          details.stockEntryCode?.trim() || templates.unknownReceipt;

        if (actionType === "CREATE") {
          result = fillTemplate(templates.stockEntryCreated, { doc: code });
        } else if (actionType === "UPDATE") {
          result = fillTemplate(templates.stockEntryUpdated, { doc: code });
        } else if (actionType === "DELETE") {
          result = fillTemplate(templates.stockEntryDeleted, { doc: code });
        } else {
          result = fillTemplate(templates.stockEntryGeneric, { doc: code });
        }
        break;
      }

      case "REFUND": {
        const refundDocNo =
          details.refundDocNo?.trim() || templates.unknownRefund;
        result = fillTemplate(templates.refundCreated, { doc: refundDocNo });
        break;
      }

      case "STOCK_EXPIRY": {
        const expiryProductName =
          details.productName?.trim() || templates.unknownProduct;
        result = fillTemplate(templates.stockExpiryChanged, {
          product: expiryProductName,
        });
        break;
      }

      default:
        result = fillTemplate(templates.generic, { action: actionLabel });
    }

    // DEBUG: Sonucu kontrol et
    console.log("Formatted description result:", result);
    return result;
  };

  // Dil değiştirme fonksiyonu
  const changeLanguage = (newLang: Lang) => {
    setLang(newLang);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("lang", newLang);
    }
  };

  return (
    <div className="min-h-screen p-6 bg-gradient-to-br from-slate-900 to-slate-800">
      {/* Dil Değiştirme Butonları */}
      <div className="flex justify-end mb-4 gap-2">
        <button
          onClick={() => changeLanguage("tr")}
          className={`px-3 py-1 rounded-lg text-sm ${
            lang === "tr" 
              ? "bg-blue-600 text-white" 
              : "bg-gray-200 text-gray-700"
          }`}
        >
          TR
        </button>
        <button
          onClick={() => changeLanguage("fr")}
          className={`px-3 py-1 rounded-lg text-sm ${
            lang === "fr" 
              ? "bg-blue-600 text-white" 
              : "bg-gray-200 text-gray-700"
          }`}
        >
          FR
        </button>
        <button
          onClick={() => changeLanguage("en")}
          className={`px-3 py-1 rounded-lg text-sm ${
            lang === "en" 
              ? "bg-blue-600 text-white" 
              : "bg-gray-200 text-gray-700"
          }`}
        >
          EN
        </button>
        <button
          onClick={() => changeLanguage("ar")}
          className={`px-3 py-1 rounded-lg text-sm ${
            lang === "ar" 
              ? "bg-blue-600 text-white" 
              : "bg-gray-200 text-gray-700"
          }`}
        >
          AR
        </button>
      </div>

      {/* Başlık */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white mb-2">
          {tUI.title}
        </h1>
        <p className="text-slate-200">{tUI.subtitle}</p>
      </div>

      {/* Filtreler */}
      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          {/* Başlangıç Tarihi */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              {tUI.startDate}
            </label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) =>
                handleFilterChange("startDate", e.target.value)
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Bitiş Tarihi */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              {tUI.endDate}
            </label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) =>
                handleFilterChange("endDate", e.target.value)
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* İşlem Türü */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              {tUI.actionType}
            </label>
            <select
              value={filters.actionType}
              onChange={(e) =>
                handleFilterChange("actionType", e.target.value)
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {actionOptions.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          {/* Modül */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              {tUI.module}
            </label>
            <select
              value={filters.module}
              onChange={(e) =>
                handleFilterChange("module", e.target.value)
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {moduleOptions.map((mod) => (
                <option key={mod.value} value={mod.value}>
                  {mod.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Kullanıcı + Arama */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          {/* Kullanıcı */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              {tUI.user}
            </label>
            <select
              value={filters.userId}
              onChange={(e) =>
                handleFilterChange("userId", e.target.value)
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="ALL">{tUI.allUsers}</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.fullName} ({user.username})
                </option>
              ))}
            </select>
          </div>

          {/* Arama */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              {tUI.search}
            </label>
            <input
              type="text"
              placeholder={tUI.searchPlaceholder}
              value={filters.searchQuery}
              onChange={(e) =>
                handleFilterChange("searchQuery", e.target.value)
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Hızlı Filtreler */}
        <div className="flex flex-wrap gap-2">
          <span className="text-sm text-slate-600 font-medium mr-2">
            {tUI.quickFilter}
          </span>
          {[
            { label: tUI.quickToday, days: 0 },
            { label: tUI.quick7, days: 6 },
            { label: tUI.quick30, days: 29 },
            { label: tUI.quick90, days: 89 },
          ].map(({ label, days }) => (
            <button
              key={label}
              onClick={() => applyQuickFilter(days)}
              className="px-3 py-1.5 text-sm bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
            >
              {label}
            </button>
          ))}

          <button
            onClick={loadLogs}
            className="ml-auto px-4 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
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
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            {tUI.filterButton}
          </button>
        </div>
      </div>

      {/* Log Listesi */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-6 py-4 w-40">
                  {tUI.dateTimeHeader}
                </th>
                <th className="text-left px-6 py-4 w-20">
                  {tUI.actionHeader}
                </th>
                <th className="text-left px-6 py-4 w-32">
                  {tUI.moduleHeader}
                </th>
                <th className="text-left px-6 py-4">
                  {tUI.descriptionHeader}
                </th>
                <th className="text-left px-6 py-4 w-48">
                  {tUI.userHeader}
                </th>
                <th className="text-left px-6 py-4 w-40">
                  {tUI.detailsHeader}
                </th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-slate-400"
                  >
                    <div className="flex items-center justify-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent" />
                      {tUI.loading}
                    </div>
                  </td>
                </tr>
              )}

              {!loading && logs.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-slate-400"
                  >
                    {tUI.noResults}
                  </td>
                </tr>
              )}

              {!loading &&
                logs.map((log) => (
                  <tr
                    key={log.id}
                    className="border-t hover:bg-slate-50 transition-colors"
                  >
                    {/* Tarih/Saat */}
                    <td className="px-6 py-4">
                      <div className="text-slate-700 font-mono text-xs">
                        {new Date(
                          log.timestamp
                        ).toLocaleDateString(lang === "fr" ? "fr-FR" : lang === "en" ? "en-US" : lang === "ar" ? "ar-EG" : "tr-TR")}
                      </div>
                      <div className="text-slate-500 text-xs">
                        {new Date(
                          log.timestamp
                        ).toLocaleTimeString(lang === "fr" ? "fr-FR" : lang === "en" ? "en-US" : lang === "ar" ? "ar-EG" : "tr-TR", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </div>
                    </td>

                    {/* İşlem */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">
                          {ACTION_ICONS[log.actionType]}
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            log.actionType === "CREATE"
                              ? "bg-green-100 text-green-800"
                              : log.actionType === "UPDATE"
                              ? "bg-blue-100 text-blue-800"
                              : log.actionType === "DELETE"
                              ? "bg-red-100 text-red-800"
                              : log.actionType === "REFUND"
                              ? "bg-orange-100 text-orange-800"
                              : "bg-purple-100 text-purple-800"
                          }`}
                        >
                          {
                            actionOptions.find(
                              (t) => t.value === log.actionType
                            )?.label
                          }
                        </span>
                      </div>
                    </td>

                    {/* Modül */}
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          MODULE_COLORS[log.module]
                        }`}
                      >
                        {
                          moduleOptions.find(
                            (m) => m.value === log.module
                          )?.label
                        }
                      </span>
                    </td>

                    {/* Açıklama */}
                    <td className="px-6 py-4">
                      <div className="text-slate-800 font-medium">
                        {formatLogDescription(log)}
                      </div>

                      {log.details.changedFields &&
                        log.details.changedFields.length > 0 && (
                          <div className="text-xs text-slate-500 mt-1">
                            {tUI.changedFields}{" "}
                            {log.details.changedFields.join(", ")}
                          </div>
                        )}

                      {log.details.fieldChanged &&
                        (!log.details.changedFields ||
                          log.details.changedFields.length === 0) && (
                          <div className="text-xs text-slate-500 mt-1">
                            {tUI.changedField} {log.details.fieldChanged}
                          </div>
                        )}
                    </td>

                    {/* İşlemi yapan kullanıcı */}
                    <td className="px-6 py-4">
                      <div className="text-slate-800 font-medium">
                        {log.user.fullName}
                      </div>
                      <div className="text-xs text-slate-500">
                        @{log.user.username}
                      </div>
                    </td>

                    {/* Detaylar */}
                    <td className="px-6 py-4">
                      <button
                        onClick={() => {
                          console.log("Log detayları:", log);
                          alert(JSON.stringify(log.details, null, 2));
                        }}
                        className="text-blue-600 hover:text-blue-800 text-xs font-medium hover:underline"
                      >
                        {tUI.detailsButton}
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* Sayfalama */}
        {totalPages > 1 && (
          <div className="border-t px-6 py-4 bg-slate-50 flex items-center justify-between">
            <div className="text-sm text-slate-600">
              {tUI.totalPrefix}{" "}
              <span className="font-semibold">{totalCount}</span>{" "}
              {tUI.totalLogs} - {tUI.pageWord}{" "}
              <span className="font-semibold">{currentPage}</span>{" "}
              {tUI.ofWord} {totalPages}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.max(1, p - 1))
                }
                disabled={currentPage <= 1}
                className="flex items-center justify-center rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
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

              <span className="text-sm text-slate-700 px-3 font-medium">
                {currentPage} / {totalPages}
              </span>

              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage >= totalPages}
                className="flex items-center justify-center rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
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
      </div>
    </div>
  );
}