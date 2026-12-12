import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  Upload,
  X,
  RefreshCw,
  ScanLine,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShoppingCart,
  Zap,
  Eye,
  Search,
  Star,
  Image as ImageIcon,
  SwitchCamera,
  RotateCcw,
} from 'lucide-react';
import { useShopping } from '../context/ShoppingContext';
import { useLanguage } from '../context/LanguageContext';
import { Product } from '../types/shopping';

interface PhotoProductScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplySearch: (query: string) => void;
  source?: 'web' | 'mobile_app';
}

interface ScanAnalysis {
  detectedProductName: string;
  detectedCategory: string;
  detectedDetails: string;
  searchKeywords: string;
  confidence: 'high' | 'medium' | 'low';
  matchReason: string;
}

type InputMode = 'camera' | 'upload';

async function compressImageElement(
  source: HTMLVideoElement | HTMLImageElement,
  naturalWidth: number,
  naturalHeight: number,
  maxDim = 800
): Promise<string> {
  const scale = Math.min(1, maxDim / Math.max(naturalWidth, naturalHeight, 1));
  const width = Math.max(1, Math.round(naturalWidth * scale));
  const height = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize image canvas.');
  }
  ctx.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.82);
}

function fileToCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('The selected file is not a valid image.'));
      img.onload = async () => {
        try {
          const dataUrl = await compressImageElement(img, img.naturalWidth, img.naturalHeight);
          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

async function computeImageColorSignature(src: string): Promise<number[] | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timeout = window.setTimeout(() => resolve(null), 1500);
    img.onerror = () => {
      window.clearTimeout(timeout);
      resolve(null);
    };
    img.onload = () => {
      window.clearTimeout(timeout);
      try {
        const size = 8;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;
        const vec: number[] = [];
        for (let i = 0; i < data.length; i += 4) {
          vec.push(data[i], data[i + 1], data[i + 2]);
        }
        resolve(vec);
      } catch {
        resolve(null);
      }
    };
    img.src = src;
  });
}

async function matchPhotoAgainstStoreCatalogClientSide(
  imageDataUrl: string,
  catalogProducts: Product[],
  fileName?: string
): Promise<Product[]> {
  const matches: Array<{ product: Product; distance: number }> = [];

  // 1. Check filename tokens if a file was uploaded
  if (fileName) {
    const baseName = fileName
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3 && !['img', 'dsc', 'photo', 'image', 'screenshot', 'whatsapp'].includes(t));

    if (baseName.length > 0) {
      for (const p of catalogProducts) {
        const hay = `${p.name} ${p.sku || ''} ${p.websiteSku || ''}`.toLowerCase();
        const hits = baseName.filter((tok) => hay.includes(tok));
        if (hits.length > 0) {
          matches.push({ product: p, distance: Math.max(1, 15 - hits.length * 5) });
        }
      }
    }
  }

  // 2. Compare visual 8x8 RGB color fingerprint against catalog product images
  const targetSig = await computeImageColorSignature(imageDataUrl);
  if (targetSig) {
    for (const p of catalogProducts) {
      const candidateUrls = [
        p.image,
        ...(Array.isArray(p.images) ? p.images.slice(0, 3) : [])
      ].filter(Boolean);

      let bestDist = Infinity;
      for (const url of candidateUrls) {
        if (url === imageDataUrl) {
          bestDist = 0;
          break;
        }
        const sig = await computeImageColorSignature(url);
        if (sig && sig.length === targetSig.length) {
          let sumAbs = 0;
          for (let i = 0; i < targetSig.length; i++) {
            sumAbs += Math.abs(targetSig[i] - sig[i]);
          }
          const avgDiff = sumAbs / targetSig.length;
          if (avgDiff < bestDist) {
            bestDist = avgDiff;
          }
        }
      }

      // Only accept genuinely close visual matches (mean per-channel difference <= 26 out of 255)
      if (bestDist <= 26 && !matches.some((m) => m.product.id === p.id)) {
        matches.push({ product: p, distance: bestDist });
      }
    }
  }

  matches.sort((a, b) => a.distance - b.distance);
  return matches.slice(0, 4).map((m) => m.product);
}

