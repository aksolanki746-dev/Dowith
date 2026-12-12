import React, { useState } from 'react';
import { useShopping } from '../context/ShoppingContext';
import {
  X,
  Ticket,
  Plus,
  Trash2,
  CheckCircle2,
  Copy,
  Check,
  Percent,
  DollarSign,
  AlertCircle,
  Tag,
  Sparkles,
  Layers,
  ArrowRight,
  Calculator,
  ShieldCheck,
  Calendar,
  Clock
} from 'lucide-react';
import { CouponCode } from '../types/shopping';

export const CouponManagerModal: React.FC = () => {
  const {
    isCouponManagerOpen,
    setIsCouponManagerOpen,
    coupons,
    createCoupon,
    updateCoupon,
    deleteCoupon,
    activeCoupon,
    applyPromoCode
  } = useShopping();

  const [activeTab, setActiveTab] = useState<'create' | 'list'>('create');

  // Form State
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('30');
  const [minOrderValue, setMinOrderValue] = useState('0');
  const [maxDiscount, setMaxDiscount] = useState('');
  const [category, setCategory] = useState<any>('all');
  const [expiryDate, setExpiryDate] = useState('2026-12-31');
  const [isActive, setIsActive] = useState(true);

  // Price Decrease Simulator
  const [simProductPrice, setSimProductPrice] = useState('100');

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  if (!isCouponManagerOpen) return null;

  // Code generator helper
  const handleGenerateCode = () => {
    const prefixes = ['MEGA', 'SUPER', 'SAVE', 'DEAL', 'DROP', 'FESTIVE', 'VIP', 'FLASH'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const val = discountValue ? Math.round(Number(discountValue)) : 30;
    const generated = `${prefix}${val}`;
    setCode(generated);
  };

  const handleCopy = (couponCode: string) => {
    navigator.clipboard.writeText(couponCode);
    setCopiedCode(couponCode);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      setErrorMsg('Please enter a coupon code.');
      return;
    }

    const val = parseFloat(discountValue);
    if (isNaN(val) || val <= 0) {
      setErrorMsg('Please enter a valid discount value greater than 0.');
      return;
    }

    if (discountType === 'percentage' && val > 100) {
      setErrorMsg('Percentage discount cannot exceed 100%.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createCoupon({
        code: cleanCode,
        description: description.trim() || `${val}${discountType === 'percentage' ? '%' : '$'} Price Decrease Discount`,
        discountType,
        discountValue: val,
        minOrderValue: minOrderValue ? parseFloat(minOrderValue) : 0,
        maxDiscount: maxDiscount ? parseFloat(maxDiscount) : undefined,
        category,
        expiryDate: expiryDate ? expiryDate : undefined,
        isActive
      });

      if (res.success) {
        setSuccessMsg(`Coupon code "${cleanCode}" created successfully and ready to decrease product prices!`);
        setCode('');
        setDescription('');
        setActiveTab('list');
      } else {
        setErrorMsg(res.error || 'Failed to create coupon code.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred while creating coupon.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Price simulator calculations
  const parsedPrice = parseFloat(simProductPrice) || 0;
  const parsedVal = parseFloat(discountValue) || 0;
  let simulatedSavings = 0;
  if (discountType === 'percentage') {
    simulatedSavings = (parsedPrice * parsedVal) / 100;
    if (maxDiscount && simulatedSavings > parseFloat(maxDiscount)) {
      simulatedSavings = parseFloat(maxDiscount);
    }
  } else {
    simulatedSavings = Math.min(parsedVal, parsedPrice);
  }
  const simulatedFinalPrice = Math.max(0, parsedPrice - simulatedSavings);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-purple-950 via-slate-900 to-indigo-950 text-white flex items-center justify-between border-b border-purple-800/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-600/30 border border-purple-400/40 flex items-center justify-center text-purple-300 shadow-inner">
              <Ticket className="w-5 h-5 text-purple-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white tracking-tight">Admin Coupon Codes System</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/30 text-purple-200 border border-purple-400/30">
                  {coupons.filter(c => c.isActive).length} Active Discounts
                </span>
              </div>
              <p className="text-xs text-purple-200/70">
                Create & configure promo codes to decrease product and checkout prices
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsCouponManagerOpen(false)}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center justify-between px-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-xs font-semibold">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('create')}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'create'
                  ? 'border-purple-600 text-purple-600 dark:text-purple-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Plus className="w-3.5 h-3.5 text-purple-500" />
              <span>+ Make New Coupon Code</span>
            </button>
            <button
              onClick={() => setActiveTab('list')}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'list'
                  ? 'border-purple-600 text-purple-600 dark:text-purple-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>All Coupon Codes ({coupons.length})</span>
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-1 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Storefront & Cart Instant Sync</span>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 text-xs text-slate-700 dark:text-slate-200">
          
          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 font-medium text-xs flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-medium text-xs flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* TAB 1: CREATE NEW COUPON */}
          {activeTab === 'create' && (
            <form onSubmit={handleFormSubmit} className="space-y-4">
              
              {/* Highlight Banner */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-500/10 via-indigo-500/10 to-transparent border border-purple-500/20 flex items-start gap-3">
                <div className="p-2 rounded-xl bg-purple-500/20 text-purple-600 dark:text-purple-300 shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white">Product Price Reduction Engine</h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                    Create promo codes to instantly discount product prices. Enter a percentage or flat discount amount below.
                  </p>
                </div>
              </div>

              {/* Coupon Code & Generator */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      Coupon Code *
                    </label>
                    <button
                      type="button"
                      onClick={handleGenerateCode}
                      className="text-[10px] text-purple-600 dark:text-purple-400 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Auto-Generate</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="e.g. MEGA50, SUPERDROP, SAVE30"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 uppercase font-mono font-bold tracking-wider"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Promo Description
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. 50% Huge Discount to drop prices ultra low"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* Discount Type & Value */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Discount Type *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDiscountType('percentage')}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        discountType === 'percentage'
                          ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-300 font-bold'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Percent className="w-3.5 h-3.5" />
                      <span>Percentage (% OFF)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscountType('fixed')}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        discountType === 'fixed'
                          ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-300 font-bold'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <DollarSign className="w-3.5 h-3.5" />
                      <span>Flat Amount ($ / ₹ OFF)</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Discount Value ({discountType === 'percentage' ? '%' : '$'}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={discountType === 'percentage' ? 100 : 9999}
                    step="any"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    placeholder={discountType === 'percentage' ? 'e.g. 50 (for 50% OFF)' : 'e.g. 25 (for $25 OFF)'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 font-semibold"
                  />
                  {/* Quick Preset Buttons */}
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {discountType === 'percentage' ? (
                      ['15', '20', '30', '50', '70'].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setDiscountValue(p)}
                          className="px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-[10px] font-bold hover:bg-purple-200 transition cursor-pointer"
                        >
                          {p}%
                        </button>
                      ))
                    ) : (
                      ['10', '25', '50', '100'].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setDiscountValue(amt)}
                          className="px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-[10px] font-bold hover:bg-purple-200 transition cursor-pointer"
                        >
                          ${amt}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Conditions: Min Order, Max Discount Cap, Category */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Min Order Value ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={minOrderValue}
                    onChange={(e) => setMinOrderValue(e.target.value)}
                    placeholder="0 for all orders"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Max Discount Cap ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={maxDiscount}
                    onChange={(e) => setMaxDiscount(e.target.value)}
                    placeholder="Optional ceiling cap"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Applicable Category
                  </label>
                  <select
                    value={category}
                    onChange={(e: any) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 capitalize"
                  >
                    <option value="all">✨ All Products</option>
                    <option value="stationery_set">✏️ Stationery Set</option>
                    <option value="home">🏠 Home &amp; Living</option>
                    <option value="experiments">🧪 Experiments &amp; Science Kits</option>
                    <option value="gadgets">⌚ Gadgets &amp; Wearables</option>
                    <option value="electronics">🎧 Electronics</option>
                    <option value="books_school">📚 Books &amp; School Supplies</option>
                    <option value="art_craft">🎨 Art &amp; Craft Supplies</option>
                    <option value="fashion">👕 Fashion &amp; Apparel</option>
                    <option value="lifestyle">🌿 Lifestyle &amp; Wellness</option>
                    <option value="sports_toys">⚽ Sports, Games &amp; Toys</option>
                    <option value="beauty_care">💄 Beauty &amp; Personal Care</option>
                    <option value="groceries_kitchen">🍳 Kitchen &amp; Dining</option>
                  </select>
                </div>
              </div>

              {/* Expiry Date & Active Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Expiry Date (Optional)
                  </label>
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="date"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-5">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {isActive ? 'Coupon is Active (Live on Store)' : 'Coupon is Inactive (Draft)'}
                  </span>
                </div>
              </div>

              {/* LIVE PRICE DECREASE SIMULATOR */}
              <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    <span className="font-bold text-xs text-slate-900 dark:text-white">
                      Live Product Price Drop Simulator
                    </span>
                  </div>
                  <span className="text-[10px] text-purple-600 dark:text-purple-300 bg-purple-100 dark:bg-purple-950/80 px-2 py-0.5 rounded-md font-mono">
                    Testing: {code.trim() || 'NEWCODE'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-1">Test Product Price ($)</label>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={simProductPrice}
                      onChange={(e) => setSimProductPrice(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-lg text-xs font-bold"
                    />
                  </div>

                  <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-center">
                    <span className="block text-[10px] text-purple-600 dark:text-purple-300 font-semibold uppercase">
                      Price Decreased By
                    </span>
                    <span className="text-sm font-black text-purple-700 dark:text-purple-200">
                      -${simulatedSavings.toFixed(2)}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center">
                    <span className="block text-[10px] text-emerald-600 dark:text-emerald-300 font-semibold uppercase">
                      New Decreased Price
                    </span>
                    <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                      ${simulatedFinalPrice.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsCouponManagerOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-98 text-white font-bold transition shadow-lg flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isSubmitting ? 'Creating Coupon...' : 'Launch Coupon Code & Decrease Prices'}</span>
                </button>
              </div>

            </form>
          )}

          {/* TAB 2: ALL COUPONS LIST */}
          {activeTab === 'list' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-1">
                <span className="text-slate-500 font-medium">
                  Configured promo codes stored in persistent server database (<code>data/coupons-db.json</code>)
                </span>
                <button
                  onClick={() => setActiveTab('create')}
                  className="text-xs text-purple-600 dark:text-purple-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Coupon</span>
                </button>
              </div>

              {coupons.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <Ticket className="w-10 h-10 mx-auto opacity-30 text-purple-500" />
                  <p className="font-semibold text-sm">No coupon codes yet</p>
                  <p className="text-xs">Click "+ Make New Coupon Code" to create one.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {coupons.map((coupon) => (
                    <div
                      key={coupon.id}
                      className={`p-4 rounded-2xl border transition relative group flex flex-col justify-between ${
                        coupon.isActive
                          ? 'bg-white dark:bg-slate-850 border-purple-200/80 dark:border-purple-900/50 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-60'
                      }`}
                    >
                      <div>
                        {/* Top header of card */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 rounded-xl bg-purple-600 text-white font-mono font-black text-xs tracking-wider flex items-center gap-1">
                              <Tag className="w-3 h-3 text-purple-200" />
                              <span>{coupon.code}</span>
                            </span>
                            <button
                              onClick={() => handleCopy(coupon.code)}
                              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white transition cursor-pointer"
                              title="Copy code to clipboard"
                            >
                              {copiedCode === coupon.code ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              coupon.isActive
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                            }`}>
                              {coupon.isActive ? 'Active' : 'Disabled'}
                            </span>
                          </div>
                        </div>

                        {/* Description & Value */}
                        <div className="mt-2.5">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-xl font-black text-purple-600 dark:text-purple-400">
                              {coupon.discountValue}
                              {coupon.discountType === 'percentage' ? '%' : '$'} OFF
                            </span>
                            <span className="text-xs text-slate-500 font-medium">Price Drop</span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                            {coupon.description}
                          </p>
                        </div>

                        {/* Badges / Constraints */}
                        <div className="flex flex-wrap gap-1.5 mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px]">
                          {coupon.minOrderValue ? (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                              Min Order: ${coupon.minOrderValue}
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                              No Min Order
                            </span>
                          )}

                          {coupon.category && coupon.category !== 'all' && (
                            <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-medium capitalize">
                              {coupon.category} Only
                            </span>
                          )}

                          {coupon.expiryDate && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center gap-1 font-mono">
                              <Clock className="w-2.5 h-2.5" />
                              <span>Exp: {coupon.expiryDate}</span>
                            </span>
                          )}

                          <span className="px-1.5 py-0.5 rounded bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-medium">
                            Used {coupon.usageCount || 0} times
                          </span>
                        </div>
                      </div>

                      {/* Card Footer Actions */}
                      <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => {
                            applyPromoCode(coupon.code);
                            setSuccessMsg(`Coupon '${coupon.code}' applied to active shopping cart!`);
                          }}
                          className="text-[11px] font-bold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <span>Apply to Cart</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateCoupon(coupon.id, { isActive: !coupon.isActive })}
                            className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition cursor-pointer"
                          >
                            {coupon.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCoupon(coupon.id)}
                            className="p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 hover:text-rose-600 transition cursor-pointer"
                            title="Delete coupon"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
