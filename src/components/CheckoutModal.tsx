import React, { useState, useEffect } from 'react';
import { useShopping } from '../context/ShoppingContext';
import { Order } from '../types/shopping';
import {
  X,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Lock,
  ArrowRight,
  Package,
  Globe,
  Smartphone,
  ArrowLeftRight,
  AlertCircle,
  Ban,
  Store,
  UserPlus,
  Check,
  Zap,
  Info,
  Clock,
  Phone,
  Mail,
  MapPin,
  Sparkles,
  ExternalLink,
  Ticket,
  Search,
  Percent,
  Receipt,
  Minus,
  Plus,
  Trash2,
  ShoppingBag
} from 'lucide-react';

export const CheckoutModal: React.FC = () => {
  const {
    isCheckoutOpen,
    setIsCheckoutOpen,
    cart,
    cartTotal,
    cartSubtotal,
    promoDiscount,
    placeOrder,
    syncConfig,
    setIsOrdersOpen,
    shopFollowInfo,
    toggleFollowShop,
    createPaymentIntent,
    verifyPayment,
    gatewayConfig,
    fetchGatewayConfig,
    currentCustomerUser,
    taxConfig,
    coupons,
    activeCoupon,
    couponMessage,
    applyPromoCode,
    removePromoCode,
    activePromoCode,
    updateQuantity,
    removeFromCart
  } = useShopping();

  const [step, setStep] = useState<'details' | 'success'>('details');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [paymentProcessingNote, setPaymentProcessingNote] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Delivery Details Form State - auto-filled from saved Customer Login data when signed in
  const [name, setName] = useState(currentCustomerUser?.name || '');
  const [email, setEmail] = useState(currentCustomerUser?.email || '');
  const [phone, setPhone] = useState(currentCustomerUser?.phone || '');
  const [address, setAddress] = useState(currentCustomerUser?.address || '');
  const [city, setCity] = useState(currentCustomerUser?.city || '');
  const [stateName, setStateName] = useState('');
  const [zipCode, setZipCode] = useState(currentCustomerUser?.zipCode || '');

  // Keep Checkout form synced whenever user logs in or switches account via History Shortcuts
  useEffect(() => {
    if (currentCustomerUser) {
      if (currentCustomerUser.name) setName(currentCustomerUser.name);
      if (currentCustomerUser.email) setEmail(currentCustomerUser.email);
      if (currentCustomerUser.phone) setPhone(currentCustomerUser.phone);
      if (currentCustomerUser.address) setAddress(currentCustomerUser.address);
      if (currentCustomerUser.city) setCity(currentCustomerUser.city);
      if (currentCustomerUser.zipCode) setZipCode(currentCustomerUser.zipCode);
    }
  }, [currentCustomerUser]);

  // Coupon Search Bar state (coupons hidden; exact match auto-applies)
  const [customCouponInput, setCustomCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Calculate missing delivery fields
  const missingDeliveryFields: string[] = [];
  if (!name.trim()) missingDeliveryFields.push('Full Name');
  if (!phone.trim()) missingDeliveryFields.push('Phone Number');
  if (!email.trim()) missingDeliveryFields.push('Email Address');
  if (!address.trim()) missingDeliveryFields.push('Street Address');
  if (!city.trim()) missingDeliveryFields.push('City');
  if (!zipCode.trim()) missingDeliveryFields.push('Postal / ZIP Code');

  const isDeliveryComplete = missingDeliveryFields.length === 0;

  // Active store coupons in app only (from Admin Settings — excludes any coupon deleted by Admin)
  const activeCouponsList = (coupons || []).filter((c) => c.isActive);
  const verifiedActiveCoupon = activeCoupon
    ? activeCouponsList.find(
        (c) => c.id === activeCoupon.id || c.code.toUpperCase() === activeCoupon.code.toUpperCase()
      ) || null
    : activePromoCode
    ? activeCouponsList.find((c) => c.code.toUpperCase() === activePromoCode.toUpperCase()) || null
    : null;

  // 🆕 Admin-configured Store Discount (%) from Admin Setting
  const adminDiscountRate = Number(taxConfig?.defaultDiscountRate ?? 10);
  const adminDiscountAmount = Number(((cartSubtotal * adminDiscountRate) / 100).toFixed(2));
  // 🆕 Admin-configured Coupon Discount ($) from Admin Setting (0 if coupon was deleted by Admin)
  const couponDiscountAmount = verifiedActiveCoupon ? Number(promoDiscount.toFixed(2)) : 0;
  const totalDiscountAmount = Number((adminDiscountAmount + couponDiscountAmount).toFixed(2));

  // Admin-filled tax rate from Admin Settings (taxConfig.defaultRate, e.g. 18%)
  const taxRate = Number(taxConfig?.defaultRate) || 0;
  // Taxable subtotal (product price minus Admin Discount and Coupon Discount)
  const taxableSubtotal = Math.max(0, Number((cartSubtotal - totalDiscountAmount).toFixed(2)));
  // Tax amount automatically added
  const taxAmount = Number(((taxableSubtotal * taxRate) / 100).toFixed(2));
  const shippingFee = cartSubtotal >= 100 ? 0 : 4.99;
  // Final Check Amount total: product price minus (Admin Discount + Coupon), plus Admin Tax, plus shipping
  const finalTotal = Number((taxableSubtotal + taxAmount + shippingFee).toFixed(2));

  const handleCouponSearchChange = (rawValue: string) => {
    const upper = rawValue.toUpperCase();
    setCustomCouponInput(upper);
    const clean = upper.trim();

    if (!clean) {
      setCouponFeedback(null);
      return;
    }

    const matched = activeCouponsList.find((c) => c.code.trim().toUpperCase() === clean);
    if (matched) {
      const ok = applyPromoCode(matched.code);
      if (ok) {
        setCouponFeedback({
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
        setCouponFeedback({
          type: 'error',
          message: reason
        });
      }
    } else {
      if (verifiedActiveCoupon && verifiedActiveCoupon.code.toUpperCase() !== clean) {
        removePromoCode();
      }
      setCouponFeedback({
        type: 'error',
        message: 'No matching coupon code found — coupon not applied.'
      });
    }
  };

  const handleRemoveCoupon = () => {
    removePromoCode();
    setCustomCouponInput('');
    setCouponFeedback(null);
  };

  if (!isCheckoutOpen) return null;

  // Quick fill helper for testing/convenience
  const handleFillSampleDelivery = () => {
    setName('A. K. Solanki');
    setEmail('a.k.solanki746@gmail.com');
    setPhone('+91 98765 43210');
    setAddress('Plot 42, Civil Lines');
    setCity('Gurgaon');
    setStateName('Haryana');
    setZipCode('122001');
    setCheckoutError(null);
  };

  // CASH ON DELIVERY ONLY PURCHASE (Cards, GPay & Verify option removed)
  const handleCodSubmit = async () => {
    if (!isDeliveryComplete) {
      setCheckoutError(`WARNING ⚠️: The user must fill all delivery details before purchasing! Missing: ${missingDeliveryFields.join(', ')}`);
      return;
    }

    setIsSubmitting(true);
    setCheckoutError(null);
    setPaymentProcessingNote('Placing Cash on Delivery 🚚 order...');

    try {
      const order = await placeOrder({
        items: [...cart],
        subtotal: cartSubtotal,
        discount: totalDiscountAmount,
        adminDiscount: adminDiscountAmount,
        adminDiscountRate: adminDiscountRate,
        couponDiscount: couponDiscountAmount,
        tax: taxAmount,
        taxRate: taxRate,
        shipping: shippingFee,
        total: finalTotal,
        couponCode: verifiedActiveCoupon?.code || undefined,
        customerName: name.trim(),
        customerEmail: email.trim(),
        customerPhone: phone.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        zipCode: zipCode.trim(),
        shippingAddress: {
          fullName: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          city: city.trim(),
          state: stateName.trim() || city.trim(),
          pincode: zipCode.trim()
        },
        paymentMethod: 'cod',
        status: 'order_placed',
        paymentStatus: 'pending',
        orderStatus: 'order_placed',
        shipmentStatus: 'not_shipped'
      });

      setCompletedOrder(order);
      setStep('success');
    } catch (err: any) {
      setCheckoutError(err.message || 'Failed to place Cash on Delivery order.');
    } finally {
      setIsSubmitting(false);
      setPaymentProcessingNote(null);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDeliveryComplete) {
      setCheckoutError(`WARNING ⚠️: The user must fill all delivery details before purchasing the order! Missing: ${missingDeliveryFields.join(', ')}`);
      return;
    }

    handleCodSubmit();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="p-5 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Cash on Delivery Checkout 🚚</h3>
              <p className="text-xs text-slate-400">Dowith Store • Only COD Cash on Delivery</p>
            </div>
          </div>
          <button
            onClick={() => {
              setIsCheckoutOpen(false);
              setStep('details');
            }}
            className="p-1.5 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'details' ? (
          <form onSubmit={handleFormSubmit} className="p-6 space-y-4 text-xs text-slate-700 dark:text-slate-200">
            
            {/* MANDATORY WARNING ⚠️: Delivery Details Required Banner */}
            {!isDeliveryComplete ? (
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border-2 border-rose-400 dark:border-rose-800 text-rose-900 dark:text-rose-100 text-xs space-y-2 animate-in fade-in duration-200 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-extrabold text-rose-900 dark:text-rose-100">
                    <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    <span>WARNING ⚠️: DELIVERY DETAILS REQUIRED</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleFillSampleDelivery}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-200 dark:bg-rose-900 hover:bg-rose-300 text-rose-900 dark:text-rose-100 text-[10px] font-bold cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-rose-600 dark:text-rose-300" />
                    <span>Quick Fill Sample</span>
                  </button>
                </div>
                <p className="text-[11px] leading-relaxed font-semibold">
                  THE USER MUST FILL THE DELIVERY DETAILS THEN HE PURCHASES THE ORDER! Purchase is strictly blocked until all delivery fields are filled.
                </p>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <span className="text-[10px] font-bold text-rose-700 dark:text-rose-300">Missing ({missingDeliveryFields.length}):</span>
                  {missingDeliveryFields.map((f) => (
                    <span key={f} className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-300 text-[10px] font-bold border border-rose-300 dark:border-rose-800">
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-[11px] text-emerald-800 dark:text-emerald-300">
                <div className="flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Delivery Details Verified &amp; Complete</span>
                </div>
                <span className="text-[10px] bg-emerald-200 dark:bg-emerald-900 px-2 py-0.5 rounded-full font-bold">
                  Ready to Purchase
                </span>
              </div>
            )}

            {/* Error Alert */}
            {checkoutError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2.5 animate-in fade-in duration-200">
                <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-rose-900 dark:text-rose-100 flex items-center gap-1.5">
                    <Ban className="w-3.5 h-3.5" />
                    <span>Purchase Blocked</span>
                  </p>
                  <p className="text-[11px] leading-relaxed font-medium">
                    {checkoutError}
                  </p>
                </div>
              </div>
            )}

            {/* Section 1: MANDATORY DELIVERY DETAILS */}
            <div className="space-y-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                  <span>1. Delivery Details (Mandatory)</span>
                </span>
                <span className="text-[10px] text-slate-500 font-medium">
                  {missingDeliveryFields.length === 0 ? 'All 6 fields filled' : `${missingDeliveryFields.length} fields remaining`}
                </span>
              </div>

              {/* Full Name & Phone Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5 font-bold">
                    Full Name * {!name.trim() && <span className="text-rose-500">(Required)</span>}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Recipient Full Name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (checkoutError) setCheckoutError(null);
                    }}
                    className={`w-full px-3 py-2 bg-white dark:bg-slate-900 border rounded-xl outline-none transition ${
                      !name.trim() ? 'border-rose-400 dark:border-rose-700 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700 focus:border-indigo-500'
                    }`}
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5 font-bold flex items-center gap-1">
                    <Phone className="w-3 h-3 text-slate-400" />
                    <span>Phone Number * {!phone.trim() && <span className="text-rose-500">(Required)</span>}</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (checkoutError) setCheckoutError(null);
                    }}
                    className={`w-full px-3 py-2 bg-white dark:bg-slate-900 border rounded-xl outline-none transition ${
                      !phone.trim() ? 'border-rose-400 dark:border-rose-700 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700 focus:border-indigo-500'
                    }`}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5 font-bold flex items-center gap-1">
                  <Mail className="w-3 h-3 text-slate-400" />
                  <span>Email Address (for order receipts &amp; tracking) * {!email.trim() && <span className="text-rose-500">(Required)</span>}</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (checkoutError) setCheckoutError(null);
                  }}
                  className={`w-full px-3 py-2 bg-white dark:bg-slate-900 border rounded-xl outline-none transition ${
                    !email.trim() ? 'border-rose-400 dark:border-rose-700 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700 focus:border-indigo-500'
                  }`}
                />
              </div>

              {/* Street Address */}
              <div>
                <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5 font-bold">
                  Street / Delivery Address * {!address.trim() && <span className="text-rose-500">(Required)</span>}
                </label>
                <input
                  type="text"
                  required
                  placeholder="House / Flat No., Street, Landmark"
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    if (checkoutError) setCheckoutError(null);
                  }}
                  className={`w-full px-3 py-2 bg-white dark:bg-slate-900 border rounded-xl outline-none transition ${
                    !address.trim() ? 'border-rose-400 dark:border-rose-700 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700 focus:border-indigo-500'
                  }`}
                />
              </div>

              {/* City, State, ZIP */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5 font-bold">
                    City * {!city.trim() && <span className="text-rose-500">*</span>}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="City"
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      if (checkoutError) setCheckoutError(null);
                    }}
                    className={`w-full px-2.5 py-2 bg-white dark:bg-slate-900 border rounded-xl outline-none text-xs transition ${
                      !city.trim() ? 'border-rose-400 dark:border-rose-700 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700 focus:border-indigo-500'
                    }`}
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5 font-bold">
                    State
                  </label>
                  <input
                    type="text"
                    placeholder="State"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5 font-bold">
                    PIN / ZIP * {!zipCode.trim() && <span className="text-rose-500">*</span>}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Postal Code"
                    value={zipCode}
                    onChange={(e) => {
                      setZipCode(e.target.value);
                      if (checkoutError) setCheckoutError(null);
                    }}
                    className={`w-full px-2.5 py-2 bg-white dark:bg-slate-900 border rounded-xl outline-none text-xs transition ${
                      !zipCode.trim() ? 'border-rose-400 dark:border-rose-700 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700 focus:border-indigo-500'
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* Section 2: PAYMENT METHOD — ONLY CASH ON DELIVERY 🚚 */}
            <div className="pt-1">
              <span className="font-bold text-xs text-slate-900 dark:text-white block uppercase tracking-wider mb-2">
                2. Payment Option (Cash on Delivery Only 🚚)
              </span>

              <div className="p-4 rounded-2xl border-2 border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100 flex items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-lg shadow-xs shrink-0">
                    🚚
                  </div>
                  <div>
                    <div className="font-black text-sm text-emerald-950 dark:text-white flex items-center gap-2">
                      <span>Cash on Delivery (COD) 🚚</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-black uppercase">
                        Selected
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-800 dark:text-emerald-300 mt-0.5">
                      Pay in cash directly when your product is delivered to your address. No cards or online verification required.
                    </p>
                  </div>
                </div>
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              </div>
            </div>

            {/* SEARCH BAR ONLY FOR COUPON CODE (All coupon codes hidden — auto-applies on exact match) */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                  <span className="font-bold text-xs text-slate-900 dark:text-white">
                    Apply Coupon Code
                  </span>
                </div>
                {verifiedActiveCoupon && (
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="px-2.5 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 dark:bg-rose-950/40 dark:border-rose-900 text-[10px] font-bold cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search coupon code to apply automatically..."
                  value={customCouponInput}
                  onChange={(e) => handleCouponSearchChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCouponSearchChange(customCouponInput);
                    }
                  }}
                  className="w-full pl-8 pr-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-purple-500 rounded-xl outline-none font-mono uppercase"
                />
              </div>

              {verifiedActiveCoupon && !couponFeedback && (
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Coupon <strong>{verifiedActiveCoupon.code}</strong> applied (-${couponDiscountAmount.toFixed(2)})
                    </span>
                  </div>
                </div>
              )}

              {couponFeedback && (
                <div
                  className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                    couponFeedback.type === 'success'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800'
                      : 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-800'
                  }`}
                >
                  {couponFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span className="font-medium">{couponFeedback.message}</span>
                </div>
              )}
            </div>

            {/* Purchasing Items Preview with Quantity Controls */}
            {cart.length > 0 && (
              <div className="p-3.5 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                  <span className="flex items-center gap-1.5">
                    <ShoppingBag className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Selected Product ({cart.reduce((s, i) => s + i.quantity, 0)} item{cart.reduce((s, i) => s + i.quantity, 0) === 1 ? '' : 's'})</span>
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">
                    Order items
                  </span>
                </div>

                <div className="space-y-2">
                  {cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="flex items-center gap-2.5 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs shadow-xs"
                    >
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        className="w-12 h-12 rounded-lg object-cover border border-slate-100 dark:border-slate-800 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-slate-900 dark:text-white truncate text-xs">
                          {item.product.name}
                        </h4>
                        <div className="text-[10px] text-slate-500 flex items-center gap-2 mt-0.5">
                          <span className="font-mono">{item.product.sku}</span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            ${item.product.price.toFixed(2)} each
                          </span>
                        </div>
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-700 rounded-lg p-0.5 bg-slate-50 dark:bg-slate-800 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1, 'web')}
                          className="w-5 h-5 flex items-center justify-center rounded text-slate-600 hover:bg-white dark:hover:bg-slate-700 transition"
                          title="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1, 'web')}
                          className="w-5 h-5 flex items-center justify-center rounded text-slate-600 hover:bg-white dark:hover:bg-slate-700 transition"
                          title="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.product.id)}
                          className="w-5 h-5 flex items-center justify-center rounded text-slate-400 hover:text-rose-500 transition ml-0.5"
                          title="Remove item"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="text-right shrink-0 min-w-[55px] font-bold text-slate-900 dark:text-white">
                        ${(item.product.price * item.quantity).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Section 3: CHECK AMOUNT (ALL INCLUDING INC: DISCOUNT, TAX & COUPON APPLYING FROM ADMIN SETTING 🆕) */}
            <div className="p-4 bg-gradient-to-br from-slate-50 via-white to-indigo-50/40 dark:from-slate-850 dark:via-slate-900 dark:to-indigo-950/30 rounded-2xl border-2 border-indigo-200 dark:border-indigo-800/80 space-y-2.5 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                <div className="font-black text-xs text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-indigo-600" />
                  <span>3. Check Amount (All Including Inc.)</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/70 text-indigo-800 dark:text-indigo-200 text-[9px] font-black uppercase">
                  🆕 Added from Admin Setting
                </span>
              </div>

              {/* 1. Base Product Price */}
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-medium">
                  Product Price ({cart.reduce((s, i) => s + i.quantity, 0)} items)
                </span>
                <span className="font-bold text-slate-900 dark:text-white">
                  ${cartSubtotal.toFixed(2)}
                </span>
              </div>

              {/* 2. Admin Discount (Inc.) */}
              <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                <div className="flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Discount ({adminDiscountRate}% Inc.)</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-800 font-black uppercase">
                    🆕 Admin Setting
                  </span>
                </div>
                <span className="font-bold">-${adminDiscountAmount.toFixed(2)}</span>
              </div>

              {/* 3. Coupon Applying (Inc.) */}
              <div className="flex items-center justify-between text-xs text-purple-700 dark:text-purple-300 font-semibold">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Ticket className="w-3.5 h-3.5 text-purple-600" />
                  <span>
                    Coupon Applying ({verifiedActiveCoupon?.code || 'None'})
                  </span>
                </div>
                <span className="font-bold">-${couponDiscountAmount.toFixed(2)}</span>
              </div>

              {/* 4. Admin Tax (Inc.) */}
              <div className="flex items-center justify-between text-xs text-amber-700 dark:text-amber-300 font-semibold">
                <div className="flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5 text-amber-600" />
                  <span>Tax / GST ({taxRate}% Inc.)</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 font-black uppercase">
                    🆕 Admin Setting
                  </span>
                </div>
                <span className="font-bold">+${taxAmount.toFixed(2)}</span>
              </div>

              {/* 5. Shipping */}
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>Delivery / Shipping (COD 🚚)</span>
                <span className="font-semibold">{shippingFee === 0 ? 'FREE ($0.00)' : `+$${shippingFee.toFixed(2)}`}</span>
              </div>

              {/* 6. Total Check Amount (All Including Inc.) */}
              <div className="flex justify-between items-center font-black text-sm text-slate-900 dark:text-white pt-2.5 border-t-2 border-indigo-200 dark:border-indigo-800">
                <div>
                  <div className="text-xs sm:text-sm font-black uppercase tracking-tight">
                    Total Check Amount (All Inc.)
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                    Inc. -${adminDiscountAmount.toFixed(2)} Discount, -${couponDiscountAmount.toFixed(2)} Coupon &amp; +${taxAmount.toFixed(2)} Tax
                  </div>
                </div>
                <span className="text-lg text-emerald-600 dark:text-emerald-400 font-black">
                  ${finalTotal.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Processing banner */}
            {paymentProcessingNote && (
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800 text-[11px] text-indigo-700 dark:text-indigo-300 flex items-center gap-2 animate-pulse">
                <Clock className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="font-semibold">{paymentProcessingNote}</span>
              </div>
            )}

            {/* ACTION / PLACE ORDER BUTTON — ONLY CASH ON DELIVERY 🚚 */}
            <div>
              {!isDeliveryComplete ? (
                /* Blocked state when delivery details are incomplete */
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutError(`WARNING ⚠️: You must fill in all delivery details before purchasing the order! Missing: ${missingDeliveryFields.join(', ')}`);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-rose-600/80 hover:bg-rose-600 active:scale-98 text-white font-bold text-sm shadow-md transition cursor-pointer"
                  title="Delivery details incomplete"
                >
                  <AlertCircle className="w-4 h-4" />
                  <span>🚫 Fill Delivery Details to Purchase (${finalTotal.toFixed(2)})</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-bold text-sm shadow-md transition disabled:opacity-50 cursor-pointer"
                >
                  <Package className="w-4 h-4" />
                  <span>
                    {isSubmitting ? 'Placing COD Order...' : `Purchase Order — Cash on Delivery 🚚 ($${finalTotal.toFixed(2)})`}
                  </span>
                </button>
              )}
            </div>

          </form>
        ) : (
          /* SUCCESS STATE */
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-black uppercase tracking-wider mb-2">
                <CheckCircle2 className="w-3.5 h-3.5" />
                ORDER PLACED — CASH ON DELIVERY 🚚
              </div>
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                Order Placed — Cash on Delivery 🚚
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                Your order is saved on the server and forwarded to the seller for confirmation. Pay in cash when your parcel arrives.
              </p>
            </div>

            {/* Order Details Breakdown with Separate Payment and Shipment Statuses */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 text-left space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Order Number:</span>
                <span className="font-mono font-bold text-indigo-600">{completedOrder?.orderNumber}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Order Status:</span>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-black text-[10px] uppercase">
                  {completedOrder?.orderStatus || 'ORDER PLACED'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Payment Status:</span>
                <span className={`px-2 py-0.5 rounded font-black text-[10px] uppercase ${
                  completedOrder?.paymentStatus === 'paid'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {completedOrder?.paymentStatus === 'paid' ? 'PAYMENT VERIFIED (Paid via Gateway)' : 'PAYMENT PENDING (Due in Cash on Delivery)'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Shipment Status:</span>
                <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-[10px] uppercase">
                  {completedOrder?.shipmentStatus || 'NOT SHIPPED'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Delivery Address:</span>
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                  {address}, {city} ({zipCode})
                </span>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-slate-200/60 dark:border-slate-700">
                <span className="text-slate-500">Customer:</span>
                <span className="font-medium">{name} ({phone})</span>
              </div>
              <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700 space-y-1">
                <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                  <span>Product Price:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    ${(completedOrder?.subtotal ?? cartSubtotal).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400 font-semibold">
                  <span>Discount ({(completedOrder?.adminDiscountRate ?? adminDiscountRate)}% Inc. Admin Setting 🆕):</span>
                  <span>-${(completedOrder?.adminDiscount ?? adminDiscountAmount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-purple-600 dark:text-purple-400 font-semibold">
                  <span>Coupon Applying ({completedOrder?.couponCode || activeCoupon?.code || activePromoCode || 'None'} 🆕):</span>
                  <span>-${(completedOrder?.couponDiscount ?? couponDiscountAmount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-amber-700 dark:text-amber-300 font-semibold">
                  <span>Tax / GST ({(completedOrder?.taxRate ?? taxRate)}% Inc. Admin Setting 🆕):</span>
                  <span className="font-bold">+${(completedOrder?.tax ?? taxAmount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
                  <span>Shipping (COD 🚚):</span>
                  <span>{(completedOrder?.shipping ?? shippingFee) === 0 ? 'FREE ($0.00)' : `+$${(completedOrder?.shipping ?? shippingFee).toFixed(2)}`}</span>
                </div>
                <div className="flex justify-between items-center pt-1.5 border-t border-slate-200 dark:border-slate-700 text-sm font-black text-slate-900 dark:text-white">
                  <span>Total Check Amount (All Inc. COD 🚚):</span>
                  <span className="text-base text-emerald-600 dark:text-emerald-400">
                    ${(completedOrder?.total ?? finalTotal).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Private Owner Notification Notice */}
            <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/40 rounded-xl border border-indigo-200 dark:border-indigo-800 text-left text-[11px] text-indigo-800 dark:text-indigo-300 space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <Lock className="w-3.5 h-3.5 text-indigo-600" />
                <span>Private Owner Notification Dispatched</span>
              </div>
              <p className="text-[10.5px] leading-relaxed text-indigo-700 dark:text-indigo-400">
                An alert was delivered directly to the store owner at <strong>a.ksolanki746@gmail.com</strong> with order details, payment confirmation, and Accept/Decline action buttons.
              </p>
            </div>

            {/* Follow Shop after purchasing product */}
            <div className="p-3.5 bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-2xl flex items-center justify-between text-left">
              <div className="flex items-center gap-3 min-w-0 pr-2">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Store className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 block">
                    Follow Seller Shop
                  </span>
                  <p className="font-bold text-xs text-slate-900 dark:text-white truncate">
                    {shopFollowInfo.shopName || 'Seller Shop'}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    {shopFollowInfo.followerCount.toLocaleString()} {shopFollowInfo.followerCount === 1 ? 'follower' : 'followers'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => toggleFollowShop()}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95 ${
                  shopFollowInfo.isFollowing
                    ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                }`}
                title={shopFollowInfo.isFollowing ? 'Unfollow Shop' : 'Follow Shop'}
              >
                {shopFollowInfo.isFollowing ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Following</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Follow Shop</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => {
                  setIsCheckoutOpen(false);
                  setIsOrdersOpen(true);
                  setStep('details');
                }}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold"
              >
                View Synced Orders
              </button>
              <button
                onClick={() => {
                  setIsCheckoutOpen(false);
                  setStep('details');
                }}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
