/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShoppingProvider, useShopping } from './context/ShoppingContext';
import { LanguageProvider } from './context/LanguageContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { DualStoreView } from './components/DualStoreView';
import { MobileAppView } from './components/MobileAppView';
import { WebStorefrontView } from './components/WebStorefrontView';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { OrdersModal } from './components/OrdersModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CollaborativeShoppingDrawer } from './components/CollaborativeShoppingDrawer';
import { ConnectionSettingsModal } from './components/ConnectionSettingsModal';
import { AppSettingModal } from './components/AppSettingModal';
import { ScannerModal } from './components/ScannerModal';
import { PlayStorePublishingModal } from './components/PlayStorePublishingModal';
import { WebsiteProductManagerModal } from './components/WebsiteProductManagerModal';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { LockPinModal } from './components/LockPinModal';
import { GstTaxModal } from './components/GstTaxModal';
import { CouponManagerModal } from './components/CouponManagerModal';
import { ShippingManagerModal } from './components/ShippingManagerModal';
import { SellerDetailsModal } from './components/SellerDetailsModal';
import { SellerWarningModal } from './components/SellerWarningModal';
import { FavouritesModal } from './components/FavouritesModal';
import { SellerOrderPortalModal } from './components/SellerOrderPortalModal';
import { FollowedShopsModal } from './components/FollowedShopsModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { EntryLoginModal } from './components/EntryLoginModal';
import { AdminNotificationCentreModal } from './components/AdminNotificationCentreModal';
import { UserNotificationCentreModal } from './components/UserNotificationCentreModal';
import { NotificationPermissionPrompt } from './components/NotificationPermissionPrompt';
import { AdminUnlockSetupPageModal } from './components/AdminUnlockSetupPageModal';
import { AdminSetupAdPopupModal } from './components/AdminSetupAdPopupModal';
import { CallProvider } from './context/CallContext';
import { LiveCallOverlay } from './components/LiveCallOverlay';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
import { TermsAndConditionsModal } from './components/TermsAndConditionsModal';
import { AgeVerificationModal } from './components/AgeVerificationModal';
import { AccountRestrictedScreen } from './components/AccountRestrictedScreen';

