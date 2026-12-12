import React, { useState, useEffect } from 'react';
import {
  X,
  Star,
  RotateCcw,
  FileText,
  CheckCircle2,
  AlertCircle,
  Headphones,
  MessageSquareWarning,
  ShieldAlert,
  Loader2,
  Check,
  Ticket,
  KeyRound,
  Copy,
  Store,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { Order, OrderReturnRequest } from '../types/shopping';
import { useShopping } from '../context/ShoppingContext';

interface ProductReturnModalProps {
  order: Order;
  initialProductId?: string;
  onClose: () => void;
}

const QUALITY_LABELS: Record<number, { label: string; tone: string }> = {
  1: { label: '1 / 5 — Very Poor Quality', tone: 'text-rose-600 dark:text-rose-400' },
  2: { label: '2 / 5 — Bad Quality Product', tone: 'text-orange-600 dark:text-orange-400' },
  3: { label: '3 / 5 — Average Quality', tone: 'text-amber-600 dark:text-amber-400' },
  4: { label: '4 / 5 — Good Quality', tone: 'text-emerald-600 dark:text-emerald-400' },
  5: { label: '5 / 5 — Excellent Quality', tone: 'text-emerald-700 dark:text-emerald-300' },
};

const RETURN_REASONS = [
  {
    id: 'Bad quality product',
    title: 'Bad quality product',
    description: 'Product quality is defective, damaged, cheap, or below expectations',
  },
  {
    id: 'No customer care services response',
    title: 'No customer care services response',
    description: 'Customer care did not reply or failed to respond to support requests',
  },
  {
    id: 'Bad quality response of customer care services of the product',
    title: 'Bad quality response of customer care services of the product',
    description: 'Received unhelpful, rude, or poor quality customer care support for this product',
  },
  {
    id: 'Wrong or missing product delivered',
    title: 'Wrong or missing product delivered',
    description: 'Received a different product, wrong size/variant, or missing parts',
  },
  {
    id: 'Does not match photos or description',
    title: 'Does not match photos or description',
    description: 'Delivered item looks or works differently from what was shown in the store',
  },
];

type CareIssueType = 'none' | 'no_response' | 'bad_quality_response' | 'both';

const CUSTOMER_CARE_OPTIONS: Array<{
  value: CareIssueType;
  label: string;
  subtitle: string;
}> = [
  {
    value: 'no_response',
    label: 'No customer care services response',
    subtitle: 'Support never answered calls, messages, or complaints',
  },
  {
    value: 'bad_quality_response',
    label: 'Bad quality response of customer care services of the product',
    subtitle: 'Customer care response was unhelpful, slow, or unsatisfactory',
  },
  {
    value: 'both',
    label: 'Both — No response & Bad quality customer care response',
    subtitle: 'Severe customer care failure while trying to resolve product issues',
  },
  {
    value: 'none',
    label: 'Customer care response was okay / Not applicable',
    subtitle: 'Returning mainly due to product quality or delivery mismatch',
  },
];

export const ProductReturnModal: React.FC<ProductReturnModalProps> = ({
  order,
  initialProductId,
  onClose,
}) => {
  const { submitOrderReturn } = useShopping();

  const items = Array.isArray(order.items) ? order.items : [];
  const defaultProductId =
    initialProductId || items[0]?.product?.id || (items[0] as any)?.productId || undefined;

  const [selectedProductId, setSelectedProductId] = useState<string | undefined>(defaultProductId);

  const selectedItem =
    items.find((it) => (it.product?.id || (it as any).productId) === selectedProductId) || items[0];

  const existingReturn: OrderReturnRequest | undefined = (order.returnRequests || []).find((r) =>
    selectedProductId ? r.productId === selectedProductId : true
  );

  const [requestType, setRequestType] = useState<'return' | 'replacement'>(
    existingReturn?.requestType || 'return'
  );
  const [qualityRating, setQualityRating] = useState<number>(existingReturn?.qualityRating || 0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [selectedReasons, setSelectedReasons] = useState<string[]>(existingReturn?.reasons || []);
  const [careIssue, setCareIssue] = useState<CareIssueType>(
    existingReturn?.customerCareResponseIssue || 'none'
  );
  const [whyReturning, setWhyReturning] = useState<string>(existingReturn?.whyReturning || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<OrderReturnRequest | null>(null);
  const [copiedField, setCopiedField] = useState<'ticket' | 'key' | null>(null);

  // Sync form fields if user switches between products in a multi-item delivered order
  useEffect(() => {
    const match = (order.returnRequests || []).find((r) =>
      selectedProductId ? r.productId === selectedProductId : true
    );
    setRequestType(match?.requestType || 'return');
    setQualityRating(match?.qualityRating || 0);
    setSelectedReasons(match?.reasons || []);
    setCareIssue(match?.customerCareResponseIssue || 'none');
    setWhyReturning(match?.whyReturning || '');
    setErrorMsg(null);
    setSubmittedRecord(null);
  }, [selectedProductId, order.returnRequests]);

  const handleCopy = async (text: string, field: 'ticket' | 'key') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 1800);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  const toggleReason = (reasonId: string) => {
    setErrorMsg(null);
    setSelectedReasons((prev) => {
      const exists = prev.includes(reasonId);
      const next = exists ? prev.filter((r) => r !== reasonId) : [...prev, reasonId];

      const hasNoResp = next.includes('No customer care services response');
      const hasBadResp = next.includes('Bad quality response of customer care services of the product');
      if (hasNoResp && hasBadResp) {
        setCareIssue('both');
      } else if (hasNoResp) {
        setCareIssue('no_response');
      } else if (hasBadResp) {
        setCareIssue('bad_quality_response');
      }

      return next;
    });
  };

  const handleSelectCareIssue = (val: CareIssueType) => {
    setErrorMsg(null);
    setCareIssue(val);

    setSelectedReasons((prev) => {
      let next = prev.filter(
        (r) =>
          r !== 'No customer care services response' &&
          r !== 'Bad quality response of customer care services of the product'
      );
      if (val === 'no_response' || val === 'both') {
        next = [...next, 'No customer care services response'];
      }
      if (val === 'bad_quality_response' || val === 'both') {
        next = [...next, 'Bad quality response of customer care services of the product'];
      }
      return next;
    });
  };

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (qualityRating < 1 || qualityRating > 5) {
      setErrorMsg('Please select a star rating (1 to 5 stars) for the product quality.');
      return;
    }

    if (selectedReasons.length === 0 && !whyReturning.trim() && careIssue === 'none') {
      setErrorMsg('Please select at least one return reason or write why you are returning/replacing this product.');
      return;
    }

    setIsSubmitting(true);
    try {
      const productName =
        selectedItem?.product?.name ||
        items.map((i) => i.product?.name).filter(Boolean).join(', ') ||
        'Delivered Product';
      const productImage = selectedItem?.product?.image;

      const res = await submitOrderReturn(order.id, {
        requestType,
        productId: selectedItem?.product?.id || selectedProductId,
        productName,
        productImage,
        qualityRating,
        reasons: selectedReasons,
        customerCareResponseIssue: careIssue,
        whyReturning: whyReturning.trim(),
      });

      if (!res.success || !res.returnRequest) {
        setErrorMsg(res.error || 'Could not generate return ticket. Please try again.');
        return;
      }

      setSubmittedRecord(res.returnRequest);
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeStars = hoverRating || qualityRating;
  const activeQualityMeta = activeStars ? QUALITY_LABELS[activeStars] : null;

  const getCareLabel = (val: CareIssueType) => {
    const found = CUSTOMER_CARE_OPTIONS.find((opt) => opt.value === val);
    return found ? found.label : 'None';
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Product Return & Replacement Page"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0">
              {submittedRecord ? <Ticket className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-black tracking-tight">
                  {submittedRecord ? 'Ticket Generated Successfully 🎟️' : 'Product Return & Replacement Page 📄'}
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider">
                  DELIVERED
                </span>
              </div>
              <p className="text-[11px] text-amber-50 truncate">
                Order #{order.orderNumber} • Rate product quality, reason for return &amp; customer care feedback
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close return page"
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5 text-xs text-slate-700 dark:text-slate-200">
          {submittedRecord ? (
            /* TICKET GENERATED SUCCESSFULLY + GENERATED KEY + SELLER & ADMIN SYNC CONFIRMATION */
            <div className="space-y-4 py-1">
              <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 dark:from-emerald-950/50 dark:via-teal-950/40 dark:to-slate-900 border-2 border-emerald-300 dark:border-emerald-700 text-center space-y-3 shadow-sm">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-lg">
                  <Ticket className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base sm:text-lg font-black text-emerald-950 dark:text-white">
                    🎟️ Ticket Generated Successfully!
                  </h3>
                  <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                    Your {submittedRecord.requestType === 'replacement' ? 'Replacement' : 'Return'} Ticket &amp; Verification Key have been generated and sent with all information to the <strong>DoWith Seller Portal</strong> and <strong>Admin Full Dashboard</strong>.
                  </p>
                </div>

                {/* Ticket Number & Generated Key Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-left">
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 shadow-2xs flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <Ticket className="w-3 h-3" />
                        Ticket Number 🎟️
                      </span>
                      <p className="font-mono font-black text-sm text-slate-900 dark:text-white truncate mt-0.5">
                        {submittedRecord.ticketNumber || submittedRecord.id}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(submittedRecord.ticketNumber || submittedRecord.id, 'ticket')}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold flex items-center gap-1 shrink-0 cursor-pointer transition"
                    >
                      {copiedField === 'ticket' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedField === 'ticket' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 shadow-2xs flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1">
                        <KeyRound className="w-3 h-3" />
                        Generated Key 🗝️
                      </span>
                      <p className="font-mono font-black text-xs sm:text-sm text-slate-900 dark:text-white truncate mt-0.5">
                        {submittedRecord.accessKey}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(submittedRecord.accessKey, 'key')}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-200/80 hover:bg-amber-300 dark:bg-amber-900 dark:hover:bg-amber-800 text-amber-950 dark:text-amber-100 text-[10px] font-bold flex items-center gap-1 shrink-0 cursor-pointer transition"
                    >
                      {copiedField === 'key' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedField === 'key' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                {/* Live Delivery Confirmation to Seller Portal & Admin Dashboard */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-left">
                  <div className="p-2.5 rounded-xl bg-indigo-600 text-white flex items-center gap-2 text-[11px] font-bold shadow-xs">
                    <Store className="w-4 h-4 text-cyan-300 shrink-0" />
                    <span>Sent to DoWith Seller Portal ✓</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 dark:bg-indigo-950 text-white flex items-center gap-2 text-[11px] font-bold shadow-xs border border-indigo-500/30">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Sent to Admin Full Dashboard ✓</span>
                  </div>
                </div>
              </div>

              {/* All Submitted Ticket Information */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-3 min-w-0">
                    {submittedRecord.productImage && (
                      <img
                        src={submittedRecord.productImage}
                        alt={submittedRecord.productName}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-black text-slate-900 dark:text-white truncate">
                        {submittedRecord.productName}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Order #{submittedRecord.orderNumber} •{' '}
                        <strong className="uppercase text-orange-600 dark:text-orange-400">
                          {submittedRecord.requestType === 'replacement' ? 'Order Replacement' : 'Order Return'}
                        </strong>
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-black uppercase shrink-0">
                    {submittedRecord.status.replace(/_/g, ' ')}
                  </span>
                </div>

                {/* Quality Stars Summary */}
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-600 dark:text-slate-300">
                    Product Quality Rating:
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= submittedRecord.qualityRating
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    ))}
                    <span className="ml-1 font-black text-slate-900 dark:text-white">
                      {submittedRecord.qualityRating}/5
                    </span>
                  </div>
                </div>

                {/* Reasons Summary */}
                {submittedRecord.reasons.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="font-bold text-slate-600 dark:text-slate-300 block">
                      Selected Return Reasons:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {submittedRecord.reasons.map((r, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800 text-[11px] font-bold"
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Customer Care Response Issue Summary */}
                <div className="space-y-1">
                  <span className="font-bold text-slate-600 dark:text-slate-300 block">
                    Customer Care Service Feedback:
                  </span>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {getCareLabel(submittedRecord.customerCareResponseIssue)}
                  </p>
                </div>

                {/* Written Reason Summary */}
                {submittedRecord.whyReturning && (
                  <div className="space-y-1">
                    <span className="font-bold text-slate-600 dark:text-slate-300 block">
                      Customer Notes (Why Returning):
                    </span>
                    <p className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200">
                      {submittedRecord.whyReturning}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSubmittedRecord(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer transition"
                >
                  Edit Ticket Details
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-black cursor-pointer transition"
                >
                  Done • Back to Orders
                </button>
              </div>
            </div>
          ) : (
            /* RETURN / REPLACEMENT FORM PAGE */
            <form onSubmit={handleSubmitReturn} className="space-y-5">
              {/* Delivered Product Selector / Preview */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Delivered Product to Return / Replace
                  </span>
                  {existingReturn && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[10px] font-mono font-bold">
                      🎟️ {existingReturn.ticketNumber || existingReturn.id} • 🗝️ {existingReturn.accessKey}
                    </span>
                  )}
                </div>

                {items.length > 1 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {items.map((it, idx) => {
                      const pId = it.product?.id || (it as any).productId || String(idx);
                      const isSelected = pId === (selectedItem?.product?.id || (selectedItem as any)?.productId);
                      return (
                        <button
                          key={pId}
                          type="button"
                          onClick={() => setSelectedProductId(pId)}
                          className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition cursor-pointer ${
                            isSelected
                              ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30 ring-2 ring-orange-500/20'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300'
                          }`}
                        >
                          <img
                            src={it.product?.image}
                            alt={it.product?.name}
                            className="w-11 h-11 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-slate-900 dark:text-white truncate">
                              {it.product?.name}
                            </p>
                            <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                              Qty: {it.quantity} • ${(Number(it.product?.price || 0) * it.quantity).toFixed(2)}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : selectedItem ? (
                  <div className="flex items-center gap-3">
                    <img
                      src={selectedItem.product?.image}
                      alt={selectedItem.product?.name}
                      className="w-14 h-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-black text-slate-900 dark:text-white truncate">
                        {selectedItem.product?.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Qty: {selectedItem.quantity} • Total: $
                        {(Number(selectedItem.product?.price || 0) * selectedItem.quantity).toFixed(2)}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-black flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      DELIVERED
                    </span>
                  </div>
                ) : null}
              </div>

              {/* REQUEST TYPE: RETURN OR REPLACEMENT */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRequestType('return')}
                  className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer flex items-center gap-2.5 ${
                    requestType === 'return'
                      ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      requestType === 'return'
                        ? 'bg-orange-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    <RotateCcw className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 dark:text-white">Return Product</p>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                      Pickup &amp; refund ticket
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setRequestType('replacement')}
                  className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer flex items-center gap-2.5 ${
                    requestType === 'replacement'
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      requestType === 'replacement'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    <RefreshCw className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 dark:text-white">Order Replacement</p>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                      Exchange for a new item
                    </p>
                  </div>
                </button>
              </div>

              {/* SECTION 1: PRODUCT QUALITY STARS 🤩 */}
              <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/50 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                      1. Rate Product Quality (Stars 🤩)
                    </h3>
                  </div>
                  {activeQualityMeta && (
                    <span className={`text-xs font-extrabold ${activeQualityMeta.tone}`}>
                      {activeQualityMeta.label}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-center sm:justify-start gap-2 sm:gap-3 py-1">
                  {[1, 2, 3, 4, 5].map((starValue) => {
                    const isFilled = starValue <= activeStars;
                    return (
                      <button
                        key={starValue}
                        type="button"
                        onMouseEnter={() => setHoverRating(starValue)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => {
                          setQualityRating(starValue);
                          setErrorMsg(null);
                        }}
                        aria-label={`Rate ${starValue} out of 5 stars`}
                        className={`p-2 sm:p-2.5 rounded-2xl border transition active:scale-95 cursor-pointer ${
                          isFilled
                            ? 'bg-amber-100 dark:bg-amber-900/50 border-amber-400 shadow-xs'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-amber-300'
                        }`}
                      >
                        <Star
                          className={`w-7 h-7 sm:w-8 sm:h-8 transition ${
                            isFilled
                              ? 'text-amber-400 fill-amber-400 scale-105'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tap 1 to 5 stars to rate the quality of the delivered product.
                </p>
              </div>

              {/* SECTION 2: WHY RETURNING (REASONS CHECKLIST) */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <MessageSquareWarning className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                    2. Why are you {requestType === 'replacement' ? 'replacing' : 'returning'} this product?
                  </h3>
                </div>

                <div className="space-y-2">
                  {RETURN_REASONS.map((reason) => {
                    const checked = selectedReasons.includes(reason.id);
                    return (
                      <button
                        key={reason.id}
                        type="button"
                        onClick={() => toggleReason(reason.id)}
                        className={`w-full flex items-start gap-3 p-3 rounded-xl border text-left transition cursor-pointer ${
                          checked
                            ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-700 shadow-2xs'
                            : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 mt-0.5 rounded-md border flex items-center justify-center shrink-0 transition ${
                            checked
                              ? 'bg-rose-600 border-rose-600 text-white'
                              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                            {reason.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {reason.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SECTION 3: CUSTOMER CARE SERVICES RESPONSE FEEDBACK */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center gap-2">
                  <Headphones className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                    3. Customer Care Services Response of the Product
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CUSTOMER_CARE_OPTIONS.map((opt) => {
                    const active = careIssue === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleSelectCareIssue(opt.value)}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                          active
                            ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 ring-1 ring-indigo-500/30'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <span
                            className={`w-4 h-4 mt-0.5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              active
                                ? 'border-indigo-600 bg-indigo-600'
                                : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11.5px] font-extrabold text-slate-900 dark:text-white leading-snug">
                              {opt.label}
                            </p>
                            <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                              {opt.subtitle}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SECTION 4: ADDITIONAL DETAILS */}
              <div className="space-y-1.5">
                <label
                  htmlFor="why-returning-details"
                  className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5"
                >
                  <ShieldAlert className="w-4 h-4 text-amber-600" />
                  <span>4. Additional Details (Why returning / Customer care issue)</span>
                </label>
                <textarea
                  id="why-returning-details"
                  rows={3}
                  value={whyReturning}
                  onChange={(e) => {
                    setWhyReturning(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="Describe the product quality issue, why you are returning/replacing it, or what happened with customer care services..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 resize-none"
                />
              </div>

              {/* Error Banner */}
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Footer Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <span className="text-[10.5px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5 text-amber-500" />
                  Generates Ticket 🎟️ &amp; Key 🗝️ sent to Seller Portal &amp; Admin Dashboard
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-rose-600 hover:from-orange-500 hover:to-rose-500 disabled:opacity-60 text-white text-xs font-black shadow-md flex items-center gap-2 cursor-pointer transition active:scale-95"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Generating Ticket...</span>
                      </>
                    ) : (
                      <>
                        <Ticket className="w-4 h-4" />
                        <span>
                          {existingReturn
                            ? 'Update & Resend Ticket 🎟️'
                            : `Submit ${requestType === 'replacement' ? 'Replacement' : 'Return'} & Generate Ticket 🎟️`}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
