import React, { useState, useEffect } from 'react';
import {
  Ticket,
  KeyRound,
  Star,
  Headphones,
  Search,
  RefreshCw,
  CheckCircle2,
  Copy,
  Check,
  Store,
  ShieldCheck,
  User,
  Phone,
  Mail,
  MapPin,
  FileText,
  RotateCcw,
  AlertTriangle,
  Save,
  Clock,
} from 'lucide-react';
import { OrderReturnRequest } from '../types/shopping';
import { useShopping } from '../context/ShoppingContext';

interface AdminReturnCustomerServicePageProps {
  mode?: 'admin' | 'seller';
  sellerEmail?: string;
}

const STATUS_OPTIONS: Array<{
  value: OrderReturnRequest['status'];
  label: string;
  badgeClass: string;
}> = [
  {
    value: 'requested',
    label: 'Requested (New Ticket)',
    badgeClass: 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200 border-amber-300 dark:border-amber-700',
  },
  {
    value: 'approved',
    label: 'Approved',
    badgeClass: 'bg-blue-100 text-blue-900 dark:bg-blue-950/70 dark:text-blue-200 border-blue-300 dark:border-blue-700',
  },
  {
    value: 'pickup_scheduled',
    label: '3. Pickup Scheduled',
    badgeClass: 'bg-indigo-100 text-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-200 border-indigo-300 dark:border-indigo-700',
  },
  {
    value: 'return_in_transit',
    label: '4. Return In Transit to Seller',
    badgeClass: 'bg-purple-100 text-purple-900 dark:bg-purple-950/70 dark:text-purple-200 border-purple-300 dark:border-purple-700',
  },
  {
    value: 'replacement_dispatched',
    label: '4. Replacement Dispatched',
    badgeClass: 'bg-cyan-100 text-cyan-900 dark:bg-cyan-950/70 dark:text-cyan-200 border-cyan-300 dark:border-cyan-700',
  },
  {
    value: 'completed',
    label: '5. Returned to Seller / Completed',
    badgeClass: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700',
  },
  {
    value: 'rejected',
    label: 'Rejected',
    badgeClass: 'bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200 border-rose-300 dark:border-rose-700',
  },
];

const CARE_ISSUE_LABELS: Record<OrderReturnRequest['customerCareResponseIssue'], string> = {
  no_response: 'No customer care services response',
  bad_quality_response: 'Bad quality response of customer care services of the product',
  both: 'Both: No response & Bad quality response of customer care services',
  none: 'Customer care response was okay / Not flagged',
};

