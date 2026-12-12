import React, { useState, useEffect } from 'react';
import { useShopping } from '../context/ShoppingContext';
import {
  X,
  Receipt,
  Percent,
  CheckCircle2,
  AlertCircle,
  Building2,
  FileText,
  Calculator,
  ShieldCheck,
  HelpCircle,
  ArrowRight,
  Sparkles,
  Info
} from 'lucide-react';
import { GstTaxConfig } from '../types/shopping';

const INDIAN_STATES = [
  { code: '27', name: 'Maharashtra' },
  { code: '07', name: 'Delhi' },
  { code: '29', name: 'Karnataka' },
  { code: '33', name: 'Tamil Nadu' },
  { code: '24', name: 'Gujarat' },
  { code: '09', name: 'Uttar Pradesh' },
  { code: '19', name: 'West Bengal' },
  { code: '36', name: 'Telangana' },
  { code: '32', name: 'Kerala' },
  { code: '08', name: 'Rajasthan' },
  { code: '23', name: 'Madhya Pradesh' },
  { code: '06', name: 'Haryana' },
  { code: '03', name: 'Punjab' },
  { code: '21', name: 'Odisha' },
  { code: '10', name: 'Bihar' },
  { code: '99', name: 'Other / International / SEZ' }
];

const GST_RATE_PRESETS = [
  { rate: 0, label: '0% (Exempt / Nil)' },
  { rate: 5, label: '5% (Essential Goods)' },
  { rate: 12, label: '12% (Standard I)' },
  { rate: 18, label: '18% (Standard II - Most Physical Products)' },
  { rate: 28, label: '28% (Luxury & Premium)' }
];

