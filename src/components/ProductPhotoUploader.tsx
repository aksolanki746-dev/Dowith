import React, { useRef, useState } from 'react';
import { Camera, Image as ImageIcon, Trash2, RefreshCw, CheckCircle2, Sparkles, Star, Plus, Layers, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useShopping } from '../context/ShoppingContext';
import { saveModerationRecordToFirestore } from '../firebase';

interface ProductPhotoUploaderProps {
  image: string;
  images?: string[];
  onChange: (base64Image: string, allImages?: string[]) => void;
  onClear?: () => void;
  className?: string;
  maxPhotos?: number;
}

export const ProductPhotoUploader: React.FC<ProductPhotoUploaderProps> = ({
  image,
  images = [],
  onChange,
  onClear,
  className = '',
  maxPhotos = 6
}) => {
  const { currentCustomerUser, setCurrentCustomerUser, userSessionToken } = useShopping();
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingLabel, setProcessingLabel] = useState('Processing photo(s)...');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [safetyBadgeMsg, setSafetyBadgeMsg] = useState<string | null>(null);

  const moderateUploadedImage = async (
    imageDataUrl: string,
    label: string
  ): Promise<{ approved: boolean; error?: string }> => {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (userSessionToken) headers['x-user-token'] = userSessionToken;
      if (currentCustomerUser?.email) headers['x-user-email'] = currentCustomerUser.email;
      if (currentCustomerUser?.id) headers['x-user-id'] = currentCustomerUser.id;

      const res = await fetch('/api/moderation/check-image', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          imageDataUrl,
          contentReference: label
        })
      });
      const data = await res.json();
      if (!res.ok || data.approved === false) {
        if (data.record) {
          saveModerationRecordToFirestore(data.record).catch(() => {});
        }
        if (data.user && currentCustomerUser && data.user.id === currentCustomerUser.id) {
          setCurrentCustomerUser({ ...currentCustomerUser, ...data.user });
        }
        return {
          approved: false,
          error:
            data.error ||
            'Photograph rejected by DoWith Image Safety Moderation. Explicit, abusive, or prohibited imagery cannot be uploaded.'
        };
      }
      return { approved: true };
    } catch {
      return {
        approved: false,
        error: 'Unable to complete image safety verification right now. Please retry.'
      };
    }
  };

  // Consolidate current photos: ensure at least primary image is represented
  const currentPhotos: string[] = React.useMemo(() => {
    if (images && images.length > 0) return images.slice(0, maxPhotos);
    if (image && image.trim()) return [image.trim()];
    return [];
  }, [image, images, maxPhotos]);

  // Compress image helper
  const compressImageFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        return reject(new Error('File is not an image'));
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          try {
            const maxDim = 1200;
            let width = img.width;
            let height = img.height;
            if (width > maxDim || height > maxDim) {
              if (width > height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              return resolve(event.target?.result as string);
            }
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL('image/jpeg', 0.85);
            resolve(compressed);
          } catch {
            resolve(event.target?.result as string);
          }
        };
        img.onerror = () => reject(new Error('Image decode error'));
        img.src = event.target?.result as string;
      };
      reader.onerror = () => reject(new Error('File read error'));
      reader.readAsDataURL(file);
    });
  };

  const handleGalleryChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsProcessing(true);
    setProcessingLabel('Scanning photo(s) with DoWith Visual Safety Moderation...');
    setErrorMsg(null);
    setSafetyBadgeMsg(null);
    try {
      const processed: string[] = [];
      const rejectedReasons: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (currentPhotos.length + processed.length >= maxPhotos) break;
        const base64 = await compressImageFile(file);
        const modCheck = await moderateUploadedImage(base64, `Product Photo Upload #${currentPhotos.length + i + 1}`);
        if (!modCheck.approved) {
          rejectedReasons.push(modCheck.error || 'Prohibited imagery detected.');
          continue;
        }
        processed.push(base64);
      }
      if (processed.length > 0) {
        const updated = [...currentPhotos, ...processed].slice(0, maxPhotos);
        onChange(updated[0] || '', updated);
        setSafetyBadgeMsg(`${processed.length} photo(s) passed DoWith Visual Safety Check.`);
      }
      if (rejectedReasons.length > 0) {
        setErrorMsg(`Safety Moderation Blocked Upload: ${rejectedReasons[0]}`);
      }
    } catch {
      setErrorMsg('Failed to process some images from Google Photos.');
    } finally {
      setIsProcessing(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleCameraChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (currentPhotos.length >= maxPhotos) {
      setErrorMsg(`Maximum of ${maxPhotos} photos reached.`);
      return;
    }

    setIsProcessing(true);
    setProcessingLabel('Scanning camera photo with DoWith Visual Safety Moderation...');
    setErrorMsg(null);
    setSafetyBadgeMsg(null);
    try {
      const base64 = await compressImageFile(file);
      const modCheck = await moderateUploadedImage(base64, `Product Camera Photo #${currentPhotos.length + 1}`);
      if (!modCheck.approved) {
        setErrorMsg(`Safety Moderation Blocked Photo: ${modCheck.error}`);
        return;
      }
      const updated = [...currentPhotos, base64].slice(0, maxPhotos);
      onChange(updated[0] || '', updated);
      setSafetyBadgeMsg('Camera photo passed DoWith Visual Safety Check.');
    } catch {
      setErrorMsg('Failed to process camera photo.');
    } finally {
      setIsProcessing(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleRemovePhoto = (index: number) => {
    const updated = currentPhotos.filter((_, i) => i !== index);
    if (updated.length === 0) {
      onChange('', []);
      if (onClear) onClear();
    } else {
      onChange(updated[0], updated);
    }
  };

  const handleSetPrimary = (index: number) => {
    if (index === 0 || index >= currentPhotos.length) return;
    const selected = currentPhotos[index];
    const rest = currentPhotos.filter((_, i) => i !== index);
    const updated = [selected, ...rest];
    onChange(updated[0], updated);
  };

  const handleClearAll = () => {
    onChange('', []);
    if (onClear) onClear();
  };

  // Sample HD angle photos helper for testing/launching if user wants to pre-populate 5-6 photos
  const handleQuickFillAngles = () => {
    const base = currentPhotos[0] || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80';
    const sampleAngles = [
      base,
      'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=800&q=80'
    ];
    onChange(sampleAngles[0], sampleAngles);
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Hidden file inputs */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleGalleryChange}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleCameraChange}
        className="hidden"
      />

      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-lg bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
            <Layers className="w-3.5 h-3.5" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              Product Photos (5–6 Photos for Launching) *
            </label>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              Add multiple angles via Google Photos Gallery or Camera
            </span>
          </div>
        </div>

        {/* Counter Badge */}
        <div className="flex items-center gap-1.5">
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
              currentPhotos.length >= 5
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 ring-1 ring-emerald-500/30'
                : currentPhotos.length > 0
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {currentPhotos.length >= 5 && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
            {currentPhotos.length} / {maxPhotos} Photos
          </span>

          {currentPhotos.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="text-[10px] text-rose-500 hover:text-rose-600 font-semibold px-2 py-0.5"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="text-[11px] text-rose-600 dark:text-rose-300 font-semibold bg-rose-50 dark:bg-rose-950/50 p-2.5 rounded-xl border border-rose-200 dark:border-rose-900 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {safetyBadgeMsg && !errorMsg && (
        <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold bg-emerald-50 dark:bg-emerald-950/40 p-2 rounded-xl border border-emerald-200 dark:border-emerald-900 flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
          <span>{safetyBadgeMsg}</span>
        </div>
      )}

      {isProcessing && (
        <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex items-center gap-2 text-indigo-700 dark:text-indigo-300 text-xs font-medium">
          <RefreshCw className="w-4 h-4 animate-spin text-indigo-500" />
          <span>{processingLabel}</span>
        </div>
      )}

      {/* Grid of 6 Photo Slots */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
        {Array.from({ length: maxPhotos }).map((_, slotIdx) => {
          const photoUrl = currentPhotos[slotIdx];
          const isPrimary = slotIdx === 0 && Boolean(photoUrl);
          const slotLabel =
            slotIdx === 0
              ? 'Cover / Front'
              : slotIdx === 1
              ? 'Angle / Side'
              : slotIdx === 2
              ? 'Back View'
              : slotIdx === 3
              ? 'Close Detail'
              : slotIdx === 4
              ? 'In-Use / Scale'
              : 'Box / Package';

          if (photoUrl) {
            return (
              <div
                key={slotIdx}
                className={`relative group rounded-xl overflow-hidden border-2 bg-slate-100 dark:bg-slate-800 flex flex-col aspect-square shadow-xs transition ${
                  isPrimary
                    ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                <img
                  src={photoUrl}
                  alt={`Product view ${slotIdx + 1}`}
                  className="w-full h-full object-cover"
                />

                {/* Slot Tag */}
                <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-black/75 backdrop-blur-xs text-white text-[9px] font-bold flex items-center gap-1">
                  {isPrimary && <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />}
                  <span>{isPrimary ? 'Cover' : `#${slotIdx + 1}`}</span>
                </div>

                {/* Hover Action Overlay */}
                <div className="absolute inset-0 bg-black/60 backdrop-blur-xs opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center gap-1.5 p-1 text-white">
                  {!isPrimary && (
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(slotIdx)}
                      className="px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-[9px] font-bold flex items-center gap-1 transition"
                      title="Set as Main Product Image"
                    >
                      <Star className="w-2.5 h-2.5" />
                      Set Cover
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(slotIdx)}
                    className="p-1 rounded bg-rose-600 hover:bg-rose-700 text-[9px] font-bold transition"
                    title="Remove this photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          }

          // Empty Slot
          return (
            <div
              key={slotIdx}
              className="rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-500 bg-slate-50/60 dark:bg-slate-900/40 p-2 flex flex-col items-center justify-center text-center aspect-square transition cursor-pointer group"
              onClick={() => galleryInputRef.current?.click()}
              title={`Click to add photo for ${slotLabel}`}
            >
              <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 group-hover:bg-indigo-100 group-hover:text-indigo-600 flex items-center justify-center transition">
                <Plus className="w-3.5 h-3.5" />
              </div>
              <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 mt-1">
                Photo {slotIdx + 1}
              </span>
              <span className="text-[8px] text-slate-400 truncate max-w-full">
                {slotLabel}
              </span>
            </div>
          );
        })}
      </div>

      {/* Action Buttons for Adding Photos */}
      <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>Launch Image Tools (Google Photos &amp; Camera)</span>
          </span>
          <span className="text-[10px] text-slate-500">
            {currentPhotos.length >= 5 ? '✅ 5-6 Photos Complete' : `Need ${Math.max(0, 5 - currentPhotos.length)} more for ideal launch`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {/* 1. Google Photos Gallery */}
          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            disabled={currentPhotos.length >= maxPhotos}
            className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-slate-800 dark:text-slate-100 text-xs font-semibold shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            <div className="flex items-center gap-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            </div>
            <ImageIcon className="w-3.5 h-3.5 text-blue-500" />
            <span>Google Photos (Select 5–6)</span>
          </button>

          {/* 2. Take a Photo with Camera */}
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            disabled={currentPhotos.length >= maxPhotos}
            className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-slate-800 dark:text-slate-100 text-xs font-semibold shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            <Camera className="w-3.5 h-3.5 text-emerald-500" />
            <span>Take Photo (Camera)</span>
          </button>

          {/* 3. Quick Fill 5-6 Angles Preset */}
          <button
            type="button"
            onClick={handleQuickFillAngles}
            className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-xs font-bold transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>Fill 5–6 HD Angle Photos</span>
          </button>
        </div>
      </div>
    </div>
  );
};
