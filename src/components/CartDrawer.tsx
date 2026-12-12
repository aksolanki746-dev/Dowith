import React, { useState } from 'react';
import { useShopping } from '../context/ShoppingContext';
import { useLanguage } from '../context/LanguageContext';
import {
  X,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ArrowLeftRight,
  Tag,
  Check,
  ShieldCheck,
  Globe,
  Smartphone,
  Ticket,
  Search,
  Receipt,
  Percent
} from 'lucide-react';

export const CartDrawer: React.FC = () => {
  const { t } = useLanguage();
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    removeFromCart,
    updateQuantity,
    clearCart,
    cartSubtotal,
    cartTotal,
    promoDiscount,
    activePromoCode,
    activeCoupon,
    coupons,
    taxConfig,
    applyPromoCode,
    removePromoCode,
    setIsCheckoutOpen,
    syncConfig
  } = useShopping();

  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  if (!isCartOpen) return null;

  const handlePromoSearchChange = (rawValue: string) => {
    const upper = rawValue.toUpperCase();
    setPromoInput(upper);
    const clean = upper.trim();

    if (!clean) {
      setPromoFeedback(null);
      return;
    }

    const matched = activeCouponsList.find((c) => c.code.trim().toUpperCase() === clean);
    if (matched) {
      const ok = applyPromoCode(matched.code);
      if (ok) {
        setPromoFeedback({
          type: 'success',
          message: `Coupon "${matched.code}" matched and applied automatically!`
        });
      } else {
        let reason = `Coupon "${matched.code}" could not be applied.`;
        if (matched.minOrderValue && cartSubtotal < matched.minOrderValue) {
          reason = `Coupon "${matched.code}" requires minimum order of $${matched.minOrderValue.toFixed(2)}.`;
        } else if (matched.expiryDate) {
          reason = `Coupon "${matched.code}" is expired.`;
        }
        setPromoFeedback({
          type: 'error',
          message: reason
        });
      }
    } else {
      if (verifiedActiveCoupon && verifiedActiveCoupon.code.toUpperCase() !== clean) {
        removePromoCode();
      }
      setPromoFeedback({
        type: 'error',
        message: 'No matching coupon code found — coupon not applied.'
      });
    }
  };

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    handlePromoSearchChange(promoInput);
  };

  const freeShippingThreshold = 100;
  const progressToFreeShipping = Math.min(100, (cartSubtotal / freeShippingThreshold) * 100);

  const activeCouponsList = (coupons || []).filter((c) => c.isActive);
  const verifiedActiveCoupon = activeCoupon
    ? activeCouponsList.find(
        (c) => c.id === activeCoupon.id || c.code.toUpperCase() === activeCoupon.code.toUpperCase()
      ) || null
    : activePromoCode
    ? activeCouponsList.find((c) => c.code.toUpperCase() === activePromoCode.toUpperCase()) || null
    : null;

  const adminDiscountRate = Number(taxConfig?.defaultDiscountRate ?? 10);
  const adminDiscountAmount = Number(((cartSubtotal * adminDiscountRate) / 100).toFixed(2));
  const couponDiscountAmount = verifiedActiveCoupon ? Number(promoDiscount.toFixed(2)) : 0;
  const totalDiscountAmount = Number((adminDiscountAmount + couponDiscountAmount).toFixed(2));

  const taxRate = Number(taxConfig?.defaultRate) || 0;
  const taxableSubtotal = Math.max(0, Number((cartSubtotal - totalDiscountAmount).toFixed(2)));
  const taxAmount = Number(((taxableSubtotal * taxRate) / 100).toFixed(2));
  const shippingFee = cartSubtotal >= freeShippingThreshold ? 0 : 4.99;
  const finalTotal = Number((taxableSubtotal + taxAmount + shippingFee).toFixed(2));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800 animate-in slide-in-from-right duration-300">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-slate-900 dark:text-white">{t('yourShoppingCart')}</h3>
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300 text-xs font-bold">
                  {cart.reduce((s, i) => s + i.quantity, 0)} {t('items')}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                <ArrowLeftRight className="w-3 h-3" />
                <span>{t('synchronizedWith')} {syncConfig.websiteUrl}</span>
              </div>
            </div>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        <div className="px-5 py-3 bg-indigo-50/60 dark:bg-indigo-950/20 border-b border-indigo-100/60 dark:border-indigo-900/40 text-xs">
          <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-950 dark:text-indigo-200 mb-1.5">
            {progressToFreeShipping >= 100 ? (
              <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> {t('freeDeliveryUnlocked')}
              </span>
            ) : (
              <span>${(freeShippingThreshold - cartSubtotal).toFixed(2)} — <strong>{t('addMoreForFreeDelivery')}</strong></span>
            )}
            <span>{Math.round(progressToFreeShipping)}%</span>
          </div>
          <div className="w-full h-1.5 bg-indigo-200/60 dark:bg-indigo-900/50 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all duration-300"
              style={{ width: `${progressToFreeShipping}%` }}
            />
          </div>
        </div>

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500">
              <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3 text-slate-400">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm">{t('cartEmpty')}</h4>
              <p className="text-xs text-slate-500 max-w-xs mt-1 mb-4">
                {t('cartEmptyDesc')}
              </p>
              <button
                onClick={() => setIsCartOpen(false)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-black transition cursor-pointer"
              >
                {t('browseProducts')}
              </button>
            </div>
          ) : (
            <>
              {cart.map((item) => (
                <div
                  key={item.product.id}
                  className="flex gap-3 p-3 rounded-2xl bg-white dark:bg-slate-855 border border-slate-200/80 dark:border-slate-800 shadow-xs relative group"
                >
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="w-18 h-18 rounded-xl object-cover shrink-0 border border-slate-100 dark:border-slate-800"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                          {item.product.name}
                        </h4>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="text-slate-400 hover:text-rose-500 p-0.5 transition"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Origin Badge */}
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {item.addedFrom === 'web' ? (
                            <>
                              <Globe className="w-2.5 h-2.5 text-cyan-600" />
                              <span>via dowith.com.free</span>
                            </>
                          ) : (
                            <>
                              <Smartphone className="w-2.5 h-2.5 text-indigo-600" />
                              <span>via Mobile App</span>
                            </>
                          )}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {item.product.sku}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span className="font-bold text-xs text-slate-900 dark:text-white">
                        ${(item.product.price * item.quantity).toFixed(2)}
                      </span>

                      {/* Quantity Controls */}
                      <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-700 rounded-lg p-0.5 bg-slate-50 dark:bg-slate-800">
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1, 'mobile_app')}
                          className="w-5 h-5 flex items-center justify-center rounded text-slate-600 hover:bg-white dark:hover:bg-slate-700 transition"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1, 'mobile_app')}
                          className="w-5 h-5 flex items-center justify-center rounded text-slate-600 hover:bg-white dark:hover:bg-slate-700 transition"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <div className="pt-2 flex justify-between items-center text-xs">
                <button
                  onClick={() => clearCart('mobile_app')}
                  className="text-slate-400 hover:text-rose-500 flex items-center gap-1 text-[11px] transition"
                >
                  <Trash2 className="w-3 h-3" /> {t('clearCart')}
                </button>
                <span className="text-[11px] text-slate-400">
                  {t('autoSynced')}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Footer & Checkout */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 space-y-3">
            
            {/* Coupon Search Bar ONLY (Coupons hidden; exact match auto-applies) */}
            <div className="space-y-2">
              <form onSubmit={handleApplyPromo} className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => handlePromoSearchChange(e.target.value)}
                  placeholder={t('couponSearchPlaceholder')}
                  className="w-full pl-8 pr-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 rounded-xl outline-none uppercase font-mono"
                />
              </form>
            </div>

            {verifiedActiveCoupon && (
              <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                <span>Coupon &apos;{verifiedActiveCoupon.code}&apos; (-${couponDiscountAmount.toFixed(2)})</span>
                <button
                  type="button"
                  onClick={() => {
                    removePromoCode();
                    setPromoInput('');
                    setPromoFeedback(null);
                  }}
                  className="text-[11px] font-bold text-rose-500 hover:text-rose-600 cursor-pointer"
                >
                  {t('remove')}
                </button>
              </div>
            )}

            {promoFeedback && promoFeedback.type === 'error' && (
              <div className="text-[11px] text-rose-500 font-medium">
                {promoFeedback.message}
              </div>
            )}

            {/* Check Amount Breakdown (All Including Inc: Discount, Coupon & Tax) */}
            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200/80 dark:border-slate-800">
              <div className="flex justify-between">
                <span>{t('productPrice')}</span>
                <span className="font-semibold text-slate-900 dark:text-white">${cartSubtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                <span className="flex items-center gap-1">
                  <Percent className="w-3 h-3" />
                  <span>{t('discount')} ({adminDiscountRate}% Inc. 🆕)</span>
                </span>
                <span>-${adminDiscountAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-purple-600 dark:text-purple-400 font-semibold">
                <span className="flex items-center gap-1">
                  <Ticket className="w-3 h-3" />
                  <span>{t('couponApplying')} ({verifiedActiveCoupon?.code || t('none')})</span>
                </span>
                <span>-${couponDiscountAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-amber-700 dark:text-amber-300 font-semibold">
                <span className="flex items-center gap-1">
                  <Receipt className="w-3 h-3 text-amber-500" />
                  <span>{t('taxGst')} ({taxRate}% Inc. 🆕)</span>
                </span>
                <span>+${taxAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>{t('shippingCod')}</span>
                <span className="text-emerald-600 font-semibold">
                  {shippingFee === 0 ? `${t('freeLabel')} ($0.00)` : `+$${shippingFee.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-800">
                <span>{t('totalCheckAmount')}</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-black">
                  ${finalTotal.toFixed(2)}
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                setIsCartOpen(false);
                setIsCheckoutOpen(true);
              }}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white text-sm font-bold shadow-lg transition cursor-pointer"
            >
              <span>{t('proceedToCod')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-2 text-[10px] text-slate-400 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>{t('encryptedSync')}</span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
