import React, { useState, useEffect } from 'react';
import { useShopping } from '../context/ShoppingContext';
import {
  X,
  Store,
  MapPin,
  Phone,
  Mail,
  Truck,
  Building,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Save,
  Sparkles,
  Lock,
  Plus,
  Users,
  Ban
} from 'lucide-react';

export const SellerDetailsModal: React.FC = () => {
  const {
    isSellerModalOpen,
    setIsSellerModalOpen,
    sellerDetails,
    sellerAccounts,
    fetchSellerAccounts,
    switchActiveSellerAccount,
    updateSellerDetails,
    isSellerDetailsComplete,
    setIsSellerWarningOpen,
    setIsSellerPortalOpen,
    currentCustomerUser
  } = useShopping();

  // 7 Mandatory Fields
  const [shopName, setShopName] = useState(sellerDetails.shopName || '');
  const [sellerLocation, setSellerLocation] = useState(sellerDetails.sellerLocation || '');
  const [phoneNumber, setPhoneNumber] = useState(sellerDetails.phoneNumber || '');
  const [emailAddress, setEmailAddress] = useState(sellerDetails.emailAddress || '');
  const [shippingDetails, setShippingDetails] = useState(sellerDetails.shippingDetails || '');
  const [pickupAddress, setPickupAddress] = useState(sellerDetails.pickupAddress || '');
  const [returnAddress, setReturnAddress] = useState(sellerDetails.returnAddress || '');
  const [isCreatingNewSeller, setIsCreatingNewSeller] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Sync state if sellerDetails changes
  useEffect(() => {
    if (isSellerModalOpen) {
      fetchSellerAccounts();
      if (!isCreatingNewSeller) {
        setShopName(sellerDetails.shopName || '');
        setSellerLocation(sellerDetails.sellerLocation || '');
        setPhoneNumber(sellerDetails.phoneNumber || '');
        setEmailAddress(sellerDetails.emailAddress || '');
        setShippingDetails(sellerDetails.shippingDetails || '');
        setPickupAddress(sellerDetails.pickupAddress || '');
        setReturnAddress(sellerDetails.returnAddress || '');
      }
      setSuccessMsg(null);
      setFormError(null);
    }
  }, [isSellerModalOpen, sellerDetails, isCreatingNewSeller, fetchSellerAccounts]);

  if (!isSellerModalOpen) return null;

  const handleStartNewSellerAccount = () => {
    setIsCreatingNewSeller(true);
    setShopName('');
    setSellerLocation('');
    setPhoneNumber('');
    setEmailAddress('');
    setShippingDetails('');
    setPickupAddress('');
    setReturnAddress('');
    setSuccessMsg('Creating a new separate Seller Shop Account. Fill all 7 fields below and click Save.');
    setFormError(null);
  };

  const handleSelectExistingSeller = async (email: string) => {
    setIsCreatingNewSeller(false);
    await switchActiveSellerAccount(email);
    setSuccessMsg(`Switched active Seller Shop Account to ${email}`);
    setFormError(null);
  };

  // Validation checks
  const fields = [
    { name: 'Seller / Shop Name', val: shopName },
    { name: 'Seller Location', val: sellerLocation },
    { name: 'Phone Number', val: phoneNumber },
    { name: 'Email Address', val: emailAddress },
    { name: 'Shipping / Shipment Details', val: shippingDetails },
    { name: 'Pickup Address', val: pickupAddress },
    { name: 'Return Address', val: returnAddress }
  ];

  const emptyFields = fields.filter((f) => !f.val.trim());
  const completedCount = fields.length - emptyFields.length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);

    if (emptyFields.length > 0) {
      setFormError(
        `All 7 seller fields are mandatory before product publishing is allowed. Missing: ${emptyFields.map((f) => f.name).join(', ')}`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await updateSellerDetails({
        shopName: shopName.trim(),
        sellerLocation: sellerLocation.trim(),
        phoneNumber: phoneNumber.trim(),
        emailAddress: emailAddress.trim(),
        shippingDetails: shippingDetails.trim(),
        pickupAddress: pickupAddress.trim(),
        returnAddress: returnAddress.trim()
      });

      if (res.success && res.isComplete) {
        setIsCreatingNewSeller(false);
        setSuccessMsg(
          `Seller Shop Account "${shopName.trim()}" (${emailAddress.trim()}) validated & saved! This Seller Shop Account is separate from Customer Buyer Accounts and isolated in Seller Portal.`
        );
        setIsSellerWarningOpen(false);
      } else if (!res.isComplete) {
        setFormError(`Form saved but incomplete. Missing: ${res.missingFields.join(', ')}`);
      } else {
        setFormError(res.error || 'Failed to save seller details.');
      }
    } catch (err: any) {
      setFormError(err.message || 'An error occurred while saving.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFillDemo = () => {
    setShopName('DoWith Official Store');
    setSellerLocation('Mumbai, Maharashtra, India');
    setPhoneNumber('+91 9839420000');
    setEmailAddress('a.k.solanki746@gmail.com');
    setShippingDetails('Blue Dart Express & Delhivery Air (2-4 business days dispatch with tracking)');
    setPickupAddress('Warehouse Hub 4B, MIDC Industrial Area, Andheri East, Mumbai 400093');
    setReturnAddress('DoWith Returns Center, Gate 2, Logistics Park, Navi Mumbai 400705');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base text-white tracking-tight">Seller Shop Account & Shipping Details</h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  completedCount === 7
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                }`}>
                  {completedCount === 7 ? '✓ All Completed' : `${completedCount}/7 Completed`}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Separate Seller Shop Account
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Separate from Customer User Account ({currentCustomerUser?.email || 'Buyer'}) • Strict Seller Portal Isolation
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsSellerModalOpen(false)}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Multi-Seller Shop Account Switcher Bar */}
        <div className="px-5 py-3.5 bg-indigo-950/40 dark:bg-slate-950 border-b border-indigo-500/20 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-extrabold text-slate-800 dark:text-indigo-200">
                Seller Shop Accounts ({sellerAccounts.length}) — Switch or Create Different Seller Account:
              </span>
            </div>
            <button
              type="button"
              onClick={handleStartNewSellerAccount}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1.5 transition cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Create New Different Seller Shop Account</span>
            </button>
          </div>

          {sellerAccounts.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {sellerAccounts.map((acc) => {
                const isSelected =
                  !isCreatingNewSeller &&
                  acc.emailAddress?.trim().toLowerCase() === emailAddress?.trim().toLowerCase();
                return (
                  <button
                    key={acc.id || acc.emailAddress}
                    type="button"
                    onClick={() => handleSelectExistingSeller(acc.emailAddress)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-400 shadow-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    <Store className="w-3 h-3" />
                    <span>{acc.shopName || 'Unnamed Shop'}</span>
                    <span className="opacity-75 font-mono text-[10px]">({acc.emailAddress})</span>
                    <span className="px-1.5 py-0.2 rounded-full bg-black/15 text-[9px]">
                      {acc.launchedProductsCount ?? 0} products
                    </span>
                    {acc.isBlocked && (
                      <span className="px-1.5 py-0.2 rounded bg-rose-600 text-white text-[9px] font-black">
                        BLOCKED
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Blocked Seller Warning Banner */}
        {(sellerDetails.isBlocked || sellerDetails.status === 'blocked') && !isCreatingNewSeller && (
          <div className="p-3.5 bg-rose-600 text-white flex items-center gap-3">
            <Ban className="w-5 h-5 shrink-0" />
            <div className="text-xs">
              <p className="font-black uppercase tracking-wider">This Seller Shop Account is Blocked by Admin / Owner</p>
              <p className="text-[11px] text-rose-100">
                Reason: {sellerDetails.blockedReason || 'Blocked from Admin Full Dashboard'}. Product launching is disabled until unblocked in Admin Full Dashboard.
              </p>
            </div>
          </div>
        )}

        {/* Progress & Policy Warning Banner */}
        <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/60 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 dark:text-amber-200 space-y-1">
            <p className="font-bold">
              Separate Seller Shop Account & Mandatory Seller Policy
            </p>
            <p className="text-[11px] text-amber-800 dark:text-amber-300">
              Each Seller Shop Account only sees its own launched products and customer orders for its products in the Seller Portal — no second seller's product ever appears in another seller's portal.
            </p>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1 text-xs text-slate-700 dark:text-slate-200">
          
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

          {/* 1. Seller / Shop Name & 2. Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-indigo-500" />
                <span>Seller / Shop Name *</span>
              </label>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g. DoWith Official Store"
                className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-xl outline-none font-semibold transition ${
                  shopName.trim()
                    ? 'border-slate-200 dark:border-slate-700 focus:border-indigo-500'
                    : 'border-amber-400 dark:border-amber-600 bg-amber-50/20'
                }`}
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Shown to shoppers on product cards and follow buttons
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                <span>Seller Location *</span>
              </label>
              <input
                type="text"
                required
                value={sellerLocation}
                onChange={(e) => setSellerLocation(e.target.value)}
                placeholder="e.g. Mumbai, Maharashtra, India"
                className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-xl outline-none transition ${
                  sellerLocation.trim()
                    ? 'border-slate-200 dark:border-slate-700 focus:border-indigo-500'
                    : 'border-amber-400 dark:border-amber-600 bg-amber-50/20'
                }`}
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                City, state and country of your store
              </span>
            </div>
          </div>

          {/* 3. Phone Number & 4. Email Address */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-indigo-500" />
                <span>Phone Number *</span>
              </label>
              <input
                type="tel"
                required
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="e.g. +91 9839420000"
                className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-xl outline-none transition font-mono ${
                  phoneNumber.trim()
                    ? 'border-slate-200 dark:border-slate-700 focus:border-indigo-500'
                    : 'border-amber-400 dark:border-amber-600 bg-amber-50/20'
                }`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-indigo-500" />
                <span>Email Address *</span>
              </label>
              <input
                type="email"
                required
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                placeholder="e.g. a.k.solanki746@gmail.com"
                className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-xl outline-none transition ${
                  emailAddress.trim()
                    ? 'border-slate-200 dark:border-slate-700 focus:border-indigo-500'
                    : 'border-amber-400 dark:border-amber-600 bg-amber-50/20'
                }`}
              />
            </div>
          </div>

          {/* 5. Shipping / Shipment Details */}
          <div>
            <label className="block text-[11px] font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-indigo-500" />
              <span>Shipping / Shipment Details *</span>
            </label>
            <input
              type="text"
              required
              value={shippingDetails}
              onChange={(e) => setShippingDetails(e.target.value)}
              placeholder="e.g. Blue Dart Express & Delhivery Air (2-4 business days dispatch with tracking)"
              className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-xl outline-none transition ${
                shippingDetails.trim()
                  ? 'border-slate-200 dark:border-slate-700 focus:border-indigo-500'
                  : 'border-amber-400 dark:border-amber-600 bg-amber-50/20'
              }`}
            />
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Specify active shipping partner, handling SLA, and delivery timelines
            </span>
          </div>

          {/* 6. Pickup Address */}
          <div>
            <label className="block text-[11px] font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-indigo-500" />
              <span>Pickup Address *</span>
            </label>
            <textarea
              required
              rows={2}
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              placeholder="e.g. Warehouse Hub 4B, MIDC Industrial Area, Andheri East, Mumbai 400093"
              className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-xl outline-none transition text-xs ${
                pickupAddress.trim()
                  ? 'border-slate-200 dark:border-slate-700 focus:border-indigo-500'
                  : 'border-amber-400 dark:border-amber-600 bg-amber-50/20'
              }`}
            />
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Address where courier pickups outbound customer parcels
            </span>
          </div>

          {/* 7. Return Address */}
          <div>
            <label className="block text-[11px] font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5 text-indigo-500" />
              <span>Return Address *</span>
            </label>
            <textarea
              required
              rows={2}
              value={returnAddress}
              onChange={(e) => setReturnAddress(e.target.value)}
              placeholder="e.g. DoWith Returns Center, Gate 2, Logistics Park, Navi Mumbai 400705"
              className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-xl outline-none transition text-xs ${
                returnAddress.trim()
                  ? 'border-slate-200 dark:border-slate-700 focus:border-indigo-500'
                  : 'border-amber-400 dark:border-amber-600 bg-amber-50/20'
              }`}
            />
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Address where customer returns or undelivered shipments are received
            </span>
          </div>

          {/* Quick Helper Button */}
          <div className="pt-1 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleFillDemo}
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Fill Verified Seller Demo Details</span>
            </button>
            <span className="text-[10px] text-slate-400">
              Saved permanently to <code>data/seller-profile.json</code>
            </span>
          </div>

          {/* Quick Access to Seller Orders Portal */}
          <div className="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 text-teal-900 dark:text-teal-200">
              <Store className="w-4 h-4 text-teal-600 shrink-0" />
              <span>Review, Accept, or Decline customer orders for <strong>{shopName || 'your shop'}</strong>:</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsSellerModalOpen(false);
                setIsSellerPortalOpen(true);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition cursor-pointer shadow-sm"
            >
              Open Seller Orders Portal
            </button>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsSellerModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-bold transition shadow-lg flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSubmitting ? 'Saving & Validating...' : 'Save & Validate Seller Details'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
