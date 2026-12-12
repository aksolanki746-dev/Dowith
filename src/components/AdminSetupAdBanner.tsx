import React, { useState, useEffect } from 'react';
import { useShopping } from '../context/ShoppingContext';
import { useLanguage } from '../context/LanguageContext';
import { Unlock, MessageSquare, Sparkles, ArrowRight, ShieldCheck, KeyRound, AlertCircle, X } from 'lucide-react';

interface AdminSetupAdBannerProps {
  compact?: boolean;
}

const AD_DISMISS_STORAGE_KEY = 'dowith_admin_ad_hidden_until';
const AD_DISMISS_EVENT = 'dowith-admin-ad-dismiss-sync';
const AD_DISMISS_DURATION_MS = 150_000; // 2.5 minutes (between 2-3 minutes)

const readHiddenUntil = (): number => {
  try {
    const raw = localStorage.getItem(AD_DISMISS_STORAGE_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > Date.now() ? parsed : 0;
  } catch {
    return 0;
  }
};

export const AdminSetupAdBanner: React.FC<AdminSetupAdBannerProps> = ({ compact = false }) => {
  const { t } = useLanguage();
  const {
    setIsAdminUnlockSetupPageOpen,
    openAppSetting,
    isLifetimeAdFree,
    verifyLifetimeAdFreePin
  } = useShopping();

  const [showPinInput, setShowPinInput] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [hiddenUntil, setHiddenUntil] = useState<number>(() => readHiddenUntil());

  useEffect(() => {
    const handleSync = () => {
      setHiddenUntil(readHiddenUntil());
    };
    window.addEventListener(AD_DISMISS_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(AD_DISMISS_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  useEffect(() => {
    if (!hiddenUntil) return;
    const remainingMs = hiddenUntil - Date.now();
    if (remainingMs <= 0) {
      setHiddenUntil(0);
      try {
        localStorage.removeItem(AD_DISMISS_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      return;
    }

    const timer = window.setTimeout(() => {
      setHiddenUntil(0);
      try {
        localStorage.removeItem(AD_DISMISS_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      window.dispatchEvent(new Event(AD_DISMISS_EVENT));
    }, remainingMs);

    return () => window.clearTimeout(timer);
  }, [hiddenUntil]);

  const handleTemporaryDismiss = () => {
    const until = Date.now() + AD_DISMISS_DURATION_MS;
    setHiddenUntil(until);
    try {
      localStorage.setItem(AD_DISMISS_STORAGE_KEY, String(until));
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(AD_DISMISS_EVENT));
  };

  if (isLifetimeAdFree || hiddenUntil > Date.now()) {
    return null;
  }

  const handleSubmitPin = (candidatePin: string) => {
    const clean = (candidatePin || '').replace(/\D/g, '').trim();
    if (clean.length !== 6) {
      setPinError('Enter 6-digit PIN');
      return;
    }
    const ok = verifyLifetimeAdFreePin(clean);
    if (ok) {
      setPinError(null);
      setPinInput('');
    } else {
      setPinInput('');
      setPinError('Wrong PIN — Ads remain active.');
    }
  };

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 border-2 border-amber-400/70 text-white shadow-xl ${
        compact ? 'rounded-2xl p-3.5 space-y-2.5' : 'rounded-3xl p-4 sm:p-5'
      }`}
    >
      {/* Small top-right cross button to temporarily hide ad for ~2.5 minutes */}
      <button
        type="button"
        onClick={handleTemporaryDismiss}
        aria-label={t('close')}
        title="Hide ad temporarily (returns in ~2.5 min)"
        className="absolute top-2.5 right-2.5 z-20 w-6 h-6 rounded-full bg-white/10 hover:bg-white/25 border border-white/20 text-slate-300 hover:text-white flex items-center justify-center transition active:scale-90 cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute -right-12 -top-12 w-44 h-44 rounded-full bg-amber-400/15 blur-2xl" />
      <div className="pointer-events-none absolute -left-10 -bottom-12 w-40 h-40 rounded-full bg-emerald-400/10 blur-2xl" />

      <div
        className={`relative z-10 flex pr-6 ${
          compact ? 'flex-col gap-3' : 'flex-col lg:flex-row lg:items-center justify-between gap-4'
        }`}
      >
        {/* Left: Ad Badge + Headline + Details */}
        <div className="flex items-start gap-3">
          <div
            className={`${
              compact ? 'w-10 h-10 rounded-xl' : 'w-12 h-12 rounded-2xl'
            } bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/30 shrink-0`}
          >
            <Unlock className={compact ? 'w-5 h-5 stroke-[2.5]' : 'w-6 h-6 stroke-[2.5]'} />
          </div>

          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[9.5px] font-black uppercase tracking-wider">
                {t('adBadge')}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black">
                <Sparkles className="w-3 h-3" />
                <span>{t('adFeeBadge')}</span>
              </span>
            </div>

            <h3
              className={`font-black text-white tracking-tight leading-snug ${
                compact ? 'text-xs' : 'text-sm sm:text-base'
              }`}
            >
              {t('adTitle')}
            </h3>

            <p
              className={`text-slate-300 leading-relaxed ${
                compact ? 'text-[10.5px]' : 'text-xs'
              }`}
            >
              Want to unlock 🔓 the complete Full Admin &amp; Seller Setup? Pay just{' '}
              <strong className="text-amber-300">₹250 (1-Year Fees)</strong> — talk to the Owner now to complete payment and unlock full setup access!
            </p>
          </div>
        </div>

        {/* Right: Talk to Owner, Unlock Full Setup, or Enter Setup PIN */}
        <div
          className={`flex ${
            compact ? 'flex-col gap-2' : 'flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0'
          }`}
        >
          <button
            type="button"
            onClick={() => openAppSetting('talk_owner')}
            className={`px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-slate-950 font-black transition cursor-pointer flex items-center justify-center gap-1.5 shadow-md ${
              compact ? 'w-full text-[11px]' : 'text-xs whitespace-nowrap'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{t('adTalkToOwner')}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAdminUnlockSetupPageOpen(true)}
            className={`px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 active:scale-98 text-slate-950 font-black transition cursor-pointer flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/20 ${
              compact ? 'w-full text-[11px]' : 'text-xs whitespace-nowrap'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{t('adUnlockBtn')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setShowPinInput((prev) => !prev);
              setPinError(null);
            }}
            className={`px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-amber-300 font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
              compact ? 'w-full text-[11px]' : 'text-xs whitespace-nowrap'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{t('adKnowPin')}</span>
          </button>
        </div>
      </div>

      {showPinInput && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmitPin(pinInput);
          }}
          className="relative z-10 mt-3 pt-3 border-t border-white/15 flex flex-col sm:flex-row sm:items-center gap-2"
        >
          <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5 shrink-0">
            <KeyRound className="w-3.5 h-3.5" />
            <span>{t('adEnterPin')}</span>
          </span>
          <div className="flex items-center gap-2 flex-1">
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                setPinInput(val);
                if (pinError) setPinError(null);
                if (val.length === 6) {
                  handleSubmitPin(val);
                }
              }}
              placeholder="6-digit PIN"
              className="w-full sm:max-w-[160px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono font-bold tracking-[0.2em] text-white outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] uppercase cursor-pointer shrink-0"
            >
              {t('verify')}
            </button>
          </div>
          {pinError && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-300">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{pinError}</span>
            </span>
          )}
        </form>
      )}
    </div>
  );
};