export const PhotoProductScannerModal: React.FC<PhotoProductScannerModalProps> = ({
  isOpen,
  onClose,
  onApplySearch,
  source = 'web',
}) => {
  const { products, setSelectedProduct, addToCart, buyNow, cart } = useShopping();
  const { t } = useLanguage();

  const [inputMode, setInputMode] = useState<InputMode>('camera');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ScanAnalysis | null>(null);
  const [matchedProducts, setMatchedProducts] = useState<Product[]>([]);
  const [addedProductId, setAddedProductId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopCamera();
      setCameraError(null);

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera is not available in this browser. Upload a product photo instead.');
        setInputMode('upload');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
          setCameraReady(true);
        }
      } catch (err: any) {
        const name = err?.name || '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraError('Camera access was denied. You can allow camera permission or upload a photo below.');
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setCameraError('No camera detected on this device. Upload a product photo instead.');
        } else {
          setCameraError('Unable to start camera preview. You can upload a product photo instead.');
        }
      }
    },
    [stopCamera]
  );

  // Manage camera lifecycle when modal is open and in live camera mode without a captured photo
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    if (inputMode === 'camera' && !capturedPhoto) {
      startCamera(facingMode);
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen, inputMode, facingMode, capturedPhoto, startCamera, stopCamera]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const resetScanState = useCallback(() => {
    setCapturedPhoto(null);
    setIsScanning(false);
    setScanError(null);
    setAnalysis(null);
    setMatchedProducts([]);
    setAddedProductId(null);
  }, []);

  const handleClose = useCallback(() => {
    stopCamera();
    resetScanState();
    onClose();
  }, [stopCamera, resetScanState, onClose]);

  const runVisualScan = useCallback(
    async (imageDataUrl: string, fileName?: string) => {
      stopCamera();
      setCapturedPhoto(imageDataUrl);
      setIsScanning(true);
      setScanError(null);
      setAnalysis(null);
      setMatchedProducts([]);

      try {
        const liveById = new Map<string, Product>();
        for (const p of products) {
          liveById.set(String(p.id), p);
        }

        // Send compact catalog metadata as backup in case server memory differs
        const catalogMeta = products.map((p) => ({
          id: p.id,
          name: p.name,
          sku: p.sku,
          websiteSku: p.websiteSku,
          category: p.category,
          price: p.price,
          description: p.description,
          features: p.features,
          inStock: p.inStock,
          stockCount: p.stockCount,
          rating: p.rating,
          reviewCount: p.reviewCount,
          image: p.image && !p.image.startsWith('data:') ? p.image : '',
        }));

        let data: any = null;
        try {
          const response = await fetch('/api/ai/scan-product', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              imageDataUrl,
              catalog: catalogMeta,
            }),
          });

          const rawText = await response.text();
          if (rawText && !rawText.trim().startsWith('<')) {
            data = JSON.parse(rawText);
          }
        } catch {
          data = null;
        }

        const resolvedMatches: Product[] = [];
        const seen = new Set<string>();

        if (data && data.success) {
          const returnedIds: string[] = Array.isArray(data.matchedProductIds) ? data.matchedProductIds : [];
          for (const id of returnedIds) {
            const liveProduct = liveById.get(String(id));
            if (liveProduct && !seen.has(liveProduct.id)) {
              seen.add(liveProduct.id);
              resolvedMatches.push(liveProduct);
            }
          }

          if (resolvedMatches.length === 0 && Array.isArray(data.matchedProducts)) {
            for (const p of data.matchedProducts as Product[]) {
              const liveProduct = liveById.get(String(p.id)) || p;
              if (liveProduct && !seen.has(liveProduct.id)) {
                seen.add(liveProduct.id);
                resolvedMatches.push(liveProduct);
              }
            }
          }
        }

        // If server returned no match or was unreachable, also check client-side visual image signature matching
        if (resolvedMatches.length === 0 && products.length > 0) {
          const clientMatches = await matchPhotoAgainstStoreCatalogClientSide(
            imageDataUrl,
            products,
            fileName
          );
          for (const cm of clientMatches) {
            if (!seen.has(cm.id)) {
              seen.add(cm.id);
              resolvedMatches.push(cm);
            }
          }
        }

        if (resolvedMatches.length > 0) {
          setAnalysis(
            data?.analysis || {
              detectedProductName: resolvedMatches[0].name,
              detectedCategory: resolvedMatches[0].category,
              detectedDetails: resolvedMatches[0].description || '',
              searchKeywords: resolvedMatches[0].name,
              confidence: 'high',
              matchReason: 'Matched visually against available store products.'
            }
          );
          setMatchedProducts(resolvedMatches);
        } else {
          // Product is NOT available in the store — show "✖️ Product Not Available ✖️" instead of any JSON/HTML error
          setAnalysis({
            detectedProductName: data?.analysis?.detectedProductName || '✖️ Product Not Available ✖️',
            detectedCategory: data?.analysis?.detectedCategory || 'unavailable',
            detectedDetails: data?.analysis?.detectedDetails || 'This product is not available in the store.',
            searchKeywords: data?.analysis?.searchKeywords || '',
            confidence: 'low',
            matchReason: '✖️ Product Not Available ✖️'
          });
          setMatchedProducts([]);
        }
      } catch {
        setAnalysis({
          detectedProductName: '✖️ Product Not Available ✖️',
          detectedCategory: 'unavailable',
          detectedDetails: 'This product is not available in the store.',
          searchKeywords: '',
          confidence: 'low',
          matchReason: '✖️ Product Not Available ✖️'
        });
        setMatchedProducts([]);
      } finally {
        setIsScanning(false);
      }
    },
    [products, stopCamera]
  );

  const handleCaptureFrame = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError('Camera frame is still loading. Please wait a moment and try again.');
      return;
    }

    try {
      const dataUrl = await compressImageElement(video, video.videoWidth, video.videoHeight);
      await runVisualScan(dataUrl);
    } catch {
      setScanError('✖️ Product Not Available ✖️');
    }
  };

  const handleFileSelected = async (file: File | null | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setScanError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }

    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      await runVisualScan(dataUrl, file.name);
    } catch {
      setScanError('✖️ Product Not Available ✖️');
    }
  };

  const handleOpenProduct = (product: Product) => {
    setSelectedProduct(product);
    handleClose();
  };

  const handleAddToCart = (product: Product) => {
    addToCart(product, 1, source);
    setAddedProductId(product.id);
    window.setTimeout(() => {
      setAddedProductId((prev) => (prev === product.id ? null : prev));
    }, 1800);
  };

  const handleBuyNow = (product: Product) => {
    buyNow(product, 1, source);
    handleClose();
  };

  const handleApplyToSearch = (keyword: string) => {
    if (keyword.trim()) {
      onApplySearch(keyword.trim());
    }
    handleClose();
  };

  if (!isOpen) return null;

  const topMatch = matchedProducts[0] || null;
  const secondaryMatches = matchedProducts.slice(1);

  const getStockStatus = (product: Product) => {
    const inCartQty = cart.find((c) => c.product.id === product.id)?.quantity || 0;
    const totalStock = product.stockCount ?? product.stock ?? 0;
    return {
      totalStock,
      isOutOfStock: !product.inStock || totalStock <= 0 || inCartQty >= totalStock,
    };
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label={t('photoScan')}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0">
              <ScanLine className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black tracking-tight truncate">
                {t('photoScan')}
              </h2>
              <p className="text-[11px] text-blue-100 truncate">
                Snap or upload a product photo to find the exact item in store
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label={t('close')}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher Tabs (only before a photo is captured) */}
        {!capturedPhoto && (
          <div className="px-5 pt-4 pb-2 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setScanError(null);
                setInputMode('camera');
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
                inputMode === 'camera'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Camera className="w-4 h-4" />
              <span>Live Camera</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setScanError(null);
                setInputMode('upload');
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
                inputMode === 'upload'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>Upload Photo</span>
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {/* Hidden file input shared across camera fallback & upload mode */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              void handleFileSelected(file);
            }}
          />

          {/* STEP 1A: LIVE CAMERA VIEWFINDER */}
          {!capturedPhoto && inputMode === 'camera' && (
            <div className="space-y-4">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${cameraReady ? 'opacity-100' : 'opacity-0'} transition-opacity duration-300`}
                />

                {/* Viewfinder scan frame overlay */}
                {cameraReady && (
                  <div className="pointer-events-none absolute inset-6 sm:inset-10">
                    <div className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-cyan-400 rounded-tl-xl" />
                    <div className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-cyan-400 rounded-tr-xl" />
                    <div className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-cyan-400 rounded-bl-xl" />
                    <div className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-cyan-400 rounded-br-xl" />
                  </div>
                )}

                {/* Camera Loading / Error Overlay */}
                {!cameraReady && !cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-300 p-4 text-center">
                    <Loader2 className="w-7 h-7 animate-spin text-cyan-400" />
                    <p className="text-xs font-semibold">Starting camera…</p>
                  </div>
                )}

                {cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center p-6 bg-slate-950/90">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-slate-200 max-w-sm leading-relaxed">
                      {cameraError}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => startCamera(facingMode)}
                        className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Retry Camera
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload Product Photo
                      </button>
                    </div>
                  </div>
                )}

                {/* Flip Camera Button */}
                {cameraReady && (
                  <button
                    type="button"
                    onClick={() => setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))}
                    title="Switch camera"
                    className="absolute top-3 right-3 p-2.5 rounded-xl bg-slate-900/70 hover:bg-slate-900/90 text-white backdrop-blur-md border border-white/15 transition cursor-pointer"
                  >
                    <SwitchCamera className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Camera Action Bar */}
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-2 transition cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4" />
                  Gallery
                </button>

                <button
                  type="button"
                  disabled={!cameraReady}
                  onClick={handleCaptureFrame}
                  className="px-6 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-black shadow-lg flex items-center gap-2 transition active:scale-95 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  Capture &amp; Find Product
                </button>
              </div>
            </div>
          )}

          {/* STEP 1B: UPLOAD PHOTO MODE */}
          {!capturedPhoto && inputMode === 'upload' && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const dropped = e.dataTransfer.files?.[0];
                void handleFileSelected(dropped);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center cursor-pointer transition flex flex-col items-center justify-center gap-3 ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 hover:border-indigo-400 hover:bg-indigo-50/40 dark:hover:bg-slate-800/70'
              }`}
            >
              <div className="w-14 h-14 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Upload className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-black text-slate-900 dark:text-white">
                  Click to choose or drop a product photo
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  JPG, PNG, or WebP — we&apos;ll scan the photo and show the matching product image in store
                </p>
              </div>
              <span className="mt-1 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-sm">
                Select Product Image
              </span>
            </div>
          )}

          {/* STEP 2: SCANNING IN PROGRESS */}
          {capturedPhoto && isScanning && (
            <div className="space-y-4">
              <div className="relative aspect-[4/3] max-h-72 mx-auto overflow-hidden rounded-2xl bg-slate-950 border border-slate-200 dark:border-slate-800">
                <img
                  src={capturedPhoto}
                  alt="Scanned product preview"
                  className="w-full h-full object-contain opacity-85"
                />
                <div className="absolute inset-0 bg-indigo-950/40 backdrop-blur-[1px] flex flex-col items-center justify-center gap-3 text-white p-4">
                  <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-cyan-300" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-black tracking-tight">Scanning product photo…</p>
                    <p className="text-[11px] text-blue-100 mt-0.5">
                      Matching visual details against {products.length} store items
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ERROR STATE */}
          {scanError && !isScanning && (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/50 border-2 border-rose-400 dark:border-rose-700 p-5 text-center space-y-3">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-rose-600/15 text-rose-600 dark:text-rose-400 flex items-center justify-center text-xl font-black">
                ✖️
              </div>
              <p className="text-base sm:text-lg font-black text-rose-700 dark:text-rose-300 uppercase tracking-wide">
                {/Unexpected token|<!doctype|not valid JSON/i.test(scanError)
                  ? '✖️ Product Not Available ✖️'
                  : scanError}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {capturedPhoto && (
                  <button
                    type="button"
                    onClick={() => runVisualScan(capturedPhoto)}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Try Again
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetScanState}
                  className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Scan New Photo
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: SCAN RESULTS — SHOW CORRECTLY IMAGED MATCHED PRODUCT */}
          {capturedPhoto && !isScanning && !scanError && analysis && (
            <div className="space-y-4">
              {/* Scanned Photo Summary Strip */}
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
                <img
                  src={capturedPhoto}
                  alt="Your scanned photo"
                  className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0 bg-white"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      Detected in Photo
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        analysis.confidence === 'high'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : analysis.confidence === 'medium'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {analysis.confidence === 'high'
                        ? 'High Match'
                        : analysis.confidence === 'medium'
                          ? 'Close Match'
                          : 'General Match'}
                    </span>
                  </div>
                  <p className="text-sm font-black text-slate-900 dark:text-white truncate mt-0.5">
                    {analysis.detectedProductName}
                  </p>
                  {analysis.matchReason && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                      {analysis.matchReason}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={resetScanState}
                  title="Scan another photo"
                  className="px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Rescan</span>
                </button>
              </div>

              {/* TOP MATCHED PRODUCT WITH REAL PRODUCT IMAGE */}
              {topMatch ? (
                (() => {
                  const { totalStock, isOutOfStock } = getStockStatus(topMatch);
                  const isAdded = addedProductId === topMatch.id;

                  return (
                    <div className="rounded-2xl border-2 border-indigo-500/40 dark:border-indigo-400/30 bg-white dark:bg-slate-800/80 overflow-hidden shadow-md">
                      <div className="px-4 py-2 bg-indigo-50 dark:bg-indigo-950/50 border-b border-indigo-100 dark:border-indigo-900/60 flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300 text-xs font-black">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Matched Product in Store</span>
                        </div>
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {topMatch.sku || topMatch.websiteSku}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 p-4">
                        {/* Correct Product Image */}
                        <div
                          onClick={() => handleOpenProduct(topMatch)}
                          className="sm:col-span-2 relative aspect-square sm:aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer group"
                        >
                          <img
                            src={topMatch.image}
                            alt={topMatch.name}
                            className={`w-full h-full object-cover transition duration-300 ${
                              isOutOfStock ? 'grayscale opacity-75' : 'group-hover:scale-105'
                            }`}
                          />
                          {topMatch.badge && (
                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-slate-900/80 text-white text-[10px] font-bold">
                              {topMatch.badge}
                            </span>
                          )}
                        </div>

                        {/* Matched Product Details & Actions */}
                        <div className="sm:col-span-3 flex flex-col justify-between space-y-3">
                          <div className="space-y-1.5">
                            <h3
                              onClick={() => handleOpenProduct(topMatch)}
                              className="text-base font-black text-slate-900 dark:text-white leading-snug cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                            >
                              {topMatch.name}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                              {topMatch.description}
                            </p>

                            <div className="flex items-center gap-3 pt-1">
                              <div className="flex items-baseline gap-1.5">
                                <span className="text-xl font-black text-slate-900 dark:text-white">
                                  ${(Number(topMatch.price) || 0).toFixed(2)}
                                </span>
                                {topMatch.originalPrice !== undefined && topMatch.originalPrice !== null && (
                                  <span className="text-xs text-slate-400 line-through">
                                    ${(Number(topMatch.originalPrice) || 0).toFixed(2)}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1 text-xs text-amber-500">
                                <Star className="w-3.5 h-3.5 fill-current" />
                                <span className="font-bold text-slate-700 dark:text-slate-300">
                                  {topMatch.rating}
                                </span>
                              </div>

                              <span
                                className={`text-[11px] font-bold ${
                                  isOutOfStock
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-emerald-600 dark:text-emerald-400'
                                }`}
                              >
                                {isOutOfStock ? t('outOfStock') : `${totalStock} ${t('inStock')}`}
                              </span>
                            </div>
                          </div>

                          {/* Primary Actions */}
                          <div className="grid grid-cols-2 gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleOpenProduct(topMatch)}
                              className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              {t('viewDetails')}
                            </button>

                            <button
                              type="button"
                              disabled={isOutOfStock}
                              onClick={() => handleAddToCart(topMatch)}
                              className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                                isAdded
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                              }`}
                            >
                              {isAdded ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Added!
                                </>
                              ) : (
                                <>
                                  <ShoppingCart className="w-3.5 h-3.5" />
                                  {t('addToCart')}
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              disabled={isOutOfStock}
                              onClick={() => handleBuyNow(topMatch)}
                              className="py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer"
                            >
                              <Zap className="w-3.5 h-3.5" />
                              {t('buyNow')}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleApplyToSearch(topMatch.name)}
                              className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-100 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                            >
                              <Search className="w-3.5 h-3.5" />
                              Filter in Store
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()
              ) : (
                /* NO EXACT CATALOG MATCH -> SHOW ✖️ PRODUCT NOT AVAILABLE ✖️ */
                <div className="rounded-2xl border-2 border-rose-400 dark:border-rose-700 bg-rose-50/90 dark:bg-rose-950/40 p-6 text-center space-y-3 shadow-md">
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-600/15 border border-rose-500/30 text-rose-600 dark:text-rose-400 flex items-center justify-center text-2xl font-black">
                    ✖️
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-rose-700 dark:text-rose-300 uppercase tracking-wide">
                    ✖️ Product Not Available ✖️
                  </h3>
                  <p className="text-xs text-rose-800/90 dark:text-rose-200/90 max-w-md mx-auto leading-relaxed">
                    The product in the photo you chose is currently <strong>not available</strong> in our store catalog.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                    {capturedPhoto && (
                      <button
                        type="button"
                        onClick={() => runVisualScan(capturedPhoto)}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Try Again
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={resetScanState}
                      className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Scan New Photo
                    </button>
                  </div>
                </div>
              )}

              {/* SECONDARY MATCHING PRODUCTS */}
              {secondaryMatches.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Other Similar Products in Store
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {secondaryMatches.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleOpenProduct(item)}
                        className="flex sm:flex-col items-center sm:items-stretch gap-3 sm:gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 text-left transition cursor-pointer group"
                      >
                        <div className="w-14 h-14 sm:w-full sm:aspect-4/3 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-900 shrink-0">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                            {item.name}
                          </p>
                          <p className="text-xs font-black text-indigo-600 dark:text-indigo-400 mt-0.5">
                            ${(Number(item.price) || 0).toFixed(2)}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
