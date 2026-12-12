import React, { useState, useEffect } from 'react';
import { useShopping } from '../context/ShoppingContext';
import {
  X,
  Store,
  Package,
  CheckCircle2,
  AlertCircle,
  Truck,
  Clock,
  Send,
  ShieldCheck,
  RefreshCw,
  Mail,
  MapPin,
  Check,
  Ban,
  ArrowRight,
  MessageSquare,
  Radio,
  Bell,
  ExternalLink,
  Ticket,
  KeyRound
} from 'lucide-react';
import { SellerOrderItem } from '../types/shopping';
import { OrderTrackingMapView, extractDestinationFromText } from './OrderTrackingMapView';
import { AdminReturnCustomerServicePage } from './AdminReturnCustomerServicePage';

export const SellerOrderPortalModal: React.FC = () => {
  const {
    isSellerPortalOpen,
    setIsSellerPortalOpen,
    setIsAdminNotificationCentreOpen,
    setIsSellerModalOpen,
    setIsProductManagerOpen,
    sellerDetails,
    sellerAccounts,
    fetchSellerAccounts,
    switchActiveSellerAccount,
    products,
    deleteProduct,
    sellerOrders,
    isSellerOrdersLoading,
    fetchSellerOrders,
    decideSellerOrder,
    shipSellerOrder,
    sendOrderTrackingChat,
    complaints,
    fetchComplaints,
    returnTickets,
    fetchReturnTickets,
    currentCustomerUser
  } = useShopping();

  const [activeEmail, setActiveEmail] = useState(sellerDetails?.emailAddress || 'a.k.solanki746@gmail.com');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'accepted' | 'shipped' | 'declined' | 'returns' | 'my_products'>('all');
  const [actionLoading, setActionLoading] = useState<{ [orderId: string]: boolean }>({});
  const [actionFeedback, setActionFeedback] = useState<{ [orderId: string]: { type: 'success' | 'error'; message: string } }>({});
  const [shipmentForms, setShipmentForms] = useState<{
    [orderId: string]: { carrier: string; trackingNumber: string; location: string };
  }>({});
  const [trackingChatInputs, setTrackingChatInputs] = useState<{
    [orderId: string]: { message: string; location: string; statusUpdate: string };
  }>({});
  const [chatSending, setChatSending] = useState<{ [orderId: string]: boolean }>({});
  const [sellerLiveMapOrderId, setSellerLiveMapOrderId] = useState<string | null>(null);
  const [sellerLiveMapOrderSnapshot, setSellerLiveMapOrderSnapshot] = useState<any | null>(null);
  const emptySellerMapArrRef = React.useRef<any[]>([]);

  const closeSellerLiveMap = React.useCallback(() => {
    setSellerLiveMapOrderId(null);
    setSellerLiveMapOrderSnapshot(null);
  }, []);

  useEffect(() => {
    if (sellerDetails?.emailAddress) {
      setActiveEmail(sellerDetails.emailAddress);
    }
  }, [sellerDetails?.emailAddress]);

  useEffect(() => {
    if (isSellerPortalOpen) {
      const emailToLoad = activeEmail || sellerDetails?.emailAddress || 'a.k.solanki746@gmail.com';
      fetchSellerAccounts();
      fetchSellerOrders(emailToLoad);
      fetchComplaints();
      fetchReturnTickets(emailToLoad);
      const interval = setInterval(() => {
        fetchSellerAccounts();
        fetchSellerOrders(emailToLoad);
        fetchComplaints();
        fetchReturnTickets(emailToLoad);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [isSellerPortalOpen, activeEmail, sellerDetails?.emailAddress, fetchSellerAccounts, fetchSellerOrders, fetchComplaints, fetchReturnTickets]);

  if (!isSellerPortalOpen) return null;

  const normalizedActiveEmail = (activeEmail || sellerDetails?.emailAddress || 'a.k.solanki746@gmail.com').trim().toLowerCase();
  const activeSellerAccount =
    sellerAccounts.find((acc) => acc.emailAddress?.trim().toLowerCase() === normalizedActiveEmail) || sellerDetails;
  const activeShopName = activeSellerAccount?.shopName || sellerDetails?.shopName || 'Official Store';

  // Strictly isolate products belonging ONLY to this seller account (no second seller's product ever visits this seller portal)
  const mySellerProducts = products.filter((p) => {
    const pEmail = (p.sellerEmail || 'a.k.solanki746@gmail.com').trim().toLowerCase();
    return pEmail === normalizedActiveEmail;
  });

  const myProductIds = new Set(mySellerProducts.map((p) => p.id));
  const mySellerComplaints = Array.isArray(complaints)
    ? complaints.filter((c) => !c.productId || myProductIds.has(c.productId))
    : [];

  const handleSwitchSellerAccount = async (email: string) => {
    const trimmed = email.trim();
    if (!trimmed) return;
    setActiveEmail(trimmed);
    await switchActiveSellerAccount(trimmed);
    fetchSellerOrders(trimmed);
    fetchReturnTickets(trimmed);
  };

  const handleDecision = async (orderId: string, decision: 'accept' | 'decline') => {
    setActionLoading((prev) => ({ ...prev, [orderId]: true }));
    setActionFeedback((prev) => ({ ...prev, [orderId]: { type: 'success', message: `Submitting ${decision}...` } }));

    const emailToUse = activeEmail || sellerDetails.emailAddress || 'a.k.solanki746@gmail.com';
    const res = await decideSellerOrder(orderId, decision, undefined, emailToUse);
    setActionLoading((prev) => ({ ...prev, [orderId]: false }));

    if (res.success) {
      setActionFeedback((prev) => ({
        ...prev,
        [orderId]: {
          type: 'success',
          message: decision === 'accept'
            ? '✅ Order ACCEPTED! The Order Arrow has moved forward to Step 2: ACCEPTED / PROCESSING. You can now book a courier below.'
            : 'Order DECLINED. Items have been restored to your inventory and customer has been notified.'
        }
      }));
    } else {
      setActionFeedback((prev) => ({
        ...prev,
        [orderId]: { type: 'error', message: res.error || `Failed to ${decision} order.` }
      }));
    }
  };

  const handleShipmentSubmit = async (orderId: string) => {
    const input = shipmentForms[orderId] || {
      carrier: 'Blue Dart Express',
      trackingNumber: `BD-${Math.floor(100000 + Math.random() * 900000)}`,
      location: activeSellerAccount?.sellerLocation || sellerDetails.sellerLocation || 'Mathura Hub'
    };

    if (!input.carrier || !input.trackingNumber) {
      setActionFeedback((prev) => ({
        ...prev,
        [orderId]: { type: 'error', message: 'Carrier and Tracking Number are required.' }
      }));
      return;
    }

    setActionLoading((prev) => ({ ...prev, [orderId]: true }));
    const emailToUse = activeEmail || sellerDetails.emailAddress || 'a.k.solanki746@gmail.com';
    const res = await shipSellerOrder(
      orderId,
      {
        carrier: input.carrier,
        trackingNumber: input.trackingNumber,
        location: input.location
      },
      emailToUse
    );
    setActionLoading((prev) => ({ ...prev, [orderId]: false }));

    if (res.success) {
      setActionFeedback((prev) => ({
        ...prev,
        [orderId]: {
          type: 'success',
          message: `Courier booked! Order Arrow moved forward to Step 3: IN TRANSIT with carrier ${input.carrier}.`
        }
      }));
    } else {
      setActionFeedback((prev) => ({
        ...prev,
        [orderId]: { type: 'error', message: res.error || 'Failed to dispatch shipment.' }
      }));
    }
  };

  const handleSendTrackingChat = async (
    order: SellerOrderItem,
    overridePayload?: { message: string; location?: string; statusUpdate?: string }
  ) => {
    const currentInput = trackingChatInputs[order.orderId] || {
      message: '',
      location: '',
      statusUpdate: ''
    };

    const rawMessage = (overridePayload ? overridePayload.message : currentInput.message).trim();
    const explicitLoc = (overridePayload?.location !== undefined ? overridePayload.location : currentInput.location).trim();
    const extractedFromMsg = extractDestinationFromText(rawMessage);
    const locationToSend = explicitLoc || extractedFromMsg || '';
    const statusToSend = overridePayload?.statusUpdate !== undefined ? overridePayload.statusUpdate : currentInput.statusUpdate;

    const messageToSend =
      rawMessage ||
      (statusToSend
        ? `Order tracking status permanently updated to ${statusToSend.replace(/_/g, ' ').toUpperCase()}${locationToSend ? ` at ${locationToSend}` : ''}.`
        : locationToSend
        ? `The shipment is in ${locationToSend}`
        : '');

    if (!messageToSend && !statusToSend && !locationToSend) {
      setActionFeedback((prev) => ({
        ...prev,
        [order.orderId]: { type: 'error', message: 'Please enter a tracking information message or destination (e.g. Jabalpur) to inform the user.' }
      }));
      return;
    }

    setChatSending((prev) => ({ ...prev, [order.orderId]: true }));
    const emailToUse = activeEmail || sellerDetails.emailAddress || 'a.k.solanki746@gmail.com';
    const res = await sendOrderTrackingChat(
      order.orderId,
      {
        senderRole: 'seller',
        senderName: activeShopName || 'Dowith Official Store',
        senderEmail: emailToUse,
        message: messageToSend,
        location: locationToSend || undefined,
        trackingNumber: order.trackingNumber,
        carrier: order.shippingCompany,
        statusUpdate: statusToSend || undefined
      },
      emailToUse
    );
    setChatSending((prev) => ({ ...prev, [order.orderId]: false }));

    if (res.success) {
      setTrackingChatInputs((prev) => ({
        ...prev,
        [order.orderId]: {
          message: '',
          location: '',
          statusUpdate: ''
        }
      }));
      setActionFeedback((prev) => ({
        ...prev,
        [order.orderId]: {
          type: 'success',
          message: locationToSend
            ? `📍 Live shipment destination updated to "${locationToSend}" on Google Map and sent to customer!`
            : statusToSend
            ? `✅ Order status permanently saved as ${statusToSend.replace(/_/g, ' ').toUpperCase()} and synced with customer!`
            : '💬 Live tracking information permanently saved and sent to customer!'
        }
      }));
    } else {
      setActionFeedback((prev) => ({
        ...prev,
        [order.orderId]: {
          type: 'error',
          message: res.error || 'Failed to send tracking chat message.'
        }
      }));
    }
  };

  const filteredOrders = sellerOrders.filter((order) => {
    const isAccepted = order.sellerDecision === 'accepted' || order.orderStatus === 'accepted';
    if (filterStatus === 'all') return true;
    if (filterStatus === 'pending') return order.sellerDecision === 'pending' && order.orderStatus !== 'accepted' && order.orderStatus !== 'declined';
    if (filterStatus === 'accepted') return isAccepted && order.shipmentStatus === 'not_shipped';
    if (filterStatus === 'shipped') return order.shipmentStatus === 'in_transit' || order.shipmentStatus === 'out_for_delivery' || order.shipmentStatus === 'delivered';
    if (filterStatus === 'declined') return order.sellerDecision === 'declined' || order.orderStatus === 'declined';
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex flex-wrap items-center justify-between gap-4 border-b border-indigo-900/60 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg">
              <Store className="w-6 h-6 text-cyan-300" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base text-white">Seller Shop Portal — {activeShopName}</h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                  SEPARATE SELLER SHOP ACCOUNT
                </span>
                {activeSellerAccount?.isBlocked && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black">
                    BLOCKED BY ADMIN
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Shop: <strong className="text-cyan-300">{activeShopName}</strong> ({activeEmail}) • Separate from Customer User ({currentCustomerUser?.email || 'Buyer'}) • <span className="text-emerald-300 font-semibold">Strictly Isolated to Only This Seller's Products</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setIsSellerPortalOpen(false);
                setIsSellerModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow transition cursor-pointer flex items-center gap-1.5"
              title="Switch or Create a Different Seller Shop Account"
            >
              <Store className="w-3.5 h-3.5" />
              <span>Switch / + New Seller Shop Account</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsSellerPortalOpen(false);
                setIsAdminNotificationCentreOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow transition cursor-pointer flex items-center gap-1.5"
              title="Open Notification Setting for Seller Product Issues & Order Condition"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Notification Setting</span>
            </button>
            <button
              onClick={() => setIsSellerPortalOpen(false)}
              className="p-1.5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer"
              title="Close Portal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Multi-Seller Shop Account Switcher Bar */}
        {sellerAccounts.length > 0 && (
          <div className="px-4 py-2.5 bg-indigo-950/20 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto text-xs">
            <span className="font-extrabold text-slate-700 dark:text-slate-300 shrink-0">
              Switch Seller Shop Account:
            </span>
            {sellerAccounts.map((acc) => {
              const isCurrent = acc.emailAddress?.trim().toLowerCase() === normalizedActiveEmail;
              return (
                <button
                  key={acc.id || acc.emailAddress}
                  type="button"
                  onClick={() => handleSwitchSellerAccount(acc.emailAddress)}
                  className={`px-3 py-1 rounded-xl font-bold text-[11px] border transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    isCurrent
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  <Store className="w-3 h-3" />
                  <span>{acc.shopName || 'Shop'}</span>
                  <span className="opacity-75 font-mono text-[10px]">({acc.emailAddress})</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Email Switcher / Verified Identity Bar */}
        <div className="p-3.5 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 flex-1 min-w-[280px]">
            <Mail className="w-4 h-4 text-indigo-500 shrink-0" />
            <span className="font-semibold text-slate-700 dark:text-slate-300">Seller Shop Email:</span>
            <input
              type="email"
              value={activeEmail}
              onChange={(e) => setActiveEmail(e.target.value)}
              placeholder="seller@domain.com"
              className="px-3 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono text-xs text-slate-900 dark:text-white flex-1 max-w-xs"
            />
            <button
              onClick={() => handleSwitchSellerAccount(activeEmail)}
              className="px-3 py-1 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition cursor-pointer"
            >
              Load Seller Portal
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(['all', 'pending', 'accepted', 'shipped', 'declined'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1 rounded-xl font-bold capitalize text-[11px] transition cursor-pointer ${
                  filterStatus === st
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-200'
                }`}
              >
                {st === 'pending' ? 'Pending Review' : st}
              </button>
            ))}
            <button
              onClick={() => setFilterStatus('my_products')}
              className={`px-3 py-1 rounded-xl font-bold text-[11px] transition cursor-pointer flex items-center gap-1.5 ${
                filterStatus === 'my_products'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>My Seller Products ({mySellerProducts.length})</span>
            </button>
            <button
              onClick={() => {
                setFilterStatus('returns');
                fetchReturnTickets(activeEmail);
              }}
              className={`px-3 py-1 rounded-xl font-bold text-[11px] transition cursor-pointer flex items-center gap-1.5 ${
                filterStatus === 'returns'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/60'
              }`}
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>Return Tickets 🎟️ ({returnTickets.length})</span>
            </button>
            <button
              onClick={() => {
                fetchSellerOrders(activeEmail);
                fetchReturnTickets(activeEmail);
              }}
              className="p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 transition cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSellerOrdersLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 text-xs text-slate-700 dark:text-slate-200">
          
          {/* Privacy & Scope Notification */}
          <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60 text-indigo-900 dark:text-indigo-200 text-xs flex items-center justify-between gap-2.5 flex-wrap">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                <strong>Strict Seller Portal Isolation ({activeShopName}):</strong> Only customer orders and products belonging to <strong>{activeEmail}</strong> appear here — no second seller's product ever visits this seller portal.
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setFilterStatus(filterStatus === 'my_products' ? 'all' : 'my_products');
                }}
                className="px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] transition cursor-pointer flex items-center gap-1.5"
              >
                <Package className="w-3.5 h-3.5" />
                <span>
                  {filterStatus === 'my_products'
                    ? 'Back to My Seller Orders'
                    : `My Seller Products (${mySellerProducts.length})`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilterStatus(filterStatus === 'returns' ? 'all' : 'returns');
                  fetchReturnTickets(activeEmail);
                }}
                className="px-3 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-[11px] transition cursor-pointer flex items-center gap-1.5"
              >
                <Ticket className="w-3.5 h-3.5" />
                <span>
                  {filterStatus === 'returns'
                    ? 'Back to Orders List'
                    : `Return & Replacement Tickets 🎟️ (${returnTickets.length})`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsSellerPortalOpen(false);
                  setIsAdminNotificationCentreOpen(true);
                }}
                className="px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-[11px] transition cursor-pointer flex items-center gap-1.5"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>
                  1. See App Setting Issue Products Submitted ({mySellerComplaints.length})
                </span>
              </button>
            </div>
          </div>

          {filterStatus === 'my_products' ? (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-black text-sm text-emerald-950 dark:text-emerald-200">
                    Products Launched by {activeShopName} ({activeEmail})
                  </h4>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    Showing only products launched under this Seller Shop Account ({mySellerProducts.length} products). Second sellers' products are strictly excluded.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsSellerPortalOpen(false);
                    setIsProductManagerOpen(true);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition cursor-pointer shadow-xs"
                >
                  + Launch New Product for {activeShopName}
                </button>
              </div>

              {mySellerProducts.length === 0 ? (
                <div className="text-center py-12 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 space-y-2">
                  <Package className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700" />
                  <p className="font-bold text-sm text-slate-700 dark:text-slate-300">
                    No products launched yet by {activeShopName} ({activeEmail})
                  </p>
                  <p className="text-xs text-slate-400">
                    Launch products under this Seller Shop Account to see them and their customer orders here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {mySellerProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="p-3.5 rounded-2xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shadow-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={prod.image}
                          alt={prod.name}
                          className="w-14 h-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white truncate">{prod.name}</div>
                          <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                            ${Number(prod.price || 0).toFixed(2)} • SKU: {prod.sku}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            Shop: <strong>{prod.shopName || activeShopName}</strong> • Stock: {prod.stockCount ?? 0}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteProduct(prod.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 dark:border-rose-800 dark:bg-rose-950/40 font-bold text-[11px] transition cursor-pointer shrink-0"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : filterStatus === 'returns' ? (
            <AdminReturnCustomerServicePage mode="seller" sellerEmail={activeEmail} />
          ) : filteredOrders.length === 0 ? (
            <div className="text-center py-16 space-y-2 text-slate-500">
              <Package className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700" />
              <p className="font-bold text-sm text-slate-700 dark:text-slate-300">No customer orders found for {activeShopName} ({activeEmail})</p>
              <p className="text-xs text-slate-400">
                Only customers who purchased products launched by {activeShopName} ({activeEmail}) appear here. Orders for other sellers' products never appear in your portal.
              </p>
            </div>
          ) : (
            filteredOrders.map((order) => {
              const isLoading = actionLoading[order.orderId];
              const feedback = actionFeedback[order.orderId];
              const shipForm = shipmentForms[order.orderId] || {
                carrier: order.shippingCompany || 'Blue Dart Express',
                trackingNumber: `AWB-${Date.now().toString().slice(-6)}`,
                location: sellerDetails?.sellerLocation || 'Mathura Sorting Hub'
              };
              const safeItems = Array.isArray(order.items) ? order.items : [];

              return (
                <div
                  key={order.orderId}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-850 space-y-4 shadow-sm"
                >
                  {/* Order Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-750 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                          #{order.orderNumber}
                        </span>
                        <span className="text-slate-400 text-xs">•</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {new Date(order.createdAt || Date.now()).toLocaleDateString()} at {new Date(order.createdAt || Date.now()).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span>Ship To City: <strong>{order.shippingCity || 'India'}</strong> (Pincode: {order.shippingPincode || 'N/A'})</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-extrabold text-sm text-indigo-600 dark:text-indigo-400">
                        Your Products Total: ${Number(order.sellerSubtotal || 0).toFixed(2)}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {safeItems.length} item(s) from your shop
                      </div>
                    </div>
                  </div>

                  {/* Badges */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Cash on Delivery (COD) Badge */}
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-bold border border-emerald-300 flex items-center gap-1">
                      <Truck className="w-3 h-3 text-emerald-600" /> CASH ON DELIVERY (COD CASH ONLY 🚚)
                    </span>

                    {/* Seller Workflow Decision Badge */}
                    {order.sellerDecision === 'declined' || order.orderStatus === 'declined' ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 text-[10px] font-bold">
                        STATUS: DECLINED BY SELLER
                      </span>
                    ) : order.sellerDecision === 'accepted' || order.orderStatus === 'accepted' || order.shipmentStatus !== 'not_shipped' ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 text-[10px] font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-blue-600" /> STATUS: ACCEPTED / PROCESSING
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-[10px] font-bold animate-pulse">
                        STATUS: PENDING SELLER CONFIRMATION
                      </span>
                    )}

                    {/* Return / Replacement Ticket Badge if submitted for this order */}
                    {Array.isArray(order.returnRequests) && order.returnRequests.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setFilterStatus('returns');
                          fetchReturnTickets(activeEmail);
                        }}
                        className="px-2.5 py-0.5 rounded-full bg-rose-100 hover:bg-rose-200 text-rose-800 dark:bg-rose-950 dark:text-rose-200 border border-rose-300 dark:border-rose-700 text-[10px] font-black flex items-center gap-1 cursor-pointer transition"
                        title="View full return/replacement ticket & generated key"
                      >
                        <Ticket className="w-3 h-3" />
                        <span>
                          🎟️ {order.returnRequests.length} RETURN/REPLACEMENT TICKET{order.returnRequests.length > 1 ? 'S' : ''}
                          {order.returnRequests[0]?.accessKey ? ` • 🗝️ ${order.returnRequests[0].accessKey}` : ''}
                        </span>
                      </button>
                    )}

                    {/* Shipment Badge */}
                    {order.shipmentStatus === 'delivered' ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300 text-[10px] font-bold">
                        SHIPMENT: DELIVERED
                      </span>
                    ) : order.shipmentStatus === 'out_for_delivery' ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-[10px] font-bold flex items-center gap-1">
                        <Truck className="w-3 h-3" /> SHIPMENT: OUT FOR DELIVERY
                      </span>
                    ) : order.shipmentStatus === 'in_transit' ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 text-[10px] font-bold flex items-center gap-1">
                        <Truck className="w-3 h-3" /> SHIPMENT: IN TRANSIT ({order.shippingCompany || 'Courier'})
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300 text-[10px] font-bold">
                        SHIPMENT: NOT SHIPPED (Awaiting Courier Booking)
                      </span>
                    )}
                  </div>

                  {/* Live Order Progress Arrow Timeline (All 5 Seller Options Persisted) */}
                  {(() => {
                    const isDeclined = order.sellerDecision === 'declined' || order.orderStatus === 'declined';

                    const mapStep = (val?: string | number | null): 1 | 2 | 3 | 4 | 5 | null => {
                      if (typeof val === 'number' && val >= 1 && val <= 5) return val as 1 | 2 | 3 | 4 | 5;
                      const s = String(val || '').trim().toLowerCase();
                      if (!s) return null;
                      if (s === '5' || s === 'delivered' || s === 'completed') return 5;
                      if (s === '4' || s === 'out_for_delivery' || s === 'out for delivery') return 4;
                      if (s === '3' || s === 'in_transit' || s === 'in transit' || s === 'shipped' || s === 'dispatched') return 3;
                      if (s === '2' || s === 'accepted' || s === 'accept' || s === 'processing') return 2;
                      if (s === '1' || s === 'order_placed' || s === 'order placed' || s === 'pending') return 1;
                      return null;
                    };

                    let resolvedStep: 1 | 2 | 3 | 4 | 5 | null = mapStep(order.sellerSelectedStep);
                    if (!resolvedStep && Array.isArray(order.trackingChatMessages) && order.trackingChatMessages.length > 0) {
                      for (let i = order.trackingChatMessages.length - 1; i >= 0; i--) {
                        const st = mapStep(order.trackingChatMessages[i]?.statusUpdate);
                        if (st) {
                          resolvedStep = st;
                          break;
                        }
                      }
                    }
                    if (!resolvedStep) {
                      const shipStep = mapStep(order.shipmentStatus);
                      const ordStep = mapStep(order.orderStatus);
                      if (shipStep && shipStep >= 3) {
                        resolvedStep = shipStep;
                      } else if (ordStep) {
                        resolvedStep = ordStep;
                      } else if (order.sellerDecision === 'accepted') {
                        resolvedStep = 2;
                      } else {
                        resolvedStep = 1;
                      }
                    }

                    const activeStep = isDeclined ? 0 : resolvedStep;
                    const isAccepted = !isDeclined && activeStep >= 2;
                    const isInTransit = !isDeclined && activeStep >= 3;
                    const isOutForDelivery = !isDeclined && activeStep >= 4;
                    const isDelivered = !isDeclined && activeStep === 5;

                    const selectStepDirectly = (stepNum: 1 | 2 | 3 | 4 | 5, statusKey: string, labelText: string) => {
                      handleSendTrackingChat(order, {
                        message: `Seller selected Option ${stepNum}: ${labelText} for Order #${order.orderNumber}`,
                        location: order.currentLocation || sellerDetails.sellerLocation || 'Seller Fulfillment Hub',
                        statusUpdate: statusKey
                      });
                    };

                    return (
                      <div className="p-3.5 bg-white dark:bg-slate-800/90 rounded-xl border border-slate-200/80 dark:border-slate-700 space-y-2.5">
                        {isDeclined && (
                          <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-[11px] font-bold text-rose-700 dark:text-rose-300 flex items-center justify-between">
                            <span>Order Declined by Seller — Auto-deletes permanently 5 minutes after decline</span>
                            <span className="font-mono text-[10px] bg-rose-600 text-white px-2 py-0.5 rounded">AUTO-DELETE ACTIVE</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 font-semibold px-0.5">
                          <span>Seller Chosen Step: <strong className="text-indigo-600 dark:text-indigo-400">Option {activeStep || 'Declined'}</strong> (Saved Permanently for Next Open)</span>
                          <span>Click any option (1–5) to set &amp; save permanently</span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] sm:text-[11px] font-bold">
                          {/* Step 1: Order Placed */}
                          <button
                            type="button"
                            onClick={() => selectStepDirectly(1, 'order_placed', '1. Order Placed')}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                              activeStep === 1
                                ? 'bg-amber-500 text-slate-950 shadow-md ring-2 ring-amber-300 scale-105'
                                : activeStep > 1
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 hover:bg-amber-100'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>1. Order Placed</span>
                            {activeStep === 1 && <span className="ml-1 text-[9px] bg-black/15 px-1.5 py-0.5 rounded font-extrabold">➔ ACTIVE</span>}
                          </button>

                          {/* Arrow 1 -> 2 */}
                          <div className={`flex items-center font-extrabold transition-all duration-500 ${
                            isAccepted ? 'text-emerald-600 dark:text-emerald-400 scale-110' : 'text-slate-300 dark:text-slate-600'
                          }`}>
                            <ArrowRight className={`w-4 h-4 ${activeStep === 2 ? 'animate-pulse text-blue-600 dark:text-blue-400' : ''}`} />
                          </div>

                          {/* Step 2: Accepted */}
                          <button
                            type="button"
                            onClick={() => selectStepDirectly(2, 'accepted', '2. Accepted')}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all duration-300 cursor-pointer ${
                              activeStep === 2
                                ? 'bg-blue-600 text-white shadow-md ring-2 ring-blue-300 dark:ring-blue-500 scale-105'
                                : activeStep > 2
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 hover:bg-blue-100'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>2. Accepted</span>
                            {activeStep === 2 && <span className="ml-1 text-[9px] bg-white/20 px-1.5 py-0.5 rounded font-extrabold">➔ ACTIVE</span>}
                          </button>

                          {/* Arrow 2 -> 3 */}
                          <div className={`flex items-center font-extrabold transition-all duration-500 ${
                            isInTransit ? 'text-indigo-600 dark:text-indigo-400 scale-110' : 'text-slate-300 dark:text-slate-600'
                          }`}>
                            <ArrowRight className="w-4 h-4" />
                          </div>

                          {/* Step 3: In Transit */}
                          <button
                            type="button"
                            onClick={() => selectStepDirectly(3, 'in_transit', '3. In Transit')}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                              activeStep === 3
                                ? 'bg-indigo-600 text-white shadow-md ring-2 ring-indigo-300 scale-105'
                                : activeStep > 3
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 hover:bg-indigo-100'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200'
                            }`}
                          >
                            <Truck className="w-3.5 h-3.5 shrink-0" />
                            <span>3. In Transit</span>
                            {activeStep === 3 && <span className="ml-1 text-[9px] bg-white/20 px-1.5 py-0.5 rounded font-extrabold">➔ ACTIVE</span>}
                          </button>

                          {/* Arrow 3 -> 4 */}
                          <div className={`flex items-center font-extrabold transition-all duration-500 ${
                            isOutForDelivery ? 'text-amber-600 dark:text-amber-400 scale-110' : 'text-slate-300 dark:text-slate-600'
                          }`}>
                            <ArrowRight className="w-4 h-4" />
                          </div>

                          {/* Step 4: Out For Delivery */}
                          <button
                            type="button"
                            onClick={() => selectStepDirectly(4, 'out_for_delivery', '4. Out For Delivery')}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                              activeStep === 4
                                ? 'bg-amber-500 text-slate-950 shadow-md ring-2 ring-amber-300 scale-105'
                                : activeStep > 4
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 hover:bg-amber-100'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200'
                            }`}
                          >
                            <Package className="w-3.5 h-3.5 shrink-0" />
                            <span>4. Out For Delivery</span>
                            {activeStep === 4 && <span className="ml-1 text-[9px] bg-black/15 px-1.5 py-0.5 rounded font-extrabold">➔ ACTIVE</span>}
                          </button>

                          {/* Arrow 4 -> 5 */}
                          <div className={`flex items-center font-extrabold transition-all duration-500 ${
                            isDelivered ? 'text-green-600 dark:text-green-400 scale-110' : 'text-slate-300 dark:text-slate-600'
                          }`}>
                            <ArrowRight className="w-4 h-4" />
                          </div>

                          {/* Step 5: Delivered */}
                          <button
                            type="button"
                            onClick={() => selectStepDirectly(5, 'delivered', '5. Delivered')}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                              activeStep === 5
                                ? 'bg-green-600 text-white shadow-md ring-2 ring-green-300 scale-105'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 shrink-0" />
                            <span>5. Delivered</span>
                            {activeStep === 5 && <span className="ml-1 text-[9px] bg-white/20 px-1.5 py-0.5 rounded font-extrabold">➔ ACTIVE</span>}
                          </button>
                        </div>

                        {/* Progress Bar with Moving Arrow */}
                        <div className="relative w-full h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-500 rounded-full ${
                              isDeclined
                                ? 'w-full bg-rose-500'
                                : isDelivered
                                ? 'w-full bg-green-500'
                                : isOutForDelivery
                                ? 'w-[80%] bg-gradient-to-r from-emerald-500 via-blue-500 to-amber-500'
                                : isInTransit
                                ? 'w-[60%] bg-gradient-to-r from-emerald-500 via-blue-500 to-indigo-600'
                                : isAccepted
                                ? 'w-[40%] bg-gradient-to-r from-emerald-500 to-blue-600'
                                : 'w-[16%] bg-amber-500'
                            }`}
                          />
                        </div>
                      </div>
                    );
                  })()}

                  {/* Seller's Products Table */}
                  <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700 overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 dark:bg-slate-750 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="py-2 px-3">Your Product</th>
                          <th className="py-2 px-3 text-center">Qty</th>
                          <th className="py-2 px-3 text-right">Price</th>
                          <th className="py-2 px-3 text-right">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                        {safeItems.map((it, idx) => (
                          <tr key={idx}>
                            <td className="py-2.5 px-3">
                              {(() => {
                                const itemPhotos = Array.isArray(it?.product?.images) && it.product.images.length > 0
                                  ? it.product.images
                                  : (it?.product?.image ? [it.product.image] : []);
                                return (
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                      <img src={itemPhotos[0] || it?.product?.image || ''} alt={it?.product?.name || 'Product'} className="w-8 h-8 rounded-md object-cover shrink-0 border border-slate-200 dark:border-slate-750" />
                                      <div className="min-w-0">
                                        <span className="font-semibold text-slate-900 dark:text-white truncate block max-w-xs">{it?.product?.name || 'Product'}</span>
                                        {itemPhotos.length > 1 && (
                                          <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">
                                            {itemPhotos.length} Photos Selected
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    {itemPhotos.length > 1 && (
                                      <div className="flex items-center gap-1 pl-10 overflow-x-auto">
                                        {itemPhotos.map((photoUrl, pIdx) => (
                                          <a
                                            key={pIdx}
                                            href={photoUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="w-5 h-5 rounded overflow-hidden border border-slate-200 dark:border-slate-700 hover:scale-110 transition"
                                            title={`Photo ${pIdx + 1}`}
                                          >
                                            <img src={photoUrl} alt="" className="w-full h-full object-cover" />
                                          </a>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}
                            </td>
                            <td className="py-2.5 px-3 text-center font-bold">×{it?.quantity || 1}</td>
                            <td className="py-2.5 px-3 text-right">${Number(it?.product?.price || 0).toFixed(2)}</td>
                            <td className="py-2.5 px-3 text-right font-bold text-slate-900 dark:text-white">
                              ${(Number(it?.product?.price || 0) * Number(it?.quantity || 1)).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Feedback display */}
                  {feedback && (
                    <div
                      className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                        feedback.type === 'success'
                          ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300'
                          : 'bg-rose-50 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300'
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

                  {/* Seller Action Controls */}
                  {order.sellerDecision === 'pending' && order.orderStatus !== 'accepted' && order.orderStatus !== 'declined' && (
                    <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-xs text-indigo-950 dark:text-indigo-200">
                          Seller Decision Required
                        </div>
                        <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                          Accepting moves the Order Arrow forward to <strong>2. Accepted (Processing)</strong>.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDecision(order.orderId, 'decline')}
                          disabled={isLoading}
                          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow transition cursor-pointer disabled:opacity-50"
                        >
                          ✕ Decline Order
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecision(order.orderId, 'accept')}
                          disabled={isLoading}
                          className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                        >
                          <span>✓ Accept &amp; Move Arrow to Accepted</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Courier Booking Form (Only available after Acceptance) */}
                  {(order.sellerDecision === 'accepted' || order.orderStatus === 'accepted') && order.shipmentStatus === 'not_shipped' && (
                    <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 space-y-3">
                      <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                        <Truck className="w-4 h-4 text-indigo-500" />
                        <span>Book Courier & Initiate Real Shipment</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-1">Courier Carrier</label>
                          <input
                            type="text"
                            value={shipForm.carrier}
                            onChange={(e) =>
                              setShipmentForms((prev) => ({
                                ...prev,
                                [order.orderId]: { ...shipForm, carrier: e.target.value }
                              }))
                            }
                            className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold"
                            placeholder="e.g. Blue Dart Express"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-1">AWB / Tracking Number</label>
                          <input
                            type="text"
                            value={shipForm.trackingNumber}
                            onChange={(e) =>
                              setShipmentForms((prev) => ({
                                ...prev,
                                [order.orderId]: { ...shipForm, trackingNumber: e.target.value }
                              }))
                            }
                            className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono"
                            placeholder="e.g. BD-983942"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 mb-1">Pickup Location</label>
                          <input
                            type="text"
                            value={shipForm.location}
                            onChange={(e) =>
                              setShipmentForms((prev) => ({
                                ...prev,
                                [order.orderId]: { ...shipForm, location: e.target.value }
                              }))
                            }
                            className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                            placeholder="e.g. Mathura Sorting Hub"
                          />
                        </div>
                      </div>

                      <button
                        onClick={() => handleShipmentSubmit(order.orderId)}
                        disabled={isLoading}
                        className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Confirm Courier Dispatch (Update Customer Tracking)</span>
                      </button>
                    </div>
                  )}

                  {/* If Shipped */}
                  {order.shipmentStatus === 'in_transit' && (
                    <div className="p-3 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800 text-xs flex items-center justify-between text-indigo-900 dark:text-indigo-200">
                      <div className="flex items-center gap-2">
                        <Truck className="w-4 h-4 text-indigo-500" />
                        <span>Shipment in transit via <strong>{order.shippingCompany}</strong>. Checkpoint: {order.currentLocation || 'In Transit'}</span>
                      </div>
                      <span className="font-mono text-[10px] bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-700">
                        Live on Customer Tracker
                      </span>
                    </div>
                  )}

                  {/* Track on Google Map Shipping Live Button inside Seller Portal */}
                  {order.sellerDecision !== 'declined' && order.orderStatus !== 'declined' && (
                    <div className="p-3 rounded-xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex flex-wrap items-center justify-between gap-2 border border-indigo-800/80">
                      <div className="flex items-center gap-2 text-xs">
                        <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>
                          Current Map Location:{' '}
                          <strong className="text-amber-300">
                            {order.currentLocation || sellerDetails.sellerLocation || 'Seller Hub'}
                          </strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSellerLiveMapOrderSnapshot(order);
                          setSellerLiveMapOrderId(order.orderId);
                        }}
                        className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 via-blue-600 to-emerald-600 hover:from-indigo-500 hover:via-blue-500 hover:to-emerald-500 text-white font-extrabold text-[11px] uppercase tracking-wide flex items-center gap-1.5 shadow-md transition cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>TRACK ON GOOGLE MAP SHIPPING LIVE</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </button>
                    </div>
                  )}

                  {/* ALWAYS-OPEN LIVE SELLER TRACKING INFORMATION CHAT (Strictly inside Seller Portal) */}
                  {(() => {
                    const chatForm = trackingChatInputs[order.orderId] || {
                      message: '',
                      location: '',
                      statusUpdate: ''
                    };
                    const isSendingChat = chatSending[order.orderId];
                    const messages = order.trackingChatMessages || [];
                    const sellerMessages = messages.filter((m) => m.senderRole === 'seller');
                    const lastSellerInformedIso =
                      sellerMessages.length > 0
                        ? sellerMessages[sellerMessages.length - 1].timestamp
                        : order.sellerDecisionAt;
                    const formatInformed = (iso?: string) => {
                      if (!iso) return null;
                      const d = new Date(iso);
                      if (isNaN(d.getTime())) return null;
                      return `${d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })} • ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
                    };
                    const lastInformedText = formatInformed(lastSellerInformedIso);

                    return (
                      <div className="rounded-2xl border-2 border-indigo-300 dark:border-indigo-700/80 bg-white dark:bg-slate-900 overflow-hidden shadow-md">
                        {/* Always-Open Chat Header */}
                        <div className="px-4 py-2.5 bg-gradient-to-r from-indigo-900 via-slate-900 to-teal-950 text-white flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <MessageSquare className="w-4 h-4 text-cyan-300 shrink-0" />
                            <span className="font-bold text-xs">
                              Seller Live Tracking Information Chat (Order #{order.orderNumber})
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[9px] font-extrabold flex items-center gap-1">
                              <Radio className="w-2.5 h-2.5 animate-pulse text-emerald-400" />
                              ALWAYS OPEN • INFORM USER ANYTIME
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[10px]">
                            {lastInformedText && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-400/40 font-mono font-bold flex items-center gap-1">
                                <Clock className="w-3 h-3 text-amber-300 shrink-0" />
                                <span>Last Informed User: {lastInformedText}</span>
                              </span>
                            )}
                            <span className="text-slate-300">
                              Customer: <strong>{order.customerName || 'Verified Buyer'}</strong> ({order.shippingCity || 'India'})
                            </span>
                          </div>
                        </div>

                        {/* Quick One-Tap Inform Templates */}
                        <div className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 space-y-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mr-1">
                              Quick Inform User (All 5 Order Steps):
                            </span>
                            {[
                              {
                                label: '1️⃣ Order Placed',
                                message: `Your order #${order.orderNumber} is recorded as ORDER PLACED and queued at our store desk in good condition.`,
                                statusUpdate: 'order_placed'
                              },
                              {
                                label: '2️⃣ Packed & Accepted',
                                message: `Your order #${order.orderNumber} is ACCEPTED, packed in 100% good condition, quality-checked, and ready at our hub.`,
                                statusUpdate: 'accepted'
                              },
                              {
                                label: '3️⃣ Dispatched / In Transit',
                                message: `Your package #${order.orderNumber} has been handed over to ${order.shippingCompany || 'our courier partner'} in sealed good condition and is now IN TRANSIT.`,
                                statusUpdate: 'in_transit'
                              },
                              {
                                label: '4️⃣ Out for Delivery',
                                message: `Good news! Order #${order.orderNumber} is OUT FOR DELIVERY today in ${order.shippingCity || 'your area'} in verified good condition.`,
                                location: `${order.shippingCity || 'Delivery'} Local Hub`,
                                statusUpdate: 'out_for_delivery'
                              },
                              {
                                label: '5️⃣ Delivered',
                                message: `Your order #${order.orderNumber} has been marked DELIVERED in good condition. Thank you for shopping with ${sellerDetails.shopName || 'DoWith'}!`,
                                location: `${order.shippingCity || 'Customer Address'}`,
                                statusUpdate: 'delivered'
                              }
                            ].map((tpl, idx) => (
                              <button
                                key={idx}
                                type="button"
                                disabled={isSendingChat}
                                onClick={() =>
                                  handleSendTrackingChat(order, {
                                    message: tpl.message,
                                    location: tpl.location || order.currentLocation || sellerDetails.sellerLocation,
                                    statusUpdate: tpl.statusUpdate
                                  })
                                }
                                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 hover:bg-indigo-600 hover:text-white text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-[10px] font-bold transition cursor-pointer shadow-2xs disabled:opacity-50"
                              >
                                {tpl.label}
                              </button>
                            ))}
                          </div>

                          {/* Seller Product Issues & Order Condition Notification Presets */}
                          <div className="pt-1.5 border-t border-slate-200/80 dark:border-slate-700/80 flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-black text-amber-700 dark:text-amber-300 mr-1 flex items-center gap-1">
                              <Bell className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                              <span>Seller Product Issues &amp; Order Condition (Sends Notification):</span>
                            </span>
                            {[
                              {
                                label: '✅ Good Condition Verified',
                                message: `Order Condition Update (#${order.orderNumber}): All ${order.items.length} item(s) passed seller inspection in 100% GOOD CONDITION with protective packaging.`
                              },
                              {
                                label: '⚠️ Seller Product Issue (Unit Replacement)',
                                message: `⚠️ Seller Product Issue Alert (#${order.orderNumber}): Seller detected a quality issue on an item during inspection and is replacing it with a fresh verified unit before dispatch.`
                              },
                              {
                                label: '📦 Packaging Condition Issue (Re-Packing)',
                                message: `📦 Order Condition Notice (#${order.orderNumber}): Seller noticed outer packaging wear and is re-packing your product in a new heavy-duty sealed box so it arrives safely.`
                              },
                              {
                                label: '⏳ Stock / Dispatch Delay Issue',
                                message: `⏳ Seller Product & Dispatch Issue (#${order.orderNumber}): Brief stock batch check at ${sellerDetails.shopName || 'Seller Hub'}. Your order is safe and prioritized for next courier pickup.`
                              }
                            ].map((condTpl, cIdx) => (
                              <button
                                key={cIdx}
                                type="button"
                                disabled={isSendingChat}
                                onClick={() =>
                                  handleSendTrackingChat(order, {
                                    message: condTpl.message,
                                    location: order.currentLocation || sellerDetails.sellerLocation || 'Seller Quality Hub'
                                  })
                                }
                                className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-600 hover:text-white text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-[10px] font-bold transition cursor-pointer shadow-2xs disabled:opacity-50"
                              >
                                {condTpl.label}
                              </button>
                            ))}
                          </div>

                          {/* Quick One-Tap Live Map Destination Update Presets (e.g. Jabalpur, Bhopal, Indore, Nagpur, etc.) */}
                          <div className="pt-1.5 border-t border-slate-200/80 dark:border-slate-700/80 flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-black text-indigo-700 dark:text-indigo-300 mr-1 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                              <span>Quick Inform Map Destination (Updates Google Map Live):</span>
                            </span>
                            {['Jabalpur', 'Bhopal', 'Indore', 'Gwalior', 'Nagpur', 'Raipur', 'Mathura', 'New Delhi', 'Mumbai'].map((cityDest) => (
                              <button
                                key={cityDest}
                                type="button"
                                disabled={isSendingChat}
                                onClick={() =>
                                  handleSendTrackingChat(order, {
                                    message: `The shipment is in ${cityDest}. Live checkpoint updated by seller.`,
                                    location: cityDest,
                                    statusUpdate: 'in_transit'
                                  })
                                }
                                className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-600 hover:text-white text-indigo-900 dark:text-indigo-200 border border-indigo-300 dark:border-indigo-700 text-[10px] font-bold transition cursor-pointer shadow-2xs disabled:opacity-50"
                              >
                                📍 {cityDest}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Live Chat Messages Stream (Always Open) */}
                        <div className="p-3.5 max-h-56 overflow-y-auto space-y-2.5 bg-slate-50/80 dark:bg-slate-950/50">
                          {messages.length === 0 ? (
                            <div className="text-center py-4 text-slate-400 text-[11px]">
                              No live tracking messages sent yet for #{order.orderNumber}. Type below or click a Quick Inform button above to update the customer anytime!
                            </div>
                          ) : (
                            messages.map((msg) => {
                              const isSeller = msg.senderRole === 'seller';
                              const msgTimeFormatted = formatInformed(msg.timestamp);
                              return (
                                <div
                                  key={msg.id}
                                  className={`flex flex-col ${isSeller ? 'items-end' : 'items-start'}`}
                                >
                                  <div
                                    className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-xs shadow-xs border ${
                                      isSeller
                                        ? 'bg-indigo-600 text-white border-indigo-500 rounded-br-xs'
                                        : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-700 rounded-bl-xs'
                                    }`}
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                                      <span className={`text-[10px] font-extrabold uppercase tracking-wide ${
                                        isSeller ? 'text-cyan-200' : 'text-indigo-600 dark:text-indigo-400'
                                      }`}>
                                        {isSeller ? `🏪 ${msg.senderName} (Seller Tracking)` : `👤 ${msg.senderName} (Customer)`}
                                      </span>
                                      <span className={`px-1.5 py-0.5 rounded font-mono text-[9px] font-bold flex items-center gap-1 ${
                                        isSeller ? 'bg-black/25 text-amber-200' : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
                                      }`}>
                                        <Clock className="w-2.5 h-2.5 shrink-0" />
                                        <span>{isSeller ? 'Informed Customer: ' : 'Customer Sent: '}{msgTimeFormatted || msg.timestamp}</span>
                                      </span>
                                    </div>
                                    <p className="leading-relaxed break-words">{msg.message}</p>
                                    {(msg.location || msg.statusUpdate || msg.trackingNumber) && (
                                      <div className={`mt-1.5 pt-1.5 border-t flex flex-wrap items-center gap-1.5 text-[10px] ${
                                        isSeller ? 'border-indigo-400/40 text-indigo-100' : 'border-slate-200 dark:border-slate-700 text-slate-500'
                                      }`}>
                                        {msg.location && (
                                          <span className="px-1.5 py-0.5 rounded bg-black/20 font-semibold">
                                            📍 {msg.location}
                                          </span>
                                        )}
                                        {msg.statusUpdate && (
                                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/30 font-bold uppercase">
                                            ➔ {msg.statusUpdate.replace(/_/g, ' ')}
                                          </span>
                                        )}
                                        {msg.trackingNumber && (
                                          <span className="font-mono text-[9px] opacity-90">
                                            AWB: {msg.trackingNumber}
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        {/* Always-Open Tracking Info Input Bar */}
                        <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                              <input
                                type="text"
                                value={chatForm.location}
                                onChange={(e) =>
                                  setTrackingChatInputs((prev) => ({
                                    ...prev,
                                    [order.orderId]: { ...chatForm, location: e.target.value }
                                  }))
                                }
                                placeholder="Enter live shipment destination/city (e.g. Jabalpur, Bhopal, Gurgaon Hub)"
                                className="w-full px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[11px] text-slate-900 dark:text-white"
                              />
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Truck className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                              <select
                                value={
                                  chatForm.statusUpdate ||
                                  (order.sellerSelectedStep === 5 || order.shipmentStatus === 'delivered' || order.orderStatus === 'delivered'
                                    ? 'delivered'
                                    : order.sellerSelectedStep === 4 || order.shipmentStatus === 'out_for_delivery' || order.orderStatus === 'out_for_delivery'
                                    ? 'out_for_delivery'
                                    : order.sellerSelectedStep === 3 || order.shipmentStatus === 'in_transit' || order.orderStatus === 'shipped'
                                    ? 'in_transit'
                                    : order.sellerSelectedStep === 2 || order.orderStatus === 'accepted' || order.sellerDecision === 'accepted'
                                    ? 'accepted'
                                    : 'order_placed')
                                }
                                onChange={(e) => {
                                  const nextStatus = e.target.value;
                                  setTrackingChatInputs((prev) => ({
                                    ...prev,
                                    [order.orderId]: { ...chatForm, statusUpdate: nextStatus }
                                  }));
                                  if (nextStatus) {
                                    handleSendTrackingChat(order, {
                                      message:
                                        chatForm.message.trim() ||
                                        `Order status permanently updated to ${nextStatus.replace(/_/g, ' ').toUpperCase()} by seller`,
                                      location: chatForm.location,
                                      statusUpdate: nextStatus
                                    });
                                  }
                                }}
                                className="w-full px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold text-slate-900 dark:text-white"
                              >
                                <option value="order_placed">Option 1: 1. Order Placed (Saved Permanently)</option>
                                <option value="accepted">Option 2: 2. Accepted / Processing (Saved Permanently)</option>
                                <option value="in_transit">Option 3: 3. In Transit / Transporting (Saved Permanently)</option>
                                <option value="out_for_delivery">Option 4: 4. Out For Delivery (Saved Permanently)</option>
                                <option value="delivered">Option 5: 5. Delivered (Saved Permanently)</option>
                              </select>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={chatForm.message}
                              onChange={(e) =>
                                setTrackingChatInputs((prev) => ({
                                  ...prev,
                                  [order.orderId]: { ...chatForm, message: e.target.value }
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                  e.preventDefault();
                                  handleSendTrackingChat(order);
                                }
                              }}
                              placeholder="Type live tracking update or message to inform customer anytime..."
                              className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                            />
                            <button
                              type="button"
                              disabled={isSendingChat}
                              onClick={() => handleSendTrackingChat(order)}
                              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow transition cursor-pointer flex items-center gap-1.5 shrink-0 disabled:opacity-50"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>{isSendingChat ? 'Sending...' : 'Inform User Now'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              );
            })
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
          <span className="text-slate-500 text-[11px]">
            Seller operations synchronized with customer order tracking in real time.
          </span>
          <button
            onClick={() => setIsSellerPortalOpen(false)}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold transition cursor-pointer"
          >
            Close Portal
          </button>
        </div>

      </div>

      {/* Dedicated Google Map Shipping Live Page Modal inside Seller Portal */}
      {sellerLiveMapOrderId && (() => {
        const trackedOrder =
          sellerOrders.find(
            (o) => o.orderId === sellerLiveMapOrderId || o.orderNumber === sellerLiveMapOrderId
          ) || sellerLiveMapOrderSnapshot;
        if (!trackedOrder) return null;

        const mapStepVal = (val?: string | number | null): 1 | 2 | 3 | 4 | 5 | null => {
          if (typeof val === 'number' && val >= 1 && val <= 5) return val as 1 | 2 | 3 | 4 | 5;
          const s = String(val || '').trim().toLowerCase();
          if (!s) return null;
          if (s === '5' || s === 'delivered' || s === 'completed') return 5;
          if (s === '4' || s === 'out_for_delivery' || s === 'out for delivery') return 4;
          if (s === '3' || s === 'in_transit' || s === 'in transit' || s === 'shipped' || s === 'dispatched') return 3;
          if (s === '2' || s === 'accepted' || s === 'accept' || s === 'processing') return 2;
          if (s === '1' || s === 'order_placed' || s === 'order placed' || s === 'pending') return 1;
          return null;
        };

        const trackedStep =
          mapStepVal(trackedOrder.sellerSelectedStep) ||
          mapStepVal(trackedOrder.shipmentStatus) ||
          mapStepVal(trackedOrder.orderStatus) ||
          3;

        return (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
              <OrderTrackingMapView
                orderNumber={trackedOrder.orderNumber}
                trackingNumber={trackedOrder.trackingNumber || 'AWB-LIVE'}
                activeStep={trackedStep}
                customerName={trackedOrder.customerName}
                customerCity={trackedOrder.shippingCity}
                currentLocationLabel={trackedOrder.currentLocation}
                sellerLocationLabel={sellerDetails.sellerLocation || 'Mathura'}
                carrierName={trackedOrder.shippingCompany || 'Blue Dart Express'}
                locationHistory={(trackedOrder.locationHistory as any) || emptySellerMapArrRef.current}
                trackingChatMessages={(trackedOrder.trackingChatMessages as any) || emptySellerMapArrRef.current}
                onClose={closeSellerLiveMap}
              />
            </div>
          </div>
        );
      })()}
    </div>
  );
};
