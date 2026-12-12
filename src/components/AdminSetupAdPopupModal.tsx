import React, { useState, useEffect, useRef } from 'react';
import { useShopping } from '../context/ShoppingContext';
import { Unlock, MessageSquare, Sparkles, ArrowRight, X, ShieldCheck, KeyRound, AlertCircle } from 'lucide-react';

interface AdminSetupAdPopupModalProps {
  isBlocked?: boolean;
}

const ENTRY_IMMEDIATE_DELAY_MS = 1000; // Just on entering: 1 second
const SECOND_AD_DELAY_MS = 30 * 1000; // After 1 sec ad closes: 30 seconds
const BASE_REPEAT_MINUTES = 2; // After 30s ad: 2 min -> 4 min -> 8 min -> 16 min (×2 multiply)

function getNextDelayMs(stage: number): number {
  if (stage <= 0) {
    return ENTRY_IMMEDIATE_DELAY_MS;
  }
  if (stage === 1) {
    return SECOND_AD_DELAY_MS;
  }
  const minutes = BASE_REPEAT_MINUTES * Math.pow(2, stage - 2);
  return minutes * 60 * 1000;
}

export const AdminSetupAdPopupModal: React.FC<AdminSetupAdPopupModalProps> = ({ isBlocked = false }) => {
  const {
    isEntryLoginOpen,
    isAdminUnlockSetupPageOpen,
    setIsAdminUnlockSetupPageOpen,
    isPinModalOpen,
    isLifetimeAdFree,
    verifyLifetimeAdFreePin,
    openAppSetting
  } = useShopping();

  // stage 0 = 1 second right after user enters
  // stage 1 = 30 seconds after the 1-sec ad
  // stage 2 = 2 minutes after the 30-sec ad
  // stage 3 = 4 minutes -> stage 4 = 8 minutes (multiplying minutes × 2)
  const [adStage, setAdStage] = useState<number>(0);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState<string>('');
  const [pinError, setPinError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isLifetimeAdFree) {
      setIsOpen(false);
      setPinInput('');
      setPinError(null);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    }
  }, [isLifetimeAdFree]);

  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    // If user unlocked lifetime ad-free with valid PIN, never show ads again
    if (
      isLifetimeAdFree ||
      isBlocked ||
      isEntryLoginOpen ||
      isAdminUnlockSetupPageOpen ||
      isPinModalOpen ||
      isOpen
    ) {
      return;
    }

    const delayMs = getNextDelayMs(adStage);
    timerRef.current = setTimeout(() => {
      setPinInput('');
      setPinError(null);
      setIsOpen(true);
    }, delayMs);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [
    adStage,
    isOpen,
    isBlocked,
    isEntryLoginOpen,
    isAdminUnlockSetupPageOpen,
    isPinModalOpen,
    isLifetimeAdFree
  ]);

  const handleCloseAdAndAdvanceSchedule = () => {
    setIsOpen(false);
    setPinInput('');
    setPinError(null);
    setAdStage((prev) => prev + 1);
  };

  const handleSubmitPin = (candidatePin: string) => {
    const clean = (candidatePin || '').replace(/\D/g, '').trim();
    if (clean.length !== 6) {
      setPinError('Please enter your 6-digit PIN.');
      return;
    }
    const unlocked = verifyLifetimeAdFreePin(clean);
    if (unlocked) {
      setPinError(null);
      setPinInput('');
      setIsOpen(false);
    } else {
      setPinInput('');
      setPinError('Wrong PIN! Ads will keep showing. Pay ₹250 / 1 Year Fees to Owner for valid PIN.');
    }
  };

  if (
    isLifetimeAdFree ||
    !isOpen ||
    isBlocked ||
    isEntryLoginOpen ||
    isAdminUnlockSetupPageOpen ||
    isPinModalOpen
  ) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/75 backdrop-blur-md p-3.5 sm:p-5 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900 text-white rounded-3xl border-2 border-amber-400/80 shadow-2xl shadow-amber-950/60 overflow-hidden relative my-auto">
        {/* Glow effects */}
        <div className="pointer-events-none absolute -top-14 -right-14 w-44 h-44 rounded-full bg-amber-400/20 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-14 -left-14 w-44 h-44 rounded-full bg-emerald-400/15 blur-2xl" />

        {/* Top Bar */}
        <div className="relative z-10 px-5 py-3.5 border-b border-amber-500/30 bg-amber-500/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
              AD • SPECIAL OFFER
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>₹250 / 1 Year Fees</span>
            </span>
          </div>

          <button
            type="button"
            onClick={handleCloseAdAndAdvanceSchedule}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition cursor-pointer"
            title="Close Ad"
            aria-label="Close Ad"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Content */}
        <div className="relative z-10 p-5 sm:p-6 text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/30">
            <Unlock className="w-7 h-7 stroke-[2.5]" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight leading-snug">
              Full Admin &amp; Seller Setup
              <span className="block text-amber-300 mt-0.5">₹250 / 1 Year Fees</span>
            </h2>
            <p className="text-xs text-slate-200 leading-relaxed">
              Unlock 🔓 the complete Full Admin Setup for 1 full year! Pay just{' '}
              <strong className="text-amber-300">₹250 Inc. (1-Year Fees)</strong> — talk to the Store Owner now to complete payment and unlock full setup access.
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 text-[11px] text-emerald-200 font-semibold flex items-center justify-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Products • Orders • Coupons • GST • Shipping • Notification System</span>
          </div>

          {/* Ask PIN Only — If Correct, Remove Ads Lifetime; If Wrong, Keep Showing Ads */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmitPin(pinInput);
            }}
            className="p-3.5 rounded-2xl bg-slate-900/90 border border-amber-400/40 space-y-2.5 text-left"
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="ad-lifetime-pin-input"
                className="text-[11px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Know Setup PIN? Enter PIN Only</span>
              </label>
              <span className="text-[10px] font-semibold text-slate-400">Hide Ads Forever</span>
            </div>

            <div className="flex items-center gap-2">
              <input
                id="ad-lifetime-pin-input"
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
                placeholder="Enter 6-Digit PIN..."
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm font-mono font-bold tracking-[0.25em] text-white placeholder-slate-500 outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider transition cursor-pointer shrink-0"
              >
                Verify PIN
              </button>
            </div>

            {pinError && (
              <div className="flex items-start gap-1.5 p-2 rounded-xl bg-rose-950/80 border border-rose-500/60 text-rose-200 text-[11px] font-bold leading-snug">
                <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                <span>{pinError}</span>
              </div>
            )}
          </form>

          <div className="space-y-2.5 pt-0.5">
            <button
              type="button"
              onClick={() => {
                handleCloseAdAndAdvanceSchedule();
                openAppSetting('talk_owner');
              }}
              className="w-full py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg transition cursor-pointer flex items-center justify-center gap-2"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Talk to Owner to Pay (₹250 / 1 Year)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                handleCloseAdAndAdvanceSchedule();
                setIsAdminUnlockSetupPageOpen(true);
              }}
              className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 active:scale-98 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20 transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Unlock className="w-4 h-4" />
              <span>Unlock 🔓 Full Setup Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleCloseAdAndAdvanceSchedule}
              className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 hover:text-white font-bold text-xs transition cursor-pointer"
            >
              Close Ad &amp; Continue to Store
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
