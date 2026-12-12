import React, { useState, useEffect, useMemo } from 'react';
import { useShopping } from '../context/ShoppingContext';
import { NotificationTargetPage, AdminSentNotificationRecord, ProductComplaint } from '../types/shopping';
import {
  X,
  Bell,
  Send,
  Users,
  UserCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  Smartphone,
  ShieldCheck,
  RefreshCw,
  CheckCheck,
  ArrowLeft,
  Search,
  Edit3,
  Save,
  MessageSquare,
  Package,
  Store,
  AlertTriangle
} from 'lucide-react';

export const AdminNotificationCentreModal: React.FC = () => {
  const {
    isAdminNotificationCentreOpen,
    setIsAdminNotificationCentreOpen,
    setIsConnectionSettingsOpen,
    setIsSellerPortalOpen,
    adminSentNotifications,
    notificationRecipientsDirectory,
    fetchAdminNotifications,
    sendAdminNotification,
    editAdminNotification,
    orders,
    sellerOrders,
    sellerDetails,
    fetchOrders,
    fetchSellerOrders,
    complaints,
    fetchComplaints
  } = useShopping();

  // =========================================================================
  // ALL REACT HOOKS DECLARED AT TOP BEFORE ANY EARLY RETURN
  // =========================================================================

  // Option 1 State: Registered Ticket in App Setting & Product Condition Chat
  const [selectedTicketId, setSelectedTicketId] = useState<string>('');
  const [ticketManualEmail, setTicketManualEmail] = useState<string>('');
  const [ticketManualProductName, setTicketManualProductName] = useState<string>('');
  const [ticketConditionStatus, setTicketConditionStatus] = useState<string>('100% Good Condition');
  const [ticketChatMessage, setTicketChatMessage] = useState<string>('');
  const [ticketSendingState, setTicketSendingState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [ticketFeedback, setTicketFeedback] = useState<string | null>(null);

  // Option 2 State: DoWith ADMIN NOTIFICATION OFFICIAL CENTER (Completely independent of Issue Product Complaints)
  const [officialTitle, setOfficialTitle] = useState('');
  const [officialMessage, setOfficialMessage] = useState('');
  const [recipientType, setRecipientType] = useState<'all' | 'selected'>('all');
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [targetPage] = useState<NotificationTargetPage>('inbox');
  const [recipientSearch, setRecipientSearch] = useState('');
  const [customReceiverEmail, setCustomReceiverEmail] = useState('');
  const [officialSendingState, setOfficialSendingState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [officialFeedback, setOfficialFeedback] = useState<string | null>(null);

  // Shared UI & History State
  const [activeMobilePane, setActiveMobilePane] = useState<'composer' | 'history'>('composer');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [editingNotifId, setEditingNotifId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editMessage, setEditMessage] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editFeedback, setEditFeedback] = useState<{
    id: string;
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

  useEffect(() => {
    if (isAdminNotificationCentreOpen) {
      fetchAdminNotifications();
      fetchComplaints();
      fetchOrders();
      fetchSellerOrders(sellerDetails?.emailAddress || 'a.k.solanki746@gmail.com');
      setNowMs(Date.now());
      const timer = setInterval(() => {
        setNowMs(Date.now());
      }, 1000);
      const pollReplies = setInterval(() => {
        fetchAdminNotifications();
        fetchComplaints();
      }, 3000);
      return () => {
        clearInterval(timer);
        clearInterval(pollReplies);
      };
    }
  }, [
    isAdminNotificationCentreOpen,
    fetchAdminNotifications,
    fetchComplaints,
    fetchOrders,
    fetchSellerOrders,
    sellerDetails?.emailAddress
  ]);

  // Auto-select the first registered ticket in Option 1 when complaints load
  useEffect(() => {
    if (isAdminNotificationCentreOpen && Array.isArray(complaints) && complaints.length > 0 && !selectedTicketId) {
      setSelectedTicketId(complaints[0].id);
    }
  }, [isAdminNotificationCentreOpen, complaints, selectedTicketId]);

  // Build Official Customer Directory for Option 2 ONLY from registered users & orders (NO issue product complaints)
  const officialCustomerRecipients = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        name: string;
        email: string;
        hasPushSubscription: boolean;
        deviceCount: number;
        orderNumber?: string;
        source: string;
      }
    >();

    const isSystemVisitor = (email: string, name: string) => {
      const e = (email || '').trim().toLowerCase();
      const n = (name || '').trim().toLowerCase();
      return (
        !e ||
        e.endsWith('@visitor.dowith.app') ||
        n.startsWith('device visitor') ||
        n.startsWith('app visitor')
      );
    };

    // 1. Registered Users Directory
    (Array.isArray(notificationRecipientsDirectory) ? notificationRecipientsDirectory : []).forEach((r) => {
      const email = (r?.email || '').trim().toLowerCase();
      const name = (r?.name || '').trim() || (email ? email.split('@')[0] : 'Customer');
      if (isSystemVisitor(email, name)) return;
      map.set(email, {
        id: r.id || email,
        name,
        email,
        hasPushSubscription: Boolean(r.hasPushSubscription),
        deviceCount: r.deviceCount || 0,
        source: 'Registered User'
      });
    });

    // 2. Store Orders
    (Array.isArray(orders) ? orders : []).forEach((o: any) => {
      const email = (
        o?.customerEmail ||
        o?.userEmail ||
        o?.email ||
        o?.shippingAddress?.email ||
        ''
      )
        .trim()
        .toLowerCase();
      const name =
        (o?.customerName || o?.userName || o?.shippingAddress?.fullName || '').trim() ||
        (email ? email.split('@')[0] : 'Customer');
      if (isSystemVisitor(email, name)) return;
      const existing = map.get(email);
      map.set(email, {
        id: existing?.id || `order-${o?.id || email}`,
        name: existing?.name || name,
        email,
        hasPushSubscription: existing?.hasPushSubscription ?? false,
        deviceCount: existing?.deviceCount ?? 0,
        orderNumber: o?.orderNumber || existing?.orderNumber,
        source: o?.orderNumber ? `Order #${o.orderNumber}` : existing?.source || 'Order Customer'
      });
    });

    // 3. Seller Orders
    (Array.isArray(sellerOrders) ? sellerOrders : []).forEach((so) => {
      const email = (so?.customerEmail || '').trim().toLowerCase();
      const name = (so?.customerName || '').trim() || (email ? email.split('@')[0] : 'Customer');
      if (isSystemVisitor(email, name)) return;
      const existing = map.get(email);
      map.set(email, {
        id: existing?.id || `so-${so?.orderId || email}`,
        name: existing?.name || name,
        email,
        hasPushSubscription: existing?.hasPushSubscription ?? false,
        deviceCount: existing?.deviceCount ?? 0,
        orderNumber: so?.orderNumber || existing?.orderNumber,
        source: so?.orderNumber ? `Order #${so.orderNumber}` : existing?.source || 'Order Customer'
      });
    });

    // 4. Directly added receiver emails in Option 2
    selectedRecipients.forEach((emailRaw) => {
      const email = (emailRaw || '').trim().toLowerCase();
      if (!email || map.has(email)) return;
      map.set(email, {
        id: `custom-${email}`,
        name: email.split('@')[0] || 'Customer',
        email,
        hasPushSubscription: false,
        deviceCount: 0,
        source: 'Direct Receiver'
      });
    });

    return Array.from(map.values());
  }, [notificationRecipientsDirectory, orders, sellerOrders, selectedRecipients]);

  if (!isAdminNotificationCentreOpen) return null;

  const getNotificationRemainingMs = (createdAt: string, expiresAt?: string) => {
    const createdTime = new Date(createdAt || Date.now()).getTime();
    const expTime = expiresAt
      ? new Date(expiresAt).getTime()
      : createdTime + TWENTY_FOUR_HOURS_MS;
    return expTime - nowMs;
  };

  const formatRemaining24h = (createdAt: string, expiresAt?: string) => {
    const remMs = getNotificationRemainingMs(createdAt, expiresAt);
    if (remMs <= 0) return '⌛ 00h 00m 00s (Reset)';
    const totalSeconds = Math.floor(remMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const hh = String(hours).padStart(2, '0');
    const mm = String(minutes).padStart(2, '0');
    const ss = String(seconds).padStart(2, '0');
    return `⌛ Auto-deletes in ${hh}h ${mm}m ${ss}s (24h Reset)`;
  };

  const activeAdminSentNotifications = (Array.isArray(adminSentNotifications) ? adminSentNotifications : []).filter(
    (n) =>
      n &&
      n.id !== 'notif-welcome-dowith-01' &&
      !(n.title && n.title.toLowerCase().includes('welcome to dowith notification centre')) &&
      getNotificationRemainingMs(n.createdAt, n.expiresAt) > 0
  );

  const totalUserRepliesCount = activeAdminSentNotifications.reduce(
    (sum, n) => sum + (Array.isArray(n.replies) ? n.replies.length : 0),
    0
  );

  // =========================================================================
  // OPTION 1 HANDLERS: REGISTERED TICKET IN APP SETTING & PRODUCT CONDITION CHAT
  // =========================================================================
  const safeComplaints: ProductComplaint[] = Array.isArray(complaints) ? complaints : [];
  const activeTicket: ProductComplaint | null =
    safeComplaints.find((c) => c.id === selectedTicketId) || safeComplaints[0] || null;

  const handleSelectTicketCard = (c: ProductComplaint) => {
    setSelectedTicketId(c.id);
    setTicketManualEmail(c.customerEmail || '');
    setTicketManualProductName(c.productName || '');
    setTicketChatMessage(
      `Hello ${c.customerName || 'Customer'}, regarding your registered ticket #${c.ticketNumber} for "${c.productName}": your product has been checked and is in ${ticketConditionStatus}.`
    );
    setTicketFeedback(null);
  };

  const applyProductConditionPreset = (conditionLabel: string, presetText: string) => {
    setTicketConditionStatus(conditionLabel);
    setTicketChatMessage(presetText);
  };

  const handleSendTicketConditionChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const receiverEmail = (activeTicket?.customerEmail || ticketManualEmail || '').trim().toLowerCase();
    const prodName = (activeTicket?.productName || ticketManualProductName || 'Your Product').trim();
    const custName = activeTicket?.customerName || (receiverEmail ? receiverEmail.split('@')[0] : 'Customer');
    const ticketLabel = activeTicket?.ticketNumber ? `Ticket #${activeTicket.ticketNumber}` : 'Registered Ticket';

    if (!receiverEmail || !receiverEmail.includes('@')) {
      setTicketSendingState('error');
      setTicketFeedback('Please select a registered ticket from App Setting or enter the customer email.');
      return;
    }

    const chatText =
      ticketChatMessage.trim() ||
      `Hello ${custName}, regarding your ${ticketLabel} for "${prodName}": your product is in ${ticketConditionStatus}.`;

    setTicketSendingState('sending');
    setTicketFeedback(`Sending product condition chat to ${custName} (${receiverEmail})...`);

    const res = await sendAdminNotification({
      title: `📦 Product Condition Update (${ticketLabel}) — ${prodName}`,
      message: chatText,
      recipientType: 'selected',
      recipients: [receiverEmail],
      targetPage: 'orders'
    });

    if (res.success) {
      setTicketSendingState('sent');
      setTicketChatMessage('');
      setTicketFeedback(
        `✅ Product condition chat sent to ${custName} (${receiverEmail}) for ${prodName}!`
      );
      setTimeout(() => {
        setTicketSendingState('idle');
      }, 5000);
    } else {
      setTicketSendingState('error');
      setTicketFeedback(res.error || 'Failed to send product condition chat.');
    }
  };

  // =========================================================================
  // OPTION 2 HANDLERS: DOWITH ADMIN NOTIFICATION OFFICIAL CENTER
  // =========================================================================
  const filteredOfficialRecipients = officialCustomerRecipients.filter((r) => {
    const q = recipientSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (r.name || '').toLowerCase().includes(q) ||
      (r.email || '').toLowerCase().includes(q) ||
      (r.orderNumber && r.orderNumber.toLowerCase().includes(q))
    );
  });

  const toggleRecipient = (email: string) => {
    const clean = (email || '').trim().toLowerCase();
    if (!clean) return;
    setSelectedRecipients((prev) =>
      prev.includes(clean) ? prev.filter((item) => item !== clean) : [...prev, clean]
    );
  };

  const selectAllFilteredRecipients = () => {
    const allEmails = filteredOfficialRecipients.map((r) => r.email.trim().toLowerCase());
    setSelectedRecipients(Array.from(new Set([...selectedRecipients, ...allEmails])));
  };

  const handleAddCustomReceiver = () => {
    const emailClean = customReceiverEmail.trim().toLowerCase();
    if (!emailClean || !emailClean.includes('@')) {
      setOfficialSendingState('error');
      setOfficialFeedback('Please enter a valid customer email address (e.g. customer@gmail.com).');
      return;
    }
    setRecipientType('selected');
    setSelectedRecipients((prev) => (prev.includes(emailClean) ? prev : [...prev, emailClean]));
    setCustomReceiverEmail('');
    setOfficialFeedback(`Added receiver: ${emailClean}`);
    setOfficialSendingState('idle');
  };

  const handleSendOfficialNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!officialMessage.trim()) {
      setOfficialSendingState('error');
      setOfficialFeedback('Please write a message to send from DoWith Admin Notification Official Center.');
      return;
    }
    if (recipientType === 'selected' && selectedRecipients.length === 0) {
      setOfficialSendingState('error');
      setOfficialFeedback('Please select at least one customer receiver or choose "All Customers".');
      return;
    }

    const finalTitle = officialTitle.trim() || '🏛️ DoWith Official Admin Notification';
    const finalMessage = officialMessage.trim();

    setOfficialSendingState('sending');
    setOfficialFeedback('Sending official notification from DoWith Admin Notification Official Center...');

    const res = await sendAdminNotification({
      title: finalTitle,
      message: finalMessage,
      recipientType,
      recipients: recipientType === 'selected' ? selectedRecipients : [],
      targetPage
    });

    if (res.success) {
      setOfficialSendingState('sent');
      setOfficialTitle('');
      setOfficialMessage('');
      setOfficialFeedback(
        res.message ||
          '✅ Official notification sent from DoWith Admin Notification Official Center!'
      );
      setTimeout(() => {
        setOfficialSendingState('idle');
      }, 5000);
    } else {
      setOfficialSendingState('error');
      setOfficialFeedback(res.error || 'Failed to send official notification.');
    }
  };

  const renderDeliveryBadge = (notif: AdminSentNotificationRecord) => {
    if (notif.status === 'sending') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
          <Clock className="w-3 h-3 animate-spin" />
          <span>Sending...</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
        <CheckCheck className="w-3 h-3" />
        <span>Sent &amp; Delivered</span>
      </span>
    );
  };

  const handleStartEdit = (notif: AdminSentNotificationRecord) => {
    setEditingNotifId(notif.id);
    setEditTitle(notif.title);
    setEditMessage(notif.message);
    setEditFeedback(null);
  };

  const handleCancelEdit = () => {
    setEditingNotifId(null);
    setEditTitle('');
    setEditMessage('');
  };

  const handleSaveEdit = async (notifId: string) => {
    if (!editTitle.trim() || !editMessage.trim()) {
      setEditFeedback({
        id: notifId,
        type: 'error',
        message: 'Title and message cannot be empty.'
      });
      return;
    }

    setIsSavingEdit(true);
    setEditFeedback(null);
    const res = await editAdminNotification(notifId, {
      title: editTitle.trim(),
      message: editMessage.trim()
    });
    setIsSavingEdit(false);

    if (res.success) {
      setEditingNotifId(null);
      setEditFeedback({
        id: notifId,
        type: 'success',
        message: res.message || 'Message edited and updated for all recipients!'
      });
      setTimeout(() => {
        setEditFeedback((prev) => (prev?.id === notifId ? null : prev));
      }, 4000);
    } else {
      setEditFeedback({
        id: notifId,
        type: 'error',
        message: res.error || 'Failed to save edited message.'
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-6xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[94vh]">
        {/* Top Header */}
        <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-indigo-900/50">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setIsAdminNotificationCentreOpen(false);
                setIsConnectionSettingsOpen(true);
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              title="Back to Admin Settings"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-black text-base text-white">
                  DoWith Admin Notification Centre
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-bold flex items-center gap-1">
                  <Smartphone className="w-3 h-3" />
                  <span>🔒 In-App &amp; Push Notification</span>
                </span>
                {totalUserRepliesCount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center gap-1 shadow-xs animate-pulse">
                    <MessageSquare className="w-3 h-3" />
                    <span>
                      🔔 {totalUserRepliesCount} Customer Repl{totalUserRepliesCount === 1 ? 'y' : 'ies'}
                    </span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300">
                Option 1: Registered Ticket Chat • Option 2: DoWith Official Center
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsAdminNotificationCentreOpen(false);
                setIsSellerPortalOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5"
              title="Open Seller Order Portal"
            >
              <Store className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Seller Order Portal</span>
            </button>
            <button
              type="button"
              onClick={() => {
                fetchAdminNotifications();
                fetchComplaints();
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 transition cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsAdminNotificationCentreOpen(false)}
              className="p-2 rounded-xl bg-white/10 hover:bg-rose-600/80 text-slate-200 hover:text-white transition cursor-pointer"
              title="Close Notification Centre"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mobile Switcher Tabs */}
        <div className="grid grid-cols-2 lg:hidden border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveMobilePane('composer')}
            className={`py-3 border-b-2 transition cursor-pointer ${
              activeMobilePane === 'composer'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-800/60'
                : 'border-transparent text-slate-500'
            }`}
          >
            Option 1 &amp; Option 2
          </button>
          <button
            type="button"
            onClick={() => setActiveMobilePane('history')}
            className={`py-3 border-b-2 transition cursor-pointer flex items-center justify-center gap-1.5 ${
              activeMobilePane === 'history'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-800/60'
                : 'border-transparent text-slate-500'
            }`}
          >
            <span>📨 Sent Chat History ({activeAdminSentNotifications.length})</span>
            {totalUserRepliesCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-black">
                {totalUserRepliesCount} Replies
              </span>
            )}
          </button>
        </div>

        {/* Main Split Layout */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden min-h-0">
          {/* LEFT PANE: OPTION 1 (REGISTERED TICKET IN APP SETTING + PRODUCT CONDITION CHAT) & OPTION 2 (DOWITH ADMIN NOTIFICATION OFFICIAL CENTER) */}
          <div
            className={`lg:col-span-6 border-r border-slate-200 dark:border-slate-800 flex flex-col overflow-y-auto p-5 space-y-6 ${
              activeMobilePane === 'history' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* ========================================================================
                OPTION 1: REGISTERED TICKET IN APP SETTING & PRODUCT CONDITION CHAT
               ======================================================================== */}
            <div className="p-4 rounded-3xl bg-amber-50/70 dark:bg-amber-950/25 border-2 border-amber-400 dark:border-amber-700/80 space-y-3.5 shadow-xs">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-xl bg-amber-500 text-slate-950 font-black text-xs">
                    OPTION 1
                  </span>
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>1. Registered Ticket in App Setting — Product Condition Chat</span>
                    </h4>
                    <p className="text-[10.5px] text-amber-800/90 dark:text-amber-300/90">
                      See who registered a product issue ticket in App Setting and chat with the customer to notify what condition their product is in.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-900 dark:text-amber-200 text-[10px] font-black">
                    {safeComplaints.length} Registered Ticket{safeComplaints.length === 1 ? '' : 's'}
                  </span>
                  <button
                    type="button"
                    onClick={() => fetchComplaints()}
                    className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-[10px] font-bold text-amber-800 dark:text-amber-200 hover:bg-amber-100 cursor-pointer flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Sync</span>
                  </button>
                </div>
              </div>

              {/* Ticket Feedback Banner */}
              {ticketFeedback && (
                <div
                  className={`p-3 rounded-2xl border text-xs font-bold flex items-start gap-2 ${
                    ticketSendingState === 'sending'
                      ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-400 text-amber-900 dark:text-amber-200'
                      : ticketSendingState === 'error'
                      ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 text-rose-800 dark:text-rose-200'
                      : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-800 dark:text-emerald-200'
                  }`}
                >
                  {ticketSendingState === 'sending' ? (
                    <RefreshCw className="w-4 h-4 animate-spin shrink-0 mt-0.5" />
                  ) : ticketSendingState === 'error' ? (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">{ticketFeedback}</div>
                </div>
              )}

              {/* Registered Tickets List from App Setting */}
              {safeComplaints.length === 0 ? (
                <div className="p-3 rounded-2xl bg-white/90 dark:bg-slate-900/80 border border-amber-200 dark:border-amber-800/60 text-center space-y-1">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    No Registered Ticket in App Setting yet (0 Tickets).
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    When a customer registers a ticket in <strong>App Setting → Complaints for the Product</strong>, it appears here automatically. You can also use the Product Condition Chat below anytime.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Dropdown to pick Registered Ticket */}
                  <div>
                    <label className="block text-[11px] font-bold text-amber-950 dark:text-amber-200 mb-1">
                      Select Registered Ticket Customer (From App Setting)
                    </label>
                    <select
                      value={activeTicket?.id || ''}
                      onChange={(e) => {
                        const found = safeComplaints.find((c) => c.id === e.target.value);
                        if (found) handleSelectTicketCard(found);
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-amber-500"
                    >
                      {safeComplaints.map((c) => (
                        <option key={c.id} value={c.id}>
                          Ticket #{c.ticketNumber} • {c.productName} — {c.customerName} ({c.customerEmail})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Registered Ticket Cards */}
                  <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                    {safeComplaints.map((c) => {
                      const isSelected = activeTicket?.id === c.id;
                      return (
                        <div
                          key={c.id}
                          onClick={() => handleSelectTicketCard(c)}
                          className={`p-3 rounded-2xl border transition cursor-pointer space-y-1.5 ${
                            isSelected
                              ? 'bg-amber-100/90 dark:bg-amber-950/70 border-amber-500 ring-1 ring-amber-400'
                              : 'bg-white dark:bg-slate-900 border-amber-200 dark:border-slate-700 hover:border-amber-400'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {c.productImage ? (
                                <img
                                  src={c.productImage}
                                  alt={c.productName}
                                  className="w-9 h-9 rounded-xl object-cover border border-amber-300 dark:border-slate-700 shrink-0 bg-white"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                                  <Package className="w-4 h-4" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 font-mono text-[10px] font-black">
                                    Ticket #{c.ticketNumber}
                                  </span>
                                  <span className="font-black text-xs text-slate-900 dark:text-white truncate">
                                    {c.productName}
                                  </span>
                                  {c.orderNumber && (
                                    <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-mono text-[10px] font-bold">
                                      Order #{c.orderNumber}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200 mt-0.5">
                                  👤 {c.customerName} ({c.customerEmail})
                                  {c.customerPhone ? ` • 📞 ${c.customerPhone}` : ''}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-black shrink-0 ${
                                isSelected
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {isSelected ? '✓ Active Ticket' : 'Select Ticket'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-white/80 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-xl border border-amber-200/70 dark:border-slate-700">
                            <span className="font-bold text-amber-800 dark:text-amber-300">
                              {c.complaintTitle}:
                            </span>{' '}
                            {c.description}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Dedicated Admin Chat inside Option 1 (Always Visible) to Notify Customer What Her Product Is In What Condition */}
              <form
                onSubmit={handleSendTicketConditionChat}
                className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700/80 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-black uppercase tracking-wider text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-amber-600" />
                    <span>
                      Admin Chat — Notify Customer What Condition Her Product Is In
                    </span>
                  </span>
                  {activeTicket && (
                    <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      Ticket #{activeTicket.ticketNumber} • {activeTicket.customerEmail}
                    </span>
                  )}
                </div>

                {!activeTicket && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="email"
                      value={ticketManualEmail}
                      onChange={(e) => setTicketManualEmail(e.target.value)}
                      placeholder="Ticket customer email (e.g. customer@gmail.com)..."
                      className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-amber-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
                    />
                    <input
                      type="text"
                      value={ticketManualProductName}
                      onChange={(e) => setTicketManualProductName(e.target.value)}
                      placeholder="Product name (e.g. Lighter / Shoe / Watch)..."
                      className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-amber-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
                    />
                  </div>
                )}

                {/* Quick Product Condition Buttons */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-bold text-slate-500">Product Condition:</span>
                  {[
                    {
                      label: '✅ 100% Good Condition',
                      cond: '100% Good Condition',
                      msg: `Hello ${activeTicket?.customerName || 'Customer'}, regarding your ${activeTicket ? `registered ticket #${activeTicket.ticketNumber}` : 'registered ticket'} for "${activeTicket?.productName || ticketManualProductName || 'your product'}": we inspected your product and verified it is in 100% GOOD CONDITION and ready for delivery.`
                    },
                    {
                      label: '🔄 Brand New Replacement Condition',
                      cond: 'Brand New Replacement Condition',
                      msg: `Hello ${activeTicket?.customerName || 'Customer'}, regarding your ${activeTicket ? `registered ticket #${activeTicket.ticketNumber}` : 'registered ticket'} for "${activeTicket?.productName || ticketManualProductName || 'your product'}": we have replaced your item with a fresh unit in BRAND NEW CONDITION.`
                    },
                    {
                      label: '🛠️ Under Quality Check / Repair',
                      cond: 'Quality Check & Service Condition',
                      msg: `Hello ${activeTicket?.customerName || 'Customer'}, regarding your ${activeTicket ? `registered ticket #${activeTicket.ticketNumber}` : 'registered ticket'} for "${activeTicket?.productName || ticketManualProductName || 'your product'}": your product is currently in our quality desk being serviced and tested.`
                    },
                    {
                      label: '📦 Re-Packed in Sealed Box',
                      cond: 'Sealed Heavy-Duty Box Condition',
                      msg: `Hello ${activeTicket?.customerName || 'Customer'}, regarding your ${activeTicket ? `registered ticket #${activeTicket.ticketNumber}` : 'registered ticket'} for "${activeTicket?.productName || ticketManualProductName || 'your product'}": your product is safe and re-packed in a new sealed protective box.`
                    }
                  ].map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => applyProductConditionPreset(preset.cond, preset.msg)}
                      className={`px-2.5 py-1 rounded-xl border text-[10px] font-bold transition cursor-pointer ${
                        ticketConditionStatus === preset.cond
                          ? 'bg-amber-500 text-slate-950 border-amber-500'
                          : 'bg-amber-50/60 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-amber-200 dark:border-slate-700 hover:bg-amber-100'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={3}
                  value={ticketChatMessage}
                  onChange={(e) => setTicketChatMessage(e.target.value)}
                  placeholder={`Write chat message to notify ${activeTicket?.customerName || 'the customer'} what condition "${activeTicket?.productName || ticketManualProductName || 'her product'}" is in...`}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-amber-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500 resize-none"
                  required
                />

                <button
                  type="submit"
                  disabled={ticketSendingState === 'sending'}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-slate-950 font-black text-xs shadow transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {ticketSendingState === 'sending'
                      ? 'Sending Product Condition Chat...'
                      : activeTicket
                      ? `Send Product Condition Chat to ${activeTicket.customerName} (Ticket #${activeTicket.ticketNumber})`
                      : 'Send Product Condition Chat to Ticket Customer'}
                  </span>
                </button>
              </form>
            </div>

            {/* ========================================================================
                OPTION 2: DOWITH ADMIN NOTIFICATION OFFICIAL CENTER
                (NO relation to issue product complaints — Official Admin Notification Center only)
               ======================================================================== */}
            <form
              onSubmit={handleSendOfficialNotification}
              className="p-4 rounded-3xl bg-gradient-to-b from-slate-50 to-indigo-50/40 dark:from-slate-800/90 dark:to-indigo-950/30 border-2 border-indigo-300 dark:border-indigo-700/80 space-y-4 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-xl bg-indigo-600 text-white font-black text-xs">
                    OPTION 2
                  </span>
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                      <Bell className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <span>2. DoWith ADMIN NOTIFICATION OFFICIAL CENTER</span>
                    </h4>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                      Official store notification center to broadcast or message customers directly.
                    </p>
                  </div>
                </div>
                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>Auto-resets in 24h</span>
                </span>
              </div>

              {/* Official Notification Feedback Banner */}
              {officialFeedback && (
                <div
                  className={`p-3 rounded-2xl border text-xs font-bold flex items-start gap-2 ${
                    officialSendingState === 'sending'
                      ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 text-amber-800 dark:text-amber-200'
                      : officialSendingState === 'error'
                      ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 text-rose-800 dark:text-rose-200'
                      : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-800 dark:text-emerald-200'
                  }`}
                >
                  {officialSendingState === 'sending' ? (
                    <RefreshCw className="w-4 h-4 animate-spin shrink-0 mt-0.5" />
                  ) : officialSendingState === 'error' ? (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">{officialFeedback}</div>
                </div>
              )}

              {/* Receiver Selector inside Option 2 */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span>Select Customer Receiver</span>
                  </label>
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                    {recipientType === 'all'
                      ? 'Broadcast to All Customers'
                      : `${selectedRecipients.length} Receiver(s) Selected`}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRecipientType('all')}
                    className={`p-2.5 rounded-2xl border text-left transition cursor-pointer flex items-center gap-2 ${
                      recipientType === 'all'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Users className="w-4 h-4 shrink-0" />
                    <div>
                      <div className="font-bold text-xs">All Customers</div>
                      <div
                        className={`text-[10px] ${
                          recipientType === 'all' ? 'text-indigo-100' : 'text-slate-400'
                        }`}
                      >
                        Broadcast to everyone
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRecipientType('selected')}
                    className={`p-2.5 rounded-2xl border text-left transition cursor-pointer flex items-center gap-2 ${
                      recipientType === 'selected'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <UserCheck className="w-4 h-4 shrink-0" />
                    <div>
                      <div className="font-bold text-xs">
                        Specific Customer ({selectedRecipients.length})
                      </div>
                      <div
                        className={`text-[10px] ${
                          recipientType === 'selected' ? 'text-indigo-100' : 'text-slate-400'
                        }`}
                      >
                        Choose or type customer email
                      </div>
                    </div>
                  </button>
                </div>

                {recipientType === 'selected' && (
                  <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="email"
                        value={customReceiverEmail}
                        onChange={(e) => setCustomReceiverEmail(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomReceiver();
                          }
                        }}
                        placeholder="Enter customer email directly (e.g. customer@gmail.com)..."
                        className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomReceiver}
                        className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black cursor-pointer shrink-0 transition"
                      >
                        + Select Receiver
                      </button>
                    </div>

                    {selectedRecipients.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        <span className="text-[10px] font-bold text-slate-500">To:</span>
                        {selectedRecipients.map((email) => (
                          <span
                            key={email}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-600 text-white text-[10px] font-bold"
                          >
                            <span>{email}</span>
                            <button
                              type="button"
                              onClick={() => toggleRecipient(email)}
                              className="hover:text-rose-200 cursor-pointer"
                              title="Remove receiver"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="relative flex-1">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={recipientSearch}
                          onChange={(e) => setRecipientSearch(e.target.value)}
                          placeholder="Search customer by name, email, or order #..."
                          className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={selectAllFilteredRecipients}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold cursor-pointer"
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedRecipients([])}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-bold cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>

                    <div className="max-h-32 overflow-y-auto divide-y divide-slate-200/70 dark:divide-slate-700/60 pr-1">
                      {filteredOfficialRecipients.length === 0 ? (
                        <div className="py-3 px-2 text-center text-[11px] text-slate-500">
                          Type a customer email above and click <strong>+ Select Receiver</strong>.
                        </div>
                      ) : (
                        filteredOfficialRecipients.map((u) => {
                          const emailLower = u.email.trim().toLowerCase();
                          const isChecked = selectedRecipients.includes(emailLower);
                          return (
                            <label
                              key={u.id + u.email}
                              className="py-2 px-1.5 flex items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer text-xs"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleRecipient(emailLower)}
                                  className="rounded text-indigo-600 focus:ring-indigo-500"
                                />
                                <div className="min-w-0">
                                  <div className="font-bold text-slate-800 dark:text-slate-100 truncate flex items-center gap-1.5 flex-wrap">
                                    <span>{u.name}</span>
                                    <span className="px-1.5 py-0.2 rounded text-[9px] font-semibold bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-300">
                                      {u.source}
                                    </span>
                                  </div>
                                  <div className="text-[10px] font-mono text-slate-500 truncate">
                                    {u.email}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {u.hasPushSubscription ? (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[9px] font-bold">
                                    Push Ready ({u.deviceCount})
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[9px] font-semibold">
                                    Chat Inbox
                                  </span>
                                )}
                              </div>
                            </label>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Official Notification Title */}
              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Notification Title
                </label>
                <input
                  type="text"
                  value={officialTitle}
                  onChange={(e) => setOfficialTitle(e.target.value)}
                  placeholder="e.g. 🏛️ Official Notification from DoWith Admin Center"
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                />
              </div>

              {/* Official Notification Message */}
              <div>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Chat Notification Message to Customer *
                </label>
                <textarea
                  rows={3}
                  value={officialMessage}
                  onChange={(e) => setOfficialMessage(e.target.value)}
                  placeholder="Write your official admin notification message to send to customers..."
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500 resize-none leading-relaxed"
                  required
                />
              </div>

              {/* Quick Fill for Option 2 (Official Store Notifications ONLY) */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold text-slate-500">Quick Fill:</span>
                {[
                  {
                    label: '🏛️ Official Store Update',
                    t: '🏛️ Official Update from DoWith Admin Center',
                    m: 'Hello! Thank you for shopping with DoWith. Check out our latest arrivals and live order tracking updates in the store.'
                  },
                  {
                    label: '🚚 Shipping Live Update',
                    t: '🚚 Your Order Is In Transit — Live Update',
                    m: 'Your package has been dispatched and is moving smoothly toward your destination. You can track live shipping on Google Maps in My Orders.'
                  },
                  {
                    label: '🎉 Special Store Offer',
                    t: '🎉 Exclusive Store Offer Available Now',
                    m: 'Enjoy special savings across our store catalog today! Open the store to explore new deals.'
                  }
                ].map((q, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setOfficialTitle(q.t);
                      setOfficialMessage(q.m);
                    }}
                    className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer transition"
                  >
                    {q.label}
                  </button>
                ))}
              </div>

              {/* Send Official Notification Button */}
              <button
                type="submit"
                disabled={officialSendingState === 'sending'}
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 hover:from-indigo-700 hover:to-blue-800 disabled:opacity-60 text-white font-black text-xs shadow-lg transition cursor-pointer flex items-center justify-center gap-2"
              >
                {officialSendingState === 'sending' ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Sending Official Notification...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>
                      Send Official Notification to{' '}
                      {recipientType === 'all'
                        ? 'All Customers'
                        : `${selectedRecipients.length} Selected Customer(s)`}
                    </span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* RIGHT PANE: PREVIOUSLY SENT NOTIFICATIONS (CHAT-STYLE FEED + DELIVERY STATUS) */}
          <div
            className={`lg:col-span-6 flex flex-col bg-slate-100/70 dark:bg-slate-950/60 overflow-hidden ${
              activeMobilePane === 'composer' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between flex-wrap gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-black text-xs text-slate-900 dark:text-white uppercase tracking-wider">
                    Sent History Chat &amp; User Replies ({activeAdminSentNotifications.length})
                  </h4>
                  {totalUserRepliesCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 text-[10px] font-black">
                      🔔 {totalUserRepliesCount} User Repl{totalUserRepliesCount === 1 ? 'y' : 'ies'}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-500">
                  Users can reply up to 2 times per message • Auto-deletes &amp; resets in 24 hours
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 text-[10px] font-mono font-bold">
                {activeAdminSentNotifications.length > 0
                  ? formatRemaining24h(
                      activeAdminSentNotifications[0].createdAt,
                      activeAdminSentNotifications[0].expiresAt
                    )
                  : '⌛ 24h 00m 00s Reset'}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {activeAdminSentNotifications.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400 space-y-2">
                  <Bell className="w-10 h-10 stroke-1 text-slate-300 dark:text-slate-700" />
                  <p className="font-bold text-xs">No active notifications (24h auto-reset)</p>
                  <p className="text-[11px] max-w-xs">
                    All admin notifications automatically delete and reset after 24 hours. Use Option 1 or Option 2 on the left to send a notification.
                  </p>
                </div>
              ) : (
                activeAdminSentNotifications.map((notif) => {
                  const readCount =
                    notif.deliverySummary?.readCount ?? Object.keys(notif.readBy || {}).length;
                  const totalTarget = notif.deliverySummary?.totalTargetUsers ?? 1;
                  const isEditingThis = editingNotifId === notif.id;
                  const recipientsList = Array.isArray(notif.recipients) ? notif.recipients : [];

                  return (
                    <div
                      key={notif.id}
                      className="flex flex-col items-end space-y-1.5 animate-in fade-in duration-150"
                    >
                      {/* Sender & Audience Header */}
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 px-1 flex-wrap justify-end">
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">
                          {notif.senderName || 'Store Admin'}
                        </span>
                        <span>→</span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                          {notif.recipientType === 'all'
                            ? 'All Users'
                            : `Selected (${recipientsList.length}): ${recipientsList.slice(0, 2).join(', ')}${
                                recipientsList.length > 2 ? '...' : ''
                              }`}
                        </span>
                        <span>•</span>
                        <span>
                          {new Date(notif.createdAt || Date.now()).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                        {notif.isEdited && (
                          <span className="px-1.5 py-0.2 rounded bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-bold text-[9px]">
                            ✏️ Edited
                          </span>
                        )}
                      </div>

                      {/* Chat Bubble */}
                      <div className="w-full max-w-xl rounded-3xl rounded-tr-md bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-4 shadow-md border border-indigo-800/50 space-y-2.5">
                        {isEditingThis ? (
                          <div className="space-y-3 bg-slate-950/60 p-3 rounded-2xl border border-indigo-500/40">
                            <div className="flex items-center justify-between text-xs font-bold text-indigo-300">
                              <span className="flex items-center gap-1.5">
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit Sent Notification Message</span>
                              </span>
                              <button
                                type="button"
                                onClick={handleCancelEdit}
                                className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-indigo-300 mb-1">
                                Notification Title
                              </label>
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-indigo-500/40 text-xs font-bold text-white outline-none focus:border-indigo-400"
                                placeholder="Edit notification title..."
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-indigo-300 mb-1">
                                Notification Message
                              </label>
                              <textarea
                                rows={3}
                                value={editMessage}
                                onChange={(e) => setEditMessage(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-indigo-500/40 text-xs text-white outline-none focus:border-indigo-400 resize-none"
                                placeholder="Edit notification message..."
                              />
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={handleCancelEdit}
                                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 font-bold text-xs cursor-pointer transition"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={isSavingEdit}
                                onClick={() => handleSaveEdit(notif.id)}
                                className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer transition disabled:opacity-50"
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>{isSavingEdit ? 'Saving...' : 'Save Edited Message'}</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h5 className="font-black text-sm text-white leading-snug">
                                  {notif.title}
                                </h5>
                                {notif.isEdited && (
                                  <span className="px-2 py-0.5 rounded-full bg-indigo-500/25 text-indigo-200 border border-indigo-400/30 text-[9px] font-bold">
                                    Edited
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(notif)}
                                  className="px-2.5 py-1 rounded-full bg-indigo-500/25 hover:bg-indigo-500/45 text-indigo-200 hover:text-white border border-indigo-400/40 text-[10px] font-bold flex items-center gap-1 transition cursor-pointer"
                                  title="Edit this sent notification message"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>Edit Message</span>
                                </button>
                                {renderDeliveryBadge(notif)}
                              </div>
                            </div>

                            <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                              {notif.message}
                            </p>
                          </>
                        )}

                        {editFeedback && editFeedback.id === notif.id && (
                          <div
                            className={`p-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 ${
                              editFeedback.type === 'success'
                                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/30'
                                : 'bg-rose-500/20 text-rose-200 border border-rose-500/30'
                            }`}
                          >
                            {editFeedback.type === 'success' ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            ) : (
                              <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                            )}
                            <span>{editFeedback.message}</span>
                          </div>
                        )}

                        {/* Delivery, Read & 24h Auto-Delete Reset Bar */}
                        <div className="pt-2 border-t border-white/10 flex items-center justify-between flex-wrap gap-2 text-[10px] text-indigo-200">
                          <div className="flex items-center gap-3 flex-wrap">
                            <span>
                              📥 Delivered to Recipients: <strong>{totalTarget}</strong>
                            </span>
                            <span>
                              👁️ Read by Users: <strong>{readCount}</strong>
                            </span>
                            <span>
                              💬 User Replies:{' '}
                              <strong>{Array.isArray(notif.replies) ? notif.replies.length : 0}</strong>
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>{formatRemaining24h(notif.createdAt, notif.expiresAt)}</span>
                            </span>
                          </div>
                        </div>

                        {/* USER REPLIES IN ADMIN HISTORY CHAT */}
                        {Array.isArray(notif.replies) && notif.replies.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-indigo-500/30 space-y-2">
                            <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-emerald-300">
                              <span className="flex items-center gap-1.5">
                                <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                                <span>User Replies in History Chat ({notif.replies.length})</span>
                              </span>
                              <span className="text-indigo-300">Max 2 Replies / User</span>
                            </div>
                            <div className="space-y-2">
                              {notif.replies.map((rep) => (
                                <div
                                  key={rep.id}
                                  className="p-3 rounded-2xl rounded-tl-xs bg-white/10 border border-emerald-400/30 text-white text-xs space-y-1"
                                >
                                  <div className="flex items-center justify-between gap-2 flex-wrap text-[10px]">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-black text-emerald-300">
                                        {rep.userName}
                                      </span>
                                      <span className="text-indigo-200 font-mono">
                                        ({rep.userEmail})
                                      </span>
                                      <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/30 text-emerald-200 border border-emerald-400/40 font-black text-[9px]">
                                        Reply #{rep.replyNumber}/2
                                      </span>
                                    </div>
                                    <span className="text-slate-300 text-[10px]">
                                      {new Date(rep.createdAt || Date.now()).toLocaleString([], {
                                        month: 'short',
                                        day: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })}
                                    </span>
                                  </div>
                                  <p className="text-xs text-white whitespace-pre-wrap leading-relaxed font-medium">
                                    {rep.message}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>
              Protected by Admin RBAC • New messages uploaded by Admin automatically delete &amp; reset in 24 hours.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsAdminNotificationCentreOpen(false)}
            className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
