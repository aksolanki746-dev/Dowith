import React, { useState, useEffect, useRef } from 'react';
import { useShopping } from '../context/ShoppingContext';
import { Product } from '../types/shopping';
import {
  X,
  QrCode,
  Smartphone,
  Globe,
  Check,
  Copy,
  ScanLine,
  Flashlight,
  Camera,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Search,
  ZoomIn,
  Focus,
  CheckCircle2,
  AlertCircle,
  Eye
} from 'lucide-react';

type ScannerTabMode = 'camera_scanner' | 'qr_handoff';

export const ScannerModal: React.FC = () => {
  const {
    isScannerOpen,
    setIsScannerOpen,
    syncConfig,
    cart,
    products,
    addToCart,
    setSelectedProduct,
    triggerTwoWaySync
  } = useShopping();

  const [activeTab, setActiveTab] = useState<ScannerTabMode>('camera_scanner');
  const [isFlashlightOn, setIsFlashlightOn] = useState(false);
  const [torchHardwareSupported, setTorchHardwareSupported] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<1 | 2>(1);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraStatusText, setCameraStatusText] = useState<string>('Align product barcode or QR within the frame');
  const [isScanningBeamActive, setIsScanningBeamActive] = useState(true);
  const [scanTargetState, setScanTargetState] = useState<'idle' | 'locking' | 'detected'>('idle');
  const [scannedProduct, setScannedProduct] = useState<Product | null>(null);
  const [manualCodeInput, setManualCodeInput] = useState('');
  const [manualCodeError, setManualCodeError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [scannedMessage, setScannedMessage] = useState<string | null>(null);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
    setTorchHardwareSupported(false);
  };

  const startCameraStream = async (preferredFacing: 'environment' | 'user' = facingMode) => {
    stopCameraStream();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setIsCameraActive(false);
      return;
    }
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: preferredFacing },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });
      streamRef.current = mediaStream;
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setIsCameraActive(true);

      const [videoTrack] = mediaStream.getVideoTracks();
      if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
        const capabilities = videoTrack.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
        if (capabilities && capabilities.torch) {
          setTorchHardwareSupported(true);
        }
      }
    } catch {
      // Fallback to interactive optical simulation view when camera permission is denied or unavailable
      setIsCameraActive(false);
    }
  };

  useEffect(() => {
    if (isScannerOpen && activeTab === 'camera_scanner') {
      startCameraStream(facingMode);
    } else {
      stopCameraStream();
    }
    return () => {
      stopCameraStream();
    };
  }, [isScannerOpen, activeTab, facingMode]);

  // Toggle hardware torch if supported + visual illumination overlay
  const handleToggleFlashlight = async () => {
    const nextFlashState = !isFlashlightOn;
    setIsFlashlightOn(nextFlashState);

    if (streamRef.current) {
      const [videoTrack] = streamRef.current.getVideoTracks();
      if (videoTrack && torchHardwareSupported) {
        try {
          await videoTrack.applyConstraints({
            advanced: [{ torch: nextFlashState } as any]
          });
        } catch {
          // Visual flashlight overlay still illuminates the camera preview
        }
      }
    }
  };

  const handleFlipCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  const handleToggleZoom = () => {
    setZoomLevel((prev) => (prev === 1 ? 2 : 1));
  };

  if (!isScannerOpen) return null;

  const handoffUrl = `${syncConfig.websiteUrl}/cart/handoff?session=${Date.now()}&items=${cart.length}`;

  const getProductCode = (product: Product, index: number) => {
    const cleanId = String(product.id || index + 1).replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
    return `DW-${cleanId.padStart(4, '0')}`;
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(handoffUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSimulateProductScan = (targetProduct?: Product) => {
    if (products.length === 0) return;
    setManualCodeError(null);
    setScanTargetState('locking');
    setCameraStatusText('Locking focus on product barcode...');

    const chosenProduct =
      targetProduct || products[Math.floor(Math.random() * Math.min(products.length, 8))];

    setTimeout(() => {
      setScanTargetState('detected');
      setScannedProduct(chosenProduct);
      const code = getProductCode(chosenProduct, products.indexOf(chosenProduct));
      setCameraStatusText(`Code ${code} verified · ${chosenProduct.name}`);
    }, 550);
  };

  const handleManualCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = manualCodeInput.trim().toLowerCase();
    if (!query) return;

    setManualCodeError(null);
    const matched = products.find((p, idx) => {
      const generatedCode = getProductCode(p, idx).toLowerCase();
      return (
        generatedCode === query ||
        generatedCode.replace('dw-', '') === query ||
        String(p.id).toLowerCase() === query ||
        p.name.toLowerCase().includes(query)
      );
    });

    if (matched) {
      handleSimulateProductScan(matched);
      setManualCodeInput('');
    } else {
      setManualCodeError(`✖️ Product Not Available ✖️ (No product matching "${manualCodeInput.trim()}")`);
    }
  };

  const handleAddScannedProduct = () => {
    if (!scannedProduct) return;
    addToCart(scannedProduct, 1, 'mobile_app');
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleInspectScannedProduct = () => {
    if (!scannedProduct) return;
    setSelectedProduct(scannedProduct);
    setIsScannerOpen(false);
  };

  const handleSimulateQrHandoff = async () => {
    setScannedMessage('Scanning device QR code...');
    await triggerTwoWaySync('bidirectional', 'Device paired via QR Code Scanner');
    setScannedMessage('Connected! Mobile App & Website cart paired successfully.');
    setTimeout(() => {
      setScannedMessage(null);
      setIsScannerOpen(false);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <ScanLine className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white tracking-tight">Smart Product & QR Scanner</h3>
              <p className="text-xs text-slate-400">Scan product barcodes or pair your cart across devices</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'camera_scanner' && (
              <button
                type="button"
                onClick={handleToggleFlashlight}
                title={isFlashlightOn ? 'Turn Off Flashlight' : 'Turn On Flashlight'}
                aria-pressed={isFlashlightOn}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  isFlashlightOn
                    ? 'bg-amber-400 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.65)]'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700'
                }`}
              >
                <Flashlight className="w-3.5 h-3.5" />
                <span>{isFlashlightOn ? 'Flashlight On' : 'Flashlight'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsScannerOpen(false)}
              className="p-1.5 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition"
              aria-label="Close scanner"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mode Segmented Control */}
        <div className="px-5 pt-3.5 pb-2 bg-slate-950/95 border-b border-slate-800 shrink-0">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('camera_scanner')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                activeTab === 'camera_scanner'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Camera Code Scanner</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('qr_handoff')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                activeTab === 'qr_handoff'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Device QR Handoff</span>
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs text-slate-700 dark:text-slate-200">
          {activeTab === 'camera_scanner' ? (
            <>
              {/* Modern Camera Viewfinder with Visual Scanning Guides */}
              <div className="relative w-full h-72 sm:h-80 rounded-2xl bg-slate-950 overflow-hidden border border-slate-800 shadow-inner select-none">
                {/* Live Camera Video or Simulated Camera Backdrop */}
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover transition-transform duration-300 ${
                    isCameraActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  } ${zoomLevel === 2 ? 'scale-125' : 'scale-100'} ${
                    isFlashlightOn ? 'brightness-125 contrast-110' : ''
                  }`}
                />

                {/* Simulated Optical Environment when hardware camera stream is off */}
                {!isCameraActive && (
                  <div
                    className={`absolute inset-0 flex flex-col items-center justify-center transition-all duration-300 ${
                      zoomLevel === 2 ? 'scale-110' : 'scale-100'
                    }`}
                  >
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(30,41,59,0.75)_0%,rgba(2,6,23,0.98)_100%)]" />
                    {/* Subtle optical grid lines */}
                    <div
                      className="absolute inset-0 opacity-15"
                      style={{
                        backgroundImage:
                          'linear-gradient(to right, rgba(148,163,184,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.25) 1px, transparent 1px)',
                        backgroundSize: '28px 28px'
                      }}
                    />
                    {/* Simulated Barcode Specimen Inside Viewfinder */}
                    <div className="relative z-10 flex flex-col items-center gap-1.5 px-5 py-3 rounded-xl bg-white/95 text-slate-900 shadow-lg border border-slate-200">
                      <div className="flex items-center gap-0.5 h-10">
                        {[2, 1, 3, 1, 2, 4, 1, 1, 3, 2, 1, 2, 3, 1, 2, 1, 4, 1, 2, 2, 1, 3].map((barWidth, i) => (
                          <div
                            key={i}
                            className="bg-slate-950 h-full"
                            style={{ width: `${barWidth * 2}px`, marginRight: i % 2 === 0 ? '2px' : '1px' }}
                          />
                        ))}
                      </div>
                      <span className="font-mono text-[10px] tracking-[0.25em] font-bold text-slate-700 tabular-nums">
                        {scannedProduct
                          ? getProductCode(scannedProduct, Math.max(0, products.indexOf(scannedProduct)))
                          : 'DW-8492-PRO'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Flashlight Illumination Beam Overlay */}
                {isFlashlightOn && (
                  <div
                    className="absolute inset-0 pointer-events-none transition-opacity duration-300 z-10"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 42%, rgba(254, 243, 199, 0.36) 0%, rgba(251, 191, 36, 0.14) 45%, rgba(0, 0, 0, 0) 78%)'
                    }}
                  />
                )}

                {/* Top Camera HUD Bar */}
                <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
                  <div className="px-2.5 py-1 rounded-lg bg-slate-950/75 backdrop-blur-md border border-white/10 text-[11px] font-medium text-slate-200 flex items-center gap-1.5">
                    <Focus className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{isCameraActive ? 'Live Camera Feed' : 'Optical Scanner View'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-cyan-300">{zoomLevel}.0x</span>
                  </div>

                  {isFlashlightOn && (
                    <div className="px-2.5 py-1 rounded-lg bg-amber-400/95 text-slate-950 font-bold text-[11px] flex items-center gap-1 shadow-md">
                      <Flashlight className="w-3 h-3" />
                      <span>Torch Active</span>
                    </div>
                  )}
                </div>

                {/* Scanning Reticle & Visual Guides */}
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none">
                  {/* Focused Target Window with Surrounded Vignette Cutout */}
                  <div
                    className={`relative w-60 h-40 rounded-2xl transition-all duration-300 shadow-[0_0_0_9999px_rgba(2,6,23,0.58)] ${
                      scanTargetState === 'detected'
                        ? 'ring-2 ring-emerald-400/80'
                        : scanTargetState === 'locking'
                        ? 'ring-2 ring-amber-400/80 scale-[0.98]'
                        : 'ring-1 ring-white/20'
                    }`}
                  >
                    {/* Corner Guide Brackets */}
                    <div
                      className={`absolute -top-0.5 -left-0.5 w-7 h-7 border-t-4 border-l-4 rounded-tl-xl transition-colors ${
                        scanTargetState === 'detected'
                          ? 'border-emerald-400'
                          : scanTargetState === 'locking'
                          ? 'border-amber-400'
                          : 'border-cyan-400'
                      }`}
                    />
                    <div
                      className={`absolute -top-0.5 -right-0.5 w-7 h-7 border-t-4 border-r-4 rounded-tr-xl transition-colors ${
                        scanTargetState === 'detected'
                          ? 'border-emerald-400'
                          : scanTargetState === 'locking'
                          ? 'border-amber-400'
                          : 'border-cyan-400'
                      }`}
                    />
                    <div
                      className={`absolute -bottom-0.5 -left-0.5 w-7 h-7 border-b-4 border-l-4 rounded-bl-xl transition-colors ${
                        scanTargetState === 'detected'
                          ? 'border-emerald-400'
                          : scanTargetState === 'locking'
                          ? 'border-amber-400'
                          : 'border-cyan-400'
                      }`}
                    />
                    <div
                      className={`absolute -bottom-0.5 -right-0.5 w-7 h-7 border-b-4 border-r-4 rounded-br-xl transition-colors ${
                        scanTargetState === 'detected'
                          ? 'border-emerald-400'
                          : scanTargetState === 'locking'
                          ? 'border-amber-400'
                          : 'border-cyan-400'
                      }`}
                    />

                    {/* Subtle Center Crosshair Reticle */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-45">
                      <div className="w-8 h-px bg-white/70" />
                      <div className="h-8 w-px bg-white/70 absolute" />
                    </div>

                    {/* Horizontal Guide Tick Marks */}
                    <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 flex items-center justify-between opacity-40">
                      <div className="w-2 h-3 border-l border-y border-cyan-300" />
                      <div className="w-2 h-3 border-r border-y border-cyan-300" />
                    </div>

                    {/* Animated Scanning Laser Line */}
                    {isScanningBeamActive && (
                      <div
                        className={`absolute inset-x-2 h-0.5 transition-colors duration-300 ${
                          scanTargetState === 'detected'
                            ? 'bg-emerald-400 shadow-[0_0_12px_#34d399]'
                            : isFlashlightOn
                            ? 'bg-amber-300 shadow-[0_0_14px_#fcd34d]'
                            : 'bg-cyan-400 shadow-[0_0_12px_#22d3ee]'
                        }`}
                        style={{
                          top: scanTargetState === 'detected' ? '50%' : '48%',
                          animation:
                            scanTargetState === 'detected'
                              ? 'none'
                              : 'scannerLaserSweep 2.2s ease-in-out infinite'
                        }}
                      />
                    )}
                  </div>

                  {/* Guide Status Caption Pill below Reticle */}
                  <div className="mt-3 px-3 py-1 rounded-lg bg-slate-950/85 border border-white/15 text-[11px] font-medium text-white shadow-md">
                    {cameraStatusText}
                  </div>
                </div>

                {/* Bottom Camera Floating Control Bar (Flashlight, Zoom, Flip Camera, Scan Trigger) */}
                <div className="absolute bottom-3 inset-x-3 z-20 flex items-center justify-between gap-2">
                  {/* Prominent Flashlight Toggle Button inside Camera Overlay */}
                  <button
                    type="button"
                    onClick={handleToggleFlashlight}
                    aria-pressed={isFlashlightOn}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold backdrop-blur-md transition whitespace-nowrap ${
                      isFlashlightOn
                        ? 'bg-amber-400 text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.75)]'
                        : 'bg-slate-900/85 text-white hover:bg-slate-800 border border-white/15'
                    }`}
                  >
                    <Flashlight className="w-4 h-4" />
                    <span>{isFlashlightOn ? 'Flashlight: ON' : 'Flashlight: OFF'}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleToggleZoom}
                      title="Toggle 1x / 2x Optical Zoom"
                      className="px-2.5 py-2 rounded-xl bg-slate-900/85 hover:bg-slate-800 text-white border border-white/15 text-xs font-mono font-semibold backdrop-blur-md transition flex items-center gap-1"
                    >
                      <ZoomIn className="w-3.5 h-3.5 text-cyan-400" />
                      <span>{zoomLevel}x</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleFlipCamera}
                      title="Switch Camera Lens"
                      className="p-2 rounded-xl bg-slate-900/85 hover:bg-slate-800 text-white border border-white/15 backdrop-blur-md transition"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsScanningBeamActive((prev) => !prev)}
                      title="Toggle Laser Guide"
                      className={`p-2 rounded-xl border backdrop-blur-md transition ${
                        isScanningBeamActive
                          ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-300'
                          : 'bg-slate-900/85 border-white/15 text-slate-400'
                      }`}
                    >
                      <ScanLine className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Keyframe style for smooth compositor-only laser sweep */}
                <style>{`
                  @keyframes scannerLaserSweep {
                    0%, 100% { transform: translateY(-58px); opacity: 0.75; }
                    50% { transform: translateY(58px); opacity: 1; }
                  }
                `}</style>
              </div>

              {/* Scanned Product Result Card */}
              {scannedProduct && (
                <div className="p-3.5 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-3 animate-in fade-in duration-150">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={scannedProduct.image}
                      alt={scannedProduct.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover bg-white border border-emerald-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Product Code Scanned</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">
                          {getProductCode(scannedProduct, Math.max(0, products.indexOf(scannedProduct)))}
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-xs truncate">
                        {scannedProduct.name}
                      </h4>
                      <p className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                        ${scannedProduct.price.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleInspectScannedProduct}
                      className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 transition"
                      title="View Product Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleAddScannedProduct}
                      className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 transition whitespace-nowrap"
                    >
                      {addedFeedback ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Add to Cart</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Primary Scan Action + Quick Sample Barcodes */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleSimulateProductScan()}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Scan Product Barcode in Frame</span>
                </button>

                {products.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Quick-Scan Store Product Codes:</span>
                      <span className="font-mono">Tap to test camera lock</span>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      {products.slice(0, 4).map((prod, idx) => {
                        const code = getProductCode(prod, idx);
                        const isSelected = scannedProduct?.id === prod.id;
                        return (
                          <button
                            key={prod.id}
                            type="button"
                            onClick={() => handleSimulateProductScan(prod)}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-mono whitespace-nowrap shrink-0 transition ${
                              isSelected
                                ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 text-indigo-700 dark:text-indigo-300 font-bold'
                                : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                            }`}
                          >
                            {code} · {prod.name.slice(0, 14)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Manual Product Code Lookup Input */}
                <form onSubmit={handleManualCodeSubmit} className="flex items-center gap-2 pt-1">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={manualCodeInput}
                      onChange={(e) => setManualCodeInput(e.target.value)}
                      placeholder="Enter product code (e.g. DW-0001) or name..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs text-slate-700 dark:text-slate-200 transition whitespace-nowrap shrink-0"
                  >
                    Lookup Code
                  </button>
                </form>

                {manualCodeError && (
                  <div className="flex items-center gap-1.5 text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{manualCodeError}</span>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Device QR Handoff View */
            <div className="text-center space-y-4">
              <p className="text-slate-500 dark:text-slate-400">
                Open the <strong>DoWith App</strong> on your phone and point your camera at this QR code to instantly sync your cart!
              </p>

              {/* QR Code Graphic Frame */}
              <div className="relative inline-block p-4 bg-white rounded-2xl shadow-md border-2 border-indigo-500/30 group">
                <div className="w-48 h-48 bg-slate-900 rounded-xl p-2 flex flex-col items-center justify-center text-white relative overflow-hidden">
                  {/* Stylized QR Code Matrix Simulation */}
                  <div className="grid grid-cols-6 gap-1 w-full h-full p-2 opacity-90">
                    {[...Array(36)].map((_, i) => (
                      <div
                        key={i}
                        className={`rounded-xs ${
                          i % 2 === 0 || i % 7 === 0 || i === 0 || i === 5 || i === 30 || i === 35
                            ? 'bg-white'
                            : 'bg-transparent'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Center icon badge */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-10 h-10 rounded-lg bg-indigo-600 border-2 border-white flex items-center justify-center text-white font-bold text-xs shadow-md">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2 text-xs font-mono text-slate-500 tabular-nums">
                  <Smartphone className="w-4 h-4 text-indigo-600" />
                  <span>Session: #DW-SYNC-{Date.now().toString().slice(-4)}</span>
                  <Globe className="w-4 h-4 text-cyan-600" />
                </div>

                {scannedMessage && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-emerald-700 dark:text-emerald-300 text-xs font-semibold animate-in fade-in">
                    {scannedMessage}
                  </div>
                )}
              </div>

              {/* Simulate Scan & Copy Handoff Link Buttons */}
              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleSimulateQrHandoff}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition"
                >
                  <ScanLine className="w-4 h-4" />
                  <span>Simulate Cross-Device QR Scan</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs transition"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Handoff Link Copied!' : 'Copy Direct Handoff Link'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
