"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  Shield,
  CheckCircle2,
  XCircle,
  Users,
  Search,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Activity,
} from "lucide-react";

/** ===== Types ===== */
type UserRole = "Admin" | "Pharmacy" | "Sales";

type AdminUser = {
  id: string;
  fullName: string;
  username: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
  email?: string | null;
  phone?: string | null;
  birthDate?: string | null;
  notes?: string | null;
};

type LogEntry = {
  id: string;
  timestamp: string;
  actionType: "CREATE" | "UPDATE" | "DELETE" | "REFUND" | "EXPIRY_CHANGE" | "STOCK_IN";
  module: "PRODUCT" | "SALE" | "STOCK_ENTRY" | "STOCK_EXPIRY" | "REFUND" | "USER";
  userId: string;
  user: {
    id: string;
    fullName: string;
    username: string;
  };
  description: string;
  details: {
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
    originalSaleId?: string;
    originalSaleDocNo?: string;
    depotId?: string;
    depotName?: string;
    items?: any[];
    totalItems?: number;
    totalAmount?: number;
    originalSaleUser?: {
      id: string;
      fullName: string;
      username: string;
    };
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
    header: {
      title: "Yönetim Paneli",
      subtitle: "Kullanıcı tanımlama, rol yönetimi ve sistem logları.",
      modules: "Modüllere Git",
      logout: "Çıkış Yap",
    },
    tabs: {
      users: "Kullanıcı Yönetimi",
      logs: "Sistem Logları",
    },
    userManagement: {
      addUser: "Yeni Kullanıcı Ekle",
      addUserDesc: "Adı Soyadı, login bilgileri, rol ve iletişim bilgilerini tanımlayın.",
      definedUsers: "Tanımlı Kullanıcılar",
      definedUsersDesc: "Rol, durum ve arama filtresi ile kayıtları görüntüleyin.",
      totalUsers: "Toplam: {count}",
      searchPlaceholder: "Ad / kullanıcı adı",
      roleFilter: "Rol:",
      allRoles: "Tümü",
      admin: "Admin",
      pharmacy: "Eczane",
      sales: "Satış",
    },
    userForm: {
      fullName: "Adı Soyadı",
      fullNameRequired: "Adı Soyadı *",
      birthDate: "Doğum Tarihi",
      email: "E-posta",
      phone: "Telefon",
      username: "Kullanıcı Adı",
      usernameRequired: "Kullanıcı Adı *",
      password: "Şifre",
      passwordRequired: "Şifre *",
      passwordPlaceholder: "Şifreyi siz belirleyin",
      role: "Rol",
      active: "Aktif",
      inactive: "Pasif",
      inactiveDesc: "Sisteme giriş yapamaz",
      notes: "Not / Açıklama",
      notesPlaceholder: "Örn: Nöbetçi, gece vardiyası, yetki notları...",
      saveUser: "Kullanıcıyı Kaydet",
      saving: "Kaydediliyor...",
      editUser: "Kullanıcıyı Düzenle",
      newPassword: "Yeni Şifre (opsiyonel)",
      newPasswordPlaceholder: "Boş bırakırsan aynen kalır",
      saveChanges: "Değişiklikleri Kaydet",
      cancel: "İptal",
    },
    userList: {
      role: "Rol",
      active: "Aktif",
      inactive: "Pasif",
      username: "Kullanıcı adı:",
      email: "E-posta:",
      phone: "Telefon:",
      birthDate: "Doğum:",
      createdAt: "Oluşturma:",
      notes: "Not:",
      noUsers: "Kriterlere uygun kullanıcı bulunamadı.",
      noUsersAdd: "Soldaki formdan yeni kullanıcı ekleyebilirsiniz.",
      pagination: "{start}–{end} / {total} kullanıcı",
    },
    logs: {
      title: "Sistem Logları",
      subtitle: "Sistemde yapılan tüm işlemlerin kayıtları",
      totalRecords: "Toplam: {count} kayıt",
      startDate: "Başlangıç Tarihi",
      endDate: "Bitiş Tarihi",
      actionType: "İşlem Türü",
      module: "Modül",
      user: "Kullanıcı",
      allUsers: "Tüm Kullanıcılar",
      search: "Arama",
      searchPlaceholder: "Ürün adı, fiş no, açıklama, kullanıcı...",
      filter: "Filtrele",
      date: "Tarih",
      time: "Saat",
      description: "Açıklama",
      changedFields: "Değişen alanlar:",
      pagination: "{start}-{end} / {total} log kaydı",
      loading: "Loglar yükleniyor...",
      noRecords: "Filtre kriterlerinize uygun log kaydı bulunamadı.",
    },
    alerts: {
      error: "Hata oluştu",
      success: "Başarılı",
      userCreated: "Kullanıcı başarıyla eklendi.",
      userUpdated: "Kullanıcı başarıyla güncellendi.",
      requiredFields: "Adı Soyadı, kullanıcı adı ve şifre zorunludur.",
      serverError: "Sunucu hatası oluştu.",
    },
    modals: {
      close: "Kapat",
      save: "Kaydet",
      cancel: "İptal",
      delete: "Sil",
      confirm: "Onayla",
      success: "Başarılı",
      error: "Hata",
      warning: "Uyarı",
      info: "Bilgi"
    },
  },
  en: {
    header: {
      title: "Admin Panel",
      subtitle: "User management, role management and system logs.",
      modules: "Go to Modules",
      logout: "Logout",
    },
    tabs: {
      users: "User Management",
      logs: "System Logs",
    },
    userManagement: {
      addUser: "Add New User",
      addUserDesc: "Define name, login information, role and contact details.",
      definedUsers: "Defined Users",
      definedUsersDesc: "View records with role, status and search filter.",
      totalUsers: "Total: {count}",
      searchPlaceholder: "Name / username",
      roleFilter: "Role:",
      allRoles: "All",
      admin: "Admin",
      pharmacy: "Pharmacy",
      sales: "Sales",
    },
    userForm: {
      fullName: "Full Name",
      fullNameRequired: "Full Name *",
      birthDate: "Birth Date",
      email: "Email",
      phone: "Phone",
      username: "Username",
      usernameRequired: "Username *",
      password: "Password",
      passwordRequired: "Password *",
      passwordPlaceholder: "Set the password yourself",
      role: "Role",
      active: "Active",
      inactive: "Inactive",
      inactiveDesc: "Cannot log in to system",
      notes: "Notes / Description",
      notesPlaceholder: "Ex: On duty, night shift, authorization notes...",
      saveUser: "Save User",
      saving: "Saving...",
      editUser: "Edit User",
      newPassword: "New Password (optional)",
      newPasswordPlaceholder: "Leave blank to keep current",
      saveChanges: "Save Changes",
      cancel: "Cancel",
    },
    userList: {
      role: "Role",
      active: "Active",
      inactive: "Inactive",
      username: "Username:",
      email: "Email:",
      phone: "Phone:",
      birthDate: "Birth:",
      createdAt: "Created:",
      notes: "Notes:",
      noUsers: "No users found matching criteria.",
      noUsersAdd: "You can add new users from the form on the left.",
      pagination: "{start}–{end} / {total} users",
    },
    logs: {
      title: "System Logs",
      subtitle: "Records of all operations in the system",
      totalRecords: "Total: {count} records",
      startDate: "Start Date",
      endDate: "End Date",
      actionType: "Action Type",
      module: "Module",
      user: "User",
      allUsers: "All Users",
      search: "Search",
      searchPlaceholder: "Product name, document no, description, user...",
      filter: "Filter",
      date: "Date",
      time: "Time",
      description: "Description",
      changedFields: "Changed fields:",
      pagination: "{start}-{end} / {total} log records",
      loading: "Loading logs...",
      noRecords: "No log records found matching your filter criteria.",
    },
    alerts: {
      error: "Error occurred",
      success: "Success",
      userCreated: "User added successfully.",
      userUpdated: "User updated successfully.",
      requiredFields: "Full name, username and password are required.",
      serverError: "Server error occurred.",
    },
    modals: {
      close: "Close",
      save: "Save",
      cancel: "Cancel",
      delete: "Delete",
      confirm: "Confirm",
      success: "Success",
      error: "Error",
      warning: "Warning",
      info: "Info"
    },
  },
  fr: {
    header: {
      title: "Panneau d'Administration",
      subtitle: "Gestion des utilisateurs, gestion des rôles et journaux système.",
      modules: "Aller aux Modules",
      logout: "Déconnexion",
    },
    tabs: {
      users: "Gestion des Utilisateurs",
      logs: "Journaux Système",
    },
    userManagement: {
      addUser: "Ajouter un Utilisateur",
      addUserDesc: "Définir le nom, les informations de connexion, le rôle et les coordonnées.",
      definedUsers: "Utilisateurs Définis",
      definedUsersDesc: "Voir les enregistrements avec filtre de rôle, statut et recherche.",
      totalUsers: "Total : {count}",
      searchPlaceholder: "Nom / nom d'utilisateur",
      roleFilter: "Rôle :",
      allRoles: "Tous",
      admin: "Admin",
      pharmacy: "Pharmacie",
      sales: "Ventes",
    },
    userForm: {
      fullName: "Nom Complet",
      fullNameRequired: "Nom Complet *",
      birthDate: "Date de Naissance",
      email: "E-mail",
      phone: "Téléphone",
      username: "Nom d'Utilisateur",
      usernameRequired: "Nom d'Utilisateur *",
      password: "Mot de Passe",
      passwordRequired: "Mot de Passe *",
      passwordPlaceholder: "Définissez le mot de passe vous-même",
      role: "Rôle",
      active: "Actif",
      inactive: "Inactif",
      inactiveDesc: "Ne peut pas se connecter au système",
      notes: "Notes / Description",
      notesPlaceholder: "Ex : De garde, équipe de nuit, notes d'autorisation...",
      saveUser: "Enregistrer l'Utilisateur",
      saving: "Enregistrement...",
      editUser: "Modifier l'Utilisateur",
      newPassword: "Nouveau Mot de Passe (optionnel)",
      newPasswordPlaceholder: "Laissez vide pour conserver l'actuel",
      saveChanges: "Enregistrer les Modifications",
      cancel: "Annuler",
    },
    userList: {
      role: "Rôle",
      active: "Actif",
      inactive: "Inactif",
      username: "Nom d'utilisateur :",
      email: "E-mail :",
      phone: "Téléphone :",
      birthDate: "Naissance :",
      createdAt: "Créé :",
      notes: "Notes :",
      noUsers: "Aucun utilisateur correspondant aux critères.",
      noUsersAdd: "Vous pouvez ajouter de nouveaux utilisateurs depuis le formulaire à gauche.",
      pagination: "{start}–{end} / {total} utilisateurs",
    },
    logs: {
      title: "Journaux Système",
      subtitle: "Enregistrements de toutes les opérations du système",
      totalRecords: "Total : {count} enregistrements",
      startDate: "Date de Début",
      endDate: "Date de Fin",
      actionType: "Type d'Action",
      module: "Module",
      user: "Utilisateur",
      allUsers: "Tous les Utilisateurs",
      search: "Rechercher",
      searchPlaceholder: "Nom du produit, n° document, description, utilisateur...",
      filter: "Filtrer",
      date: "Date",
      time: "Heure",
      description: "Description",
      changedFields: "Champs modifiés :",
      pagination: "{start}-{end} / {total} enregistrements",
      loading: "Chargement des journaux...",
      noRecords: "Aucun enregistrement trouvé correspondant à vos critères.",
    },
    alerts: {
      error: "Erreur survenue",
      success: "Succès",
      userCreated: "Utilisateur ajouté avec succès.",
      userUpdated: "Utilisateur modifié avec succès.",
      requiredFields: "Le nom complet, le nom d'utilisateur et le mot de passe sont obligatoires.",
      serverError: "Erreur serveur survenue.",
    },
    modals: {
      close: "Fermer",
      save: "Enregistrer",
      cancel: "Annuler",
      delete: "Supprimer",
      confirm: "Confirmer",
      success: "Succès",
      error: "Erreur",
      warning: "Avertissement",
      info: "Information"
    },
  },
  ar: {
    header: {
      title: "لوحة الإدارة",
      subtitle: "إدارة المستخدمين، إدارة الأدولة وسجلات النظام.",
      modules: "الذهاب إلى الوحدات",
      logout: "تسجيل الخروج",
    },
    tabs: {
      users: "إدارة المستخدمين",
      logs: "سجلات النظام",
    },
    userManagement: {
      addUser: "إضافة مستخدم جديد",
      addUserDesc: "تعريف الاسم، معلومات تسجيل الدخول، الدور ومعلومات الاتصال.",
      definedUsers: "المستخدمون المعرفون",
      definedUsersDesc: "عرض السجلات مع فلتر الدور، الحالة والبحث.",
      totalUsers: "المجموع: {count}",
      searchPlaceholder: "الاسم / اسم المستخدم",
      roleFilter: "الدور:",
      allRoles: "الكل",
      admin: "مدير",
      pharmacy: "صيدلية",
      sales: "مبيعات",
    },
    userForm: {
      fullName: "الاسم الكامل",
      fullNameRequired: "الاسم الكامل *",
      birthDate: "تاريخ الميلاد",
      email: "البريد الإلكتروني",
      phone: "الهاتف",
      username: "اسم المستخدم",
      usernameRequired: "اسم المستخدم *",
      password: "كلمة المرور",
      passwordRequired: "كلمة المرور *",
      passwordPlaceholder: "قم بتعيين كلمة المرور بنفسك",
      role: "الدور",
      active: "نشط",
      inactive: "غير نشط",
      inactiveDesc: "لا يمكن تسجيل الدخول إلى النظام",
      notes: "ملاحظات / وصف",
      notesPlaceholder: "مثلاً: مناوب، وردية ليلية، ملاحظات الصلاحية...",
      saveUser: "حفظ المستخدم",
      saving: "جارٍ الحفظ...",
      editUser: "تعديل المستخدم",
      newPassword: "كلمة مرور جديدة (اختياري)",
      newPasswordPlaceholder: "اتركه فارغاً للحفاظ على الحالي",
      saveChanges: "حفظ التغييرات",
      cancel: "إلغاء",
    },
    userList: {
      role: "الدور",
      active: "نشط",
      inactive: "غير نشط",
      username: "اسم المستخدم:",
      email: "البريد الإلكتروني:",
      phone: "الهاتف:",
      birthDate: "الميلاد:",
      createdAt: "تم الإنشاء:",
      notes: "ملاحظات:",
      noUsers: "لم يتم العثور على مستخدمين مطابقين للمعايير.",
      noUsersAdd: "يمكنك إضافة مستخدمين جديدين من النموذج على اليسار.",
      pagination: "{start}–{end} / {total} مستخدم",
    },
    logs: {
      title: "سجلات النظام",
      subtitle: "سجلات جميع العمليات في النظام",
      totalRecords: "المجموع: {count} سجل",
      startDate: "تاريخ البدء",
      endDate: "تاريخ الانتهاء",
      actionType: "نوع الإجراء",
      module: "الوحدة",
      user: "المستخدم",
      allUsers: "جميع المستخدمين",
      search: "بحث",
      searchPlaceholder: "اسم المنتج، رقم المستند، الوصف، المستخدم...",
      filter: "تصفية",
      date: "التاريخ",
      time: "الوقت",
      description: "الوصف",
      changedFields: "الحقول التي تغيرت:",
      pagination: "{start}-{end} / {total} سجل",
      loading: "جارٍ تحميل السجلات...",
      noRecords: "لم يتم العثور على سجلات تطابق معايير التصفية.",
    },
    alerts: {
      error: "حدث خطأ",
      success: "نجاح",
      userCreated: "تم إضافة المستخدم بنجاح.",
      userUpdated: "تم تحديث المستخدم بنجاح.",
      requiredFields: "الاسم الكامل واسم المستخدم وكلمة المرور مطلوبة.",
      serverError: "حدث خطأ في الخادم.",
    },
    modals: {
      close: "إغلاق",
      save: "حفظ",
      cancel: "إلغاء",
      delete: "حذف",
      confirm: "تأكيد",
      success: "نجاح",
      error: "خطأ",
      warning: "تحذير",
      info: "معلومات"
    },
  },
} as const;

