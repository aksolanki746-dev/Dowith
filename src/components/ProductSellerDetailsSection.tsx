import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useShopping } from '../context/ShoppingContext';
import { useLanguage } from '../context/LanguageContext';
import { Product } from '../types/shopping';
import {
  ShieldCheck,
  ShieldAlert,
  Store,
  Users,
  Package,
  Check,
  UserPlus,
  MapPin,
  Mail,
  Truck,
  X,
  ChevronRight,
  Lock,
  ShoppingBag
} from 'lucide-react';

interface ProductSellerDetailsSectionProps {
  product: Product;
  compact?: boolean;
}

export const ProductSellerDetailsSection: React.FC<ProductSellerDetailsSectionProps> = ({
  product,
  compact = false
}) => {
  const {
    products,
    sellerDetails,
    sellerAccounts,
    shopFollowInfo,
    toggleFollowShop,
    isProductSellerVerified,
    verifySellerAccount,
    isAdminAuthenticated,
    setIsPinModalOpen,
    setSelectedProduct,
    addToCart
  } = useShopping();
  const { t } = useLanguage();

  const [isSellerModalOpen, setIsSellerModalOpen] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const isVerified = isProductSellerVerified(product);

  // Resolve seller profile & email for this product
  const matchedSeller = useMemo(() => {
    const pEmail = (product.sellerEmail || '').trim().toLowerCase();
    const pShop = (product.shopName || '').trim().toLowerCase();
    if (pEmail) {
      const found = sellerAccounts.find(
        (acc) => acc.emailAddress?.trim().toLowerCase() === pEmail
      );
      if (found) return found;
    }
    if (pShop) {
      const foundByShop = sellerAccounts.find(
        (acc) => acc.shopName?.trim().toLowerCase() === pShop
      );
      if (foundByShop) return foundByShop;
    }
    return sellerDetails;
  }, [product.sellerEmail, product.shopName, sellerAccounts, sellerDetails]);

  const sellerShopName =
    product.shopName ||
    matchedSeller?.shopName ||
    shopFollowInfo.shopName ||
    t('sellerShop') ||
    'DoWith Official Store';

  const sellerEmail =
    product.sellerEmail ||
    matchedSeller?.emailAddress ||
    sellerDetails.emailAddress ||
    'a.k.solanki746@gmail.com';

  const sellerLocation =
    matchedSeller?.sellerLocation ||
    sellerDetails.sellerLocation ||
    'India';

  const sellerShipping =
    matchedSeller?.shippingDetails ||
    sellerDetails.shippingDetails ||
    'Express Courier with Live Tracking';

  // Count and list all products belonging to this seller
  const sellerProducts = useMemo(() => {
    const targetEmail = sellerEmail.trim().toLowerCase();
    const targetShop = sellerShopName.trim().toLowerCase();
    const matched = products.filter((p) => {
      const pEmail = (p.sellerEmail || '').trim().toLowerCase();
      const pShop = (p.shopName || '').trim().toLowerCase();
      if (pEmail && targetEmail && pEmail === targetEmail) return true;
      if (pShop && targetShop && pShop === targetShop) return true;
      if (!pEmail && !pShop) return true;
      return false;
    });
    return matched.length > 0 ? matched : [product];
  }, [products, sellerEmail, sellerShopName, product]);

  const followerCount = shopFollowInfo.followerCount ?? 0;
  const isFollowing = Boolean(shopFollowInfo.isFollowing);

  const handleAdminToggleVerify = async (nextVerified: boolean) => {
    setIsVerifying(true);
    setStatusFeedback(null);
    try {
      const res = await verifySellerAccount(sellerEmail, nextVerified);
      if (res.success) {
        setStatusFeedback(
          nextVerified
            ? `✅ ${sellerShopName} is now Verified by Admin!`
            : `⚠️ ${sellerShopName} marked as Unverified by Admin.`
        );
      } else {
        setStatusFeedback(res.error || 'Could not update verification status.');
      }
    } catch {
      setStatusFeedback('Failed to update seller verification status.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div
      className={compact ? 'pt-2 border-t border-slate-100 dark:border-slate-850 space-y-1.5' : 'pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2'}
      onClick={(e) => e.stopPropagation()}
    >
      {/* 1. TOP MESSAGE BANNER: "Not Verified Seller Yet by Admin" / "Admin Verified Seller" (Clickable to open Seller Detail's) */}
      {isVerified ? (
        <button
          type="button"
          onClick={() => setIsSellerModalOpen(true)}
          className={`w-full text-left rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-700 hover:border-emerald-500 flex items-center justify-between gap-1.5 text-emerald-800 dark:text-emerald-300 shadow-2xs transition cursor-pointer ${
            compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
          }`}
          title="Click to view Seller Detail's (Followers, Products & Admin Verification)"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <ShieldCheck className={compact ? 'w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0' : 'w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0'} />
            <span className={`${compact ? 'text-[9.5px]' : 'text-[11px]'} font-black uppercase tracking-tight truncate`}>
              Admin Verified Seller
            </span>
          </div>
          <span className="px-1.5 py-0.5 rounded-md bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-[9px] font-black shrink-0 flex items-center gap-0.5">
            <span>👇🏻 Seller Detail&apos;s</span>
            <ChevronRight className="w-3 h-3" />
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsSellerModalOpen(true)}
          className={`w-full text-left rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 hover:border-amber-500 flex items-center justify-between gap-1.5 text-amber-800 dark:text-amber-300 shadow-2xs transition cursor-pointer ${
            compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
          }`}
          title="Click to view Seller Detail's (Followers, Products & Verify / Unverified by Admin)"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <ShieldAlert className={compact ? 'w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0' : 'w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0'} />
            <span className={`${compact ? 'text-[9px]' : 'text-[10.5px]'} font-black uppercase tracking-tight leading-tight truncate`}>
              Not Verified Seller Yet by Admin
            </span>
          </div>
          <span className="px-1.5 py-0.5 rounded-md bg-amber-600/15 text-amber-800 dark:text-amber-200 text-[9px] font-black shrink-0 flex items-center gap-0.5">
            <span>👇🏻 Details</span>
            <ChevronRight className="w-3 h-3" />
          </span>
        </button>
      )}

      {/* 2. BELOW 👇🏻 OF THAT: SELLER DETAIL'S CARD (Shows Followers, Products, Verify / Unverified by Admin) */}
      <div
        className={`rounded-xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 ${
          compact ? 'p-1.5 space-y-1.5' : 'p-2.5 space-y-2'
        }`}
      >
        {/* Header Row: Seller Detail's Title + Shop Name + Follow Button */}
        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => setIsSellerModalOpen(true)}
            className="flex items-center gap-1.5 min-w-0 text-left group cursor-pointer"
            title="Open Full Seller Detail's"
          >
            <div
              className={`${
                compact ? 'w-6 h-6 rounded-md' : 'w-7 h-7 rounded-lg'
              } bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0`}
            >
              <Store className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <span className="text-[9px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  👇🏻 Seller Detail&apos;s
                </span>
              </div>
              <div className="flex items-center gap-1">
                <p
                  className={`${
                    compact ? 'text-[10px]' : 'text-[11px]'
                  } font-extrabold text-slate-900 dark:text-slate-100 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition`}
                >
                  {sellerShopName}
                </p>
                {isVerified ? (
                  <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <ShieldAlert className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                )}
              </div>
            </div>
          </button>

          {/* Follow / Following Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFollowShop();
            }}
            className={`${
              compact ? 'px-2 py-1 text-[9.5px]' : 'px-2.5 py-1 text-[11px]'
            } rounded-lg font-bold transition flex items-center gap-1 shrink-0 shadow-2xs cursor-pointer active:scale-95 ${
              isFollowing
                ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-200'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
            title={isFollowing ? t('following') : t('followShop')}
          >
            {isFollowing ? (
              <>
                <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>{t('following')}</span>
              </>
            ) : (
              <>
                <UserPlus className="w-3 h-3" />
                <span>{compact ? `+ ${t('follow')}` : t('followShop')}</span>
              </>
            )}
          </button>
        </div>

        {/* 3 Metrics Row: 1) Her Followers  2) Her Products  3) Verify / Unverified by Admin */}
        <div
          onClick={() => setIsSellerModalOpen(true)}
          className="grid grid-cols-3 gap-1 pt-1 border-t border-slate-200/70 dark:border-slate-800/80 cursor-pointer"
          title="Click to inspect Seller Followers, Products & Admin Verification"
        >
          {/* Metric 1: Followers */}
          <div className="px-1.5 py-1 rounded-lg bg-white dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 flex flex-col items-center justify-center text-center">
            <div className="flex items-center gap-1 text-purple-600 dark:text-purple-400">
              <Users className="w-3 h-3 shrink-0" />
              <span className={`${compact ? 'text-[10px]' : 'text-[11px]'} font-black`}>
                {followerCount.toLocaleString()}
              </span>
            </div>
            <span className="text-[8.5px] font-bold uppercase tracking-tight text-slate-500 dark:text-slate-400">
              {followerCount === 1 ? 'Follower' : 'Followers'}
            </span>
          </div>

          {/* Metric 2: Products */}
          <div className="px-1.5 py-1 rounded-lg bg-white dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 flex flex-col items-center justify-center text-center">
            <div className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
              <Package className="w-3 h-3 shrink-0" />
              <span className={`${compact ? 'text-[10px]' : 'text-[11px]'} font-black`}>
                {sellerProducts.length}
              </span>
            </div>
            <span className="text-[8.5px] font-bold uppercase tracking-tight text-slate-500 dark:text-slate-400">
              {sellerProducts.length === 1 ? 'Product' : 'Products'}
            </span>
          </div>

          {/* Metric 3: Verify / Unverified by Admin */}
          <div
            className={`px-1.5 py-1 rounded-lg border flex flex-col items-center justify-center text-center ${
              isVerified
                ? 'bg-emerald-50/90 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-50/90 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300'
            }`}
          >
            <div className="flex items-center gap-0.5">
              {isVerified ? (
                <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <ShieldAlert className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
              )}
              <span className={`${compact ? 'text-[9px]' : 'text-[10px]'} font-black uppercase truncate`}>
                {isVerified ? 'Verified' : 'Unverified'}
              </span>
            </div>
            <span className="text-[8px] font-bold uppercase tracking-tight opacity-85">
              by Admin
            </span>
          </div>
        </div>
      </div>

      {/* 3. FULL SELLER DETAIL'S MODAL (Opened when clicking "Not Verified Seller Yet by Admin" or "👇🏻 Seller Detail's") */}
      {isSellerModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto animate-in fade-in duration-150"
            onClick={() => setIsSellerModalOpen(false)}
          >
            <div
              className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border-2 border-indigo-500/50 overflow-hidden flex flex-col max-h-[90vh]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="p-5 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white flex items-center justify-between gap-3 border-b border-slate-800">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center text-white font-black text-lg shrink-0">
                    {sellerShopName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 text-[10px] font-black uppercase tracking-wider">
                        👇🏻 Seller Detail&apos;s
                      </span>
                      {isVerified ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[10px] font-black uppercase flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                          Verified by Admin
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[10px] font-black uppercase flex items-center gap-1">
                          <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                          Not Verified Seller Yet by Admin
                        </span>
                      )}
                    </div>
                    <h3 className="font-black text-base sm:text-lg text-white truncate mt-1">
                      {sellerShopName}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsSellerModalOpen(false)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 overflow-y-auto space-y-5 flex-1 text-xs text-slate-700 dark:text-slate-200">
                {/* 3 Big Summary Cards: 1. Followers, 2. Products, 3. Verify / Unverified by Admin */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Card 1: Her Followers */}
                  <div className="p-4 rounded-2xl bg-purple-50/80 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/70 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 dark:text-purple-300">
                        1. Seller Followers
                      </span>
                      <Users className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div>
                      <div className="text-2xl font-black text-slate-900 dark:text-white">
                        {followerCount.toLocaleString()}
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Real logged-in users following this seller
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFollowShop()}
                      className={`w-full py-2 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        isFollowing
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-purple-600 hover:bg-purple-700 text-white'
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Following Seller</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>+ Follow Seller</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Card 2: Her Products */}
                  <div className="p-4 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/70 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                        2. Seller Products
                      </span>
                      <Package className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div>
                      <div className="text-2xl font-black text-slate-900 dark:text-white">
                        {sellerProducts.length}
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Total live products by {sellerShopName}
                      </p>
                    </div>
                    <div className="px-2.5 py-1.5 rounded-xl bg-indigo-600/10 text-indigo-700 dark:text-indigo-300 font-bold text-[10px] text-center">
                      All {sellerProducts.length} Products Listed Below 👇🏻
                    </div>
                  </div>

                  {/* Card 3: Verify / Unverified by Admin */}
                  <div
                    className={`p-4 rounded-2xl border flex flex-col justify-between gap-2 ${
                      isVerified
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                        : 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-[10px] font-black uppercase tracking-wider ${
                          isVerified
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        3. Admin Verification
                      </span>
                      {isVerified ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      )}
                    </div>
                    <div>
                      <div
                        className={`text-sm font-black uppercase ${
                          isVerified
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {isVerified ? '✅ Verified by Admin' : '⚠️ Unverified by Admin'}
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {isVerified
                          ? 'Seller identity & shipping verified by Admin'
                          : 'Not Verified Seller Yet by Admin'}
                      </p>
                    </div>

                    {isAdminAuthenticated ? (
                      <button
                        type="button"
                        disabled={isVerifying}
                        onClick={() => handleAdminToggleVerify(!isVerified)}
                        className={`w-full py-2 px-3 rounded-xl font-black text-[11px] transition cursor-pointer ${
                          isVerified
                            ? 'bg-amber-600 hover:bg-amber-700 text-white'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        {isVerifying
                          ? 'Updating...'
                          : isVerified
                          ? 'Mark Unverified by Admin'
                          : '✓ Verify Seller by Admin'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setIsSellerModalOpen(false);
                          setIsPinModalOpen(true);
                        }}
                        className="w-full py-1.5 px-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-indigo-600 text-white font-bold text-[10px] flex items-center justify-center gap-1 transition cursor-pointer"
                      >
                        <Lock className="w-3 h-3" />
                        <span>Admin Verify / Unverify (PIN)</span>
                      </button>
                    )}
                  </div>
                </div>

                {statusFeedback && (
                  <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-300 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 font-bold text-xs">
                    {statusFeedback}
                  </div>
                )}

                {/* Seller Profile Info Box */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-indigo-500 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[9px] font-bold uppercase text-slate-400 block">
                        Seller Location
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-100 truncate block">
                        {sellerLocation}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-indigo-500 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[9px] font-bold uppercase text-slate-400 block">
                        Seller Account
                      </span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-100 truncate block">
                        {sellerEmail}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-indigo-500 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[9px] font-bold uppercase text-slate-400 block">
                        Shipping &amp; Dispatch
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-100 truncate block">
                        {sellerShipping}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Seller's Products List */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-black text-xs uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                      <ShoppingBag className="w-4 h-4 text-indigo-500" />
                      <span>
                        Products by {sellerShopName} ({sellerProducts.length})
                      </span>
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                    {sellerProducts.map((sp) => {
                      const spImg =
                        (Array.isArray(sp.images) && sp.images[0]) || sp.image;
                      return (
                        <div
                          key={sp.id}
                          className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={spImg}
                              alt={sp.name}
                              className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-xs text-slate-900 dark:text-white truncate">
                                {sp.name}
                              </p>
                              <p className="text-[11px] font-black text-indigo-600 dark:text-indigo-400">
                                ${Number(sp.price || 0).toFixed(2)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setIsSellerModalOpen(false);
                                setSelectedProduct(sp);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-[10px] font-bold cursor-pointer"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => addToCart(sp, 1, 'web')}
                              className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold cursor-pointer"
                            >
                              + Cart
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  Status:{' '}
                  <strong className={isVerified ? 'text-emerald-600' : 'text-amber-600'}>
                    {isVerified ? 'Verified by Admin ✓' : 'Not Verified Seller Yet by Admin'}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => setIsSellerModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:opacity-90 text-white font-bold text-xs cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
