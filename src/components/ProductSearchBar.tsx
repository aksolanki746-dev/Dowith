import React, { useState } from 'react';
import { Search, Mic, Square, X, AlertCircle, Camera } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useVoiceSearch, VoiceErrorCode } from '../hooks/useVoiceSearch';
import { PhotoProductScannerModal } from './PhotoProductScannerModal';

interface ProductSearchBarProps {
  value: string;
  onChange: (next: string) => void;
  compact?: boolean;
}

export const ProductSearchBar: React.FC<ProductSearchBarProps> = ({
  value,
  onChange,
  compact = false,
}) => {
  const { language, t } = useLanguage();
  const [isPhotoScanOpen, setIsPhotoScanOpen] = useState(false);

  const {
    isListening,
    interimTranscript,
    errorCode,
    toggleListening,
    stopListening,
    clearError,
  } = useVoiceSearch({
    language,
    onTranscript: onChange,
  });

  const getErrorMessage = (code: VoiceErrorCode): string | null => {
    if (!code) return null;
    switch (code) {
      case 'unsupported':
        return t('voiceNotSupported');
      case 'permission-denied':
        return t('voicePermissionDenied');
      case 'no-speech':
        return t('voiceNoSpeech');
      default:
        return t('voiceError');
    }
  };

  const errorMessage = getErrorMessage(errorCode);

  const handleOpenPhotoScan = () => {
    if (isListening) {
      stopListening();
    }
    if (errorCode) {
      clearError();
    }
    setIsPhotoScanOpen(true);
  };

  return (
    <div className="flex-1 min-w-[160px]">
      <div className="relative flex items-center">
        <Search
          className={`pointer-events-none absolute text-slate-400 ${
            compact ? 'left-2.5 w-3.5 h-3.5' : 'left-3 w-4 h-4'
          }`}
        />

        <input
          type="text"
          value={value}
          onChange={(e) => {
            if (errorCode) clearError();
            onChange(e.target.value);
          }}
          placeholder={isListening ? t('listeningNow') : t('searchPlaceholder')}
          className={`w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border text-slate-900 dark:text-slate-100 placeholder-slate-400 outline-none transition ${
            isListening
              ? 'border-rose-400 ring-2 ring-rose-400/60'
              : 'border-white/30 focus:ring-2 focus:ring-white/60'
          } ${
            compact
              ? `pl-7 ${value ? 'pr-20' : 'pr-15'} py-1.5 text-xs rounded-xl shadow-inner`
              : `pl-9 ${value ? 'pr-24' : 'pr-20'} py-2.5 text-xs rounded-xl shadow-md`
          }`}
        />

        {/* Right Controls: Clear Button + Photo Scan Button + Voice Search Microphone */}
        <div
          className={`absolute flex items-center gap-1 ${
            compact ? 'right-1.5' : 'right-2'
          }`}
        >
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label={t('close')}
              title={t('close')}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <X className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
            </button>
          )}

          {/* Photo Product Scan Button */}
          <button
            type="button"
            onClick={handleOpenPhotoScan}
            aria-label={t('photoScan')}
            title={t('photoScan')}
            className={`relative flex items-center justify-center rounded-lg bg-cyan-50 hover:bg-cyan-100 dark:bg-slate-800 dark:hover:bg-cyan-950/70 text-cyan-700 dark:text-cyan-400 transition active:scale-95 cursor-pointer ${
              compact ? 'p-1' : 'p-1.5'
            }`}
          >
            <Camera className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
          </button>

          {/* Voice Search Microphone Button */}
          <button
            type="button"
            onClick={toggleListening}
            aria-label={isListening ? t('stopVoiceSearch') : t('voiceSearch')}
            aria-pressed={isListening}
            title={isListening ? t('stopVoiceSearch') : t('voiceSearch')}
            className={`relative flex items-center justify-center rounded-lg transition active:scale-95 cursor-pointer ${
              compact ? 'p-1' : 'p-1.5'
            } ${
              isListening
                ? 'bg-rose-600 text-white shadow-sm ring-2 ring-rose-400/50 animate-pulse'
                : 'bg-indigo-50 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400'
            }`}
          >
            {isListening ? (
              <Square className={compact ? 'w-3 h-3 fill-current' : 'w-3.5 h-3.5 fill-current'} />
            ) : (
              <Mic className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            )}
          </button>
        </div>
      </div>

      {/* Live Voice Recognition Status Pill */}
      {isListening && (
        <div className="mt-1.5 flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-slate-950/60 backdrop-blur-md border border-rose-400/40 text-white text-[10px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping shrink-0" />
            <span className="font-semibold truncate">
              {interimTranscript ? `"${interimTranscript}"` : t('listeningNow')}
            </span>
          </div>
          <button
            type="button"
            onClick={stopListening}
            className="px-1.5 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[9.5px] font-bold shrink-0 cursor-pointer transition"
          >
            {t('close')}
          </button>
        </div>
      )}

      {/* Voice Search Error Notice */}
      {errorMessage && !isListening && (
        <div className="mt-1.5 flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-amber-950/80 backdrop-blur-md border border-amber-400/40 text-amber-100 text-[10px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <AlertCircle className="w-3 h-3 text-amber-300 shrink-0" />
            <span className="truncate">{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={clearError}
            aria-label={t('close')}
            className="p-0.5 rounded hover:bg-white/15 text-amber-200 cursor-pointer shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Photo Product Scanner Modal */}
      <PhotoProductScannerModal
        isOpen={isPhotoScanOpen}
        onClose={() => setIsPhotoScanOpen(false)}
        onApplySearch={onChange}
        source={compact ? 'mobile_app' : 'web'}
      />
    </div>
  );
};