/** ===== Constants ===== */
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
  ],
  fr: [
    { value: "ALL", label: "Toutes les actions" },
    { value: "CREATE", label: "Création" },
    { value: "UPDATE", label: "Mise à jour" },
    { value: "DELETE", label: "Suppression" },
    { value: "REFUND", label: "Remboursement" },
    { value: "EXPIRY_CHANGE", label: "Changement de péremption" },
    { value: "STOCK_IN", label: "Entrée de stock" },
  ],
  en: [
    { value: "ALL", label: "All Actions" },
    { value: "CREATE", label: "Create" },
    { value: "UPDATE", label: "Update" },
    { value: "DELETE", label: "Delete" },
    { value: "REFUND", label: "Refund" },
    { value: "EXPIRY_CHANGE", label: "Expiry Change" },
    { value: "STOCK_IN", label: "Stock In" },
  ],
  ar: [
    { value: "ALL", label: "جميع العمليات" },
    { value: "CREATE", label: "إنشاء" },
    { value: "UPDATE", label: "تحديث" },
    { value: "DELETE", label: "حذف" },
    { value: "REFUND", label: "استرجاع" },
    { value: "EXPIRY_CHANGE", label: "تغيير تاريخ الانتهاء" },
    { value: "STOCK_IN", label: "إدخال مخزون" },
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

const MODULE_COLORS = {
  USER: "text-blue-600",
  PRODUCT: "text-green-600",
  SALE: "text-purple-600",
  STOCK_ENTRY: "text-orange-600",
  STOCK_EXPIRY: "text-red-600",
  REFUND: "text-pink-600",
};

// Log açıklama şablonları - tüm diller için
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

// Şablon doldurma yardımcı fonksiyonu
const fillTemplate = (template: string, vars: Record<string, string>): string => {
  let text = template;
  Object.entries(vars).forEach(([k, v]) => {
    text = text.replaceAll(`{${k}}`, v);
  });
  return text;
};

// Log açıklamasını formatla - ÇOK DİLLİ
// Log açıklamasını formatla - ÇOK DİLLİ (description son çare olarak kullan)
const formatLogDescription = (log: LogEntry, lang: Lang): string => {
  const templates = logTemplates[lang];
  const { actionType, module, details } = log;

  // Her dilde ortak fallback label (işlem adı)
  const actionLabel = 
    ACTION_LABELS[lang].find((a) => a.value === actionType)?.label || 
    actionType;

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
      const productName = details.productName?.trim() || templates.unknownProduct;

      if (actionType === "CREATE") {
        result = fillTemplate(templates.productCreated, { product: productName });
      } else if (actionType === "UPDATE") {
        if (details.fieldChanged === "expiryDate") {
          result = fillTemplate(templates.productExpiryChanged, { product: productName });
        } else {
          result = fillTemplate(templates.productUpdated, { product: productName });
        }
      } else if (actionType === "DELETE") {
        result = fillTemplate(templates.productDeleted, { product: productName });
      } else {
        result = fillTemplate(templates.productGeneric, { product: productName });
      }
      break;
    }

    case "SALE": {
      const saleDocNo = details.saleDocNo?.trim() || templates.unknownReceipt;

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
      const code = details.stockEntryCode?.trim() || templates.unknownReceipt;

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
      const refundDocNo = details.refundDocNo?.trim() || templates.unknownRefund;
      result = fillTemplate(templates.refundCreated, { doc: refundDocNo });
      break;
    }

    case "STOCK_EXPIRY": {
      const expiryProductName = details.productName?.trim() || templates.unknownProduct;
      result = fillTemplate(templates.stockExpiryChanged, { product: expiryProductName });
      break;
    }

    default: {
      result = fillTemplate(templates.generic, { action: actionLabel });
    }
  }

  // Eğer yukarıda hiçbir şey üretemediysek, EN SON çare olarak back-end description'ı kullan
  if (!result || result.trim() === "") {
    if (log.description && log.description.trim() !== "") {
      return log.description;
    }
    return fillTemplate(templates.generic, { action: actionLabel });
  }

  return result;
};

