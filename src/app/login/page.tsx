"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { User, Lock, Globe, Eye, EyeOff, Building2, Sparkles, Fingerprint, Server } from "lucide-react";
import { signIn } from "next-auth/react";

// Dil çevirileri
const translations = {
  tr: {
    title: "SOFTAVIX",
    subtitle: "Premium Pharmacy System",
    systemLogin: "Sistem Girişi",
    welcome: "Sisteme hoş geldiniz",
    username: "Kullanıcı adınız",
    password: "Şifreniz",
    language: "Dil",
    loginButton: "Sisteme Giriş Yap",
    loggingIn: "Giriş Yapılıyor...",
    requiredFields: "Kullanıcı adı ve şifre zorunludur",
    userInactive: "Kullanıcı pasif durumda. Sisteme giriş yapamazsın.",
    invalidCredentials: "Geçersiz kullanıcı adı veya şifre",
    copyright: "© SOFTAVIX Pharmacy"
  },
  en: {
    title: "SOFTAVIX",
    subtitle: "Premium Pharmacy System",
    systemLogin: "System Login",
    welcome: "Welcome to the system",
    username: "Your username",
    password: "Your password",
    language: "Language",
    loginButton: "Login to System",
    loggingIn: "Logging in...",
    requiredFields: "Username and password are required",
    userInactive: "User is inactive. You cannot log in to the system.",
    invalidCredentials: "Invalid username or password",
    copyright: "© SOFTAVIX Pharmacy"
  },
  fr: {
    title: "SOFTAVIX",
    subtitle: "Système de Pharmacie Premium",
    systemLogin: "Connexion Système",
    welcome: "Bienvenue dans le système",
    username: "Votre nom d'utilisateur",
    password: "Votre mot de passe",
    language: "Langue",
    loginButton: "Se connecter au système",
    loggingIn: "Connexion...",
    requiredFields: "Le nom d'utilisateur et le mot de passe sont obligatoires",
    userInactive: "L'utilisateur est inactif. Vous ne pouvez pas vous connecter au système.",
    invalidCredentials: "Nom d'utilisateur ou mot de passe invalide",
    copyright: "© SOFTAVIX Pharmacy"
  },
  ar: {
    title: "SOFTAVIX",
    subtitle: "نظام الصيدلية المتميز",
    systemLogin: "تسجيل الدخول للنظام",
    welcome: "مرحباً بكم في النظام",
    username: "اسم المستخدم",
    password: "كلمة المرور",
    language: "اللغة",
    loginButton: "تسجيل الدخول للنظام",
    loggingIn: "جاري تسجيل الدخول...",
    requiredFields: "اسم المستخدم وكلمة المرور مطلوبان",
    userInactive: "المستخدم غير نشط. لا يمكنك تسجيل الدخول إلى النظام.",
    invalidCredentials: "اسم المستخدم أو كلمة المرور غير صحيحة",
    copyright: "© SOFTAVIX Pharmacy"
  }
};

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [lang, setLang] = useState<"tr" | "en" | "fr" | "ar">("tr");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState({
    username: false,
    password: false,
    lang: false
  });
  const [isClient, setIsClient] = useState(false);

  // Client-side kontrolü
  useEffect(() => {
    setIsClient(true);
  }, []);

  // 👉 1) İlk açılışta dili localStorage'dan çek
  useEffect(() => {
    if (!isClient) return;
    const stored = window.localStorage.getItem("lang");
    if (stored === "tr" || stored === "en" || stored === "fr" || stored === "ar") {
      setLang(stored);
    }
  }, [isClient]);

  // 👉 2) Dil değişince localStorage'a yaz
  useEffect(() => {
    if (!isClient) return;
    window.localStorage.setItem("lang", lang);
    // Dil değişince eski hata mesajını temizle
    setError(null);
  }, [lang, isClient]);

  const t = translations[lang];

  // Otomatik doldurma tespiti için useEffect
  useEffect(() => {
    if (!isClient) return;
    
    const checkAutofill = () => {
      const usernameInput = document.querySelector('input[type="text"]') as HTMLInputElement;
      const passwordInput = document.querySelector('input[type="password"]') as HTMLInputElement;
      
      if (usernameInput?.matches(':-webkit-autofill')) {
        setUsername(usernameInput.value);
        setIsFocused(prev => ({ ...prev, username: true }));
      }
      
      if (passwordInput?.matches(':-webkit-autofill')) {
        setPassword(passwordInput.value);
        setIsFocused(prev => ({ ...prev, password: true }));
      }
    };

    const timer = setTimeout(checkAutofill, 100);
    return () => clearTimeout(timer);
  }, [isClient]);

  const submit = async () => {
    setError(null);
    if (!username || !password) {
      setError(t.requiredFields);
      return;
    }
    
    setLoading(true);
    const res = await signIn("credentials", { 
      redirect: false, 
      username, 
      password 
    });
    
    setLoading(false);
    
    if (res?.error) {
      if (res.error === "USER_INACTIVE") {
        setError(t.userInactive);
      } else {
        setError(t.invalidCredentials);
      }
    } else {
      router.push("/modules");
    }
  };

  const handleFocus = (field: string) => {
    setIsFocused(prev => ({ ...prev, [field]: true }));
  };

  const handleBlur = (field: string) => {
    setIsFocused(prev => ({ ...prev, [field]: false }));
  };

  const languages = {
    tr: { name: "Türkçe", flag: "" },
    en: { name: "English", flag: "" },
    fr: { name: "Français", flag: "" },
    ar: { name: "العربية", flag: "" }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 relative overflow-hidden">
      {/* CSS çözümü için style tag'i ekleyin */}
      <style jsx global>{`
        /* Otomatik doldurma stillerini override et */
        input:-webkit-autofill,
        input:-webkit-autofill:hover,
        input:-webkit-autofill:focus,
        input:-webkit-autofill:active {
          -webkit-text-fill-color: white !important;
          -webkit-box-shadow: 0 0 0px 1000px rgba(30, 41, 59, 0.8) inset !important;
          background-clip: content-box !important;
          border: 1px solid rgba(59, 130, 246, 0.5) !important;
          caret-color: white !important;
          transition: background-color 5000s ease-in-out 0s !important;
        }
        
        /* Otomatik doldurma için ikon rengini değiştir */
        input:-webkit-autofill ~ .absolute .text-slate-500,
        input:-webkit-autofill ~ .absolute .text-blue-400 {
          color: rgb(96 165 250) !important;
        }

        /* Arapça için RTL desteği */
        .rtl-direction {
          direction: rtl;
        }
      `}</style>

      {/* Luxury Background Elements */}
      <div className="absolute inset-0 -z-10">
        {/* Animated Gradient Orbs */}
        <motion.div
          animate={{
            x: [0, 100, 0],
            y: [0, -50, 0],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full mix-blend-screen filter blur-3xl"
        />
        <motion.div
          animate={{
            x: [0, -80, 0],
            y: [0, 60, 0],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute top-3/4 right-1/4 w-80 h-80 bg-purple-500/10 rounded-full mix-blend-screen filter blur-3xl"
        />
        <motion.div
          animate={{
            x: [0, 60, 0],
            y: [0, 80, 0],
          }}
          transition={{
            duration: 30,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute bottom-1/4 left-3/4 w-72 h-72 bg-cyan-500/10 rounded-full mix-blend-screen filter blur-3xl"
        />

        {/* Geometric Patterns */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0 bg-[linear-gradient(30deg,transparent_0%,transparent_74%,white_75%,white_76%,transparent_77%,transparent_100%),linear-gradient(150deg,transparent_0%,transparent_74%,white_75%,white_76%,transparent_77%,transparent_100%)] bg-[size:100px_100px]" />
        </div>

        {/* Floating Particles - Client-side only */}
        {isClient && [...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-white/30 rounded-full"
            initial={{
              x: Math.random() * window.innerWidth,
              y: Math.random() * window.innerHeight,
            }}
            animate={{
              y: [0, -100, 0],
              opacity: [0, 1, 0],
            }}
            transition={{
              duration: 15 + Math.random() * 10,
              repeat: Infinity,
              delay: Math.random() * 5,
            }}
          />
        ))}
      </div>

      {/* Main Content */}
      <div className="flex min-h-screen items-center justify-center p-6 relative">
        {/* Luxury Card */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ 
            duration: 0.8, 
            ease: [0.23, 1, 0.32, 1] 
          }}
          className="w-full max-w-lg"
        >
          {/* Card Glow Effect */}
          <div className="relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl blur-2xl opacity-30 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
            
            <div className={`relative bg-slate-900/80 backdrop-blur-2xl rounded-3xl border border-slate-700/50 shadow-2xl overflow-hidden ${lang === 'ar' ? 'rtl-direction' : ''}`}>
              
              {/* Premium Header */}
              <div className="relative px-10 py-8 bg-gradient-to-r from-slate-800 to-slate-900 border-b border-slate-700/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <motion.div
                      whileHover={{ scale: 1.1, rotate: 5 }}
                      className="relative"
                    >
                      <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-2xl">
                        <Building2 className="w-7 h-7 text-white" />
                      </div>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                        className="absolute -inset-2 border-2 border-blue-400/30 rounded-2xl"
                      />
                    </motion.div>
                    <div className={lang === 'ar' ? 'text-right' : ''}>
                      <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
                        {t.title}
                      </h1>
                      <p className="text-slate-400 text-sm font-light">{t.subtitle}</p>
                    </div>
                  </div>
                </div>
                
                {/* Decorative Line */}
                <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent" />
              </div>

              {/* Login Form */}
              <div className="p-10">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className={`text-center mb-8 ${lang === 'ar' ? 'rtl-direction' : ''}`}
                >
                  <h2 className="text-3xl font-light text-white mb-2">
                    {t.systemLogin}
                  </h2>
                  <p className="text-slate-400 font-light">
                    {t.welcome}
                  </p>
                </motion.div>

                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="mb-6 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 backdrop-blur-sm"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></div>
                        <span className="text-red-200 text-sm font-medium">{error}</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="space-y-6">
                  {/* Username Field */}
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileFocus={{ scale: 1.02 }}
                    className="relative group"
                  >
                    <div className={`absolute left-4 top-1/2 -translate-y-1/2 transition-all duration-300 ${
                      isFocused.username || username ? 'text-blue-400 scale-110' : 'text-slate-500'
                    } group-hover:text-blue-400 autofill-icon`}>
                      <User size={20} />
                    </div>
                    <input
                      className="w-full rounded-2xl border border-slate-700 bg-slate-800/50 backdrop-blur-sm pl-12 pr-6 py-4 outline-none transition-all duration-300 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 placeholder-slate-500 text-white font-light tracking-wide group-hover:bg-slate-800/70 autofill-fix"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      onFocus={() => handleFocus('username')}
                      onBlur={() => handleBlur('username')}
                      onKeyDown={(e) => e.key === 'Enter' && submit()}
                      placeholder={t.username}
                      autoFocus
                    />
                  </motion.div>

                  {/* Password Field */}
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileFocus={{ scale: 1.02 }}
                    className="relative group"
                  >
                    <div className={`absolute left-4 top-1/2 -translate-y-1/2 transition-all duration-300 ${
                      isFocused.password || password ? 'text-blue-400 scale-110' : 'text-slate-500'
                    } group-hover:text-blue-400 autofill-icon`}>
                      <Lock size={20} />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      className="w-full rounded-2xl border border-slate-700 bg-slate-800/50 backdrop-blur-sm pl-12 pr-12 py-4 outline-none transition-all duration-300 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 placeholder-slate-500 text-white font-light tracking-wide group-hover:bg-slate-800/70 autofill-fix"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onFocus={() => handleFocus('password')}
                      onBlur={() => handleBlur('password')}
                      onKeyDown={(e) => e.key === 'Enter' && submit()}
                      placeholder={t.password}
                    />
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-blue-400 transition-colors duration-200"
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </motion.button>
                  </motion.div>

                  {/* Language Selector */}
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileFocus={{ scale: 1.02 }}
                    className="relative group"
                  >
                    <div className={`absolute left-4 top-1/2 -translate-y-1/2 transition-all duration-300 ${
                      isFocused.lang ? 'text-blue-400 scale-110' : 'text-slate-500'
                    } group-hover:text-blue-400`}>
                      <Globe size={20} />
                    </div>
                    <select
                      className="w-full appearance-none rounded-2xl border border-slate-700 bg-slate-800/50 backdrop-blur-sm pl-12 pr-10 py-4 outline-none transition-all duration-300 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 text-white font-light tracking-wide cursor-pointer group-hover:bg-slate-800/70"
                      value={lang}
                      onChange={(e) => setLang(e.target.value as any)}
                      onFocus={() => handleFocus('lang')}
                      onBlur={() => handleBlur('lang')}
                    >
                      {Object.entries(languages).map(([code, { name, flag }]) => (
                        <option key={code} value={code} className="bg-slate-800 text-white">
                          {flag} {name}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </motion.div>

                  {/* Login Button */}
                  <motion.button
                    whileHover={{ 
                      scale: 1.02,
                      boxShadow: "0 20px 40px -10px rgba(59, 130, 246, 0.3)"
                    }}
                    whileTap={{ scale: 0.98 }}
                    onClick={submit}
                    disabled={loading}
                    className="w-full rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold py-5 shadow-2xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden group"
                  >
                    {/* Animated Background */}
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    
                    {/* Content */}
                    <div className="relative z-10 flex items-center justify-center space-x-3">
                      {loading ? (
                        <>
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                            className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full"
                          />
                          <span className="text-lg font-medium">{t.loggingIn}</span>
                        </>
                      ) : (
                        <>
                          <Fingerprint className="w-6 h-6" />
                          <span className="text-lg font-medium">{t.loginButton}</span>
                          <Sparkles className="w-5 h-5" />
                        </>
                      )}
                    </div>

                    {/* Shine Effect */}
                    <motion.div
                      animate={{ x: [-100, 300] }}
                      transition={{ duration: 2, repeat: Infinity, delay: 1 }}
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12"
                    />
                  </motion.button>
                </div>

                {/* Premium Footer */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  className="mt-8 pt-6 border-t border-slate-700/50"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-4 text-slate-500">
                      <div className="flex items-center space-x-1">
                        <Server className="w-3 h-3" />
                        <span>v1.1.11</span>
                      </div>
                    </div>
                    <div className="text-slate-500">
                      {t.copyright} {new Date().getFullYear()}
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}