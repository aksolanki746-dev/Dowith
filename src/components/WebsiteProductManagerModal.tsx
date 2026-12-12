import React, { useState, useEffect } from 'react';
import { useShopping } from '../context/ShoppingContext';
import { Product, ProductCategory } from '../types/shopping';
import { CATEGORIES, getCategoryLabel } from '../data/mockProducts';
import { ProductPhotoUploader } from './ProductPhotoUploader';
import {
  X,
  Plus,
  Trash2,
  Globe,
  CheckCircle2,
  ShoppingBag,
  AlertCircle,
  ShieldCheck,
  PackagePlus,
  Layers,
  Receipt,
  Ticket,
  Truck,
  Tag,
  Percent,
  Sparkles,
  Store,
  AlertTriangle,
  Lock,
  Cloud,
  Edit3,
  ArrowLeft,
  ArrowRight
} from 'lucide-react';

export const WebsiteProductManagerModal: React.FC = () => {
  const {
    isProductManagerOpen,
    setIsProductManagerOpen,
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    clearAllProducts,
    setProducts,
    resetToWebsiteProducts,
    syncConfig,
    isAdminAuthenticated,
    loginAdmin,
    setIsAdminDashboardOpen,
    setIsGstTaxOpen,
    taxConfig,
    coupons,
    setIsCouponManagerOpen,
    shippingConfig,
    setIsShippingManagerOpen,
    selectedShippingCompany,
    sellerDetails,
    sellerAccounts,
    fetchSellerAccounts,
    switchActiveSellerAccount,
    isSellerDetailsComplete,
    missingSellerFields,
    setIsSellerModalOpen,
    setIsSellerWarningOpen,
    isFirebaseCloudConnected,
    connectFirebaseCloudSync
  } = useShopping();

  // Default to 'add' so clicking 'admin products launching +' immediately shows the product launch form
  const [activeTab, setActiveTab] = useState<'add' | 'edit_products' | 'manage'>('add');
  const [filterOnlyActiveSeller, setFilterOnlyActiveSeller] = useState<boolean>(true);

  // 2-Page Editing Products Flow State (Page 1: Choose Seller's Product -> Page 2: Edit All Options & Update Product)
  const [editingStep, setEditingStep] = useState<1 | 2>(1);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editOriginalPrice, setEditOriginalPrice] = useState('');
  const [editCategory, setEditCategory] = useState<ProductCategory>('stationery_set');
  const [editImage, setEditImage] = useState('');
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editSku, setEditSku] = useState('');
  const [editWebsiteSku, setEditWebsiteSku] = useState('');
  const [editStockCount, setEditStockCount] = useState('25');
  const [editDescription, setEditDescription] = useState('');
  const [editBadge, setEditBadge] = useState('Website Exclusive');
  const [editFeatures, setEditFeatures] = useState('');
  const [isUpdatingProduct, setIsUpdatingProduct] = useState(false);
  
  // New Product Form State
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [category, setCategory] = useState<ProductCategory>('stationery_set');
  const [image, setImage] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [sku, setSku] = useState('');
  const [websiteSku, setWebsiteSku] = useState('');
  const [stockCount, setStockCount] = useState('25');
  const [description, setDescription] = useState('');
  const [badge, setBadge] = useState('Website Exclusive');
  const [features, setFeatures] = useState('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isConnectingCloud, setIsConnectingCloud] = useState(false);

  const websiteUrl = syncConfig?.websiteUrl || 'https://dowith.com.free';

  const populateEditFormFromProduct = (prod: Product) => {
    setEditingProductId(prod.id);
    setEditName(prod.name || '');
    setEditPrice(String(prod.price ?? ''));
    setEditOriginalPrice(prod.originalPrice !== undefined && prod.originalPrice !== null ? String(prod.originalPrice) : '');
    const rawCat = String(prod.category || '').toLowerCase().trim();
    setEditCategory(
      (rawCat === 'stationery' || rawCat === 'stationary' ? 'stationery_set' : (rawCat as ProductCategory)) || 'stationery_set'
    );
    const prodImgs = Array.isArray(prod.images) && prod.images.length > 0 ? prod.images : (prod.image ? [prod.image] : []);
    setEditImage(prod.image || prodImgs[0] || '');
    setEditImages(prodImgs);
    setEditSku(prod.sku || '');
    setEditWebsiteSku(prod.websiteSku || prod.sku || '');
    setEditStockCount(String(prod.stockCount ?? 25));
    setEditDescription(prod.description || '');
    setEditBadge(prod.badge || 'Website Exclusive');
    setEditFeatures(Array.isArray(prod.features) ? prod.features.join('\n') : '');
    setEditingStep(2);
    setFormError(null);
    setSuccessMsg(null);
  };

  useEffect(() => {
    const handleModeEvent = (e: Event) => {
      const custom = e as CustomEvent<{ mode?: 'add' | 'edit_products' | 'manage'; productId?: string }>;
      const mode = custom.detail?.mode;
      const pid = custom.detail?.productId;
      if (mode === 'edit_products') {
        setActiveTab('edit_products');
        setFormError(null);
        setSuccessMsg(null);
        if (pid) {
          const found = products.find((p) => p.id === pid);
          if (found) {
            populateEditFormFromProduct(found);
            return;
          }
        }
        setEditingStep(1);
      } else if (mode === 'add') {
        setActiveTab('add');
      } else if (mode === 'manage') {
        setActiveTab('manage');
      }
    };
    window.addEventListener('dowith-product-manager-mode', handleModeEvent);
    return () => window.removeEventListener('dowith-product-manager-mode', handleModeEvent);
  }, [products]);

  useEffect(() => {
    if (isProductManagerOpen) {
      try {
        const requestedTab = sessionStorage.getItem('dowith_product_manager_initial_tab');
        const requestedEditId = sessionStorage.getItem('dowith_product_manager_edit_id');
        if (requestedTab === 'edit_products') {
          setActiveTab('edit_products');
          sessionStorage.removeItem('dowith_product_manager_initial_tab');
          if (requestedEditId) {
            sessionStorage.removeItem('dowith_product_manager_edit_id');
            const targetProd = products.find((p) => p.id === requestedEditId);
            if (targetProd) {
              populateEditFormFromProduct(targetProd);
              return;
            }
          }
          setEditingStep(1);
        } else if (requestedTab === 'add') {
          setActiveTab('add');
          sessionStorage.removeItem('dowith_product_manager_initial_tab');
        }
      } catch {}
    }
  }, [isProductManagerOpen, products]);

  if (!isProductManagerOpen) return null;

  const handleUpdateProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProductId) {
      setFormError('Please select one of your products on Page 1 first.');
      setEditingStep(1);
      return;
    }

    if (!editName.trim() || !editPrice) {
      setFormError('Product title and price are required.');
      return;
    }

    const finalImages = editImages && editImages.length > 0 ? editImages : (editImage.trim() ? [editImage.trim()] : []);
    if (finalImages.length === 0) {
      setFormError('Please keep or upload at least 1 product photo using Google Photos Gallery or Take a Photo.');
      return;
    }

    const numPrice = parseFloat(editPrice);
    if (isNaN(numPrice) || numPrice < 0) {
      setFormError('Please enter a valid positive product price.');
      return;
    }

    const numOrig = editOriginalPrice ? parseFloat(editOriginalPrice) : undefined;
    const feats = editFeatures.split('\n').map((f) => f.trim()).filter(Boolean);
    const parsedStock = parseInt(editStockCount, 10);
    const finalStock = isNaN(parsedStock) ? 10 : Math.max(0, parsedStock);

    setIsUpdatingProduct(true);
    setFormError(null);
    setSuccessMsg(null);

    try {
      const res = await updateProduct(editingProductId, {
        name: editName.trim(),
        sku: editSku.trim() || `DW-${Date.now().toString().slice(-4)}`,
        websiteSku: editWebsiteSku.trim() || `DOWITH-COM-${Date.now().toString().slice(-4)}`,
        category: editCategory,
        price: numPrice,
        originalPrice: numOrig,
        image: finalImages[0] || editImage.trim(),
        images: finalImages,
        badge: editBadge.trim() || undefined,
        description: editDescription.trim() || `Official product synchronized from ${websiteUrl}`,
        features: feats.length > 0 ? feats : [`Direct from ${websiteUrl}`, 'Full Manufacturer Guarantee'],
        stockCount: finalStock,
        inStock: finalStock > 0,
        syncedWithWebsite: true,
        sellerEmail: sellerDetails.emailAddress || 'a.k.solanki746@gmail.com',
        shopName: sellerDetails.shopName || 'DoWith Official Store',
        sellerLocation: sellerDetails.sellerLocation
      });

      if (res.success) {
        setSuccessMsg(`✅ Product "${editName.trim()}" updated successfully for ${sellerDetails.shopName || sellerDetails.emailAddress}!`);
        setTimeout(() => {
          setSuccessMsg(null);
          setEditingStep(1);
        }, 1600);
      } else {
        setFormError(res.error || 'Failed to update product.');
      }
    } catch (err: any) {
      setFormError(err.message || 'An unexpected error occurred while updating the product.');
    } finally {
      setIsUpdatingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await deleteProduct(id);
    setConfirmDeleteId(null);
    if (res.success) {
      setSuccessMsg('Physical product permanently deleted from database.');
      setTimeout(() => setSuccessMsg(null), 3000);
    } else {
      setFormError(res.error || 'Failed to delete product.');
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // MANDATORY WARNING ⚠️:
    // Before a seller can launch ANY product, automatically check whether ALL required seller and shipping forms are completed.
    // If ANY required field is empty, BLOCK product publishing and show a clear warning identifying the missing fields.
    if (!isSellerDetailsComplete) {
      setIsSellerWarningOpen(true);
      setFormError('MANDATORY WARNING ⚠️: Product publishing blocked. Before a seller can launch any product, all required seller and shipping forms must be completed.');
      return;
    }

    if (!name.trim() || !price) {
      setFormError('Product title and price are required.');
      return;
    }

    const finalImages = images && images.length > 0 ? images : (image.trim() ? [image.trim()] : []);
    if (finalImages.length === 0) {
      setFormError('Please select or capture 4–5 product photos using Google Photos Gallery or Take a Photo.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);
    setSuccessMsg(null);

    try {
      const numPrice = parseFloat(price);
      if (isNaN(numPrice) || numPrice < 0) {
        setFormError('Please enter a valid positive product price.');
        setIsSubmitting(false);
        return;
      }

      const numOrig = originalPrice ? parseFloat(originalPrice) : undefined;
      const feats = features.split('\n').map((f) => f.trim()).filter(Boolean);

      if (sellerDetails.isBlocked || sellerDetails.status === 'blocked') {
        setFormError(
          `SELLER ACCOUNT BLOCKED: Your Seller Shop Account (${sellerDetails.shopName || sellerDetails.emailAddress}) is blocked by Admin/Owner.`
        );
        setIsSubmitting(false);
        return;
      }

      const res = await addProduct({
        name: name.trim(),
        sku: sku.trim() || `DW-${Date.now().toString().slice(-4)}`,
        websiteSku: websiteSku.trim() || `DOWITH-COM-${Date.now().toString().slice(-4)}`,
        category,
        price: numPrice,
        originalPrice: numOrig,
        rating: 5.0,
        reviewCount: 1,
        image: finalImages[0] || image.trim(),
        images: finalImages,
        badge: badge.trim() || undefined,
        description: description.trim() || `Official product synchronized from ${websiteUrl}`,
        features: feats.length > 0 ? feats : [`Direct from ${websiteUrl}`, 'Full Manufacturer Guarantee'],
        inStock: true,
        stockCount: parseInt(stockCount, 10) || 10,
        syncedWithWebsite: true,
        sellerEmail: sellerDetails.emailAddress,
        shopName: sellerDetails.shopName,
        sellerLocation: sellerDetails.sellerLocation
      });

      if (res.success) {
        setSuccessMsg(
          res.cloudSynced
            ? `"${name}" (${finalImages.length} photos) permanently saved to Firebase Cloud Database & Device Vault!`
            : `"${name}" (${finalImages.length} photos) saved to Device Vault! Tap "Connect Google Cloud Sync" above to mirror it permanently across all devices.`
        );
        setName('');
        setPrice('');
        setOriginalPrice('');
        setImage('');
        setImages([]);
        setSku('');
        setWebsiteSku('');
        setDescription('');
        setFeatures('');
        setTimeout(() => {
          setSuccessMsg(null);
          setActiveTab('manage');
        }, 1200);
      } else {
        setFormError(res.error || 'Failed to save product in persistent database.');
      }
    } catch (err: any) {
      setFormError(err.message || 'An unexpected error occurred while launching product.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClearAll = async () => {
    await clearAllProducts();
    setConfirmClear(false);
    setSuccessMsg('All physical products permanently deleted from database!');
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 flex items-center justify-between border-b border-indigo-900/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-md">
              <PackagePlus className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base">Launch Admin New Products</h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-bold">
                  {websiteUrl}
                </span>
              </div>
              <p className="text-xs text-indigo-200">
                Launch, create, and manage physical products directly in persistent database
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
            {/* MANDATORY COMPLETE SELLER DETAILS BUTTON */}
            <button
              type="button"
              onClick={() => setIsSellerModalOpen(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-white text-xs font-black uppercase tracking-wider transition cursor-pointer shadow-xs ${
                isSellerDetailsComplete
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-600 hover:bg-rose-700 animate-pulse ring-2 ring-rose-400'
              }`}
              title="Complete Mandatory Seller and Shipping Details"
            >
              <Store className="w-3.5 h-3.5 text-white" />
              <span>{isSellerDetailsComplete ? 'SELLER DETAILS ✓' : 'COMPLETE SELLER DETAILS'}</span>
            </button>

            {/* COUPON CODES & NEW COUPON BUTTON */}
            <button
              type="button"
              onClick={() => setIsCouponManagerOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-98 text-white text-xs font-black uppercase tracking-wider transition cursor-pointer shadow-xs"
              title="Create new coupon codes to decrease product prices"
            >
              <Ticket className="w-3.5 h-3.5 text-purple-200" />
              <span>COUPON CODES</span>
              <span className="px-1.5 py-0.2 rounded-full bg-purple-800 text-[10px] font-bold text-purple-100">
                {coupons.filter((c) => c.isActive).length}
              </span>
            </button>

            {/* SHIPMENT PRICE & SHIPMENT COMPANY BUTTON */}
            <button
              type="button"
              onClick={() => setIsShippingManagerOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-98 text-white text-xs font-black uppercase tracking-wider transition cursor-pointer shadow-xs"
              title="Configure Shipment Price & Shipment Company"
            >
              <Truck className="w-3.5 h-3.5 text-sky-200" />
              <span className="hidden sm:inline">SHIPMENT COMPANY & PRICE</span>
              <span className="sm:hidden">SHIPMENT</span>
            </button>

            {/* GST AND TAX BUTTON */}
            <button
              type="button"
              onClick={() => setIsGstTaxOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-98 text-white text-xs font-black uppercase tracking-wider transition cursor-pointer shadow-xs"
              title="Configure GST & Tax Rates"
            >
              <Receipt className="w-3.5 h-3.5 text-amber-200" />
              <span>GST AND TAX</span>
            </button>
            <button
              onClick={() => {
                setIsProductManagerOpen(false);
                setIsAdminDashboardOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600/80 hover:bg-indigo-600 text-white text-xs font-semibold transition cursor-pointer"
              title="Open full admin dashboard with User Management & Audit Logs"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-300" />
              <span className="hidden sm:inline">Admin Dashboard</span>
            </button>
            <button
              onClick={() => setIsProductManagerOpen(false)}
              className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center justify-between px-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-xs font-semibold overflow-x-auto">
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => {
                setActiveTab('add');
                setFormError(null);
                setSuccessMsg(null);
              }}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'add'
                  ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Plus className="w-3.5 h-3.5 text-emerald-500" />
              <span>+ Add New Products</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('edit_products');
                setEditingStep(1);
                setFormError(null);
                setSuccessMsg(null);
              }}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'edit_products'
                  ? 'border-amber-600 text-amber-600 dark:text-amber-400 font-bold bg-amber-50/60 dark:bg-amber-950/20'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5 text-amber-500" />
              <span>✏️ Editing Products</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('manage');
                setFormError(null);
                setSuccessMsg(null);
              }}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'manage'
                  ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Current Products ({products.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleClearAll}
              className={`text-[11px] font-semibold flex items-center gap-1 py-1.5 px-2.5 rounded-lg transition cursor-pointer ${
                confirmClear
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
              }`}
              title="Delete all items so you can show only your products"
            >
              <Trash2 className="w-3 h-3" />
              <span>{confirmClear ? 'Click again to confirm' : 'Clear All'}</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 text-xs text-slate-700 dark:text-slate-200">

          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 font-medium text-xs flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-medium text-xs flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* TAB 1: ADD / LAUNCH PRODUCT FORM */}
          {activeTab === 'add' && (
            <form onSubmit={handleAddSubmit} className="space-y-4">
              
              {/* MANDATORY WARNING BANNER WHEN SELLER DETAILS ARE INCOMPLETE */}
              {!isSellerDetailsComplete && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-500/15 via-rose-500/10 to-amber-500/15 border-2 border-rose-500/70 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md animate-in fade-in">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-rose-600 text-white shrink-0 shadow-sm">
                      <AlertTriangle className="w-5 h-5 animate-pulse" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-rose-700 dark:text-rose-400 uppercase tracking-wider text-[11px] bg-rose-100 dark:bg-rose-950 px-2 py-0.5 rounded border border-rose-300 dark:border-rose-900">
                          MANDATORY WARNING ⚠️
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          Product Publishing Blocked
                        </span>
                      </div>
                      <p className="text-[11px] text-rose-800 dark:text-rose-300 mt-1 leading-snug">
                        Before a seller can launch ANY product, all required seller and shipping forms must be completed.
                        {missingSellerFields.length > 0 && (
                          <span className="block mt-0.5 font-semibold text-rose-900 dark:text-rose-200">
                            Missing: {missingSellerFields.join(', ')}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsSellerModalOpen(true)}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-98 text-white font-bold text-xs uppercase tracking-wider shrink-0 transition shadow-md flex items-center gap-1.5 cursor-pointer"
                  >
                    <Store className="w-3.5 h-3.5" />
                    <span>Complete Seller Details</span>
                  </button>
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/40 text-xs text-emerald-900 dark:text-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="font-bold flex items-center gap-1.5 flex-wrap">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Launching Under Separate Seller Shop Account:</span>
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white font-extrabold text-[11px]">
                      {sellerDetails.shopName || 'Unconfigured Shop'} ({sellerDetails.emailAddress || 'No Seller Email'})
                    </span>
                    {sellerDetails.isBlocked && (
                      <span className="px-2 py-0.5 rounded bg-rose-600 text-white font-black text-[10px]">
                        BLOCKED BY ADMIN
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    Products launched here belong strictly to <strong>{sellerDetails.shopName || 'this Seller Shop Account'}</strong>. In the Seller Portal, only this seller's products and customer orders will appear.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  {sellerAccounts.length > 1 && (
                    <select
                      value={sellerDetails.emailAddress || ''}
                      onChange={(e) => switchActiveSellerAccount(e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 font-bold text-[11px] outline-none cursor-pointer"
                    >
                      {sellerAccounts.map((acc) => (
                        <option key={acc.id || acc.emailAddress} value={acc.emailAddress}>
                          {acc.shopName || acc.emailAddress} ({acc.emailAddress})
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      fetchSellerAccounts();
                      setIsSellerModalOpen(true);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] uppercase tracking-wider cursor-pointer"
                  >
                    Switch / + New Seller Shop
                  </button>
                </div>
              </div>

              {/* Quick Admin Product Controls: Coupons & Shipment Company */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Coupon Codes Overview Card */}
                <div className="p-3 rounded-2xl bg-purple-50/80 dark:bg-purple-950/30 border border-purple-200/80 dark:border-purple-800/40 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                      <Ticket className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-purple-950 dark:text-purple-200">
                          Coupon Codes & Discounts
                        </span>
                        <span className="px-1.5 py-0.2 rounded-full bg-purple-200 dark:bg-purple-800 text-[9px] font-bold text-purple-900 dark:text-purple-100">
                          {coupons.filter(c => c.isActive).length} Active
                        </span>
                      </div>
                      <p className="text-[10px] text-purple-700 dark:text-purple-300 truncate">
                        Decreases product & cart checkout prices
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCouponManagerOpen(true)}
                    className="px-2.5 py-1 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-bold tracking-wide uppercase transition shrink-0 cursor-pointer shadow-xs"
                  >
                    + New Coupon
                  </button>
                </div>

                {/* Shipment Company Overview Card */}
                <div className="p-3 rounded-2xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800/40 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0">
                      <Truck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-sky-950 dark:text-sky-200 truncate">
                          Carrier: {selectedShippingCompany?.name || 'Blue Dart Express'}
                        </span>
                      </div>
                      <p className="text-[10px] text-sky-700 dark:text-sky-300 truncate">
                        Shipping: ${shippingConfig.standardShippingPrice.toFixed(2)} • Free over ${shippingConfig.freeShippingThreshold.toFixed(0)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsShippingManagerOpen(true)}
                    className="px-2.5 py-1 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-bold tracking-wide uppercase transition shrink-0 cursor-pointer shadow-xs"
                  >
                    Configure
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Product Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. DoWith Wireless ANC Headphones"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-emerald-500"
                  >
                    {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.emoji} {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Price ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="49.99"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Original Price ($) (Optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    placeholder="69.99"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Stock Inventory Units
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stockCount}
                    onChange={(e) => setStockCount(e.target.value)}
                    placeholder="25"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Website SKU from {websiteUrl}
                  </label>
                  <input
                    type="text"
                    value={websiteSku}
                    onChange={(e) => setWebsiteSku(e.target.value)}
                    placeholder="DOWITH-COM-PROD-01"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none font-mono focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Badge / Tag (e.g. Best Seller, In Stock)
                  </label>
                  <input
                    type="text"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    placeholder="Website Exclusive"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <ProductPhotoUploader
                image={image}
                images={images}
                onChange={(img, allImgs) => {
                  setImage(img);
                  setImages(allImgs || (img ? [img] : []));
                }}
                onClear={() => {
                  setImage('');
                  setImages([]);
                }}
              />

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={`Official physical product details from ${websiteUrl}...`}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Key Features (One feature per line)
                </label>
                <textarea
                  rows={2}
                  value={features}
                  onChange={(e) => setFeatures(e.target.value)}
                  placeholder={`Direct inventory from ${websiteUrl}\nFull Manufacturer Guarantee`}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-emerald-500"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full py-3.5 rounded-xl font-bold text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-2 ${
                    !isSellerDetailsComplete
                      ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                      : 'bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white'
                  }`}
                >
                  {!isSellerDetailsComplete ? (
                    <>
                      <AlertTriangle className="w-4 h-4 text-amber-200" />
                      <span>Product Publishing Blocked — Complete Seller Details First</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>{isSubmitting ? 'Saving to Database...' : 'Save & Publish Product to Store'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* TAB: EDITING PRODUCTS (2-PAGE FLOW — ONLY HER PRODUCTS, NOT OTHER SELLER PRODUCTS) */}
          {activeTab === 'edit_products' && (() => {
            const activeSellerEmailNorm = (sellerDetails.emailAddress || 'a.k.solanki746@gmail.com').trim().toLowerCase();
            // Strictly filter ONLY her products (never show other sellers' products)
            const onlyHerProducts = products.filter((p) => {
              const pEmail = (p.sellerEmail || 'a.k.solanki746@gmail.com').trim().toLowerCase();
              return pEmail === activeSellerEmailNorm;
            });

            return (
              <div className="space-y-4">
                {/* Progress Header */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 via-orange-50/70 to-amber-50 dark:from-amber-950/40 dark:via-slate-900 dark:to-amber-950/30 border border-amber-300 dark:border-amber-700/70 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center font-black text-xs shadow-sm shrink-0">
                      <Edit3 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                          {editingStep === 1
                            ? 'Choose Product to Edit'
                            : 'Edit Product & Update Product'}
                        </h4>
                        <span className="px-2 py-0.5 rounded-full bg-amber-600 text-white font-bold text-[10px]">
                          Seller: {sellerDetails.shopName || 'Official Store'} ({sellerDetails.emailAddress || 'a.k.solanki746@gmail.com'})
                        </span>
                      </div>
                    </div>
                  </div>

                  {editingStep === 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingStep(1);
                        setFormError(null);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-black text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition shrink-0"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back to Choose Product</span>
                    </button>
                  )}
                </div>

                {/* CHOOSE PRODUCT TO EDIT */}
                {editingStep === 1 && (
                  <div className="space-y-3">
                    {onlyHerProducts.length === 0 ? (
                      <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/40 border-2 border-dashed border-amber-300 dark:border-amber-800/60 space-y-3">
                        <Edit3 className="w-10 h-10 mx-auto text-amber-500" />
                        <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                          No products found for your Seller Shop Account ({sellerDetails.shopName || sellerDetails.emailAddress || 'a.k.solanki746@gmail.com'})
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('add')}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                        >
                          + Launch New Product for {sellerDetails.shopName || 'Your Shop'}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {onlyHerProducts.map((p) => {
                          const priceFormatted = (Number(p.price) || 0).toFixed(2);
                          const origFormatted = p.originalPrice ? `$${Number(p.originalPrice).toFixed(2)}` : null;
                          const prodName = p.name || 'Untitled Product';
                          const prodSku = p.websiteSku || p.sku || 'DW-001';
                          const prodImg = p.image || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80';
                          const stock = p.stockCount ?? 0;
                          const photoCount = Array.isArray(p.images) && p.images.length > 0 ? p.images.length : 1;

                          return (
                            <div
                              key={p.id}
                              className="p-3.5 bg-white dark:bg-slate-850 rounded-2xl border-2 border-amber-200/80 dark:border-amber-800/60 hover:border-amber-500 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs transition"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={prodImg}
                                  alt={prodName}
                                  className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                                      {prodName}
                                    </h4>
                                    {p.badge && (
                                      <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold text-[9px] border border-amber-300 dark:border-amber-800">
                                        {p.badge}
                                      </span>
                                    )}
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-[9px] border border-emerald-300 dark:border-emerald-800">
                                      {photoCount} Photo{photoCount > 1 ? 's' : ''}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex-wrap">
                                    <span className="font-mono text-emerald-600 dark:text-emerald-400 font-black">
                                      ${priceFormatted}
                                    </span>
                                    {origFormatted && (
                                      <span className="font-mono line-through text-slate-400 text-[10px]">
                                        {origFormatted}
                                      </span>
                                    )}
                                    <span>•</span>
                                    <span className="font-mono">{prodSku}</span>
                                    <span>•</span>
                                    <span className="uppercase font-semibold">{p.category || 'lifestyle'}</span>
                                    <span>•</span>
                                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                      Stock: {stock}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold mt-0.5">
                                    Seller: {p.shopName || sellerDetails.shopName || 'Official Store'} ({p.sellerEmail || sellerDetails.emailAddress})
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => populateEditFormFromProduct(p)}
                                className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-98 text-white font-black text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-2 shrink-0"
                              >
                                <Edit3 className="w-4 h-4" />
                                <span>Choose to Edit</span>
                                <ArrowRight className="w-4 h-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* EDIT PRODUCT OPTIONS + 🔘 UPDATE PRODUCT BUTTON */}
                {editingStep === 2 && (
                  <form onSubmit={handleUpdateProductSubmit} className="space-y-4">
                    {/* Same-to-Same Active Seller Shop Account Banner */}
                    <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/40 text-xs text-emerald-900 dark:text-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="font-bold flex items-center gap-1.5 flex-wrap">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          <span>Editing Product Under Seller Shop Account:</span>
                          <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white font-extrabold text-[11px]">
                            {sellerDetails.shopName || 'Unconfigured Shop'} ({sellerDetails.emailAddress || 'No Seller Email'})
                          </span>
                        </div>
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                          Edit product options for <strong>{editName || 'Selected Product'}</strong>.
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            fetchSellerAccounts();
                            setIsSellerModalOpen(true);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] uppercase tracking-wider cursor-pointer"
                        >
                          Seller Details ✓
                        </button>
                      </div>
                    </div>

                    {/* Same-to-Same Quick Admin Product Controls: Coupons & Shipment Company */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Coupon Codes Overview Card */}
                      <div className="p-3 rounded-2xl bg-purple-50/80 dark:bg-purple-950/30 border border-purple-200/80 dark:border-purple-800/40 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                            <Ticket className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-xs text-purple-950 dark:text-purple-200">
                                Coupon Codes &amp; Discounts
                              </span>
                              <span className="px-1.5 py-0.2 rounded-full bg-purple-200 dark:bg-purple-800 text-[9px] font-bold text-purple-900 dark:text-purple-100">
                                {coupons.filter((c) => c.isActive).length} Active
                              </span>
                            </div>
                            <p className="text-[10px] text-purple-700 dark:text-purple-300 truncate">
                              Decreases product &amp; cart checkout prices
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsCouponManagerOpen(true)}
                          className="px-2.5 py-1 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-bold tracking-wide uppercase transition shrink-0 cursor-pointer shadow-xs"
                        >
                          + New Coupon
                        </button>
                      </div>

                      {/* Shipment Company Overview Card */}
                      <div className="p-3 rounded-2xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800/40 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0">
                            <Truck className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-xs text-sky-950 dark:text-sky-200 truncate">
                                Carrier: {selectedShippingCompany?.name || 'Blue Dart Express'}
                              </span>
                            </div>
                            <p className="text-[10px] text-sky-700 dark:text-sky-300 truncate">
                              Shipping: ${shippingConfig.standardShippingPrice.toFixed(2)} • Free over ${shippingConfig.freeShippingThreshold.toFixed(0)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsShippingManagerOpen(true)}
                          className="px-2.5 py-1 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-bold tracking-wide uppercase transition shrink-0 cursor-pointer shadow-xs"
                        >
                          Configure
                        </button>
                      </div>
                    </div>

                    {/* Same-to-Same Product Title & Category */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Product Title *
                        </label>
                        <input
                          type="text"
                          required
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="e.g. DoWith Wireless ANC Headphones"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Category *
                        </label>
                        <select
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value as ProductCategory)}
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-amber-500"
                        >
                          {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.emoji} {cat.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Same-to-Same Price, Original Price & Stock Inventory Units */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Price ($) *
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          placeholder="49.99"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Original Price ($) (Optional)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={editOriginalPrice}
                          onChange={(e) => setEditOriginalPrice(e.target.value)}
                          placeholder="69.99"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Stock Inventory Units
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={editStockCount}
                          onChange={(e) => setEditStockCount(e.target.value)}
                          placeholder="25"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>

                    {/* Same-to-Same Website SKU & Badge / Tag */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Website SKU from {websiteUrl}
                        </label>
                        <input
                          type="text"
                          value={editWebsiteSku}
                          onChange={(e) => setEditWebsiteSku(e.target.value)}
                          placeholder="DOWITH-COM-PROD-01"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none font-mono focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Badge / Tag (e.g. Best Seller, In Stock)
                        </label>
                        <input
                          type="text"
                          value={editBadge}
                          onChange={(e) => setEditBadge(e.target.value)}
                          placeholder="Website Exclusive"
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>

                    {/* Same-to-Same ProductPhotoUploader */}
                    <ProductPhotoUploader
                      image={editImage}
                      images={editImages}
                      onChange={(img, allImgs) => {
                        setEditImage(img);
                        setEditImages(allImgs || (img ? [img] : []));
                      }}
                      onClear={() => {
                        setEditImage('');
                        setEditImages([]);
                      }}
                    />

                    {/* Same-to-Same Description */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Description
                      </label>
                      <textarea
                        rows={2}
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        placeholder={`Official physical product details from ${websiteUrl}...`}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-amber-500"
                      />
                    </div>

                    {/* Same-to-Same Key Features */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Key Features (One feature per line)
                      </label>
                      <textarea
                        rows={2}
                        value={editFeatures}
                        onChange={(e) => setEditFeatures(e.target.value)}
                        placeholder={`Direct inventory from ${websiteUrl}\nFull Manufacturer Guarantee`}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-amber-500"
                      />
                    </div>

                    {/* BOTTOM BUTTON: 🔘 UPDATE PRODUCT */}
                    <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStep(1);
                          setFormError(null);
                        }}
                        className="px-4 py-3.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Back to Her Products List</span>
                      </button>

                      <button
                        type="submit"
                        disabled={isUpdatingProduct}
                        className="flex-1 py-3.5 px-5 rounded-xl bg-gradient-to-r from-amber-600 via-orange-600 to-emerald-600 hover:from-amber-700 hover:via-orange-700 hover:to-emerald-700 active:scale-98 text-white font-black text-xs sm:text-sm shadow-lg transition cursor-pointer flex items-center justify-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isUpdatingProduct ? 'Updating Product...' : '🔘 Update Product'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })()}

          {/* TAB 2: CURRENT PRODUCTS LIST */}
          {activeTab === 'manage' && (() => {
            const activeSellerEmailNorm = (sellerDetails.emailAddress || '').trim().toLowerCase();
            const mySellerProducts = products.filter((p) => {
              const pEmail = (p.sellerEmail || 'a.k.solanki746@gmail.com').trim().toLowerCase();
              return !activeSellerEmailNorm || pEmail === activeSellerEmailNorm;
            });
            const displayedProducts = filterOnlyActiveSeller ? mySellerProducts : products;

            return (
              <div className="space-y-3">
                <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Store className="w-4 h-4 text-indigo-500" />
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      Active Seller Shop: <span className="text-indigo-600 dark:text-indigo-400">{sellerDetails.shopName || 'Official Store'}</span> ({sellerDetails.emailAddress || 'N/A'})
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFilterOnlyActiveSeller(true)}
                      className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer ${
                        filterOnlyActiveSeller
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      Only This Seller's Products ({mySellerProducts.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterOnlyActiveSeller(false)}
                      className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer ${
                        !filterOnlyActiveSeller
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      All Store Products ({products.length})
                    </button>
                  </div>
                </div>

                {displayedProducts.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/40 border-2 border-dashed border-slate-200 dark:border-slate-800 space-y-3">
                    <ShoppingBag className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600" />
                    <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      No products launched for {filterOnlyActiveSeller ? (sellerDetails.shopName || sellerDetails.emailAddress || 'this Seller Shop Account') : 'the store'}
                    </div>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      Click <strong>"+ Add New Products"</strong> to launch products under this Seller Shop Account.
                    </p>
                    <div className="flex justify-center gap-2 pt-2">
                      <button
                        onClick={() => setActiveTab('add')}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                      >
                        + Launch Product for {sellerDetails.shopName || 'This Seller'}
                      </button>
                      <button
                        onClick={resetToWebsiteProducts}
                        className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
                      >
                        Refresh from Server
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {displayedProducts.map((p) => {
                      const priceFormatted = (Number(p.price) || 0).toFixed(2);
                      const prodName = p.name || 'Untitled Product';
                      const prodSku = p.websiteSku || p.sku || 'DW-001';
                      const prodImg = p.image || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80';
                      const stock = p.stockCount ?? 0;
                      const prodSellerShop = p.shopName || sellerDetails.shopName || 'DoWith Official Store';
                      const prodSellerEmail = p.sellerEmail || sellerDetails.emailAddress || 'a.k.solanki746@gmail.com';
                      const isHerOwnProduct =
                        prodSellerEmail.trim().toLowerCase() ===
                        (sellerDetails.emailAddress || 'a.k.solanki746@gmail.com').trim().toLowerCase();
                      return (
                        <div
                          key={p.id}
                          className="p-3 bg-white dark:bg-slate-850 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 shadow-xs hover:border-emerald-300 transition"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img src={prodImg} alt={prodName} className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-100 dark:border-slate-700" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-bold text-slate-900 dark:text-white truncate">{prodName}</h4>
                                <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-[9px] border border-indigo-300 dark:border-indigo-800">
                                  Seller: {prodSellerShop} ({prodSellerEmail})
                                </span>
                                {Array.isArray(p.images) && p.images.length > 1 && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-[9px] shrink-0 border border-emerald-300 dark:border-emerald-800">
                                    {p.images.length} Photos
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">${priceFormatted}</span>
                                <span>•</span>
                                <span className="font-mono">{prodSku}</span>
                                <span>•</span>
                                <span className="uppercase">{p.category || 'general'}</span>
                                <span>•</span>
                                <span className="text-emerald-600">{stock} in stock</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {isHerOwnProduct && (
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTab('edit_products');
                                  populateEditFormFromProduct(p);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                                title="Edit Your Seller Product (Page 2 📃)"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit Product</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id)}
                              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs ${
                                confirmDeleteId === p.id
                                  ? 'bg-rose-600 text-white animate-pulse'
                                  : 'bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 dark:border-rose-800 dark:bg-rose-950/40'
                              }`}
                              title={confirmDeleteId === p.id ? 'Click again to permanently delete' : 'Delete Product from Store'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{confirmDeleteId === p.id ? 'Confirm Delete?' : 'Delete Product'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs">
          <span className="text-slate-500">
            Total active catalog: <strong>{products.length}</strong> items in database
          </span>
          <button
            onClick={() => setIsProductManagerOpen(false)}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};