const MainLayout: React.FC = () => {
  const {
    viewMode,
    userSuspendedNotice,
    setUserSuspendedNotice,
    currentCustomerUser,
    isCurrentVisitorBlocked,
    blockedUntil,
    blockDurationLabel,
    blockedReason,
    openAppSetting,
    phonePushBanner,
    dismissPhonePushBanner,
    setIsUserNotificationCentreOpen,
    setUserNotificationTab,
    userNotifications,
    setSelectedNotificationItem,
    markNotificationAsRead,
    needsTermsAcceptance,
    needsAgeVerification,
    isAccountTermsDeclined,
    isAccountModerationRestricted,
    isEntryLoginOpen,
    setIsPinModalOpen,
    isAdminDashboardOpen,
    isConnectionSettingsOpen
  } = useShopping();

  const [nowMs, setNowMs] = React.useState<number>(() => Date.now());

  React.useEffect(() => {
    if (!phonePushBanner) return;
    const t = setTimeout(() => {
      dismissPhonePushBanner();
    }, 9000);
    return () => clearTimeout(t);
  }, [phonePushBanner, dismissPhonePushBanner]);

  const activeBlockedUntil = blockedUntil || currentCustomerUser?.blockedUntil || null;
  const activeBlockDurationLabel =
    blockDurationLabel ||
    currentCustomerUser?.blockDurationLabel ||
    '2 Days (2 Days, 0 Hours, 0 Minutes, 0 Seconds)';

  const isTimerExpired = activeBlockedUntil
    ? nowMs >= new Date(activeBlockedUntil).getTime()
    : false;

  const isComplianceRestricted = isAccountTermsDeclined || isAccountModerationRestricted;

  const isUserBlocked =
    isComplianceRestricted ||
    (!isTimerExpired &&
      (isCurrentVisitorBlocked ||
        Boolean(currentCustomerUser?.isBlocked) ||
        currentCustomerUser?.status === 'banned' ||
        currentCustomerUser?.status === 'suspended'));

  const isHomePageGated = isComplianceRestricted || needsTermsAcceptance || needsAgeVerification;

  React.useEffect(() => {
    if (!isUserBlocked && !activeBlockedUntil) return;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 250);
    return () => clearInterval(timer);
  }, [isUserBlocked, activeBlockedUntil]);

  const formatBlockedCountdown = (untilIso: string | null) => {
    if (!untilIso) return null;
    const diff = Math.max(0, new Date(untilIso).getTime() - nowMs);
    if (diff <= 0) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
    }
    const totalSeconds = Math.ceil(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return { days, hours, minutes, seconds, expired: false };
  };

  const countdown = formatBlockedCountdown(activeBlockedUntil);

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-indigo-600 selection:text-white">
      {/* Main Top Navbar */}
      <Header />

      {/* 📱 MEDIAN.CO APK / AAB & FIREBASE HEADS-UP PHONE NOTIFICATION BANNER */}
      {phonePushBanner && !isUserBlocked && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[80] w-[94%] max-w-md animate-in slide-in-from-top-3 duration-200">
          <div className="rounded-2xl bg-slate-900/95 dark:bg-slate-900 text-white border border-indigo-500/60 shadow-2xl shadow-indigo-950/60 p-3.5 backdrop-blur-md">
            <div className="flex items-start justify-between gap-2.5">
              <div
                onClick={() => {
                  const found = userNotifications.find((n) => n.id === phonePushBanner.id);
                  if (found) {
                    setSelectedNotificationItem(found);
                    markNotificationAsRead(found.id);
                  } else {
                    setSelectedNotificationItem(null);
                  }
                  setUserNotificationTab('inbox');
                  setIsUserNotificationCentreOpen(true);
                  dismissPhonePushBanner();
                }}
                className="flex items-start gap-2.5 flex-1 cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shrink-0 text-base shadow-md">
                  🔔
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                      DoWith • {phonePushBanner.senderName || 'Notification'}
                    </span>
                    <span className="text-[9px] text-emerald-300 font-bold">● Now</span>
                  </div>
                  <h4 className="font-black text-xs text-white mt-1 line-clamp-1">
                    {phonePushBanner.title}
                  </h4>
                  <p className="text-[11px] text-slate-200 line-clamp-2 mt-0.5 leading-snug">
                    {phonePushBanner.message}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={dismissPhonePushBanner}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold shrink-0 cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MANDATORY ACCOUNT RESTRICTED SCREEN (TERMS_DECLINED Lifetime Block or Zero-Tolerance Content Moderation) */}
      {isComplianceRestricted && !isEntryLoginOpen && !isAdminDashboardOpen && !isConnectionSettingsOpen && (
        <AccountRestrictedScreen />
      )}

      {/* MANDATORY FULL-SCREEN TERMS & CONDITIONS GATE (Shown ONLY after user logs in, before seeing Home Page for the first time) */}
      {!isComplianceRestricted &&
        Boolean(currentCustomerUser) &&
        !isEntryLoginOpen &&
        !isAdminDashboardOpen &&
        !isConnectionSettingsOpen &&
        needsTermsAcceptance && <TermsAndConditionsModal />}

      {/* MANDATORY FULL-SCREEN AGE CHECK VERIFICATION GATE (Shown immediately AFTER Terms & Conditions page, before accessing the app) */}
      {!isComplianceRestricted &&
        Boolean(currentCustomerUser) &&
        !isEntryLoginOpen &&
        !isAdminDashboardOpen &&
        !isConnectionSettingsOpen &&
        !needsTermsAcceptance &&
        needsAgeVerification && <AgeVerificationModal />}

      {/* 📃 LOCKED FULL-SCREEN BLOCKED USER PAGE BY OWNER (Timed Owner Block from User Management) */}
      {isUserBlocked && !isComplianceRestricted && !isAdminDashboardOpen && !isConnectionSettingsOpen && (
        <div className="fixed inset-0 z-[65] bg-slate-950/98 backdrop-blur-2xl flex items-center justify-center p-4 overflow-y-auto select-none">
          <div className="w-full max-w-xl bg-gradient-to-b from-slate-900 via-rose-950/40 to-slate-900 rounded-3xl border-2 border-rose-500/70 shadow-2xl shadow-rose-950/90 overflow-hidden p-6 sm:p-8 text-center space-y-5 my-auto">
            {/* Top Blocked Icon Badge */}
            <div className="mx-auto w-20 h-20 rounded-3xl bg-rose-600/20 border-2 border-rose-500/50 flex items-center justify-center shadow-lg shadow-rose-600/20">
              <span className="text-4xl">🚫</span>
            </div>

            {/* Required Exact Display Message */}
            <div className="p-5 rounded-2xl bg-rose-950/60 border border-rose-500/40 shadow-inner space-y-3">
              <h1 className="text-lg sm:text-2xl font-black text-white tracking-wide leading-snug uppercase">
                YOU ARE BLOCKED BY OWNER TALK TO OWNER TO UNBLOCKED YOU CONTACT NOW
              </h1>
              {blockedReason &&
                blockedReason !== 'YOU ARE BLOCKED BY OWNER TALK TO OWNER TO UNBLOCKED YOU CONTACT NOW' &&
                !/safety|moderation|zero-tolerance|policy violation/i.test(blockedReason) && (
                  <p className="text-xs text-rose-200/90 font-medium">
                    {blockedReason}
                  </p>
                )}
              {currentCustomerUser && (
                <p className="text-[11px] font-mono text-rose-300/80">
                  Account: {currentCustomerUser.name} ({currentCustomerUser.email})
                </p>
              )}
            </div>

            {/* ⏳ LIVE COUNTDOWN TIMER */}
            {countdown && !countdown.expired && (
              <div className="p-5 rounded-2xl bg-slate-900/90 border border-amber-500/50 space-y-3.5">
                <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                  ⏳ Unblock Countdown Timer
                </div>
                <div className="grid grid-cols-4 gap-2.5 max-w-md mx-auto">
                  <div className="p-3 rounded-xl bg-slate-950 border border-amber-500/40">
                    <div className="text-2xl sm:text-3xl font-black font-mono text-amber-400">
                      {String(countdown.days).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] font-bold uppercase text-slate-400 mt-0.5">
                      Days
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-amber-500/40">
                    <div className="text-2xl sm:text-3xl font-black font-mono text-amber-400">
                      {String(countdown.hours).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] font-bold uppercase text-slate-400 mt-0.5">
                      Hours
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-amber-500/40">
                    <div className="text-2xl sm:text-3xl font-black font-mono text-amber-400">
                      {String(countdown.minutes).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] font-bold uppercase text-slate-400 mt-0.5">
                      Minutes
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-amber-500/40">
                    <div className="text-2xl sm:text-3xl font-black font-mono text-amber-400">
                      {String(countdown.seconds).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] font-bold uppercase text-slate-400 mt-0.5">
                      Seconds
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-amber-200/90 font-mono">
                  Auto-Unblocks At: {new Date(activeBlockedUntil!).toLocaleString()}
                </p>
              </div>
            )}

            {/* Primary Action: CONTACT NOW (Talk to Owner) + Admin Unblock in Admin Setting (PIN Protected) */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => openAppSetting('talk_owner')}
                className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm sm:text-base uppercase tracking-wider shadow-xl shadow-emerald-900/50 transition cursor-pointer flex items-center justify-center gap-2.5 active:scale-98"
              >
                <span>💬 CONTACT NOW — TALK TO OWNER TO UNBLOCK YOU</span>
              </button>

              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setIsPinModalOpen(true)}
                  className="py-1.5 px-3 rounded-xl bg-amber-500/90 hover:bg-amber-400 text-slate-950 font-bold text-[11px] uppercase tracking-wide shadow-sm transition cursor-pointer inline-flex items-center justify-center gap-1.5 active:scale-95"
                >
                  <span>🔐 Admin Unblock</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clear Notice Banner for Suspended or Banned Users */}
      {userSuspendedNotice && !isUserBlocked && (
        <div className="bg-gradient-to-r from-amber-600 via-rose-700 to-rose-900 text-white px-5 py-3 shadow-lg border-b border-rose-900 flex items-center justify-between gap-4 animate-in slide-in-from-top-2 duration-200 z-30">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-black/25 text-amber-300 text-base font-black">
              ⚠️
            </span>
            <div>
              <p className="font-bold text-xs tracking-tight uppercase flex items-center gap-2">
                <span>Account Restricted — Server-Side Access Control</span>
                {currentCustomerUser?.id && (
                  <span className="px-1.5 py-0.5 rounded bg-black/30 font-mono text-[10px] text-amber-200 font-normal">
                    User: {currentCustomerUser.id}
                  </span>
                )}
              </p>
              <p className="text-xs text-rose-100 mt-0.5 leading-snug">
                {userSuspendedNotice}
              </p>
            </div>
          </div>
          <button
            onClick={() => setUserSuspendedNotice(null)}
            className="px-3 py-1 rounded-lg bg-black/30 hover:bg-black/50 text-white text-xs font-semibold shrink-0 cursor-pointer transition"
          >
            Acknowledge
          </button>
        </div>
      )}

      {/* Dynamic View Mode Router — Strictly gated until user logs in, accepts Terms (first time only), and account is not restricted */}
      {!isHomePageGated && !isEntryLoginOpen && (
        <main className="flex-1">
          {viewMode === 'dual' && <DualStoreView />}
          
          {viewMode === 'mobile' && (
            <div className="py-6 px-4">
              <MobileAppView embeddedInFrame={false} />
            </div>
          )}

          {viewMode === 'web' && <WebStorefrontView />}
        </main>
      )}

      {/* Modals & Overlays (EntryLoginModal shown first before Terms & Conditions; Customer & Seller features blocked while restricted or pending Terms) */}
      <EntryLoginModal />
      {!isUserBlocked && !isHomePageGated && <CartDrawer />}
      {!isUserBlocked && !isHomePageGated && <CheckoutModal />}
      {!isUserBlocked && !isHomePageGated && <OrdersModal />}
      {!isUserBlocked && !isHomePageGated && <ProductDetailModal />}
      {!isUserBlocked && !isHomePageGated && <CollaborativeShoppingDrawer />}
      <ConnectionSettingsModal />
      {!isHomePageGated && <AdminNotificationCentreModal />}
      {!isUserBlocked && !isHomePageGated && <UserNotificationCentreModal />}
      {!needsTermsAcceptance && <AppSettingModal />}
      {!isUserBlocked && !isHomePageGated && <ScannerModal />}
      {!isHomePageGated && <PlayStorePublishingModal />}
      {!isHomePageGated && <WebsiteProductManagerModal />}
      <AdminLoginModal />
      <AdminDashboardModal />
      <LockPinModal />
      {!isHomePageGated && <AdminUnlockSetupPageModal />}
      <AdminSetupAdPopupModal isBlocked={isUserBlocked || isHomePageGated} />
      {!isHomePageGated && <GstTaxModal />}
      {!isHomePageGated && <CouponManagerModal />}
      {!isHomePageGated && <ShippingManagerModal />}
      {!isHomePageGated && <SellerDetailsModal />}
      {!isHomePageGated && <SellerWarningModal />}
      {!isUserBlocked && !isHomePageGated && <FavouritesModal />}
      {!isHomePageGated && <SellerOrderPortalModal />}
      {!isUserBlocked && !isHomePageGated && <FollowedShopsModal />}
      <PrivacyPolicyModal />
      {!isHomePageGated && <LiveCallOverlay />}
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <ShoppingProvider>
          <CallProvider>
            <ErrorBoundary>
              <MainLayout />
            </ErrorBoundary>
          </CallProvider>
        </ShoppingProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
