import React from 'react';
import { useShopping } from '../context/ShoppingContext';
import { useLanguage } from '../context/LanguageContext';
import { 
  Package, 
  Settings, 
  Lock, 
  Heart, 
  Store, 
  Menu, 
  X, 
  MessageSquare, 
  ShoppingCart, 
  ChevronRight,
  Bell,
  ShieldCheck
} from 'lucide-react';
import { DoWithLogo } from './DoWithLogo';
import { IndiaTimeClock } from './IndiaTimeClock';
import { LanguageSwitcher } from './LanguageSwitcher';

export const Header: React.FC = () => {
  const { t } = useLanguage();
  const {
    cartItemCount,
    orders,
    setIsCartOpen,
    setIsOrdersOpen,
    setIsPinModalOpen,
    favourites,
    setIsFavouritesOpen,
    setIsFollowedShopsOpen,
    shopFollowInfo,
    openAppSetting,
    isStoreMenuOpen,
    setIsStoreMenuOpen,
    setTriedAdminSettingFromMenu,
    closeStoreMenuWithAdminCheck,
    unreadNotificationCount,
    setIsUserNotificationCentreOpen,
    setUserNotificationTab,
    setSelectedNotificationItem,
    setIsPrivacyPolicyOpen
  } = useShopping();

  return (
    <>
      <header 
        className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 shadow-xs transition-all"
        style={{
          paddingTop: 'max(calc(env(safe-area-inset-top, 0px) + 18px), 34px)'
        }}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 pt-2 pb-2.5 sm:pb-3">
          
          {/* Main Header Bar */}
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            
            {/* Corner India Time + Logo & Brand Identity */}
            <div className="flex flex-col items-start gap-1 shrink-0 select-none">
              <IndiaTimeClock />
              <div className="flex items-center gap-2 sm:gap-2.5 py-0.5">
                <DoWithLogo size={32} className="w-8 h-8 shrink-0" />
                <div className="flex flex-col justify-center">
                  <span className="text-base sm:text-lg md:text-xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
                    DoWith
                  </span>
                  <span className="text-[9px] sm:text-[10px] font-semibold text-slate-500 dark:text-slate-400 tracking-tight leading-tight">
                    {t('brandTagline')}
                  </span>
                </div>
              </div>
            </div>

            {/* LANGUAGE SELECTOR, NOTIFICATION BELL ICON & MENU BUTTON ON HOME PAGE */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <LanguageSwitcher />

              <button
                type="button"
                onClick={() => {
                  setSelectedNotificationItem(null);
                  setUserNotificationTab('inbox');
                  setIsUserNotificationCentreOpen(true);
                }}
                className="relative p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-indigo-950/60 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 active:scale-95 transition cursor-pointer"
                title={t('openNotifications')}
              >
                <Bell className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              </button>

              <button
                type="button"
                onClick={() => setIsStoreMenuOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-xs font-bold shadow-sm active:scale-95 transition cursor-pointer"
                title={t('openStoreMenu')}
              >
                <Menu className="w-4 h-4" />
                <span>{t('menu')}</span>
                {(cartItemCount > 0 || favourites.length > 0 || orders.length > 0 || unreadNotificationCount > 0) && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                )}
              </button>
            </div>

          </div>

        </div>
      </header>

      {/* FULL SLIDE-OVER MENU DRAWER FOR ANDROID PHONES & MOBILE */}
      {isStoreMenuOpen && (
        <div className="fixed inset-0 z-50 flex justify-end animate-in fade-in duration-200">
          {/* Backdrop overlay */}
          <div 
            onClick={closeStoreMenuWithAdminCheck}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
          />

          {/* Slide-over panel (Sized small & compact for Android phones) */}
          <div 
            className="relative w-full max-w-[320px] sm:max-w-sm h-full bg-white dark:bg-slate-900 shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col z-10 animate-in slide-in-from-right duration-250"
            style={{
              paddingTop: 'max(calc(env(safe-area-inset-top, 0px) + 18px), 34px)'
            }}
          >
            {/* Menu Header */}
            <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <DoWithLogo size={26} className="w-6.5 h-6.5 shrink-0" />
                <div>
                  <h3 className="font-black text-sm text-slate-900 dark:text-white leading-tight">
                    {t('dowithMenu')}
                  </h3>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    {t('allStoreControls')}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={closeStoreMenuWithAdminCheck}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition cursor-pointer"
                title={t('closeMenu')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Menu Buttons List (Small size, tap-friendly for Android screens) */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {/* 1. APP SETTING (Houses Account Details, AI Helper & Product Complaints) */}
              <button
                type="button"
                onClick={() => {
                  openAppSetting('login');
                  setIsStoreMenuOpen(false);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-indigo-50/70 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/60 border border-indigo-200/80 dark:border-indigo-800/80 text-left transition cursor-pointer active:scale-98"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-indigo-600 text-white">
                    <Settings className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>{t('appSetting')}</span>
                      <span className="px-1.5 py-0.2 rounded-full bg-indigo-200 dark:bg-indigo-800 text-indigo-900 dark:text-indigo-200 text-[9px] font-black">
                        {t('accountComplaintsBadge')}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                      {t('appSettingDesc')}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-indigo-400 shrink-0" />
              </button>

              {/* 2. ADMIN & SELLER SETTING */}
              <button
                type="button"
                onClick={() => {
                  setTriedAdminSettingFromMenu(true);
                  setIsPinModalOpen(true);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-amber-50/80 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/60 border border-amber-300/80 dark:border-amber-700/80 text-left transition cursor-pointer active:scale-98"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-xs">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>{t('adminSetting')}</span>
                      <span className="px-1.5 py-0.2 rounded-full bg-amber-200 dark:bg-amber-800 text-amber-950 dark:text-amber-100 text-[9px] font-black">
                        PIN 🔐
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                      {t('adminSettingDesc')}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-500 shrink-0" />
              </button>

              {/* 3. FOLLOW SHOP & PRODUCTS */}
              <button
                type="button"
                onClick={() => {
                  setIsFollowedShopsOpen(true);
                  setIsStoreMenuOpen(false);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-purple-50/70 hover:bg-purple-100 dark:bg-purple-950/40 dark:hover:bg-purple-900/60 border border-purple-200/80 dark:border-purple-800/80 text-left transition cursor-pointer active:scale-98"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-purple-600 text-white">
                    <Store className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>{t('followShop')}</span>
                      <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-black ${
                        shopFollowInfo.isFollowing
                          ? 'bg-emerald-600 text-white'
                          : 'bg-purple-200 dark:bg-purple-800 text-purple-900 dark:text-purple-200'
                      }`}>
                        {shopFollowInfo.isFollowing ? t('following') : t('follow')}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                      {t('followShopDesc')}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-purple-400 shrink-0" />
              </button>

              {/* 4. FAVOURITE PRODUCTS */}
              <button
                type="button"
                onClick={() => {
                  setIsFavouritesOpen(true);
                  setIsStoreMenuOpen(false);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-pink-50/80 hover:bg-pink-100 dark:bg-pink-950/40 dark:hover:bg-pink-900/60 border border-pink-200/80 dark:border-pink-800/80 text-left transition cursor-pointer active:scale-98"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-rose-500 text-white">
                    <Heart className="w-4 h-4 fill-white" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>{t('favouriteProducts')}</span>
                      <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[9px] font-black">
                        {favourites.length} {t('saved')}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                      {t('favouriteDesc')}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-rose-400 shrink-0" />
              </button>

              {/* 5. CART */}
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(true);
                  setIsStoreMenuOpen(false);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-left transition cursor-pointer active:scale-98"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900">
                    <ShoppingCart className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>{t('shoppingCart')}</span>
                      {cartItemCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-emerald-500 text-white text-[9px] font-black">
                          {cartItemCount}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                      {t('cartDesc')}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>

              {/* 5. ORDERS */}
              <button
                type="button"
                onClick={() => {
                  setIsOrdersOpen(true);
                  setIsStoreMenuOpen(false);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-left transition cursor-pointer active:scale-98"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-blue-600 text-white">
                    <Package className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>{t('ordersTracking')}</span>
                      {orders.length > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-blue-700 text-white text-[9px] font-black">
                          {orders.length}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                      {t('ordersDesc')}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>

              {/* 6. NOTIFICATION CENTRE & SETTINGS */}
              <button
                type="button"
                onClick={() => {
                  setSelectedNotificationItem(null);
                  setUserNotificationTab('inbox');
                  setIsUserNotificationCentreOpen(true);
                  setIsStoreMenuOpen(false);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-rose-50/70 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 border border-rose-200/80 dark:border-rose-800/80 text-left transition cursor-pointer active:scale-98"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-rose-600 text-white">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>{t('notificationsSettings')}</span>
                      {unreadNotificationCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[9px] font-black">
                          {unreadNotificationCount} {t('newBadge')}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                      {t('notificationsDesc')}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-rose-400 shrink-0" />
              </button>

              {/* 7. TALK TO OWNER (LIVE CHAT WITH OWNER) */}
              <button
                type="button"
                onClick={() => {
                  openAppSetting('talk_owner');
                  setIsStoreMenuOpen(false);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/80 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/60 border border-emerald-200/80 dark:border-emerald-800/80 text-left transition cursor-pointer active:scale-98"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-emerald-600 text-white">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>{t('talkToOwner')}</span>
                      <span className="px-1.5 py-0.2 rounded-full bg-emerald-600 text-white text-[9px] font-black">
                        {t('liveChat')}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                      {t('talkToOwnerDesc')}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-emerald-500 shrink-0" />
              </button>

              {/* 8. PRIVACY POLICY */}
              <button
                type="button"
                onClick={() => {
                  setIsPrivacyPolicyOpen(true);
                  setIsStoreMenuOpen(false);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50 dark:bg-slate-800/70 dark:hover:bg-indigo-950/50 border border-slate-200/80 dark:border-slate-700/80 text-left transition cursor-pointer active:scale-98"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-indigo-600 text-white">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>{t('privacyPolicy')} 🔏</span>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                      {t('privacyPolicyDesc')}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-indigo-500 shrink-0" />
              </button>

            </div>

            {/* Menu Footer */}
            <div className="p-3 border-t border-slate-200 dark:border-slate-800 text-center space-y-1 bg-slate-50 dark:bg-slate-950">
              <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                {t('storeOwnerContact')} <span className="font-semibold text-slate-700 dark:text-slate-300">a.k.solanki746@gmail.com</span>
              </div>
              <button
                type="button"
                onClick={closeStoreMenuWithAdminCheck}
                className="w-full py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition cursor-pointer"
              >
                {t('closeMenu')}
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
};