/** ===== Utility Functions ===== */
const fmtDateInput = (d: Date) => d.toISOString().slice(0, 10);
const todayStr = () => fmtDateInput(new Date());

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Dil state'i
  const [lang, setLang] = useState<Lang>("tr");
  const t = tMap[lang];

  // ACTION_TYPES ve MODULES'ü dile göre al
  const ACTION_TYPES = ACTION_LABELS[lang];
  const MODULES = MODULE_LABELS[lang];

  // Locale ayarı
  const locale =
    lang === "fr" ? "fr-FR" :
    lang === "en" ? "en-US" :
    lang === "ar" ? "ar-EG" :
    "tr-TR";

  useEffect(() => {
    setLang(getInitialLang());
  }, []);

  // Dil değiştirme fonksiyonu
  const changeLanguage = (newLang: Lang) => {
    setLang(newLang);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("lang", newLang);
    }
  };

  // Aktif sekme state'i
  const [activeTab, setActiveTab] = useState<"users" | "logs">("users");

  // KULLANICI YÖNETİMİ STATE'LERİ
  const [fullName, setFullName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("Pharmacy");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [active, setActive] = useState(true);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 4;
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editingPassword, setEditingPassword] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  // LOG YÖNETİMİ STATE'LERİ
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [logLoading, setLogLoading] = useState(false);
  const [logUsers, setLogUsers] = useState<AdminUser[]>([]);
  const [logFilters, setLogFilters] = useState<LogFilter>({
    startDate: todayStr(),
    endDate: todayStr(),
    actionType: "ALL",
    module: "ALL",
    userId: "ALL",
    searchQuery: "",
  });
  const [logPage, setLogPage] = useState(1);
  const logPageSize = 10;
  const [logTotalCount, setLogTotalCount] = useState(0);
  const [logTotalPages, setLogTotalPages] = useState(1);

  // Auth kontrol
  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    } else if (status === "authenticated") {
      const userRole = (session?.user as any)?.role;
      if (userRole !== "Admin") {
        router.replace("/modules");
      }
    }
  }, [status, session, router]);

  // Kullanıcıları çek
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await fetch("/api/admin/users");
        if (!res.ok) {
          console.warn("Kullanıcılar yüklenemedi:", res.status);
          return;
        }
        const data = await res.json();
        const mapped: AdminUser[] = (data || []).map((u: any) => {
          const rawRole = String(u.role || "Pharmacy");
          const role: UserRole =
            rawRole === "Admin"
              ? "Admin"
              : rawRole === "Sales"
              ? "Sales"
              : "Pharmacy";

          return {
            id: u.id,
            fullName: u.fullName || "",
            username: u.username || "",
            role,
            active: u.active !== false, // default true
            createdAt: u.createdAt || new Date().toISOString(),
            email: u.email || null,
            phone: u.phone || null,
            birthDate: u.birthDate || null,
            notes: u.notes || null,
          };
        });
        setUsers(mapped);
        setLogUsers(mapped);
      } catch (err) {
        console.warn("Kullanıcı listeleme hatası:", err);
      }
    };
    
    if (status === "authenticated") {
      fetchUsers();
    }
  }, [status]);

  // Logları çek
  const loadLogs = async () => {
    if (activeTab !== "logs") return;
    
    setLogLoading(true);
    try {
      const params = new URLSearchParams();

      // Tarih filtreleri
      if (logFilters.startDate) params.set("startDate", logFilters.startDate);
      if (logFilters.endDate) params.set("endDate", logFilters.endDate);

      // Diğer filtreler
      if (logFilters.actionType !== "ALL") params.set("actionType", logFilters.actionType);
      if (logFilters.module !== "ALL") params.set("module", logFilters.module);
      if (logFilters.userId !== "ALL") params.set("userId", logFilters.userId);

      // Arama sorgusu
      if (logFilters.searchQuery && logFilters.searchQuery.trim() !== "") {
        params.set("search", logFilters.searchQuery.trim());
      }

      // Sayfalama parametreleri
      params.set("page", logPage.toString());
      params.set("pageSize", logPageSize.toString());

      const res = await fetch(`/api/admin/logs?${params.toString()}`, {
        cache: "no-store",
      });

      if (!res.ok) {
        console.error("API hatası:", res.status, res.statusText);
        setLogs([]);
        setLogTotalCount(0);
        setLogTotalPages(1);
        return;
      }

      const data: LogsResponse = await res.json();
      
      setLogs(data.logs || []);
      setLogTotalCount(data.totalCount || 0);
      setLogTotalPages(data.totalPages || 1);
    } catch (error) {
      console.error("Loglar yüklenirken hata:", error);
      setLogs([]);
      setLogTotalCount(0);
      setLogTotalPages(1);
    } finally {
      setLogLoading(false);
    }
  };

  // Log filtreleri değiştiğinde
  useEffect(() => {
    if (activeTab === "logs") {
      setLogPage(1);
      const timeoutId = setTimeout(() => {
        loadLogs();
      }, 300);
      return () => clearTimeout(timeoutId);
    }
  }, [
    logFilters.startDate,
    logFilters.endDate,
    logFilters.actionType,
    logFilters.module,
    logFilters.userId,
    logFilters.searchQuery,
    activeTab,
  ]);

  // Sayfa değişince logları yeniden çek
  useEffect(() => {
    if (activeTab === "logs") {
      loadLogs();
    }
  }, [logPage, activeTab]);

  // Yeni kullanıcı kaydet
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!fullName.trim() || !username.trim() || !password.trim()) {
      setError(t.alerts.requiredFields);
      return;
    }

    try {
      setSaving(true);
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          username: username.trim(),
          password: password.trim(),
          roleName: role,
          email: email.trim() || null,
          phone: phone.trim() || null,
          birthDate: birthDate || null,
          notes: notes.trim() || null,
          active,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data?.error || t.alerts.serverError);
        return;
      }

      const rawRole = String(data.role || "Pharmacy");
      const mappedRole: UserRole =
        rawRole === "Admin"
          ? "Admin"
          : rawRole === "Sales"
          ? "Sales"
          : "Pharmacy";

      const newUser: AdminUser = {
        id: data.id,
        fullName: data.fullName,
        username: data.username,
        role: mappedRole,
        active: data.active !== false,
        createdAt: data.createdAt,
        email: data.email,
        phone: data.phone,
        birthDate: data.birthDate,
        notes: data.notes,
      };

      setUsers((prev) => [newUser, ...prev]);
      setLogUsers((prev) => [newUser, ...prev]);
      setSuccess(t.alerts.userCreated);

      // Form alanlarını sıfırla
      setFullName("");
      setBirthDate("");
      setUsername("");
      setPassword("");
      setRole("Pharmacy");
      setEmail("");
      setPhone("");
      setActive(true);
      setNotes("");
      setCurrentPage(1);
    } catch (err) {
      console.error("Kullanıcı ekleme hatası:", err);
      setError(t.alerts.serverError);
    } finally {
      setSaving(false);
    }
  };

  // Edit modal aç/kapat
  const handleOpenEdit = (u: AdminUser) => {
    setEditingUser(u);
    setEditingPassword("");
    setEditSaving(false);
    setError(null);
    setSuccess(null);
  };

  const handleCloseEdit = () => {
    setEditingUser(null);
    setEditingPassword("");
    setEditSaving(false);
  };

  const updateEditingField = <K extends keyof AdminUser>(
    key: K,
    value: AdminUser[K]
  ) => {
    setEditingUser((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  // Edit kaydet
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    try {
      setEditSaving(true);
      setError(null);
      setSuccess(null);

      const res = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: editingUser.fullName,
          username: editingUser.username,
          roleName: editingUser.role,
          password: editingPassword || undefined,
          email: editingUser.email ?? null,
          phone: editingUser.phone ?? null,
          birthDate: editingUser.birthDate ?? null,
          notes: editingUser.notes ?? null,
          active: editingUser.active,
        }),
      });

      let data: any = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok) {
        const msg = data?.error || res.statusText || `HTTP ${res.status}`;
        setError(t.alerts.error + ": " + msg);
        return;
      }

      const rawRole = String(data.role || editingUser.role);
      const mappedRole: UserRole =
        rawRole === "Admin"
          ? "Admin"
          : rawRole === "Sales"
          ? "Sales"
          : "Pharmacy";

      const updated: AdminUser = {
        id: data.id,
        fullName: data.fullName,
        username: data.username,
        role: mappedRole,
        active: data.active !== false,
        createdAt: data.createdAt,
        email: data.email,
        phone: data.phone,
        birthDate: data.birthDate,
        notes: data.notes,
      };

      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setLogUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setEditingUser(null);
      setEditingPassword("");
      setSuccess(t.alerts.userUpdated);
    } catch (err) {
      console.error("Kullanıcı güncelleme hatası:", err);
      setError(t.alerts.serverError);
    } finally {
      setEditSaving(false);
    }
  };

  // Kullanıcı filtre & sayfalama
  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (q) {
        const text = `${u.fullName} ${u.username}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [users, searchQuery, roleFilter]);

  const totalCount = filteredUsers.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(Math.max(1, totalPages));
    }
  }, [totalPages, currentPage]);

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) setCurrentPage(page);
  };

  // Log filtre değişiklikleri
  const handleLogFilterChange = (key: keyof LogFilter, value: string) => {
    setLogFilters((prev) => ({ ...prev, [key]: value }));
  };

  // Filtrele butonuna tıklanınca
  const handleFilter = () => {
    setLogPage(1);
    loadLogs();
  };

  // Arama input'unda Enter'a basınca filtrele
  const handleSearchKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleFilter();
    }
  };

  // Sayfa indeks hesaplamaları
  const startIndex = (logPage - 1) * logPageSize + 1;
  const endIndex = Math.min(logPage * logPageSize, logTotalCount);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-400 via-purple-500 to-pink-500">
        <div className="flex items-center gap-3 text-white text-sm">
          <div className="w-3 h-3 rounded-full bg-white animate-ping" />
          <span>Sistem yükleniyor...</span>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`min-h-screen bg-gradient-to-br from-purple-700 via-orange-500 to-white relative overflow-hidden ${
        lang === "ar" ? "text-right" : "text-left"
      }`}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      
      {/* Header */}
      <header className="relative z-10">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-2xl border border-white/30 flex items-center justify-center shadow-2xl">
                <Shield className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">{t.header.title}</h1>
                <p className="text-white/80">
                  {t.header.subtitle}
                </p>
              </div>
            </div>

            {/* Modüllere Git ve Çıkış Butonları */}
            <div className="flex items-center gap-4">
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

              <div className="h-8 w-px bg-white/40"></div>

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
      </header>

      {/* Sekmeler */}
      <div className="relative z-10 max-w-7xl mx-auto px-6">
        <div className="flex space-x-1 bg-white/20 backdrop-blur-md rounded-2xl p-1 border border-white/30 mb-6">
          <button
            onClick={() => setActiveTab("users")}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
              activeTab === "users"
                ? "bg-white text-purple-700 shadow-lg"
                : "text-white/80 hover:text-white hover:bg-white/10"
            }`}
          >
            <Users className="h-4 w-4" />
            {t.tabs.users}
          </button>
          <button
            onClick={() => setActiveTab("logs")}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
              activeTab === "logs"
                ? "bg-white text-purple-700 shadow-lg"
                : "text-white/80 hover:text-white hover:bg-white/10"
            }`}
          >
            <Activity className="h-4 w-4" />
            {t.tabs.logs}
          </button>
        </div>
      </div>

      {/* İçerik */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 pb-8">
        {activeTab === "users" ? (
          /* KULLANICI YÖNETİMİ */
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            {/* Sol: Form */}
            <section className="rounded-2xl bg-white backdrop-blur-xl border border-gray-200 shadow-2xl p-5">
              <div className="mb-4 flex items-center gap-2 border-b border-gray-200 pb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                  <UserPlus className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-gray-800">
                    {t.userManagement.addUser}
                  </h2>
                  <p className="text-[11px] text-gray-600">
                    {t.userManagement.addUserDesc}
                  </p>
                </div>
              </div>

              {error && (
                <div className="mb-3 flex items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700 border border-red-200">
                  <XCircle className="h-4 w-4" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="mb-3 flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{success}</span>
                </div>
              )}

              <form
                onSubmit={handleSubmit}
                className="grid grid-cols-1 gap-3 text-xs md:grid-cols-2"
              >
                {/* Form alanları */}
                <div className="md:col-span-2">
                  <label className="mb-1 block font-medium text-gray-700">
                    {t.userForm.fullNameRequired}
                  </label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white text-gray-800 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 placeholder-gray-400 transition-all duration-200"
                    placeholder={`Örn: ${t.userForm.fullName}`}
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    {t.userForm.birthDate}
                  </label>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white text-gray-800 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 transition-all duration-200"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    {t.userForm.email}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white text-gray-800 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 placeholder-gray-400 transition-all duration-200"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    {t.userForm.phone}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white text-gray-800 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 placeholder-gray-400 transition-all duration-200"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    {t.userForm.usernameRequired}
                  </label>
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white text-gray-800 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 placeholder-gray-400 transition-all duration-200"
                    placeholder={`Örn: ${t.userForm.username}`}
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    {t.userForm.passwordRequired}
                  </label>
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white text-gray-800 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 placeholder-gray-400 transition-all duration-200"
                    placeholder={t.userForm.passwordPlaceholder}
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    {t.userForm.role}
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full rounded-xl border border-gray-300 bg-white text-gray-800 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 transition-all duration-200"
                  >
                    <option value="Admin">{t.userManagement.admin}</option>
                    <option value="Pharmacy">{t.userManagement.pharmacy}</option>
                    <option value="Sales">{t.userManagement.sales}</option>
                  </select>
                </div>

                <div className="md:col-span-2 flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setActive((prev) => !prev)}
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium transition border ${
                      active
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                        : "border-red-500 bg-red-50 text-red-700"
                    } hover:scale-105 transition-all duration-200`}
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        active ? "bg-emerald-500" : "bg-red-500"
                      }`}
                    />
                    {active ? t.userForm.active : t.userForm.inactive}
                  </button>

                  {!active && (
                    <span className="text-[11px] text-gray-600">
                      {t.userForm.inactiveDesc}
                    </span>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 block font-medium text-gray-700">
                    {t.userForm.notes}
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-gray-300 bg-white text-gray-800 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 placeholder-gray-400 transition-all duration-200"
                    placeholder={t.userForm.notesPlaceholder}
                  />
                </div>

                <div className="md:col-span-2 mt-1 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-blue-700 disabled:opacity-60 hover:scale-105"
                  >
                    <UserPlus className="h-4 w-4" />
                    {saving ? t.userForm.saving : t.userForm.saveUser}
                  </button>
                </div>
              </form>
            </section>

            {/* Sağ: Liste */}
            <section className="rounded-2xl bg-white backdrop-blur-xl border border-gray-200 shadow-2xl p-5">
              <div className="mb-4 flex items-center justify-between border-b border-gray-200 pb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                    <Users className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-gray-800">
                      {t.userManagement.definedUsers}
                    </h2>
                    <p className="text-[11px] text-gray-600">
                      {t.userManagement.definedUsersDesc}
                    </p>
                  </div>
                </div>

                <span className="rounded-full bg-gray-100 px-3 py-1 text-[11px] text-gray-700 border border-gray-300">
                  {t.userManagement.totalUsers.replace("{count}", String(users.length))}
                </span>
              </div>

              {/* Filtreler */}
              <div className="mb-3 flex flex-col gap-2 text-xs md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.userManagement.searchPlaceholder}
                      className="w-56 rounded-xl border border-gray-300 bg-white pl-7 pr-2 py-1.5 text-xs text-gray-800 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 placeholder-gray-400 transition-all duration-200"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-gray-600">{t.userManagement.roleFilter}</span>
                  <select
                    value={roleFilter}
                    onChange={(e) =>
                      setRoleFilter(e.target.value as "all" | UserRole)
                    }
                    className="rounded-xl border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-800 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 transition-all duration-200"
                  >
                    <option value="all">{t.userManagement.allRoles}</option>
                    <option value="Admin">{t.userManagement.admin}</option>
                    <option value="Pharmacy">{t.userManagement.pharmacy}</option>
                    <option value="Sales">{t.userManagement.sales}</option>
                  </select>
                </div>
              </div>

              {filteredUsers.length === 0 ? (
                <div className="flex h-40 flex-col items-center justify-center text-xs text-gray-500">
                  <p>{t.userList.noUsers}</p>
                  {users.length === 0 && (
                    <p>{t.userList.noUsersAdd}</p>
                  )}
                </div>
              ) : (
                <>
                  <div className="max-h-[420px] overflow-auto pr-1 text-xs">
                    <div className="grid gap-2">
                      {paginatedUsers.map((u) => (
                        <div
                          key={u.id}
                          className="relative rounded-xl border border-gray-200 bg-white px-3 py-2 shadow-sm hover:bg-gray-50 transition-all duration-200"
                        >
                          <div className="flex flex-col gap-1 pr-8">
                            <div className="flex items-center gap-2">
                              <span className="text-[12px] font-semibold text-gray-800">
                                {u.fullName || "-"}
                              </span>
                              <span className="rounded-full bg-gray-100 px-2 py-[2px] text-[10px] uppercase tracking-wide text-gray-700 border border-gray-300">
                                {u.role === "Admin"
                                  ? t.userManagement.admin
                                  : u.role === "Pharmacy"
                                  ? t.userManagement.pharmacy
                                  : t.userManagement.sales}
                              </span>
                              <span
                                className={`rounded-full px-2 py-[2px] text-[10px] border ${
                                  u.active
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-red-50 text-red-700 border-red-200"
                                }`}
                              >
                                {u.active ? t.userList.active : t.userList.inactive}
                              </span>
                            </div>

                            <div className="text-[11px] text-gray-600">
                              <span className="font-medium">{t.userList.username} </span>
                              {u.username}
                            </div>

                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-500 mt-1">
                              {u.email && (
                                <span>
                                  <span className="font-medium">{t.userList.email}</span>{" "}
                                  {u.email}
                                </span>
                              )}
                              {u.phone && (
                                <span>
                                  <span className="font-medium">{t.userList.phone}</span>{" "}
                                  {u.phone}
                                </span>
                              )}
                              {u.birthDate && (
                                <span>
                                  <span className="font-medium">{t.userList.birthDate}</span>{" "}
                                  {u.birthDate}
                                </span>
                              )}
                              <span>
                                <span className="font-medium">{t.userList.createdAt}</span>{" "}
                                {new Date(u.createdAt).toLocaleString(locale, {
                                  dateStyle: "short",
                                  timeStyle: "short",
                                })}
                              </span>
                            </div>

                            {u.notes && (
                              <p className="mt-1 text-[11px] text-gray-500">
                                <span className="font-medium">{t.userList.notes} </span>
                                {u.notes}
                              </p>
                            )}
                          </div>

                          <div className="absolute bottom-2 right-2">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(u)}
                              className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm hover:bg-blue-700 hover:scale-105 transition-all duration-200"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {totalPages > 1 && (
                    <div className="mt-2 flex items-center justify-between text-[11px] text-gray-500">
                      <span>
                        {t.userList.pagination
                          .replace("{start}", String((currentPage - 1) * pageSize + 1))
                          .replace("{end}", String(Math.min(currentPage * pageSize, totalCount)))
                          .replace("{total}", String(totalCount))}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          disabled={currentPage <= 1}
                          onClick={() => goToPage(currentPage - 1)}
                          className="flex items-center justify-center rounded-xl border border-gray-300 bg-white px-2 py-1 text-gray-700 disabled:opacity-40 hover:bg-gray-50 transition-all duration-200"
                        >
                          <ChevronLeft className="h-3 w-3" />
                        </button>
                        <span>
                          {currentPage}/{totalPages}
                        </span>
                        <button
                          disabled={currentPage >= totalPages}
                          onClick={() => goToPage(currentPage + 1)}
                          className="flex items-center justify-center rounded-xl border border-gray-300 bg-white px-2 py-1 text-gray-700 disabled:opacity-40 hover:bg-gray-50 transition-all duration-200"
                        >
                          <ChevronRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        ) : (
          /* SİSTEM LOGLARI */
          <div className="rounded-2xl bg-white backdrop-blur-xl border border-gray-200 shadow-2xl p-6">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-800">
                    {t.logs.title}
                  </h2>
                  <p className="text-sm text-gray-600">
                    {t.logs.subtitle}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700 border border-gray-300">
                {t.logs.totalRecords.replace("{count}", String(logTotalCount))}
              </span>
            </div>

            {/* Log Filtreleri */}
            <div className="mb-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.logs.startDate}
                </label>
                <input
                  type="date"
                  value={logFilters.startDate}
                  onChange={(e) => handleLogFilterChange("startDate", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.logs.endDate}
                </label>
                <input
                  type="date"
                  value={logFilters.endDate}
                  onChange={(e) => handleLogFilterChange("endDate", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.logs.actionType}
                </label>
                <select
                  value={logFilters.actionType}
                  onChange={(e) => handleLogFilterChange("actionType", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {ACTION_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.logs.module}
                </label>
                <select
                  value={logFilters.module}
                  onChange={(e) => handleLogFilterChange("module", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {MODULES.map((mod) => (
                    <option key={mod.value} value={mod.value}>
                      {mod.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.logs.user}
                </label>
                <select
                  value={logFilters.userId}
                  onChange={(e) => handleLogFilterChange("userId", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="ALL">{t.logs.allUsers}</option>
                  {logUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName} ({user.username})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.logs.search}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder={t.logs.searchPlaceholder}
                    value={logFilters.searchQuery}
                    onChange={(e) => handleLogFilterChange("searchQuery", e.target.value)}
                    onKeyPress={handleSearchKeyPress}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 pr-10"
                  />

                  <Search
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 cursor-pointer"
                    onClick={handleFilter}
                  />
                </div>
              </div>
            </div>

            {/* Filtrele Butonu */}
            <div className="flex justify-end mb-6">
              <button
                onClick={handleFilter}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                <Search className="h-4 w-4" />
                {t.logs.filter}
              </button>
            </div>

            {/* Log Listesi */}
            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left px-4 py-3 w-40">{t.logs.date}</th>
                    <th className="text-left px-4 py-3 w-20">{t.logs.actionType}</th>
                    <th className="text-left px-4 py-3 w-32">{t.logs.module}</th>
                    <th className="text-left px-4 py-3">{t.logs.description}</th>
                    <th className="text-left px-4 py-3 w-48">{t.logs.user}</th>
                  </tr>
                </thead>
                <tbody>
                  {logLoading && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                        <div className="flex items-center justify-center gap-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent"></div>
                          {t.logs.loading}
                        </div>
                      </td>
                    </tr>
                  )}

                  {!logLoading && logs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                        {t.logs.noRecords}
                      </td>
                    </tr>
                  )}

                  {!logLoading &&
                    logs.map((log) => (
                      <tr
                        key={log.id}
                        className="border-t hover:bg-slate-50 transition-colors"
                      >
                        {/* Tarih/Saat */}
                        <td className="px-4 py-3">
                          <div className="text-gray-700 font-mono text-xs">
                            {new Date(log.timestamp).toLocaleDateString(locale)}
                          </div>
                          <div className="text-gray-500 text-xs">
                            {new Date(log.timestamp).toLocaleTimeString(locale)}
                          </div>
                        </td>

                        {/* İşlem */}
                        <td className="px-4 py-3">
                          <span
                            className={`text-xs font-medium ${
                              log.actionType === "CREATE"
                                ? "text-green-600"
                                : log.actionType === "UPDATE"
                                ? "text-blue-600"
                                : log.actionType === "DELETE"
                                ? "text-red-600"
                                : log.actionType === "REFUND"
                                ? "text-orange-600"
                                : log.actionType === "EXPIRY_CHANGE"
                                ? "text-purple-600"
                                : log.actionType === "STOCK_IN"
                                ? "text-indigo-600"
                                : "text-gray-600"
                            }`}
                          >
                            {ACTION_TYPES.find((t) => t.value === log.actionType)?.label}
                          </span>
                        </td>

                        {/* Modül */}
                        <td className="px-4 py-3">
                          <span
                            className={`text-xs font-medium ${MODULE_COLORS[log.module]}`}
                          >
                            {MODULES.find((m) => m.value === log.module)?.label}
                          </span>
                        </td>

                        {/* Açıklama */}
                        <td className="px-4 py-3">
                          <div className="text-gray-800 font-medium">
                            {formatLogDescription(log, lang)}
                          </div>
                          {log.details.changedFields &&
                            log.details.changedFields.length > 0 && (
                              <div className="text-xs text-gray-500 mt-1">
                                {t.logs.changedFields} {log.details.changedFields.join(", ")}
                              </div>
                            )}
                        </td>

                        {/* Kullanıcı */}
                        <td className="px-4 py-3">
                          <div className="text-gray-800 font-medium">
                            {log.user.fullName}
                          </div>
                          <div className="text-xs text-gray-500">
                            @{log.user.username}
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {/* Log Sayfalama */}
            {logTotalPages > 1 && (
              <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
                <span>
                  {t.logs.pagination
                    .replace("{start}", String(startIndex))
                    .replace("{end}", String(endIndex))
                    .replace("{total}", String(logTotalCount))}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                    disabled={logPage <= 1}
                    className="flex items-center justify-center rounded-lg border border-gray-300 px-3 py-1.5 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <span className="px-3 font-medium">
                    {logPage} / {logTotalPages}
                  </span>

                  <button
                    onClick={() => setLogPage((p) => Math.min(logTotalPages, p + 1))}
                    disabled={logPage >= logTotalPages}
                    className="flex items-center justify-center rounded-lg border border-gray-300 px-3 py-1.5 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Edit Modal - Kullanıcı Düzenleme */}
      {editingUser && (
        <div className="fixed inset-0 z-40 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={handleCloseEdit} />
          <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2">
              <div className="flex items-center gap-2">
                <Pencil className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-semibold text-slate-800">
                  {t.userForm.editUser}
                </h3>
              </div>
              <button
                onClick={handleCloseEdit}
                className="text-xs text-slate-500 hover:text-slate-700 transition-colors duration-200"
              >
                {t.modals.close}
              </button>
            </div>

            <form
              onSubmit={handleSaveEdit}
              className="grid grid-cols-1 gap-3 text-xs md:grid-cols-2"
            >
              {/* Edit form alanları */}
              <div className="md:col-span-2">
                <label className="mb-1 block font-medium text-slate-700">
                  {t.userForm.fullName}
                </label>
                <input
                  value={editingUser.fullName}
                  onChange={(e) =>
                    updateEditingField("fullName", e.target.value)
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 transition-all duration-200"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  {t.userForm.username}
                </label>
                <input
                  value={editingUser.username}
                  onChange={(e) =>
                    updateEditingField("username", e.target.value)
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 transition-all duration-200"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  {t.userForm.newPassword}
                </label>
                <input
                  type="text"
                  value={editingPassword}
                  onChange={(e) => setEditingPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 placeholder-slate-400 transition-all duration-200"
                  placeholder={t.userForm.newPasswordPlaceholder}
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  {t.userForm.email}
                </label>
                <input
                  type="email"
                  value={editingUser.email ?? ""}
                  onChange={(e) =>
                    updateEditingField("email", e.target.value || "")
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 transition-all duration-200"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  {t.userForm.phone}
                </label>
                <input
                  type="tel"
                  value={editingUser.phone ?? ""}
                  onChange={(e) =>
                    updateEditingField("phone", e.target.value || "")
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 transition-all duration-200"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  {t.userForm.birthDate}
                </label>
                <input
                  type="date"
                  value={editingUser.birthDate ?? ""}
                  onChange={(e) =>
                    updateEditingField("birthDate", e.target.value || "")
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 transition-all duration-200"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  {t.userForm.role}
                </label>
                <select
                  value={editingUser.role}
                  onChange={(e) =>
                    updateEditingField("role", e.target.value as UserRole)
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 transition-all duration-200"
                >
                  <option value="Admin">{t.userManagement.admin}</option>
                  <option value="Pharmacy">{t.userManagement.pharmacy}</option>
                  <option value="Sales">{t.userManagement.sales}</option>
                </select>
              </div>

              <div className="md:col-span-2 flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    updateEditingField("active", !editingUser.active)
                  }
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium transition border ${
                    editingUser.active
                      ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                      : "border-red-500 bg-red-50 text-red-700"
                  } hover:scale-105 transition-all duration-200`}
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      editingUser.active ? "bg-emerald-500" : "bg-red-500"
                    }`}
                  />
                  {editingUser.active ? t.userForm.active : t.userForm.inactive}
                </button>
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block font-medium text-slate-700">
                  {t.userForm.notes}
                </label>
                <textarea
                  value={editingUser.notes ?? ""}
                  onChange={(e) =>
                    updateEditingField("notes", e.target.value || "")
                  }
                  rows={3}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 transition-all duration-200"
                />
              </div>

              <div className="md:col-span-2 mt-1 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseEdit}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-600 hover:bg-slate-50 transition-all duration-200 hover:scale-105"
                >
                  {t.userForm.cancel}
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-blue-700 disabled:opacity-60 hover:scale-105"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {editSaving ? t.userForm.saving : t.userForm.saveChanges}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}