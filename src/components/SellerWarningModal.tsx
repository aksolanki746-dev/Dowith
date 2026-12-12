import React from 'react';
import { useShopping } from '../context/ShoppingContext';
import {
  AlertTriangle,
  X,
  XCircle,
  ArrowRight,
  ShieldAlert,
  Store,
  Lock
} from 'lucide-react';

export const SellerWarningModal: React.FC = () => {
  const {
    isSellerWarningOpen,
    setIsSellerWarningOpen,
    missingSellerFields,
    sellerDetails,
    setIsSellerModalOpen
  } = useShopping();

  if (!isSellerWarningOpen) return null;

  const ALL_MANDATORY_FIELDS = [
    { label: 'Seller / Shop Name', key: 'shopName' as const },
    { label: 'Seller Location', key: 'sellerLocation' as const },
    { label: 'Phone Number', key: 'phoneNumber' as const },
    { label: 'Email Address', key: 'emailAddress' as const },
    { label: 'Shipping / Shipment Details', key: 'shippingDetails' as const },
    { label: 'Pickup Address', key: 'pickupAddress' as const },
    { label: 'Return Address', key: 'returnAddress' as const }
  ];

  // Determine missing fields dynamically if array is empty
  const missingList = missingSellerFields.length > 0 
    ? missingSellerFields 
    : ALL_MANDATORY_FIELDS.filter((f) => !sellerDetails[f.key]?.trim()).map((f) => f.label);

  const handleOpenSellerForm = () => {
    setIsSellerWarningOpen(false);
    setIsSellerModalOpen(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border-2 border-rose-500/80 overflow-hidden flex flex-col animate-in zoom-in-95 duration-150">
        
        {/* Warning Banner Header */}
        <div className="p-5 bg-gradient-to-r from-rose-700 via-rose-800 to-amber-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-black/25 border border-white/20 flex items-center justify-center text-amber-300 shadow-inner shrink-0">
              <AlertTriangle className="w-6 h-6 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-sm uppercase tracking-wider text-amber-200 bg-black/30 px-2 py-0.5 rounded-md">
                  MANDATORY WARNING ⚠️
                </span>
              </div>
              <h3 className="font-bold text-base text-white mt-0.5">Product Publishing Blocked</h3>
            </div>
          </div>
          <button
            onClick={() => setIsSellerWarningOpen(false)}
            className="p-1.5 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4 text-xs text-slate-700 dark:text-slate-200">
          
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-rose-900 dark:text-rose-200 text-xs">
                Seller Policy Verification Required
              </p>
              <p className="text-[11px] text-rose-800 dark:text-rose-300 mt-0.5 leading-relaxed">
                Before a seller can launch ANY product, all required seller and shipping forms must be completed. Product publishing is strictly blocked until all missing fields are provided and validated.
              </p>
            </div>
          </div>

          {/* Missing Fields List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Missing Required Fields ({missingList.length}):
              </span>
              <span className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-1">
                <Lock className="w-3 h-3" />
                <span>Bypass Not Allowed</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {missingList.map((fieldName) => (
                <div
                  key={fieldName}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-rose-300 dark:border-rose-900/80 flex items-center gap-2"
                >
                  <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  <span className="font-bold text-xs text-rose-900 dark:text-rose-200">
                    {fieldName}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-500">
            Click <strong>“Complete Seller Details”</strong> below to open the mandatory form. Fill in all 7 fields to immediately unlock product publishing.
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsSellerWarningOpen(false)}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer font-semibold text-center"
            >
              Cancel Launch
            </button>
            <button
              type="button"
              onClick={handleOpenSellerForm}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-98 text-white font-bold transition shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <Store className="w-4 h-4" />
              <span>Complete Seller Details</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
