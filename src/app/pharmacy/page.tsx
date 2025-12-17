"use client";

import { useEffect, useState } from "react";
import StockAlertsModal from "@/components/StockAlertsModal";

/** ==== Dil tipi & metinler ==== */
type Lang = "tr" | "en" | "fr" | "ar";

const getInitialLang = (): Lang => {
  if (typeof window === "undefined") return "tr";
  const stored = window.localStorage.getItem("lang");
  if (stored === "en" || stored === "fr" || stored === "ar" || stored === "tr") {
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

const homeTexts: Record<
  Lang,
  {
    moduleTitle: string;
    welcome: string;
    todayLabel: string;
    alertsButtonTitle: string;
    refreshButtonTitle: string;
    cardTodaySales: string;
    cardTodaySalesBadge: string;
    cardTodaySalesDesc: string;
    cardTotalRevenue: string;
    cardTotalRevenueDesc: string;
    cardTopProduct: string;
    cardBottomProduct: string;
    cardTopUser: string;
    loading: string;
    qtyLabel: string;
    soldQtyLabel: string;
  }
> = {
  tr: {
    moduleTitle: "Eczane Modülü",
    welcome: "Hoş geldiniz! Stok uyarıları modalı otomatik açılacaktır.",
    todayLabel: "Bugün:",
    alertsButtonTitle: "Stok Uyarılarını Göster",
    refreshButtonTitle: "Günlük Satışları Yenile",
    cardTodaySales: "Günün Satışları",
    cardTodaySalesBadge: "Adet",
    cardTodaySalesDesc: "Bugün satılan ürün adedi",
    cardTotalRevenue: "Toplam Kazanç",
    cardTotalRevenueDesc: "Bugünkü satışların toplam tutarı",
    cardTopProduct: "En Çok Satılan Ürün",
    cardBottomProduct: "En Az Satılan Ürün",
    cardTopUser: "En Fazla Satış Yapan Kullanıcı",
    loading: "Yükleniyor...",
    qtyLabel: "Adet:",
    soldQtyLabel: "Satılan adet:",
  },
  en: {
    moduleTitle: "Pharmacy Module",
    welcome: "Welcome! Stock alerts modal will open automatically.",
    todayLabel: "Today:",
    alertsButtonTitle: "Show Stock Alerts",
    refreshButtonTitle: "Refresh Today's Sales",
    cardTodaySales: "Today's Sales",
    cardTodaySalesBadge: "Qty",
    cardTodaySalesDesc: "Number of items sold today",
    cardTotalRevenue: "Total Revenue",
    cardTotalRevenueDesc: "Total amount of today's sales",
    cardTopProduct: "Top-selling Product",
    cardBottomProduct: "Least-selling Product",
    cardTopUser: "Top Seller User",
    loading: "Loading...",
    qtyLabel: "Qty:",
    soldQtyLabel: "Sold qty:",
  },
  fr: {
    moduleTitle: "Module Pharmacie",
    welcome:
      "Bienvenue ! La fenêtre des alertes de stock s'ouvrira automatiquement.",
    todayLabel: "Aujourd'hui :",
    alertsButtonTitle: "Afficher les alertes de stock",
    refreshButtonTitle: "Rafraîchir les ventes du jour",
    cardTodaySales: "Ventes du jour",
    cardTodaySalesBadge: "Qté",
    cardTodaySalesDesc: "Nombre d'articles vendus aujourd'hui",
    cardTotalRevenue: "Revenu total",
    cardTotalRevenueDesc: "Montant total des ventes du jour",
    cardTopProduct: "Produit le plus vendu",
    cardBottomProduct: "Produit le moins vendu",
    cardTopUser: "Utilisateur avec le plus de ventes",
    loading: "Chargement...",
    qtyLabel: "Qté :",
    soldQtyLabel: "Qté vendue :",
  },
  ar: {
    moduleTitle: "وحدة الصيدلية",
    welcome: "مرحباً! ستفتح نافذة تنبيهات المخزون تلقائياً.",
    todayLabel: "اليوم:",
    alertsButtonTitle: "عرض تنبيهات المخزون",
    refreshButtonTitle: "تحديث مبيعات اليوم",
    cardTodaySales: "مبيعات اليوم",
    cardTodaySalesBadge: "الكمية",
    cardTodaySalesDesc: "عدد المنتجات المباعة اليوم",
    cardTotalRevenue: "إجمالي الإيراد",
    cardTotalRevenueDesc: "إجمالي مبلغ مبيعات اليوم",
    cardTopProduct: "أكثر منتج مبيعاً",
    cardBottomProduct: "أقل منتج مبيعاً",
    cardTopUser: "المستخدم الأكثر مبيعاً",
    loading: "جارٍ التحميل...",
    qtyLabel: "الكمية:",
    soldQtyLabel: "الكمية المباعة:",
  },
};

type DashboardStats = {
  totalQty: number;
  totalAmount: number;
  topProduct: {
    productId: string;
    code: string;
    name: string;
    qty: number;
    amount: number;
  } | null;
  bottomProduct: {
    productId: string;
    code: string;
    name: string;
    qty: number;
    amount: number;
  } | null;
  topUser: {
    userId: string;
    fullName: string | null;
    username: string | null;
    qty: number;
    amount: number;
  } | null;
};

const fmtMoney = (n: number, lang: Lang) =>
  new Intl.NumberFormat(localeMap[lang], {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n || 0);

export default function PharmacyHomePage() {
  const [showAlerts, setShowAlerts] = useState(false);

  // Sadece dashboard için kullanıyoruz
  const [activeDepotId, setActiveDepotId] = useState<string | undefined>(
    undefined
  );

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);

  const [lang, setLang] = useState<Lang>("tr");

  useEffect(() => {
    setLang(getInitialLang());
  }, []);

  /**
   * Bugün için collections üstünden dashboard hesapla
   * - depotId: gerçek depo id → sadece o depoyu al
   * - depotId: "ALL" → TÜM depoları al (backend böyle ayarlı)
   */
  const loadStats = async (depotId: string) => {
    try {
      setLoadingStats(true);
      setStatsError(null);

      // Bugünün tarih aralığı
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date();
      end.setHours(23, 59, 59, 999);

      const params = new URLSearchParams({
        depotId, // ZORUNLU – "ALL" da olabilir
        start: start.toISOString(),
        end: end.toISOString(),
        page: "1",
        pageSize: "2000",
        userId: "ALL",
      });

      const res = await fetch(`/api/sale/collections?${params.toString()}`, {
        cache: "no-store",
      });

      let data: any = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok) {
        throw new Error(data?.error || "İstatistikler alınamadı");
      }

      const items: any[] = Array.isArray(data?.items) ? data.items : [];
      const grandTotal: number = Number(data?.grandTotal || 0);

      if (!items.length) {
        setStats({
          totalQty: 0,
          totalAmount: 0,
          topProduct: null,
          bottomProduct: null,
          topUser: null,
        });
        return;
      }

      let totalQty = 0;

      const productMap = new Map<
        string,
        {
          productId: string;
          code: string;
          name: string;
          qty: number;
          amount: number;
        }
      >();

      const userMap = new Map<
        string,
        {
          userId: string;
          fullName: string | null;
          username: string | null;
          qty: number;
          amount: number;
        }
      >();

      for (const it of items) {
        const qty = Number(it.qty || 0);
        const amount = Number(it.total || 0);
        totalQty += qty;

        const productId: string = it.productId;
        const code: string = it.productCode || "";
        const name: string = it.productName || "";

        // ÜRÜN AGG
        const prevProd =
          productMap.get(productId) || {
            productId,
            code,
            name,
            qty: 0,
            amount: 0,
          };

        prevProd.qty += qty;
        prevProd.amount += amount;
        productMap.set(productId, prevProd);

        // KULLANICI AGG
        const userId: string = it.saleUserId || "UNKNOWN";
        const fullName: string | null = it.saleUserFullName || null;
        const username: string | null = it.saleUserUsername || null;

        const prevUser =
          userMap.get(userId) || {
            userId,
            fullName,
            username,
            qty: 0,
            amount: 0,
          };

        prevUser.qty += qty;
        prevUser.amount += amount;

        if (!prevUser.fullName && fullName) prevUser.fullName = fullName;
        if (!prevUser.username && username) prevUser.username = username;

        userMap.set(userId, prevUser);
      }

      const products = Array.from(productMap.values()).sort(
        (a, b) => b.qty - a.qty
      );
      const topProduct = products[0] || null;

      const nonZeroProducts = products.filter((p) => p.qty > 0);
      const bottomProduct =
        nonZeroProducts.length > 0
          ? nonZeroProducts[nonZeroProducts.length - 1]
          : null;

      const users = Array.from(userMap.values()).filter(
        (u) => u.userId !== "UNKNOWN"
      );
      users.sort((a, b) => b.amount - a.amount);
      const topUser = users[0] || null;

      setStats({
        totalQty,
        totalAmount: grandTotal,
        topProduct,
        bottomProduct,
        topUser,
      });
    } catch (err: any) {
      console.error("Dashboard stats error:", err);
      setStatsError(err?.message || "İstatistikler alınamadı");
      setStats(null);
    } finally {
      setLoadingStats(false);
    }
  };

  /** Sayfa açılınca:
   *  - Modal otomatik aç
   *  - activeDepotId'yi sadece dashboard için localStorage'tan çek
   *  - Dashboard'u:
   *      - aktif depo varsa → o depoya göre
   *      - yoksa → TÜM depolar ("ALL")
   *  - MİAD/SEVİYE modala depo göndermiyoruz (gizli sekmedeki gibi çalışsın)
   */
  useEffect(() => {
    setShowAlerts(true);

    const loadActiveDepot = async () => {
      try {
        const savedDepotId = localStorage.getItem("activeDepotId");

        if (savedDepotId) {
          setActiveDepotId(savedDepotId);
          await loadStats(savedDepotId);
        } else {
          await loadStats("ALL");
        }
      } catch (error) {
        console.error("Depo yüklenirken hata:", error);
      }
    };

    loadActiveDepot();
  }, []);

  const handleRefresh = () => {
    if (loadingStats) return;

    if (activeDepotId) {
      loadStats(activeDepotId);
    } else {
      loadStats("ALL");
    }
  };

  const todayLabel = new Date().toLocaleDateString(localeMap[lang]);
  const t = homeTexts[lang];

  return (
    <div className="p-6 space-y-6">
      {/* Başlık */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-white text-2xl font-bold mb-1">
            {t.moduleTitle}
          </h1>
          <p className="text-gray-200 text-sm">{t.welcome}</p>
          <p className="text-gray-300 text-xs mt-1">
            {t.todayLabel}{" "}
            <span className="font-semibold text-white">{todayLabel}</span>
          </p>
        </div>

        <div className="flex gap-2">
          {/* Stok uyarı butonu */}
          <button
            onClick={() => setShowAlerts(true)}
            className="flex items-center justify-center w-12 h-12 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-all duration-200 hover:scale-105 active:scale-95 shadow-md hover:shadow-lg"
            title={t.alertsButtonTitle}
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
          </button>

          {/* Günlük satışları yenile */}
          <button
            onClick={handleRefresh}
            className="flex items-center justify-center w-12 h-12 bg-white/90 text-slate-800 rounded-lg font-medium shadow hover:bg-white active:scale-95 transition-all"
            title={t.refreshButtonTitle}
          >
            {loadingStats ? (
              <svg
                className="w-6 h-6 animate-spin"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582M20 20v-5h-.581M5.5 9A7.5 7.5 0 0119 9M5 15a7.5 7.5 0 0013.5 0"
                />
              </svg>
            ) : (
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582M20 20v-5h-.581M5.5 9A7.5 7.5 0 0119 9M5 15a7.5 7.5 0 0013.5 0"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Hata mesajı */}
      {statsError && (
        <div className="bg-rose-500/10 border border-rose-500/40 text-rose-100 text-sm px-4 py-2 rounded-lg">
          {statsError}
        </div>
      )}

      {/* Dashboard kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Günün Satışları */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              {t.cardTodaySales}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
              {t.cardTodaySalesBadge}
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {loadingStats ? "..." : stats?.totalQty ?? 0}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {t.cardTodaySalesDesc}
          </p>
        </div>

  
<div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-col justify-between">
  <div className="flex items-center justify-between mb-2">
    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
      {t.cardTotalRevenue}
    </span>
  </div>
  <div className="text-2xl font-bold text-emerald-700">
    {loadingStats ? "..." : fmtMoney(stats?.totalAmount ?? 0, lang)}
  </div>
  <p className="text-xs text-slate-500 mt-1">
    {t.cardTotalRevenueDesc}
  </p>
</div>

        {/* En Çok Satılan Ürün */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              {t.cardTopProduct}
            </span>
          </div>
          {loadingStats ? (
            <p className="text-sm text-slate-500">{t.loading}</p>
          ) : (
            <>
              <div className="text-sm font-semibold text-slate-900 line-clamp-2 min-h-[2.5rem]">
                {stats?.topProduct?.name || "-"}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {t.qtyLabel}{" "}
                <span className="font-semibold text-slate-800">
                  {stats?.topProduct?.qty ?? 0}
                </span>
              </p>
            </>
          )}
        </div>

        {/* En Az Satılan Ürün + En Fazla Satış Yapan Kullanıcı */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-col gap-3">
          {/* En Az Satılan Ürün */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                {t.cardBottomProduct}
              </span>
            </div>
            {loadingStats ? (
              <p className="text-sm text-slate-500">{t.loading}</p>
            ) : (
              <>
                <div className="text-sm font-semibold text-slate-900 line-clamp-1">
                  {stats?.bottomProduct?.name || "-"}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t.qtyLabel}{" "}
                  <span className="font-semibold text-slate-800">
                    {stats?.bottomProduct?.qty ?? 0}
                  </span>
                </p>
              </>
            )}
          </div>

          {/* En Fazla Satış Yapan Kullanıcı */}
          <div className="border-t border-slate-100 pt-2">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                {t.cardTopUser}
              </span>
            </div>
            {loadingStats ? (
              <p className="text-sm text-slate-500">{t.loading}</p>
            ) : (
              <>
                <div className="text-sm font-semibold text-slate-900 line-clamp-1">
                  {stats?.topUser?.fullName ||
                    stats?.topUser?.username ||
                    "-"}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t.soldQtyLabel}{" "}
                  <span className="font-semibold text-slate-800">
                    {stats?.topUser?.qty ?? 0}
                  </span>
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Stok uyarı modalı – DİKKAT: depotId göndermiyoruz */}
      <StockAlertsModal open={showAlerts} onClose={() => setShowAlerts(false)} />
    </div>
  );
}
