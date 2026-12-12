import React, { useState } from 'react';
import { useShopping } from '../context/ShoppingContext';
import { Lock, KeyRound, X, CheckCircle2, ShieldCheck, ArrowRight, Unlock, MessageSquare } from 'lucide-react';

export const LockPinModal: React.FC = () => {
  const {
    isPinModalOpen,
    setIsPinModalOpen,
    setIsConnectionSettingsOpen,
    isAdminAuthenticated,
    loginAdmin,
    settingPin,
    openAppSetting,
    setIsStoreMenuOpen,
    triedAdminSettingFromMenu,
    setTriedAdminSettingFromMenu,
    setIsAdminUnlockSetupPageOpen,
    unlockLifetimeAdFree,
    recordAdminSellerSettingAccess,
    viewMode
  } = useShopping();

  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  React.useEffect(() => {
    if (isPinModalOpen) {
      setPin('');
      setErrorMsg(null);
    }
  }, [isPinModalOpen]);

  if (!isPinModalOpen) return null;

  const expectedPin = /^\d{6}$/.test((settingPin || '').trim()) ? settingPin.trim() : '983942';

  const handleUnlock = async (pinToTest: string) => {
    const cleanPin = (pinToTest || '').replace(/\D/g, '').trim();
    if (cleanPin.length === 6 && cleanPin === expectedPin) {
      setErrorMsg(null);
      setPin('');
      setTriedAdminSettingFromMenu(false);
      unlockLifetimeAdFree();
      recordAdminSellerSettingAccess(
        'unlocked',
        'Unlocked Admin & Seller Setting with 6-Digit PIN',
        viewMode
      );
      setIsPinModalOpen(false);
      setIsStoreMenuOpen(false);
      if (!isAdminAuthenticated) {
        await loginAdmin('a.k.solanki746@gmail.com', 'Admin@DoWith2026!');
      }
      setIsConnectionSettingsOpen(true);
    } else {
      setTriedAdminSettingFromMenu(true);
      recordAdminSellerSettingAccess(
        'invalid_pin_attempt',
        'Entered Invalid 6-Digit PIN on Admin & Seller Setting',
        viewMode
      );
      setErrorMsg(
        'Invalid 6-Digit PIN! UNLOCK ADMIN & SELLER SETTING ?? TALK TO OWNER BY EMAIL AND UNLOCK FULL SETUP IN ₹250 INC. ONE YEAR TIME FEES'
      );
      setPin('');
    }
  };

  const handleCloseWithoutUnlock = () => {
    setIsPinModalOpen(false);
    setPin('');
    setErrorMsg(null);
    // Keep triedAdminSettingFromMenu = true so when the user closes the Menu next, the ₹250 Inc./Year page opens automatically!
    setTriedAdminSettingFromMenu(true);
  };

  const handleDigit = (digit: string) => {
    if (!/^\d$/.test(digit)) return;
    if (pin.length < 6) {
      const nextPin = pin + digit;
      setPin(nextPin);
      if (nextPin.length === 6) {
        handleUnlock(nextPin);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[140] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-slate-950 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400">
              <Lock className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-1.5">
                <span>Admin &amp; Seller Setting 🔐</span>
              </h3>
              <p className="text-[11px] text-slate-400">Owner Protected • Enter 6-Digit PIN</p>
            </div>
          </div>
          <button
            onClick={handleCloseWithoutUnlock}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
            title="Return to Menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-4">
          <div className="text-center space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-xs font-semibold border border-amber-200/80 dark:border-amber-800">
              <KeyRound className="w-3.5 h-3.5" />
              <span>Enter 6-Digit Security PIN</span>
            </div>
            <p className="text-xs text-slate-500 pt-1">
              Protected access to App Settings &amp; Products Admin
            </p>
          </div>

          {/* PIN Input Display (6 Digits) */}
          <div className="flex justify-center gap-2 py-2">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <div
                key={index}
                className={`w-9 h-12 sm:w-11 sm:h-13 rounded-2xl flex items-center justify-center text-xl font-bold border-2 transition-all ${
                  pin.length > index
                    ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white scale-105'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850 text-slate-400'
                }`}
              >
                {pin.length > index ? '•' : ''}
              </div>
            ))}
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-bold text-center leading-snug animate-in fade-in duration-150 space-y-2.5">
              <p className="leading-relaxed uppercase font-black">{errorMsg}</p>
              <button
                type="button"
                onClick={() => {
                  setIsPinModalOpen(false);
                  setIsStoreMenuOpen(false);
                  setTriedAdminSettingFromMenu(false);
                  setPin('');
                  setErrorMsg(null);
                  setIsAdminUnlockSetupPageOpen(true);
                }}
                className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-98 text-white font-black text-[11px] uppercase tracking-wider shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>UNLOCK FULL SETUP (₹250 INC. / 1 YEAR) — TALK TO OWNER</span>
              </button>
            </div>
          )}

          {/* Quick PIN Keypad */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  if (k === 'C') {
                    setPin('');
                    setErrorMsg(null);
                  } else if (k === '⌫') {
                    setPin((p) => p.slice(0, -1));
                    setErrorMsg(null);
                  } else {
                    handleDigit(k);
                  }
                }}
                className={`h-11 rounded-xl text-sm font-bold transition flex items-center justify-center cursor-pointer ${
                  k === 'C' || k === '⌫'
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-700 shadow-xs'
                }`}
              >
                {k}
              </button>
            ))}
          </div>

          {/* Unlock Submit Button */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <button
              type="button"
              disabled={pin.length < 6}
              onClick={() => handleUnlock(pin)}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-900 hover:bg-black active:scale-98 text-white font-bold text-xs shadow-md transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Unlock className="w-4 h-4 text-amber-400" />
              <span>Unlock Settings</span>
            </button>

            <button
              type="button"
              onClick={handleCloseWithoutUnlock}
              className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-[11px] transition cursor-pointer"
            >
              Back to Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
