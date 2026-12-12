import React, { useState } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { WifiOff, Wifi, RefreshCw } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [isChecking, setIsChecking] = useState(false);

  if (isOnline) return null;

  const handleRetryConnection = () => {
    setIsChecking(true);
    setTimeout(() => {
      setIsChecking(false);
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        window.location.reload();
      }
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-slate-950/98 backdrop-blur-2xl flex items-center justify-center p-4 select-none animate-in fade-in duration-200">
      <div className="w-full max-w-lg rounded-3xl bg-gradient-to-b from-slate-900 via-indigo-950/80 to-slate-900 border-2 border-indigo-500/60 shadow-2xl p-6 sm:p-8 text-center space-y-6">
        {/* Top Animated WiFi / Network Icon */}
        <div className="relative mx-auto w-24 h-24 rounded-3xl bg-indigo-500/20 border-2 border-indigo-400/50 flex items-center justify-center shadow-lg shadow-indigo-950/60">
          <span className="animate-ping absolute inline-flex h-16 w-16 rounded-full bg-indigo-400/30" />
          <div className="relative flex flex-col items-center justify-center">
            <span className="text-4xl leading-none">🛜</span>
            <WifiOff className="w-5 h-5 text-rose-400 mt-1" />
          </div>
        </div>

        {/* Status Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-300 text-xs font-black uppercase tracking-wider">
          <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
          <span>No Internet Connection</span>
        </div>

        {/* Main Message Requested by User */}
        <div className="p-5 rounded-2xl bg-slate-950/80 border border-indigo-500/40 space-y-2.5 shadow-inner">
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-wide leading-snug uppercase">
            Connect Network 🛜
          </h1>
          <p className="text-sm sm:text-base font-extrabold text-amber-300 leading-relaxed">
            You are offline now — connect the WiFi
          </p>
          <p className="text-xs text-slate-300 leading-relaxed pt-1">
            connect network 🛜 you are offline now connect the wifi
          </p>
        </div>

        {/* Helper Steps */}
        <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-left text-xs text-slate-300 space-y-1.5">
          <div className="font-bold text-indigo-300 flex items-center gap-1.5">
            <Wifi className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>How to reconnect:</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            • Turn on Wi-Fi 🛜 or mobile data on your device.<br />
            • This page will automatically close and resume the store as soon as your network is connected.
          </p>
        </div>

        {/* Retry / Reconnect Button */}
        <button
          type="button"
          onClick={handleRetryConnection}
          className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-600 hover:from-indigo-500 hover:to-blue-500 active:scale-98 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-xl shadow-indigo-950/60 transition cursor-pointer flex items-center justify-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${isChecking ? 'animate-spin' : ''}`} />
          <span>
            {isChecking ? 'Checking Network 🛜...' : '🛜 Retry Connection / Connect WiFi'}
          </span>
        </button>
      </div>
    </div>
  );
};