export const AdminReturnCustomerServicePage: React.FC<AdminReturnCustomerServicePageProps> = ({
  mode = 'admin',
  sellerEmail,
}) => {
  const {
    returnTickets,
    isReturnTicketsLoading,
    fetchReturnTickets,
    updateReturnTicketStatus,
  } = useShopping();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderReturnRequest['status']>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'return' | 'replacement'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [draftStatuses, setDraftStatuses] = useState<Record<string, OrderReturnRequest['status']>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [draftReturnLocations, setDraftReturnLocations] = useState<Record<string, string>>({});
  const [draftSellerReturnAddresses, setDraftSellerReturnAddresses] = useState<Record<string, string>>({});
  const [draftReturnCarriers, setDraftReturnCarriers] = useState<Record<string, string>>({});
  const [draftReturnTrackingNumbers, setDraftReturnTrackingNumbers] = useState<Record<string, string>>({});
  const [savingTicketId, setSavingTicketId] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<Record<string, { type: 'success' | 'error'; msg: string }>>({});

  useEffect(() => {
    fetchReturnTickets(mode === 'seller' ? sellerEmail : undefined);
  }, [fetchReturnTickets, mode, sellerEmail]);

  const handleCopyKey = async (value: string, idKey: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(idKey);
      window.setTimeout(() => setCopiedId((prev) => (prev === idKey ? null : prev)), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveTicketUpdate = async (
    ticket: OrderReturnRequest,
    overrideStatus?: OrderReturnRequest['status'],
    overrideLocation?: string
  ) => {
    const key = ticket.ticketNumber || ticket.id;
    const nextStatus = overrideStatus || draftStatuses[key] || ticket.status;
    const nextNotes = draftNotes[key] !== undefined ? draftNotes[key] : ticket.adminNotes || '';
    const nextReturnLocation =
      overrideLocation !== undefined
        ? overrideLocation
        : draftReturnLocations[key] !== undefined
        ? draftReturnLocations[key]
        : ticket.returnCurrentLocation || '';
    const nextSellerReturnAddress =
      draftSellerReturnAddresses[key] !== undefined
        ? draftSellerReturnAddresses[key]
        : ticket.sellerReturnAddress || '';
    const nextReturnCarrier =
      draftReturnCarriers[key] !== undefined
        ? draftReturnCarriers[key]
        : ticket.returnCarrier || '';
    const nextReturnTrackingNumber =
      draftReturnTrackingNumbers[key] !== undefined
        ? draftReturnTrackingNumbers[key]
        : ticket.returnTrackingNumber || '';

    setSavingTicketId(key);
    setSaveFeedback((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
    try {
      const res = await updateReturnTicketStatus(key, nextStatus, nextNotes, {
        returnCurrentLocation: nextReturnLocation,
        sellerReturnAddress: nextSellerReturnAddress,
        returnCarrier: nextReturnCarrier,
        returnTrackingNumber: nextReturnTrackingNumber,
      });
      if (res.success) {
        if (overrideStatus) {
          setDraftStatuses((prev) => ({ ...prev, [key]: overrideStatus }));
        }
        if (overrideLocation) {
          setDraftReturnLocations((prev) => ({ ...prev, [key]: overrideLocation }));
        }
        setSaveFeedback((prev) => ({
          ...prev,
          [key]: {
            type: 'success',
            msg: 'Return tracking step, current product return location & seller info synced to Customer Order & Tracking!',
          },
        }));
      } else {
        setSaveFeedback((prev) => ({
          ...prev,
          [key]: { type: 'error', msg: res.error || 'Failed to update ticket.' },
        }));
      }
    } finally {
      setSavingTicketId(null);
    }
  };

  const filteredTickets = returnTickets.filter((ticket) => {
    if (statusFilter !== 'all' && ticket.status !== statusFilter) return false;
    if (typeFilter !== 'all' && (ticket.requestType || 'return') !== typeFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      (ticket.ticketNumber || ticket.id || '').toLowerCase().includes(q) ||
      (ticket.accessKey || '').toLowerCase().includes(q) ||
      (ticket.orderNumber || '').toLowerCase().includes(q) ||
      (ticket.productName || '').toLowerCase().includes(q) ||
      (ticket.customerName || '').toLowerCase().includes(q) ||
      (ticket.customerEmail || '').toLowerCase().includes(q) ||
      (ticket.whyReturning || '').toLowerCase().includes(q) ||
      (ticket.reasons || []).join(' ').toLowerCase().includes(q)
    );
  });

  const totalCount = returnTickets.length;
  const pendingCount = returnTickets.filter((t) => t.status === 'requested').length;
  const replacementCount = returnTickets.filter((t) => t.requestType === 'replacement').length;
  const careComplaintCount = returnTickets.filter(
    (t) => t.customerCareResponseIssue && t.customerCareResponseIssue !== 'none'
  ).length;
  const avgStars =
    totalCount > 0
      ? (returnTickets.reduce((sum, t) => sum + (Number(t.qualityRating) || 0), 0) / totalCount).toFixed(1)
      : '—';

  return (
    <div className="space-y-4">
      {/* Page Hero Banner */}
      <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-orange-600 via-rose-600 to-indigo-700 text-white shadow-lg flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0">
            <Ticket className="w-6 h-6 text-amber-200" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-black tracking-tight flex items-center gap-2 flex-wrap">
              <span>
                {mode === 'seller'
                  ? 'DoWith Seller Portal — Return & Replacement Tickets 🎟️'
                  : 'Return Customer Service Page 📄'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">
                {totalCount} {totalCount === 1 ? 'Ticket' : 'Tickets'}
              </span>
            </h3>
            <p className="text-[11px] text-orange-50 mt-0.5">
              All customer return &amp; replacement tickets with Generated Keys 🗝️, product quality stars, return reasons, and customer care service feedback.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchReturnTickets(mode === 'seller' ? sellerEmail : undefined)}
          className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isReturnTicketsLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Tickets</span>
        </button>
      </div>

      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
          <span className="text-[10px] font-bold uppercase text-slate-500">Total Tickets</span>
          <p className="text-lg font-black text-slate-900 dark:text-white mt-0.5">{totalCount}</p>
        </div>
        <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
          <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">New / Pending</span>
          <p className="text-lg font-black text-amber-800 dark:text-amber-200 mt-0.5">{pendingCount}</p>
        </div>
        <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60">
          <span className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-300">Replacements</span>
          <p className="text-lg font-black text-indigo-800 dark:text-indigo-200 mt-0.5">{replacementCount}</p>
        </div>
        <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60">
          <span className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-300">Care Issues</span>
          <p className="text-lg font-black text-rose-800 dark:text-rose-200 mt-0.5">{careComplaintCount}</p>
        </div>
        <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 col-span-2 sm:col-span-1">
          <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Avg Quality ★</span>
          <p className="text-lg font-black text-emerald-800 dark:text-emerald-200 mt-0.5">{avgStars}</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Ticket 🎟️, Generated Key 🗝️, Order #, Customer, or Product..."
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-orange-500"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | 'return' | 'replacement')}
          className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none"
        >
          <option value="all">All Types</option>
          <option value="return">Return Only</option>
          <option value="replacement">Replacement Only</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderReturnRequest['status'])}
          className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none"
        >
          <option value="all">All Statuses</option>
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Tickets List */}
      {filteredTickets.length === 0 ? (
        <div className="p-10 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
          <Ticket className="w-10 h-10 mx-auto text-orange-400" />
          <p className="text-sm font-black text-slate-900 dark:text-white">
            No Return or Replacement Tickets Found
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            When a customer submits a Return or Replacement on a delivered order, the generated Ticket 🎟️, Key 🗝️, quality rating stars, and customer care feedback appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTickets.map((ticket) => {
            const tKey = ticket.ticketNumber || ticket.id;
            const currentStatus = draftStatuses[tKey] || ticket.status;
            const currentNotes = draftNotes[tKey] !== undefined ? draftNotes[tKey] : ticket.adminNotes || '';
            const statusMeta = STATUS_OPTIONS.find((s) => s.value === ticket.status) || STATUS_OPTIONS[0];
            const hasCareIssue = ticket.customerCareResponseIssue && ticket.customerCareResponseIssue !== 'none';
            const fb = saveFeedback[tKey];

            return (
              <div
                key={tKey}
                className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm overflow-hidden"
              >
                {/* Top Ticket & Key Header Bar */}
                <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-orange-600 text-white font-mono font-black text-xs flex items-center gap-1">
                      <Ticket className="w-3.5 h-3.5" />
                      {tKey}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleCopyKey(ticket.accessKey || '', `${tKey}_key`)}
                      className="px-2.5 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/50 text-amber-200 font-mono font-black text-[11px] flex items-center gap-1.5 cursor-pointer transition"
                      title="Click to copy Generated Key"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-amber-300" />
                      <span>{ticket.accessKey || 'KEY-VERIFIED'}</span>
                      {copiedId === `${tKey}_key` ? (
                        <Check className="w-3 h-3 text-emerald-300" />
                      ) : (
                        <Copy className="w-3 h-3 opacity-80" />
                      )}
                    </button>

                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                        ticket.requestType === 'replacement'
                          ? 'bg-indigo-500 text-white'
                          : 'bg-rose-500 text-white'
                      }`}
                    >
                      {ticket.requestType === 'replacement' ? 'Order Replacement' : 'Product Return'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase ${statusMeta.badgeClass}`}>
                      {statusMeta.label}
                    </span>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(ticket.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Body: ALL Information Filled by User on the Return Page 📄 */}
                <div className="p-4 space-y-4">
                  {/* Synced Confirmation Badges */}
                  <div className="flex flex-wrap items-center gap-2 text-[10.5px]">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-bold flex items-center gap-1">
                      <Store className="w-3 h-3" />
                      DoWith Seller Portal Synced ✓
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      Admin Full Dashboard Synced ✓
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono font-bold">
                      Order #{ticket.orderNumber}
                    </span>
                  </div>

                  {/* Product & Customer 2-Column Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Delivered Product Info */}
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-3">
                      {ticket.productImage ? (
                        <img
                          src={ticket.productImage}
                          alt={ticket.productName}
                          className="w-14 h-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0">
                          <RotateCcw className="w-5 h-5 text-slate-500" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <span className="text-[10px] font-black uppercase text-slate-400">
                          Delivered Product
                        </span>
                        <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                          {ticket.productName}
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300">
                          Qty: <strong>{ticket.productQuantity || 1}</strong>
                          {ticket.productPrice !== undefined && (
                            <>
                              {' '}• Price: <strong>${Number(ticket.productPrice).toFixed(2)}</strong>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Customer Contact Info */}
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1 text-[11px]">
                      <span className="text-[10px] font-black uppercase text-slate-400 block">
                        Customer Information
                      </span>
                      <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                        <User className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span>{ticket.customerName || 'Customer'}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-300">
                        {ticket.customerEmail && (
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3 text-slate-400" />
                            {ticket.customerEmail}
                          </span>
                        )}
                        {ticket.customerPhone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            {ticket.customerPhone}
                          </span>
                        )}
                      </div>
                      {ticket.customerAddress && (
                        <div className="flex items-start gap-1 text-slate-500 dark:text-slate-400">
                          <MapPin className="w-3 h-3 mt-0.5 shrink-0" />
                          <span className="line-clamp-1">{ticket.customerAddress}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ALL RETURN PAGE FORM FIELDS: Stars + Reasons + Customer Care Response + Written Why Returning */}
                  <div className="p-3.5 rounded-2xl bg-amber-50/50 dark:bg-slate-800/80 border border-amber-200/80 dark:border-slate-700 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap border-b border-amber-200/70 dark:border-slate-700 pb-2">
                      <span className="text-[11px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5" />
                        Complete Information Filled on Return Page 📄
                      </span>

                      {/* Product Quality Stars 🤩 */}
                      <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-amber-200 dark:border-amber-800">
                        <span className="text-[10.5px] font-bold text-slate-600 dark:text-slate-300">
                          Product Quality:
                        </span>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= ticket.qualityRating
                                  ? 'text-amber-400 fill-amber-400'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="font-black text-xs text-slate-900 dark:text-white ml-0.5">
                          {ticket.qualityRating}/5
                        </span>
                      </div>
                    </div>

                    {/* Selected Return Reasons */}
                    <div className="space-y-1">
                      <span className="text-[10.5px] font-extrabold uppercase text-slate-500 dark:text-slate-400 block">
                        Selected Return Reasons:
                      </span>
                      {ticket.reasons && ticket.reasons.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {ticket.reasons.map((reason, rIdx) => (
                            <span
                              key={rIdx}
                              className="px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800 text-[11px] font-bold"
                            >
                              {reason}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 italic">No checklist reason selected</p>
                      )}
                    </div>

                    {/* Customer Care Services Response Feedback */}
                    <div
                      className={`p-2.5 rounded-xl border flex items-start gap-2 ${
                        hasCareIssue
                          ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {hasCareIssue ? (
                        <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      ) : (
                        <Headphones className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <span className="text-[10px] font-black uppercase tracking-wider block opacity-80">
                          Customer Care Services Response Feedback
                        </span>
                        <p className="text-xs font-extrabold mt-0.5">
                          {CARE_ISSUE_LABELS[ticket.customerCareResponseIssue || 'none']}
                        </p>
                      </div>
                    </div>

                    {/* Customer Written Why Returning Explanation */}
                    <div className="space-y-1">
                      <span className="text-[10.5px] font-extrabold uppercase text-slate-500 dark:text-slate-400 block">
                        Customer Written Reason (Why Returning):
                      </span>
                      <p className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 leading-relaxed">
                        {ticket.whyReturning || 'No additional written comments provided.'}
                      </p>
                    </div>
                  </div>

                  {/* SELLER / ADMIN RETURN TRACKING SYSTEM: Update Return Step, Current Return Location & Seller Return Destination */}
                  <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/80 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-black uppercase tracking-wider text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                        Live Return Tracking System &amp; Seller Return Information (Synced to Customer Order &amp; Tracking)
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[9.5px] font-black uppercase">
                        Step {ticket.returnStep || 1} of 5
                      </span>
                    </div>

                    {/* 1-Tap Return Step Pipeline Buttons */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        {
                          step: 1,
                          status: 'requested' as OrderReturnRequest['status'],
                          label: '1. Requested',
                          defaultLoc: ticket.customerAddress
                            ? `Customer Pickup Location (${ticket.customerAddress})`
                            : 'Customer Address — Awaiting Return Pickup',
                        },
                        {
                          step: 2,
                          status: 'approved' as OrderReturnRequest['status'],
                          label: '2. Seller Approved',
                          defaultLoc: 'Return Approved by Seller — Assigning Reverse Courier Pickup',
                        },
                        {
                          step: 3,
                          status: 'pickup_scheduled' as OrderReturnRequest['status'],
                          label: '3. Pickup Scheduled',
                          defaultLoc: ticket.customerAddress
                            ? `Reverse Courier Dispatched to ${ticket.customerAddress}`
                            : 'Reverse Courier Out for Customer Doorstep Pickup',
                        },
                        {
                          step: 4,
                          status: 'return_in_transit' as OrderReturnRequest['status'],
                          label: '4. Return In Transit',
                          defaultLoc: 'Picked Up from Customer — In Transit to Seller Return Hub',
                        },
                        {
                          step: 5,
                          status: 'completed' as OrderReturnRequest['status'],
                          label: '5. Returned to Seller',
                          defaultLoc:
                            draftSellerReturnAddresses[tKey] ||
                            ticket.sellerReturnAddress ||
                            `${ticket.sellerShopName || 'DoWith Official Store'} Return Hub — Received & Verified`,
                        },
                      ].map((btn) => {
                        const isCurrent = currentStatus === btn.status;
                        return (
                          <button
                            key={btn.status}
                            type="button"
                            disabled={savingTicketId === tKey}
                            onClick={() => handleSaveTicketUpdate(ticket, btn.status, btn.defaultLoc)}
                            className={`px-2.5 py-1.5 rounded-xl text-[10.5px] font-black transition cursor-pointer active:scale-95 border ${
                              isCurrent
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-indigo-400'
                            }`}
                          >
                            {btn.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Grid for Where the Product Is Right Now & Seller Return Destination Address */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[10px] font-black uppercase text-slate-600 dark:text-slate-300 block mb-1">
                          📍 Where Returning Product Is Right Now (Live Hub / City):
                        </label>
                        <input
                          type="text"
                          value={
                            draftReturnLocations[tKey] !== undefined
                              ? draftReturnLocations[tKey]
                              : ticket.returnCurrentLocation || ''
                          }
                          onChange={(e) =>
                            setDraftReturnLocations((prev) => ({
                              ...prev,
                              [tKey]: e.target.value,
                            }))
                          }
                          placeholder="e.g. Picked up at Customer City / In Transit at Jabalpur Hub..."
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-black uppercase text-slate-600 dark:text-slate-300 block mb-1">
                          🏪 Seller Information — Where Product Is For Returning (Seller Hub Address):
                        </label>
                        <input
                          type="text"
                          value={
                            draftSellerReturnAddresses[tKey] !== undefined
                              ? draftSellerReturnAddresses[tKey]
                              : ticket.sellerReturnAddress ||
                                `${ticket.sellerShopName || 'DoWith Official Store'} Return & Quality Hub, Mathura / Delhi NCR Warehouse`
                          }
                          onChange={(e) =>
                            setDraftSellerReturnAddresses((prev) => ({
                              ...prev,
                              [tKey]: e.target.value,
                            }))
                          }
                          placeholder="Seller Return Warehouse / Shop Address..."
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    {/* Reverse Courier Partner & Return AWB Tracking Number */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[10px] font-black uppercase text-slate-600 dark:text-slate-300 block mb-1">
                          🚚 Reverse Pickup Courier Partner:
                        </label>
                        <input
                          type="text"
                          value={
                            draftReturnCarriers[tKey] !== undefined
                              ? draftReturnCarriers[tKey]
                              : ticket.returnCarrier || 'DoWith Reverse Express'
                          }
                          onChange={(e) =>
                            setDraftReturnCarriers((prev) => ({
                              ...prev,
                              [tKey]: e.target.value,
                            }))
                          }
                          placeholder="e.g. DoWith Reverse Express / Delhivery Reverse"
                          className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black uppercase text-slate-600 dark:text-slate-300 block mb-1">
                          🔖 Return Tracking Number (AWB):
                        </label>
                        <input
                          type="text"
                          value={
                            draftReturnTrackingNumbers[tKey] !== undefined
                              ? draftReturnTrackingNumbers[tKey]
                              : ticket.returnTrackingNumber || ''
                          }
                          onChange={(e) =>
                            setDraftReturnTrackingNumbers((prev) => ({
                              ...prev,
                              [tKey]: e.target.value,
                            }))
                          }
                          placeholder="e.g. RET-AWB-948201"
                          className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    {/* Status Dropdown + Seller Note + Save Button */}
                    <div className="pt-2 border-t border-indigo-200/70 dark:border-indigo-800/70 flex flex-wrap items-center gap-2">
                      <select
                        value={currentStatus}
                        onChange={(e) =>
                          setDraftStatuses((prev) => ({
                            ...prev,
                            [tKey]: e.target.value as OrderReturnRequest['status'],
                          }))
                        }
                        className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      <input
                        type="text"
                        value={currentNotes}
                        onChange={(e) =>
                          setDraftNotes((prev) => ({
                            ...prev,
                            [tKey]: e.target.value,
                          }))
                        }
                        placeholder="Add seller return update / customer service note..."
                        className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                      />

                      <button
                        type="button"
                        disabled={savingTicketId === tKey}
                        onClick={() => handleSaveTicketUpdate(ticket)}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer transition active:scale-95"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingTicketId === tKey ? 'Syncing...' : 'Save & Sync Return Tracking'}</span>
                      </button>
                    </div>
                  </div>

                  {fb && (
                    <div
                      className={`p-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 ${
                        fb.type === 'success'
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{fb.msg}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