export const GstTaxModal: React.FC = () => {
  const { isGstTaxOpen, setIsGstTaxOpen, taxConfig, updateTaxConfig } = useShopping();

  const [gstin, setGstin] = useState(taxConfig.gstin || '27AABCU9603R1ZM');
  const [businessLegalName, setBusinessLegalName] = useState(taxConfig.businessLegalName || 'DoWith Global Commerce Store');
  const [stateCode, setStateCode] = useState(taxConfig.stateCode || '27');
  const [defaultRate, setDefaultRate] = useState<number>(taxConfig.defaultRate ?? 18);
  const [taxInclusive, setTaxInclusive] = useState<boolean>(taxConfig.taxInclusive ?? true);
  const [hsnCode, setHSNCode] = useState(taxConfig.hsnCode || '8517');
  const [taxType, setTaxType] = useState<'intra_state' | 'inter_state'>(taxConfig.taxType || 'intra_state');
  const [showTaxInvoiceBreakdown, setShowTaxInvoiceBreakdown] = useState<boolean>(taxConfig.showTaxInvoiceBreakdown ?? true);

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Live calculator test amount
  const [calcAmount, setCalcAmount] = useState<number>(1000);

  useEffect(() => {
    if (isGstTaxOpen) {
      setGstin(taxConfig.gstin || '27AABCU9603R1ZM');
      setBusinessLegalName(taxConfig.businessLegalName || 'DoWith Global Commerce Store');
      setStateCode(taxConfig.stateCode || '27');
      setDefaultRate(taxConfig.defaultRate ?? 18);
      setTaxInclusive(taxConfig.taxInclusive ?? true);
      setHSNCode(taxConfig.hsnCode || '8517');
      setTaxType(taxConfig.taxType || 'intra_state');
      setShowTaxInvoiceBreakdown(taxConfig.showTaxInvoiceBreakdown ?? true);
      setFeedback(null);
    }
  }, [isGstTaxOpen, taxConfig]);

  if (!isGstTaxOpen) return null;

  const selectedStateObj = INDIAN_STATES.find((s) => s.code === stateCode) || INDIAN_STATES[0];

  // GST Calculation breakdown for test amount
  const rateFraction = defaultRate / 100;
  let basePrice = 0;
  let taxTotal = 0;
  let finalTotal = 0;

  if (taxInclusive) {
    // Price includes GST: Base = Price / (1 + Rate)
    basePrice = calcAmount / (1 + rateFraction);
    taxTotal = calcAmount - basePrice;
    finalTotal = calcAmount;
  } else {
    // Price excludes GST: GST added on top
    basePrice = calcAmount;
    taxTotal = calcAmount * rateFraction;
    finalTotal = calcAmount + taxTotal;
  }

  const cgstAmount = taxType === 'intra_state' ? taxTotal / 2 : 0;
  const sgstAmount = taxType === 'intra_state' ? taxTotal / 2 : 0;
  const igstAmount = taxType === 'inter_state' ? taxTotal : 0;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);

    const formattedGstin = gstin.trim().toUpperCase();
    if (formattedGstin.length > 0 && formattedGstin.length !== 15) {
      setFeedback({
        type: 'error',
        message: 'GSTIN must be exactly 15 alphanumeric characters (e.g., 27AABCU9603R1ZM).'
      });
      setIsSaving(false);
      return;
    }

    const updates: Partial<GstTaxConfig> = {
      gstin: formattedGstin,
      businessLegalName: businessLegalName.trim() || 'DoWith Global Commerce Store',
      stateCode,
      stateName: selectedStateObj.name,
      defaultRate: Number(defaultRate) || 0,
      taxInclusive,
      hsnCode: hsnCode.trim() || '8517',
      taxType,
      showTaxInvoiceBreakdown
    };

    const res = await updateTaxConfig(updates);
    setIsSaving(false);

    if (res.success) {
      setFeedback({
        type: 'success',
        message: 'GST and Tax configuration saved successfully to persistent database!'
      });
      setTimeout(() => {
        setFeedback(null);
      }, 3000);
    } else {
      setFeedback({
        type: 'error',
        message: res.error || 'Failed to update GST & Tax settings.'
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-amber-900 text-white p-5 flex items-center justify-between border-b border-amber-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-black/20 backdrop-blur-sm border border-amber-300/40 flex items-center justify-center text-amber-200 shadow-inner">
              <Receipt className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white tracking-tight">GST AND TAX</h3>
                <span className="px-2 py-0.5 rounded-full bg-black/30 border border-amber-200/30 text-amber-200 text-[10px] font-bold uppercase tracking-wide">
                  Admin Products Settings
                </span>
              </div>
              <p className="text-xs text-amber-100">
                Goods and Services Tax • GSTIN • CGST / SGST / IGST • Invoicing & HSN
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsGstTaxOpen(false)}
            className="p-2 rounded-full hover:bg-black/30 text-amber-100 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <form onSubmit={handleSave} className="overflow-y-auto p-6 space-y-6 text-xs text-slate-700 dark:text-slate-300">
          {/* Feedback banner */}
          {feedback && (
            <div
              className={`p-3.5 rounded-2xl border flex items-center gap-2.5 text-xs font-semibold animate-in fade-in duration-200 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* SECTION 1: GST Rate Selection & Pricing Mode */}
          <div className="space-y-3 p-4.5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40">
            <div className="flex items-center justify-between">
              <label className="font-bold text-sm text-amber-950 dark:text-amber-200 flex items-center gap-2">
                <Percent className="w-4 h-4 text-amber-600" />
                <span>GST Tax Rate & Pricing Mode</span>
              </label>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-600 text-white font-bold text-[10px]">
                Active: {defaultRate}% GST
              </span>
            </div>

            {/* Quick Presets */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
              {GST_RATE_PRESETS.map((p) => (
                <button
                  key={p.rate}
                  type="button"
                  onClick={() => setDefaultRate(p.rate)}
                  className={`p-2.5 rounded-xl border text-center transition cursor-pointer flex flex-col items-center justify-center gap-1 ${
                    defaultRate === p.rate
                      ? 'bg-amber-600 border-amber-700 text-white font-bold shadow-md scale-102'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-slate-750'
                  }`}
                >
                  <span className="text-sm font-black">{p.rate}%</span>
                  <span className="text-[9px] opacity-80 truncate max-w-full">{p.label.split('(')[1]?.replace(')', '') || 'Rate'}</span>
                </button>
              ))}
            </div>

            {/* Price Display Mode Toggle */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div
                onClick={() => setTaxInclusive(true)}
                className={`p-3.5 rounded-xl border cursor-pointer transition ${
                  taxInclusive
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 opacity-70 hover:opacity-100'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${taxInclusive ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-400'}`}>
                    {taxInclusive && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                  <span>Tax Inclusive (MRP includes GST)</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 pl-6">
                  Customer sees final total on product card. Base price and GST breakdown are shown on bill. (Recommended for retail).
                </p>
              </div>

              <div
                onClick={() => setTaxInclusive(false)}
                className={`p-3.5 rounded-xl border cursor-pointer transition ${
                  !taxInclusive
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 opacity-70 hover:opacity-100'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${!taxInclusive ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-400'}`}>
                    {!taxInclusive && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                  <span>Tax Exclusive (+ GST added at checkout)</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 pl-6">
                  Product prices are shown net without tax. GST {defaultRate}% is added on top during final checkout.
                </p>
              </div>
            </div>
          </div>

          {/* SECTION 2: Store GSTIN & Business Profile */}
          <div className="space-y-4 p-4.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-500" />
              <span>Store Tax Registration Profile</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Store GSTIN Number (15 Digits)
                </label>
                <input
                  type="text"
                  maxLength={15}
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  placeholder="27AABCU9603R1ZM"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono font-bold tracking-wider text-xs outline-none focus:ring-2 focus:ring-amber-500"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Format: 2 State Digits + 10 PAN Digits + 1 Entity + Z + 1 Checksum
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Business Legal Name
                </label>
                <input
                  type="text"
                  value={businessLegalName}
                  onChange={(e) => setBusinessLegalName(e.target.value)}
                  placeholder="DoWith Global Commerce Store"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs outline-none focus:ring-2 focus:ring-amber-500"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Appears as the official seller name on customer tax receipts.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  State of Registration
                </label>
                <select
                  value={stateCode}
                  onChange={(e) => setStateCode(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s.code} value={s.code}>
                      [{s.code}] {s.name}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-400 mt-1">
                  State Code: <strong className="text-amber-600 dark:text-amber-400">{stateCode}</strong> ({selectedStateObj.name})
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Default HSN / SAC Code
                </label>
                <input
                  type="text"
                  value={hsnCode}
                  onChange={(e) => setHSNCode(e.target.value)}
                  placeholder="8517"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-xs outline-none focus:ring-2 focus:ring-amber-500"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  E.g., 8517 (Electronics/Smart Devices), 6109 (Fashion Apparels)
                </p>
              </div>
            </div>

            {/* Tax Type: Intra vs Inter State */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700/80">
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-2">
                Supply Type & GST Split
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTaxType('intra_state')}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    taxType === 'intra_state'
                      ? 'border-amber-600 bg-amber-50/70 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <div className="font-bold text-xs flex items-center justify-between">
                    <span>Intra-State (Within {selectedStateObj.name})</span>
                    <span className="font-mono text-[10px] bg-amber-200/60 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded">
                      CGST + SGST
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                    Split equally: CGST ({(defaultRate / 2).toFixed(1)}%) + SGST ({(defaultRate / 2).toFixed(1)}%)
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTaxType('inter_state')}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    taxType === 'inter_state'
                      ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <div className="font-bold text-xs flex items-center justify-between">
                    <span>Inter-State (Outside {selectedStateObj.name})</span>
                    <span className="font-mono text-[10px] bg-indigo-200/60 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-300 px-1.5 py-0.5 rounded">
                      IGST (100%)
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                    Combined Integrated Tax: IGST ({defaultRate}%)
                  </p>
                </button>
              </div>
            </div>
          </div>

          {/* SECTION 3: Live Interactive Tax Breakdown Preview */}
          <div className="space-y-3 p-4.5 rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950 text-white border border-slate-800 shadow-md">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-white flex items-center gap-2">
                <Calculator className="w-4 h-4 text-amber-400" />
                <span>Live Tax Calculator & Bill Preview</span>
              </h4>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-300">Test Amount:</span>
                <input
                  type="number"
                  min={1}
                  value={calcAmount}
                  onChange={(e) => setCalcAmount(Math.max(1, parseFloat(e.target.value) || 0))}
                  className="w-24 px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-right font-mono font-bold text-amber-300 text-xs outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-center font-mono">
              <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700">
                <span className="text-[10px] text-slate-400 block uppercase">Base Price</span>
                <span className="text-sm font-bold text-slate-100">₹{basePrice.toFixed(2)}</span>
              </div>

              {taxType === 'intra_state' ? (
                <>
                  <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700">
                    <span className="text-[10px] text-amber-400 block uppercase">CGST ({(defaultRate / 2).toFixed(1)}%)</span>
                    <span className="text-sm font-bold text-amber-300">₹{cgstAmount.toFixed(2)}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700">
                    <span className="text-[10px] text-amber-400 block uppercase">SGST ({(defaultRate / 2).toFixed(1)}%)</span>
                    <span className="text-sm font-bold text-amber-300">₹{sgstAmount.toFixed(2)}</span>
                  </div>
                </>
              ) : (
                <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 col-span-2">
                  <span className="text-[10px] text-indigo-400 block uppercase">IGST ({defaultRate}%)</span>
                  <span className="text-sm font-bold text-indigo-300">₹{igstAmount.toFixed(2)}</span>
                </div>
              )}

              <div className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-800">
                <span className="text-[10px] text-emerald-400 block uppercase font-sans">Final Invoice</span>
                <span className="text-sm font-bold text-emerald-300">₹{finalTotal.toFixed(2)}</span>
              </div>
            </div>

            <div className="text-[11px] text-slate-400 pt-1 flex items-center justify-between border-t border-slate-800">
              <span>HSN: <strong>{hsnCode}</strong> • GSTIN: <strong>{gstin}</strong></span>
              <span className="text-amber-300 font-sans font-semibold">
                {taxInclusive ? '✓ Prices in store catalog show inclusive of tax' : '⚡ Tax is calculated separately at checkout'}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsGstTaxOpen(false)}
              className="py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-xs transition cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="py-2.5 px-6 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-98 text-white font-bold text-xs shadow-md transition disabled:opacity-50 cursor-pointer flex items-center gap-2"
            >
              <Receipt className="w-4 h-4" />
              <span>{isSaving ? 'Saving GST Settings...' : 'Save GST & Tax Settings'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
