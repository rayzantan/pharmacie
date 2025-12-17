"use client";

import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

/** ===== Dil tipi ve helper ===== */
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

/** ===== UI metinleri ===== */
const uiTexts: Record<
  Lang,
  {
    pageTitle: string;
    pageSubtitle: string;
    logout: string;
    loggingOutDots: string;
    defaultRole: string;
    goToModule: string;
  }
> = {
  tr: {
    pageTitle: "Sistem Modülleri",
    pageSubtitle: "İş akışınızı yönetmek için uygun modülü seçin",
    logout: "Çıkış",
    loggingOutDots: "...",
    defaultRole: "Kullanıcı",
    goToModule: "Modüle Git",
  },
  en: {
    pageTitle: "System Modules",
    pageSubtitle: "Select the appropriate module to manage your workflow",
    logout: "Logout",
    loggingOutDots: "...",
    defaultRole: "User",
    goToModule: "Go to Module",
  },
  fr: {
    pageTitle: "Modules du Système",
    pageSubtitle: "Choisissez le module adapté pour gérer votre flux de travail",
    logout: "Déconnexion",
    loggingOutDots: "...",
    defaultRole: "Utilisateur",
    goToModule: "Accéder au module",
  },
  ar: {
    pageTitle: "وحدات النظام",
    pageSubtitle: "اختر الوحدة المناسبة لإدارة سير عملك",
    logout: "تسجيل الخروج",
    loggingOutDots: "...",
    defaultRole: "المستخدم",
    goToModule: "الدخول إلى الوحدة",
  },
};

/** ===== Modül metinleri - GÜNCELLENMİŞ VERSİYON ===== */
type ModuleKey = "pharmacy" | "sales" | "admin";

type ModuleText = {
  label: string;
  description: string;
  features: string[];
};

const moduleTexts: Record<Lang, Record<ModuleKey, ModuleText>> = {
  tr: {
    pharmacy: {
      label: "Eczane",
      description: "İlaç ve reçete yönetim sistemi",
      features: ["Stok Takibi", "Stok Giriş", "İlaç Bilgi", "Depo"], // Reçete -> Stok Giriş
    },
    sales: {
      label: "Satış",
      description: "Satış ve faturalandırma platformu",
      features: ["POS", "Fatura", "Reçete", "Rapor"], // Müşteri -> Reçete
    },
    admin: {
      label: "Yönetim",
      description: "Sistem yönetim merkezi",
      features: ["Kullanıcı", "Yetki", "Rol", "Log"],
    },
  },
  en: {
    pharmacy: {
      label: "Pharmacy",
      description: "Medicine and prescription management",
      features: ["Stock", "Stock Entry", "Med Info", "Depot"], // Entries -> Stock Entry
    },
    sales: {
      label: "Sales",
      description: "Sales and invoicing platform",
      features: ["POS", "Invoice", "Prescription", "Reports"], // Customer -> Prescription
    },
    admin: {
      label: "Admin Panel",
      description: "Central system management",
      features: ["Users", "Access", "Roles", "Logs"],
    },
  },
  fr: {
    pharmacy: {
      label: "Pharmacie",
      description: "Gestion médicaments et ordonnances",
      features: ["Stock", "Entrée Stock", "Médicaments", "Dépôt"], // Ordonnance -> Entrée Stock
    },
    sales: {
      label: "Ventes",
      description: "Plateforme vente et facturation",
      features: ["Caisse", "Facture", "Ordonnance", "Rapport"], // Clients -> Ordonnance
    },
    admin: {
      label: "Administration",
      description: "Centre gestion système",
      features: ["Utilisateurs", "Accès", "Rôles", "Logs"],
    },
  },
  ar: {
    pharmacy: {
      label: "الصيدلية",
      description: "نظام إدارة الأدوية",
      features: ["المخزون", "إدخال المخزون", "الأدوية", "المخزن"], // الوصفات -> إدخال المخزون
    },
    sales: {
      label: "المبيعات",
      description: "منصة المبيعات",
      features: ["نقاط البيع", "الفواتير", "الوصفات", "التقارير"], // العملاء -> الوصفات
    },
    admin: {
      label: "الإدارة",
      description: "مركز إدارة النظام",
      features: ["المستخدمين", "الصلاحيات", "الأدوار", "السجلات"],
    },
  },
};

/** ===== Görsel configler (tasarım aynı) ===== */
const baseMods = [
  { 
    key: "pharmacy" as ModuleKey, 
    icon: "💊", 
    color: "purple" as const,
  },
  { 
    key: "sales" as ModuleKey, 
    icon: "🧾", 
    color: "pink" as const,
  },
  { 
    key: "admin" as ModuleKey, 
    icon: "⚡", 
    color: "blue" as const,
  },
];

const colorMap = {
  purple: { 
    light: "#8B5CF6", 
    medium: "#7C3AED", 
    dark: "#6D28D9",
    bg: "rgba(139, 92, 246, 0.1)",
  },
  pink: { 
    light: "#EC4899", 
    medium: "#DB2777", 
    dark: "#BE185D",
    bg: "rgba(236, 72, 153, 0.1)",
  },
  blue: { 
    light: "#3B82F6", 
    medium: "#2563EB", 
    dark: "#1D4ED8",
    bg: "rgba(59, 130, 246, 0.1)",
  },
};

