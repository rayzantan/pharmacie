"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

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

const layoutTexts: Record<
  Lang,
  {
    home: string;
    definitions: string;
    entry: string;
    exit: string;
    reports: string;
    modulesTitle: string;
    logoutTitle: string;
  }
> = {
  tr: {
    home: "Ana Sayfa",
    definitions: "Tanımlar",
    entry: "Giriş Fişleri",
    exit: "Stok Çıkış",
    reports: "Raporlar",
    modulesTitle: "Modüllere Git",
    logoutTitle: "Çıkış Yap",
  },
  en: {
    home: "Home",
    definitions: "Definitions",
    entry: "Stock Entries",
    exit: "Stock Exit",
    reports: "Reports",
    modulesTitle: "Go to Modules",
    logoutTitle: "Log Out",
  },
  fr: {
    home: "Accueil",
    definitions: "Définitions",
    entry: "Bons d'entrée",
    exit: "Sortie de stock",
    reports: "Rapports",
    modulesTitle: "Aller aux modules",
    logoutTitle: "Se déconnecter",
  },
  ar: {
    home: "الرئيسية",
    definitions: "التعريفات",
    entry: "إيصالات الإدخال",
    exit: "خروج المخزون",
    reports: "التقارير",
    modulesTitle: "الذهاب إلى الوحدات",
    logoutTitle: "تسجيل الخروج",
  },
};

export default function PharmacyLayout({ children }: { children: React.ReactNode }) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const pathname = usePathname();
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("tr");

  useEffect(() => {
    setLang(getInitialLang());
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const Tab = ({
    href,
    labelKey,
  }: {
    href: string;
    labelKey: keyof (typeof layoutTexts)["tr"];
  }) => {
    const isActive = pathname === href;
    const t = layoutTexts[lang];

    return (
      <a
        href={href}
        className={`px-6 py-3 rounded-2xl backdrop-blur-md border text-white transform transition-all duration-300 shadow-lg ${
          isActive
            ? "bg-white/30 border-white/40 shadow-white/20 scale-105"
            : "bg-white/10 border-white/20 hover:bg-white/20 hover:scale-105 hover:border-white/40 hover:shadow-white/10"
        } active:scale-95`}
      >
        {t[labelKey]}
      </a>
    );
  };

  const handleModules = () => {
    console.log("Modüller sayfasına yönlendiriliyor...");
    router.push("/modules");
  };

  const handleLogout = () => {
    console.log("Çıkış yapılıyor, login sayfasına yönlendiriliyor...");
    router.push("/login");
  };

  return (
    <div
      className="
        min-h-screen 
        bg-gradient-to-br 
        from-purple-700 
        via-orange-500 
        to-white
        relative 
        overflow-hidden
      "
    >
      {/* Background Effects */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.22),_transparent_60%)] pointer-events-none" />

      {/* Header */}
      <header className="relative z-10">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-2xl border border-white/30 flex items-center justify-center shadow-2xl">
                <span className="text-2xl">💊</span>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">SOFTAVIX</h1>
                {/* Alt satır: canlı tarih + saat */}
                <p className="text-white/80 text-sm">
                  {currentTime.toLocaleDateString("tr-TR", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  })}{" "}
                  |{" "}
                  {currentTime.toLocaleTimeString("tr-TR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>

            <nav className="flex gap-3">
              <Tab href="/pharmacy" labelKey="home" />
              <Tab href="/pharmacy/definitions" labelKey="definitions" />
              <Tab href="/pharmacy/entry" labelKey="entry" />
              <Tab href="/pharmacy/exit" labelKey="exit" />
              <Tab href="/pharmacy/reports" labelKey="reports" />
            </nav>

            {/* Modüller ve Çıkış Butonları */}
            <div className="flex items-center gap-4">
              {/* Modüllere Git Butonu - Mavi Ton */}
              <button
                onClick={handleModules}
                className="p-3 rounded-2xl bg-gradient-to-br from-blue-500/80 to-blue-400/60 backdrop-blur-md border border-blue-300/40 text-white shadow-lg hover:scale-105 hover:bg-blue-600/70 transform transition-all duration-300 active:scale-95 flex items-center justify-center group"
                title={layoutTexts[lang].modulesTitle}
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

              {/* Dikey Çizgi */}
              <div className="h-8 w-px bg-white/40"></div>

              {/* Çıkış İkonu - Kırmızı Ton */}
              <button
                onClick={handleLogout}
                className="p-3 rounded-2xl bg-gradient-to-br from-red-500/80 to-red-400/60 backdrop-blur-md border border-red-300/40 text-white shadow-lg hover:scale-105 hover:bg-red-600/70 transform transition-all duration-300 active:scale-95 flex items-center justify-center group"
                title={layoutTexts[lang].logoutTitle}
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
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 py-8">
        <div className="bg-white/10 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl">
          <div className="p-10">{children}</div>
        </div>
      </main>
    </div>
  );
}
