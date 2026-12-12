import React from 'react';
import { useShopping } from '../context/ShoppingContext';
import { useLanguage } from '../context/LanguageContext';
import { WebStorefrontView } from './WebStorefrontView';
import { MobileAppView } from './MobileAppView';
import {
  ArrowLeftRight,
  Globe,
  Smartphone,
  Play,
  QrCode,
  RefreshCw,
  Layers
} from 'lucide-react';

export const DualStoreView: React.FC = () => {
  const { t } = useLanguage();
  const {
    syncConfig,
    activeSyncBeam,
    addToCart,
    products,
    setIsPlayStoreModalOpen
  } = useShopping();

  return (
    <div className="w-full min-h-[calc(100vh-120px)] bg-slate-100 dark:bg-slate-950 p-4 sm:p-6 flex flex-col space-y-6">
      
      {/* Top Banner (Clean, no 2-Way text, no heavy blue) */}
      <div className="bg-slate-900 text-white p-4 sm:p-6 rounded-3xl shadow-lg border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-emerald-400 text-xs font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              {t('connectedTo')} {syncConfig.websiteUrl}
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            {t('dualStoreSimulator')}
          </h2>

          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Test customer flow: Add products on the left (<strong>{syncConfig.websiteUrl}</strong>) and preview the <strong>DoWith Mobile App</strong> on the right in real-time.
          </p>
        </div>

        {/* Action Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            disabled={products.length === 0}
            onClick={() => {
              if (products.length > 0) {
                const randomProduct = products[Math.floor(Math.random() * products.length)];
                if (randomProduct) addToCart(randomProduct, 1, 'web');
              }
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-xs active:scale-95 transition cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-slate-400" />
            <span>{t('addOnWeb')}</span>
          </button>

          <button
            disabled={products.length === 0}
            onClick={() => {
              if (products.length > 0) {
                const randomProduct = products[Math.floor(Math.random() * products.length)];
                if (randomProduct) addToCart(randomProduct, 1, 'mobile_app');
              }
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-xs active:scale-95 transition cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5 text-slate-400" />
            <span>{t('addOnApp')}</span>
          </button>

          <button
            onClick={() => setIsPlayStoreModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs active:scale-95 transition cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{t('publishPlayStore')}</span>
          </button>
        </div>
      </div>

      {/* Main Dual Panels */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        
        {/* Left Panel: Web Storefront (dowith.com.free) */}
        <div className="xl:col-span-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md overflow-hidden flex flex-col max-h-[820px]">
          
          {/* Browser Chrome Window Header */}
          <div className="bg-slate-100 dark:bg-slate-800/80 px-4 py-2.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-rose-400" />
                <div className="w-3 h-3 rounded-full bg-amber-400" />
                <div className="w-3 h-3 rounded-full bg-emerald-400" />
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-mono border border-slate-200 dark:border-slate-700 shadow-2xs">
                <Globe className="w-3 h-3 text-slate-500" />
                <span>{syncConfig.websiteUrl}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <span className="hidden sm:inline">{t('webStorefront')}</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
          </div>

          {/* Web Store Content */}
          <div className="overflow-y-auto flex-1">
            <WebStorefrontView />
          </div>
        </div>

        {/* Center / Sync Bridge Indicator (Visible on desktop) */}
        <div className="hidden xl:flex xl:col-span-1 flex-col items-center justify-center self-center py-8 space-y-4 text-center">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-all duration-300 ${
            activeSyncBeam
              ? 'bg-slate-900 text-white scale-110 ring-4 ring-emerald-400/30'
              : 'bg-white dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700'
          }`}>
            <ArrowLeftRight className={`w-6 h-6 ${activeSyncBeam ? 'animate-spin text-emerald-400' : ''}`} />
          </div>

          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 space-y-1">
            <span className="block uppercase tracking-wider text-[9px] text-slate-600 dark:text-slate-300 font-bold">{t('syncBridge')}</span>
            <span className="font-mono text-xs text-slate-700 dark:text-slate-200">{syncConfig.latencyMs}ms</span>
          </div>

          {activeSyncBeam && (
            <div className="p-2 rounded-xl bg-slate-900 text-emerald-400 text-[10px] font-bold shadow-md animate-bounce max-w-[100px] border border-slate-700">
              {activeSyncBeam.text}
            </div>
          )}
        </div>

        {/* Right Panel: Mobile Interface */}
        <div className="xl:col-span-5 flex flex-col">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
              <Smartphone className="w-4 h-4 text-slate-700 dark:text-slate-300" />
              <span>{t('mobileStoreView')}</span>
            </span>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> {t('liveMirroring')}
            </span>
          </div>

          <div className="w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-md overflow-hidden flex flex-col max-h-[820px]">
            <MobileAppView embeddedInFrame={true} />
          </div>
        </div>

      </div>

    </div>
  );
};