const ArrowIcon = ({ isHovered, color }: { isHovered: boolean; color: keyof typeof colorMap }) => {
  const colors = colorMap[color];
  
  return (
    <motion.div
      animate={{ 
        x: isHovered ? 5 : 0,
        scale: isHovered ? 1.2 : 1,
      }}
      transition={{ duration: 0.3 }}
      className="relative"
    >
      <motion.svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        animate={{
          rotate: isHovered ? 45 : 0,
        }}
        transition={{ duration: 0.3 }}
      >
        <motion.path
          d="M5 12H19"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        />
        <motion.path
          d="M12 5L19 12L12 19"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        />
      </motion.svg>
    </motion.div>
  );
};

const SimpleLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
    <div className="flex items-center gap-3">
      <div className="w-4 h-4 bg-purple-500 rounded-full animate-bounce" />
      <div className="w-4 h-4 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }} />
      <div className="w-4 h-4 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
    </div>
  </div>
);

export default function OptimizedModules() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [activeHover, setActiveHover] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [lang, setLang] = useState<Lang>("tr");

  // Dil yükle
  useEffect(() => {
    setLang(getInitialLang());
  }, []);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut({ redirect: false });
      router.push("/login");
    } catch (error) {
      console.error("Logout error:", error);
      setIsLoggingOut(false);
    }
  };

  if (status === "loading") return <SimpleLoader />;

  const t = uiTexts[lang];
  const mTexts = moduleTexts[lang];

  const role = (session?.user as any)?.role as
    | "Admin"
    | "Pharmacy"
    | "Sales"
    | undefined;

  const userName = (session?.user as any)?.name || "";
  const userEmail = (session?.user as any)?.email || "";
  const nameParts = userName.split(" ");
  const firstName = nameParts[0] || "";
  const lastName = nameParts.slice(1).join(" ") || "";

  const filteredMods = baseMods
    .map((m) => ({
      ...m,
      label: mTexts[m.key].label,
      description: mTexts[m.key].description,
      features: mTexts[m.key].features,
    }))
    .filter((mod) => {
      if (role === "Admin") return true;
      if (role === "Pharmacy") return mod.key === "pharmacy";
      if (role === "Sales") return mod.key === "sales";
      return false;
    });

  const getRoleColor = (role: string) => {
    switch (role) {
      case "Admin":
        return "#8B5CF6";
      case "Pharmacy":
        return "#EC4899";
      case "Sales":
        return "#3B82F6";
      default:
        return "#6B7280";
    }
  };

  const roleColor = getRoleColor(role || "");

  const now = new Date();
  const locale = localeMap[lang];

  const dateStr = now.toLocaleDateString(locale, { 
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const timeStr = now.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 relative overflow-hidden">
      {/* Arkaplan Efektleri */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 -left-10 w-72 h-72 bg-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 -right-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-6">
        {/* Üst Bar - Sol: Kullanıcı, Sağ: Çıkış ve Tarih */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-center pt-8 mb-16"
        >
          {/* Sol: Kullanıcı Profil Kartı */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="flex items-center gap-4"
          >
            {/* Avatar */}
            <div className="relative">
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-lg relative overflow-hidden"
                style={{
                  background: "linear-gradient(135deg, #8B5CF6, #3B82F6)",
                }}
              >
                {firstName.charAt(0)}
                {lastName.charAt(0)}
                <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent" />
              </motion.div>
              
              {/* Online status */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.5 }}
                className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-slate-900"
              />
            </div>

            {/* Kullanıcı Bilgileri */}
            <div>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="flex items-center gap-3 mb-1"
              >
                <h2 className="text-xl font-bold text-white">
                  {firstName} {lastName}
                </h2>
                <span 
                  className="px-2 py-1 rounded-lg text-xs font-medium capitalize"
                  style={{
                    background: `rgba(${parseInt(roleColor.slice(1, 3), 16)}, ${parseInt(
                      roleColor.slice(3, 5),
                      16
                    )}, ${parseInt(roleColor.slice(5, 7), 16)}, 0.15)`,
                    color: roleColor,
                  }}
                >
                  {role || t.defaultRole}
                </span>
              </motion.div>
              
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="text-gray-400 text-sm"
              >
                {userEmail}
              </motion.p>
            </div>
          </motion.div>

          {/* Sağ: Çıkış Butonu ve Tarih */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="flex items-center gap-6"
          >
            {/* Tarih Bilgisi */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-right"
            >
              <p className="text-gray-300 text-sm font-medium">
                {dateStr}
              </p>
              <p className="text-gray-500 text-xs">
                {timeStr}
              </p>
            </motion.div>

            {/* Çıkış Butonu */}
            <motion.button
              onClick={handleLogout}
              disabled={isLoggingOut}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="group relative flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-red-500/20 border border-white/10 hover:border-red-400/30 transition-all duration-300 backdrop-blur-sm"
            >
              {isLoggingOut ? (
                <div className="w-4 h-4 border-2 border-red-400/30 border-t-red-400 rounded-full animate-spin" />
              ) : (
                <motion.svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="text-red-400 group-hover:text-red-300"
                >
                  <path
                    d="M9 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H9"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M16 17L21 12L16 7"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M21 12H9"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </motion.svg>
              )}
              <span className="text-red-400 group-hover:text-red-300 font-medium text-sm">
                {isLoggingOut ? t.loggingOutDots : t.logout}
              </span>
            </motion.button>
          </motion.div>
        </motion.header>

        {/* Ana İçerik - Modüller */}
        <div className="text-center mb-12">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-5xl font-bold text-white mb-4 bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent"
          >
            {t.pageTitle}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="text-xl text-gray-300 max-w-2xl mx-auto"
          >
            {t.pageSubtitle}
          </motion.p>
        </div>

        {/* Modül Grid - SABİT YÜKSEKLİK ve DAHA İYİ BOYUTLANDIRMA */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <AnimatePresence>
            {filteredMods.map((m, i) => {
              const colors = colorMap[m.color];
              const isHovered = activeHover === m.key;
              
              return (
                <motion.div
                  key={m.key}
                  initial={{ opacity: 0, y: 30, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ 
                    delay: 0.6 + i * 0.15,
                    type: "spring",
                    stiffness: 100,
                  }}
                  whileHover={{ 
                    y: -8,
                    scale: 1.02,
                  }}
                  onHoverStart={() => setActiveHover(m.key)}
                  onHoverEnd={() => setActiveHover(null)}
                  className="relative group"
                >
                  <Link href={`/${m.key}`}>
                    {/* SABİT YÜKSEKLİK ve DAHA İYİ BOYUTLANDIRMA */}
                    <div 
                      className="relative h-96 bg-white/5 backdrop-blur-lg rounded-3xl border border-white/10 p-6 overflow-hidden cursor-pointer transition-all duration-500 hover:border-white/20 flex flex-col"
                      style={{
                        boxShadow: isHovered 
                          ? `0 20px 60px ${colors.light}25, inset 0 1px 0 ${colors.light}10` 
                          : "0 8px 32px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.1)",
                      }}
                    >
                      {/* Gradient Overlay */}
                      <div 
                        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                        style={{ 
                          background: `radial-gradient(circle at top, ${colors.bg}, transparent 70%)`,
                        }}
                      />

                      {/* Işık Efekti */}
                      <div 
                        className="absolute top-0 left-0 w-full h-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        style={{
                          background: `linear-gradient(90deg, transparent, ${colors.light}, transparent)`,
                        }}
                      />

                      <div className="relative z-10 flex flex-col h-full">
                        {/* İkon - Daha küçük */}
                        <motion.div
                          whileHover={{ scale: 1.1, rotate: 5 }}
                          className="w-16 h-16 rounded-xl mb-4 flex items-center justify-center text-2xl mx-auto relative"
                          style={{
                            background: `linear-gradient(135deg, ${colors.light}, ${colors.medium})`,
                            boxShadow: `0 8px 32px ${colors.light}40, inset 0 1px 0 rgba(255,255,255,0.2)`,
                          }}
                        >
                          {m.icon}
                          <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent rounded-xl" />
                        </motion.div>

                        {/* Başlık ve Açıklama */}
                        <div className="text-center space-y-3 mb-4 flex-shrink-0">
                          <h3 
                            className="text-xl font-bold text-white"
                            style={{
                              color: isHovered ? colors.light : "white",
                            }}
                          >
                            {m.label}
                          </h3>
                          <p className="text-gray-300 text-sm leading-tight">
                            {m.description}
                          </p>
                        </div>

                        {/* Özellikler - Daha kompakt */}
                        <div className="mb-4 flex-grow">
                          <div className="grid grid-cols-2 gap-2">
                            {m.features.map((feature, idx) => (
                              <motion.div
                                key={idx}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.8 + idx * 0.1 }}
                                whileHover={{ 
                                  scale: 1.05,
                                  background: "rgba(255,255,255,0.1)",
                                }}
                                className="p-2 rounded-lg bg-white/5 border border-white/5 backdrop-blur-sm text-center"
                              >
                                <span className="text-gray-200 text-xs font-medium leading-tight">
                                  {feature}
                                </span>
                              </motion.div>
                            ))}
                          </div>
                        </div>

                        {/* Buton - Alt kısımda sabit */}
                        <motion.div
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="flex justify-center mt-auto"
                        >
                          <div
                            className="px-6 py-3 rounded-xl text-white font-semibold w-full text-center transition-all duration-300 flex items-center justify-center gap-2 group/btn backdrop-blur-sm"
                            style={{
                              background: `linear-gradient(135deg, ${colors.medium}, ${colors.dark})`,
                              boxShadow: `0 4px 20px ${colors.medium}40, inset 0 1px 0 rgba(255,255,255,0.2)`,
                            }}
                          >
                            <span className="text-sm">{t.goToModule}</span>
                            <ArrowIcon isHovered={isHovered} color={m.color} />
                          </div>
                        </motion.div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}