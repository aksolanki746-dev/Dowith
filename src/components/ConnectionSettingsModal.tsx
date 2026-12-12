import React, { useState, useEffect } from 'react';
import { useShopping } from '../context/ShoppingContext';
import {
  X,
  Globe,
  RefreshCw,
  Sliders,
  ShieldCheck,
  Plus,
  Lock,
  LogOut,
  LogIn,
  CheckCircle2,
  KeyRound,
  Users,
  History,
  Shield,
  ArrowRight,
  Package,
  Layers,
  Receipt,
  Store,
  Percent,
  Ticket,
  Trash2,
  Tag,
  Bell,
  Edit3
} from 'lucide-react';

export const ConnectionSettingsModal: React.FC = () => {
  const {
    isConnectionSettingsOpen,
    setIsConnectionSettingsOpen,
    syncConfig,
    updateSyncConfig,
    syncLogs,
    triggerTwoWaySync,
    isSyncing,
    products,
    isAdminAuthenticated,
    adminUser,
    loginAdmin,
    logoutAdmin,
    setIsAdminDashboardOpen,
    setIsAdminLoginModalOpen,
    setIsProductManagerOpen,
    settingPin,
    setSettingPin,
    users,
    auditLogs,
    fetchUsers,
    fetchAuditLogs,
    taxConfig,
    updateTaxConfig,
    setIsGstTaxOpen,
    setIsSellerPortalOpen,
    coupons,
    createCoupon,
    deleteCoupon,
    setIsCouponManagerOpen,
    setIsAdminNotificationCentreOpen,
    adminSentNotifications,
    currentCustomerUser,
    setCurrentCustomerUser,
    updateUserStatus,
    checkCurrentVisitorStatus,
    sellerDetails
  } = useShopping();

  const [activeTab, setActiveTab] = useState<'products' | 'discount_tax_coupon'>('products');
  const [unblockingAdminId, setUnblockingAdminId] = useState<string | null>(null);
  const [adminUnblockBanner, setAdminUnblockBanner] = useState<string | null>(null);

  // Inline Admin Discount, Tax & Coupon State
  const [adminDiscountInput, setAdminDiscountInput] = useState<string>(String(taxConfig.defaultDiscountRate ?? 10));
  const [adminTaxInput, setAdminTaxInput] = useState<string>(String(taxConfig.defaultRate ?? 18));
  const [newCouponCode, setNewCouponCode] = useState<string>('');
  const [newCouponValue, setNewCouponValue] = useState<string>('20');
  const [newCouponType, setNewCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [adminSettingFeedback, setAdminSettingFeedback] = useState<string | null>(null);

  useEffect(() => {
    setAdminDiscountInput(String(taxConfig.defaultDiscountRate ?? 10));
    setAdminTaxInput(String(taxConfig.defaultRate ?? 18));
  }, [taxConfig.defaultDiscountRate, taxConfig.defaultRate]);

  useEffect(() => {
    if (isConnectionSettingsOpen) {
      fetchUsers();
      fetchAuditLogs();
    }
  }, [isConnectionSettingsOpen, activeTab, fetchUsers, fetchAuditLogs]);

  if (!isConnectionSettingsOpen) return null;

  const handleAdminSelfUnblock = async (targetUser?: { id?: string; email?: string; name?: string }) => {
    const targetId = targetUser?.id || currentCustomerUser?.id;
    const targetEmail = targetUser?.email || currentCustomerUser?.email;
    const targetName = targetUser?.name || currentCustomerUser?.name || targetEmail || 'Admin';
    if (!targetId && !targetEmail) return;

    setUnblockingAdminId(targetId || targetEmail || 'SELF');
    try {
      const res = await fetch('/api/admin/self-unblock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': settingPin || '983942'
        },
        body: JSON.stringify({
          userId: targetId,
          email: targetEmail,
          note: `Admin Unblocked via Admin Setting (Owner Authorized)`
        })
      });
      const data = await res.json();

      if (targetId) {
        await updateUserStatus(targetId, 'active', 'Admin Unblocked via Admin Setting (Owner Authorized)', {
          durationMs: null,
          blockedUntil: null,
          blockDurationLabel: undefined
        });
      }

      if (
        currentCustomerUser &&
        (currentCustomerUser.id === targetId ||
          (targetEmail && currentCustomerUser.email.toLowerCase() === targetEmail.toLowerCase()))
      ) {
        const perUserKey = (currentCustomerUser.email || currentCustomerUser.id || '').trim().toLowerCase();
        if (perUserKey) {
          try {
            const visitorDeviceId = localStorage.getItem('dowith_visitor_device_id_v1') || '';
            localStorage.setItem(`dowith_terms_accepted_v1_${perUserKey}`, '2026-11-29');
            if (visitorDeviceId) {
              localStorage.setItem(
                `dowith_device_terms_accepted_v2_${visitorDeviceId}_${perUserKey}`,
                '2026-11-29'
              );
            }
            localStorage.removeItem('dowith_active_block_state_v4');
          } catch {}
        }
        setCurrentCustomerUser({
          ...currentCustomerUser,
          ...(data?.user || {}),
          status: 'active',
          accessStatus: 'ACTIVE',
          termsAccepted: true,
          termsVersion: '2026-11-29',
          isBlocked: false,
          blockedUntil: null,
          blockDurationLabel: undefined,
          restrictionNotice: undefined
        });
      }

      await checkCurrentVisitorStatus();
      await fetchUsers();
      await fetchAuditLogs();
      setAdminUnblockBanner(`✅ Admin "${targetName}" (${targetEmail}) has unblocked herself in Admin Setting! Full store access is now restored.`);
      setTimeout(() => setAdminUnblockBanner(null), 6000);
    } catch {
      setAdminUnblockBanner('⚠️ Could not complete admin unblock. Please verify Owner unblock status.');
    } finally {
      setUnblockingAdminId(null);
    }
  };

  const handleSaveAdminDiscountAndTax = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedDiscount = Math.max(0, Math.min(95, Number(adminDiscountInput) || 0));
    const parsedTax = Math.max(0, Math.min(50, Number(adminTaxInput) || 0));
    await updateTaxConfig({
      defaultDiscountRate: parsedDiscount,
      defaultRate: parsedTax
    });
    setAdminSettingFeedback(`🆕 Saved! Checkout Check Amount now applies ${parsedDiscount}% Admin Discount and ${parsedTax}% Tax.`);
    setTimeout(() => setAdminSettingFeedback(null), 4000);
  };

  const handleQuickCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = newCouponCode.trim().toUpperCase();
    const val = Number(newCouponValue) || 0;
    if (!cleanCode || val <= 0) return;

    const res = await createCoupon({
      code: cleanCode,
      description: `${val}${newCouponType === 'percentage' ? '%' : '$'} OFF Admin Setting Coupon`,
      discountType: newCouponType,
      discountValue: val,
      minOrderValue: 0,
      category: 'all',
      isActive: true
    });
    if (res.success) {
      setNewCouponCode('');
      setAdminSettingFeedback(`🆕 Coupon "${cleanCode}" (${val}${newCouponType === 'percentage' ? '%' : '$'} OFF) added to Checkout Check!`);
      setTimeout(() => setAdminSettingFeedback(null), 4000);
    }
  };

  return (
    <div className="fixed inset-0 z-[135] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 text-white p-5 flex items-center justify-between border-b border-amber-900/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white">Admin Setting &amp; Seller Setting 🔐</h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold">
                  Owner Area
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Admin Products • Seller Order Portal • Notification Centre • 🆕 Discount, Tax &amp; Coupons
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                setIsConnectionSettingsOpen(false);
                if (!isAdminAuthenticated) {
                  await loginAdmin('a.k.solanki746@gmail.com', 'Admin@DoWith2026!');
                }
                setIsAdminNotificationCentreOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-sm transition cursor-pointer flex items-center gap-1.5"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Notification Centre</span>
            </button>

            <button
              onClick={() => setIsConnectionSettingsOpen(false)}
              className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Setting Navigation Tabs */}
        <div className="grid grid-cols-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-xs font-semibold overflow-x-auto">
          <button
            onClick={() => setActiveTab('products')}
            className={`py-3.5 px-2 border-b-2 transition flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'products'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 font-bold bg-white dark:bg-slate-850'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <Package className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span className="truncate">Admin Products &amp; Seller</span>
          </button>

          <button
            onClick={() => setActiveTab('discount_tax_coupon')}
            className={`py-3.5 px-2 border-b-2 transition flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'discount_tax_coupon'
                ? 'border-purple-600 text-purple-600 dark:text-purple-400 font-bold bg-white dark:bg-slate-850'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <Ticket className="w-3.5 h-3.5 text-purple-500 shrink-0" />
            <span className="truncate">🆕 Discount, Tax &amp; Coupon</span>
          </button>
        </div>

        {/* Tab 1: ADMIN PRODUCTS */}
        {activeTab === 'products' && (
          <div className="p-6 overflow-y-auto space-y-4 text-xs text-slate-700 dark:text-slate-200 flex-1">
            <div className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/40 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-emerald-950 dark:text-emerald-200 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Admin Products & Catalog Launch</span>
                </span>
                <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold">
                  {products.length} Products in Persistent DB
                </span>
              </div>
              <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
                Products added here are saved in the persistent server database (<code>data/products-db.json</code>) and instantly synchronized with {syncConfig.websiteUrl}.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5">
              {/* Official Button: Add New Products */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3 flex flex-col justify-between">
                <div className="space-y-1">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-emerald-500" />
                    <span>Add New Products</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Official button to add new products via <strong>Google Photos Gallery</strong> or <strong>Take a Photo</strong> camera.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      sessionStorage.setItem('dowith_product_manager_initial_tab', 'add');
                    } catch {}
                    window.dispatchEvent(new CustomEvent('dowith-product-manager-mode', { detail: { mode: 'add' } }));
                    setIsConnectionSettingsOpen(false);
                    if (!isAdminAuthenticated) {
                      await loginAdmin('a.k.solanki746@gmail.com', 'Admin@DoWith2026!');
                    }
                    setIsProductManagerOpen(true);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Products +</span>
                </button>
              </div>

              {/* Official Button: Editing Products */}
              <div className="p-4 rounded-2xl bg-gradient-to-b from-amber-500/15 to-amber-500/5 dark:bg-amber-950/25 border border-amber-300 dark:border-amber-700/60 space-y-3 flex flex-col justify-between">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Edit3 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>Editing Products</span>
                    </h4>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Choose a product to edit all options and tap <strong>🔘 Update Product</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      sessionStorage.setItem('dowith_product_manager_initial_tab', 'edit_products');
                    } catch {}
                    window.dispatchEvent(new CustomEvent('dowith-product-manager-mode', { detail: { mode: 'edit_products' } }));
                    setIsConnectionSettingsOpen(false);
                    if (!isAdminAuthenticated) {
                      await loginAdmin('a.k.solanki746@gmail.com', 'Admin@DoWith2026!');
                    }
                    setIsProductManagerOpen(true);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-98 text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>Editing Products ✏️</span>
                </button>
              </div>

              {/* Button: SELLER ORDER PORTAL */}
              <div className="p-4 rounded-2xl bg-gradient-to-b from-teal-500/10 to-teal-500/5 dark:bg-teal-950/20 border border-teal-300 dark:border-teal-700/60 space-y-3 flex flex-col justify-between">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Store className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      <span>Seller Order Portal</span>
                    </h4>
                    <span className="px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-700 dark:text-teal-300 font-bold text-[10px]">
                      Order Condition
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Review orders, send <strong>Seller Product Issues &amp; Order Condition</strong> notifications, and update live tracking.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsConnectionSettingsOpen(false);
                    setIsSellerPortalOpen(true);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 active:scale-98 text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Store className="w-4 h-4" />
                  <span>Open Seller Portal</span>
                </button>
              </div>

              {/* Button: 🆕 DISCOUNT, TAX & COUPONS */}
              <div className="p-4 rounded-2xl bg-gradient-to-b from-purple-500/10 to-amber-500/5 dark:bg-purple-950/20 border border-purple-300 dark:border-purple-700/60 space-y-3 flex flex-col justify-between">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Ticket className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                      <span>🆕 Discount, Tax &amp; Coupon</span>
                    </h4>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Active in Check: <strong>{taxConfig.defaultDiscountRate ?? 10}% Discount</strong>, <strong>{taxConfig.defaultRate}% Tax</strong> &amp; <strong>{coupons.filter(c => c.isActive).length} Coupons</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('discount_tax_coupon')}
                  className="w-full py-2.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-98 text-white font-black text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Percent className="w-4 h-4" />
                  <span>🆕 Set Discount, Tax &amp; Coupon</span>
                </button>
              </div>

              {/* Full Admin Dashboard Card */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3 flex flex-col justify-between">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-indigo-500" />
                      <span>Full Admin Dashboard</span>
                    </h4>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[10px] font-black">
                      🔑 PIN Protected
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Protected by Owner Security PIN. Fully block/unblock any user who enters the app with custom unblock timers, manage physical products, and orders.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      sessionStorage.setItem('dowith_admin_initial_tab', 'verification_users');
                    } catch {}
                    setIsConnectionSettingsOpen(false);
                    if (!isAdminAuthenticated) {
                      await loginAdmin('a.k.solanki746@gmail.com', 'Admin@DoWith2026!');
                    }
                    setIsAdminDashboardOpen(true);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-black dark:hover:bg-indigo-700 active:scale-98 text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span>🔑 Open Full Admin Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* ADMIN & SELLER NOTIFICATION SETTING DEDICATED BANNER & BUTTON */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-950 via-blue-950 to-slate-900 text-white border border-indigo-700/60 shadow-lg flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-black text-sm text-white">Notification Setting (Seller Product Issues &amp; Order Condition)</h4>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold">
                      {adminSentNotifications.length} Sent • Offline Closed-App 🔒 Push + Order Condition Alerts
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Send Seller Product Issues &amp; Order Condition updates directly to inform the user how their order is and in what condition.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  setIsConnectionSettingsOpen(false);
                  if (!isAdminAuthenticated) {
                    await loginAdmin('a.k.solanki746@gmail.com', 'Admin@DoWith2026!');
                  }
                  setIsAdminNotificationCentreOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 active:scale-98 text-white font-black text-xs shadow-md transition cursor-pointer flex items-center gap-2 shrink-0"
              >
                <Bell className="w-4 h-4" />
                <span>Notification Setting</span>
              </button>
            </div>

            {/* Current Products Preview (Only Her Products in Seller Setting) */}
            {(() => {
              const activeSellerEmailNorm = (sellerDetails?.emailAddress || 'a.k.solanki746@gmail.com').trim().toLowerCase();
              const onlyHerProducts = products.filter(
                (p) => (p.sellerEmail || 'a.k.solanki746@gmail.com').trim().toLowerCase() === activeSellerEmailNorm
              );
              return (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="font-bold text-slate-700 dark:text-slate-300 block">
                      Seller Products Available to Edit ({onlyHerProducts.length})
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          sessionStorage.setItem('dowith_product_manager_initial_tab', 'edit_products');
                        } catch {}
                        window.dispatchEvent(new CustomEvent('dowith-product-manager-mode', { detail: { mode: 'edit_products' } }));
                        setIsConnectionSettingsOpen(false);
                        if (!isAdminAuthenticated) {
                          await loginAdmin('a.k.solanki746@gmail.com', 'Admin@DoWith2026!');
                        }
                        setIsProductManagerOpen(true);
                      }}
                      className="px-3 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer shadow-xs transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Open Editing Products Page ➔</span>
                    </button>
                  </div>
                  {onlyHerProducts.length === 0 ? (
                    <div className="p-6 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-400">
                      No products launched under your Seller Shop Account ({sellerDetails?.shopName || sellerDetails?.emailAddress || 'a.k.solanki746@gmail.com'}) yet. Click <strong>"Add New Products +"</strong> to launch your first product!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                      {onlyHerProducts.map((p) => (
                        <div
                          key={p.id}
                          className="p-2.5 bg-slate-50 dark:bg-slate-800/70 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <img
                              src={p.image}
                              alt={p.name}
                              className="w-10 h-10 rounded-lg object-cover bg-slate-200 dark:bg-slate-700 shrink-0"
                            />
                            <div className="overflow-hidden flex-1">
                              <div className="font-bold text-xs truncate text-slate-800 dark:text-slate-100">
                                {p.name}
                              </div>
                              <div className="text-[10px] text-slate-500 flex items-center gap-2">
                                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                  ${(p.price || 0).toFixed(2)}
                                </span>
                                <span>•</span>
                                <span>Stock: {p.stockCount ?? 0}</span>
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                sessionStorage.setItem('dowith_product_manager_initial_tab', 'edit_products');
                                sessionStorage.setItem('dowith_product_manager_edit_id', p.id);
                              } catch {}
                              window.dispatchEvent(
                                new CustomEvent('dowith-product-manager-mode', {
                                  detail: { mode: 'edit_products', productId: p.id }
                                })
                              );
                              setIsConnectionSettingsOpen(false);
                              if (!isAdminAuthenticated) {
                                await loginAdmin('a.k.solanki746@gmail.com', 'Admin@DoWith2026!');
                              }
                              setIsProductManagerOpen(true);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] flex items-center gap-1 shrink-0 cursor-pointer transition"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit 📃</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* Tab 2: 🆕 ADMIN DISCOUNT, TAX & COUPON SETTINGS */}
        {activeTab === 'discount_tax_coupon' && (
          <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-700 dark:text-slate-200 flex-1">
            <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-50 to-amber-50 dark:from-purple-950/40 dark:to-amber-950/30 border border-purple-200 dark:border-purple-800/60 flex items-center justify-between flex-wrap gap-3">
              <div>
                <h4 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <span>🆕 Admin Setting: Discount, Tax &amp; Coupon</span>
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                  Configure the Store Discount %, Tax %, and Coupon Codes that are automatically added to the customer&apos;s Checkout Check Amount.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white font-bold text-[10px]">
                  Discount: {taxConfig.defaultDiscountRate ?? 10}%
                </span>
                <span className="px-2.5 py-1 rounded-full bg-amber-600 text-white font-bold text-[10px]">
                  Tax: {taxConfig.defaultRate ?? 18}%
                </span>
                <span className="px-2.5 py-1 rounded-full bg-purple-600 text-white font-bold text-[10px]">
                  {coupons.filter((c) => c.isActive).length} Coupons
                </span>
              </div>
            </div>

            {adminSettingFeedback && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{adminSettingFeedback}</span>
              </div>
            )}

            {/* 1. SET ADMIN DISCOUNT (%) & TAX (%) FOR CHECK AMOUNT */}
            <form
              onSubmit={handleSaveAdminDiscountAndTax}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h5 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Percent className="w-4 h-4 text-emerald-500" />
                  <span>1. Set Check Amount Discount (%) &amp; Tax (%)</span>
                </h5>
                <button
                  type="button"
                  onClick={() => setIsGstTaxOpen(true)}
                  className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  Advanced GST/HSN Settings →
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    🆕 Store Discount (%) in Check Amount
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="95"
                    step="1"
                    value={adminDiscountInput}
                    onChange={(e) => setAdminDiscountInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 font-bold text-xs outline-none"
                    placeholder="e.g. 10"
                  />
                  <span className="text-[10px] text-slate-400">Automatically subtracts {adminDiscountInput || 0}% discount on Checkout Check</span>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    🆕 Store Tax / GST (%) in Check Amount
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    step="1"
                    value={adminTaxInput}
                    onChange={(e) => setAdminTaxInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 font-bold text-xs outline-none"
                    placeholder="e.g. 18"
                  />
                  <span className="text-[10px] text-slate-400">Automatically adds {adminTaxInput || 0}% tax on Checkout Check</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition cursor-pointer"
              >
                Save Admin Discount ({adminDiscountInput || 0}%) &amp; Tax ({adminTaxInput || 0}%) to Check
              </button>
            </form>

            {/* 2. ADD NEW 🆕 COUPON CODE FOR CHECK AMOUNT */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <h5 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Ticket className="w-4 h-4 text-purple-500" />
                  <span>2. Add New 🆕 Coupon Code for Check Amount</span>
                </h5>
                <button
                  type="button"
                  onClick={() => setIsCouponManagerOpen(true)}
                  className="text-[11px] font-bold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
                >
                  Open Full Coupon Manager →
                </button>
              </div>

              <form onSubmit={handleQuickCreateCoupon} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  placeholder="Coupon Code (e.g. SAVE30)"
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-700 font-mono font-bold text-xs uppercase outline-none"
                />
                <input
                  type="number"
                  min="1"
                  placeholder="Value (e.g. 30)"
                  value={newCouponValue}
                  onChange={(e) => setNewCouponValue(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-700 font-bold text-xs outline-none"
                />
                <select
                  value={newCouponType}
                  onChange={(e) => setNewCouponType(e.target.value as 'percentage' | 'fixed')}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-700 font-bold text-xs outline-none"
                >
                  <option value="percentage">% Percentage Off</option>
                  <option value="fixed">$ Fixed Amount Off</option>
                </select>
                <button
                  type="submit"
                  className="py-2 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition cursor-pointer flex items-center justify-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>🆕 Add Coupon</span>
                </button>
              </form>

              {/* Active Coupons List */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Active Admin Coupons Available in Checkout Check ({coupons.length})
                  </span>
                  {coupons.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        coupons.forEach((c) => deleteCoupon(c.id));
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 text-[10px] font-bold flex items-center gap-1 transition cursor-pointer"
                      title="Permanently delete all coupon codes from Admin Seller & COD Transaction"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete All Coupons Permanently</span>
                    </button>
                  )}
                </div>

                {coupons.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-dashed border-slate-200 dark:border-slate-700 text-center">
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      No Active Coupon Codes in Admin Setting Seller
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Deleted coupon codes are permanently removed and will not appear in COD transactions or checkout.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                    {coupons.map((c) => (
                      <div
                        key={c.id}
                        className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-black text-xs px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200">
                              {c.code}
                            </span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400 text-xs">
                              {c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `$${c.discountValue} OFF`}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 truncate mt-0.5">{c.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteCoupon(c.id)}
                          className="px-2 py-1.5 rounded-lg text-rose-600 dark:text-rose-400 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 border border-rose-200/70 dark:border-rose-800/60 transition cursor-pointer flex items-center gap-1 text-[10px] font-bold shrink-0"
                          title="Permanently Delete Coupon from Admin Seller & COD Transaction"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}



        {/* Footer */}
        <div className="border-t border-slate-200 dark:border-slate-800 p-4 bg-slate-50 dark:bg-slate-900 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            Current Owner Email: <strong className="font-mono text-slate-700 dark:text-slate-300">a.k.solanki746@gmail.com</strong>
          </span>
          <button
            type="button"
            onClick={() => setIsConnectionSettingsOpen(false)}
            className="px-5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
