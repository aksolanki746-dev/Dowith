import React, { useState } from 'react';
import { LogOut, RefreshCw } from 'lucide-react';
import { useShopping } from '../context/ShoppingContext';

export const AccountRestrictedScreen: React.FC = () => {
  const {
    currentCustomerUser,
    blockedReason,
    logoutCustomer,
    checkCurrentVisitorStatus,
    openAppSetting,
    setIsPinModalOpen
  } = useShopping();

  const [refreshing, setRefreshing] = useState(false);

  const handleRefreshStatus = async () => {
    setRefreshing(true);
    try {
      await checkCurrentVisitorStatus();
    } finally {
      setRefreshing(false);
    }
  };

  // Filter out any legacy safety/moderation phrasing from displayed notice
  const rawNotice =
    blockedReason ||
    currentCustomerUser?.restrictionNotice ||
    currentCustomerUser?.statusReason ||
    '';
  const cleanedNotice =
    rawNotice &&
    !/safety|moderation|zero-tolerance|policy violation/i.test(rawNotice) &&
    rawNotice !== 'YOU ARE BLOCKED BY OWNER TALK TO OWNER TO UNBLOCKED YOU CONTACT NOW'
      ? rawNotice
      : '';

  return (
    <div
      className="fixed inset-0 z-[65] bg-slate-950/98 backdrop-blur-2xl flex items-center justify-center p-4 overflow-y-auto select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dowith-blocked-heading"
    >
      <div className="w-full max-w-xl bg-gradient-to-b from-slate-900 via-rose-950/40 to-slate-900 rounded-3xl border-2 border-rose-500/70 shadow-2xl shadow-rose-950/90 overflow-hidden p-6 sm:p-8 text-center space-y-5 my-auto">
        {/* Top Blocked Icon Badge */}
        <div className="mx-auto w-20 h-20 rounded-3xl bg-rose-600/20 border-2 border-rose-500/50 flex items-center justify-center shadow-lg shadow-rose-600/20">
          <span className="text-4xl">🚫</span>
        </div>

        {/* Exact Display Message */}
        <div className="p-5 rounded-2xl bg-rose-950/60 border border-rose-500/40 shadow-inner space-y-3">
          <h1
            id="dowith-blocked-heading"
            className="text-lg sm:text-2xl font-black text-white tracking-wide leading-snug uppercase"
          >
            YOU ARE BLOCKED BY OWNER TALK TO OWNER TO UNBLOCKED YOU CONTACT NOW
          </h1>
          {cleanedNotice && (
            <p className="text-xs text-rose-200/90 font-medium">
              {cleanedNotice}
            </p>
          )}
          {currentCustomerUser && (
            <p className="text-[11px] font-mono text-rose-300/80">
              Account: {currentCustomerUser.name} ({currentCustomerUser.email})
            </p>
          )}
        </div>

        {/* Primary Actions: CONTACT NOW + ADMIN UNBLOCK */}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={() => openAppSetting('talk_owner')}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm sm:text-base uppercase tracking-wider shadow-xl shadow-emerald-900/50 transition cursor-pointer flex items-center justify-center gap-2.5 active:scale-98"
          >
            <span>💬 CONTACT NOW — TALK TO OWNER TO UNBLOCK YOU</span>
          </button>

          <div className="flex justify-center pt-0.5">
            <button
              type="button"
              onClick={() => setIsPinModalOpen(true)}
              className="py-1.5 px-3 rounded-xl bg-amber-500/90 hover:bg-amber-400 text-slate-950 font-bold text-[11px] uppercase tracking-wide shadow-sm transition cursor-pointer inline-flex items-center justify-center gap-1.5 active:scale-95"
            >
              <span>🔐 Admin Unblock</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleRefreshStatus}
              disabled={refreshing}
              className="py-2.5 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Checking...' : 'Check Status'}</span>
            </button>

            <button
              type="button"
              onClick={() => logoutCustomer()}
              className="py-2.5 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Switch Account</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

