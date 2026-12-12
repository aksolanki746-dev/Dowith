import React, { useEffect, useState } from 'react';
import { useShopping } from '../context/ShoppingContext';
import {
  X,
  Package,
  CheckCircle2,
  Clock,
  Truck,
  ExternalLink,
  Download,
  ArrowRight,
  CreditCard,
  Lock,
  ShieldCheck,
  Zap,
  AlertCircle,
  Trash2,
  Ban,
  MapPin,
  RotateCcw,
  Star,
  FileText,
  Store,
  Send
} from 'lucide-react';
import { OrderTrackingMapView } from './OrderTrackingMapView';
import { ProductReturnModal } from './ProductReturnModal';

const EMPTY_MAP_HISTORY: any[] = [];
const EMPTY_MAP_CHATS: any[] = [];

export const OrdersModal: React.FC = () => {
  const {
    isOrdersOpen,
    setIsOrdersOpen,
    orders,
    syncConfig,
    sellerDetails,
    fetchOrders,
    cancelCustomerOrderBeforeShipment,
    submitDeliveredProductReview
  } = useShopping();

  const [payFeedback, setPayFeedback] = useState<{ orderId: string; type: 'success' | 'error'; message: string } | null>(null);
  const [cancellingKey, setCancellingKey] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [liveMapOrderId, setLiveMapOrderId] = useState<string | null>(null);
  const [liveMapOrderSnapshot, setLiveMapOrderSnapshot] = useState<any | null>(null);
  const [returnTarget, setReturnTarget] = useState<{ orderId: string; productId?: string } | null>(null);
  const [reviewRatings, setReviewRatings] = useState<Record<string, number>>({});
  const [reviewComments, setReviewComments] = useState<Record<string, string>>({});
  const [submittingReviewKey, setSubmittingReviewKey] = useState<string | null>(null);
  const [reviewFeedback, setReviewFeedback] = useState<Record<string, { type: 'success' | 'error'; message: string }>>({});

  const openLiveMapForOrder = (ord: any) => {
    setLiveMapOrderSnapshot(ord);
    setLiveMapOrderId(ord.id || ord.orderNumber);
  };

  const closeLiveMap = React.useCallback(() => {
    setLiveMapOrderId(null);
    setLiveMapOrderSnapshot(null);
  }, []);

  const handleDeliveredReviewSubmit = async (orderId: string, productId: string) => {
    const key = `${orderId}_${productId}`;
    const ratingVal = reviewRatings[key] || 0;
    const commentVal = (reviewComments[key] || '').trim();
    if (ratingVal < 1 || ratingVal > 5) {
      setReviewFeedback((prev) => ({
        ...prev,
        [key]: { type: 'error', message: 'Please select a star rating from 1 to 5 (5/?).' }
      }));
      return;
    }
    if (!commentVal) {
      setReviewFeedback((prev) => ({
        ...prev,
        [key]: { type: 'error', message: 'Please write your review about how the delivered product was.' }
      }));
      return;
    }
    setSubmittingReviewKey(key);
    try {
      const res = await submitDeliveredProductReview(orderId, productId, ratingVal, commentVal);
      if (res.success) {
        setReviewFeedback((prev) => ({
          ...prev,
          [key]: { type: 'success', message: res.message || `Saved your ${ratingVal}/5 ★ review!` }
        }));
      } else {
        setReviewFeedback((prev) => ({
          ...prev,
          [key]: { type: 'error', message: res.error || 'Could not submit product review.' }
        }));
      }
    } finally {
      setSubmittingReviewKey(null);
    }
  };

  const isOrderDelivered = (order: any): boolean => {
    const isDeclined = order.orderStatus === 'declined' || (order.status as any) === 'declined';
    if (isDeclined) return false;
    if (order.sellerSelectedStep === 5) return true;
    const vals = [order.shipmentStatus, order.orderStatus, order.status]
      .map((v) => String(v || '').trim().toLowerCase());
    if (vals.some((v) => v === 'delivered' || v === 'completed')) return true;
    if (Array.isArray(order.trackingChatMessages) && order.trackingChatMessages.length > 0) {
      for (let i = order.trackingChatMessages.length - 1; i >= 0; i--) {
        const st = String(order.trackingChatMessages[i]?.statusUpdate || '').trim().toLowerCase();
        if (st) return st === '5' || st === 'delivered' || st === 'completed';
      }
    }
    return false;
  };

  const handleCancelOrderOrProduct = async (orderId: string, productId?: string, label?: string) => {
    const key = productId ? `${orderId}_${productId}` : orderId;
    setCancellingKey(key);
    setPayFeedback(null);
    try {
      const res = await cancelCustomerOrderBeforeShipment(
        orderId,
        productId,
        productId ? `Customer cancelled product "${label || productId}" before shipment` : 'Customer cancelled order before shipment'
      );
      if (!res.success) {
        setPayFeedback({
          orderId,
          type: 'error',
          message: res.error || 'Could not cancel order/product.'
        });
      } else if (!res.deletedEntireOrder) {
        setPayFeedback({
          orderId,
          type: 'success',
          message: res.message || 'Product cancelled from order before shipment.'
        });
      }
    } finally {
      setCancellingKey(null);
    }
  };

  const handleCloseOrdersModal = () => {
    setIsOrdersOpen(false);
  };

  useEffect(() => {
    if (isOrdersOpen) {
      fetchOrders();
      const pollInterval = setInterval(() => {
        fetchOrders();
      }, 4500);
      return () => {
        clearInterval(pollInterval);
      };
    }
  }, [isOrdersOpen, fetchOrders]);

  useEffect(() => {
    if (!isOrdersOpen || liveMapOrderId) return;
    const tickInterval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(tickInterval);
  }, [isOrdersOpen, liveMapOrderId]);

  if (!isOrdersOpen) return null;

  const formatSellerInformedTiming = (isoString?: string) => {
    if (!isoString) return null;
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return null;
    const dateStr = d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
    const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
    let relative = 'Just now';
    if (diffSec >= 86400) {
      relative = `${Math.floor(diffSec / 86400)}d ago`;
    } else if (diffSec >= 3600) {
      relative = `${Math.floor(diffSec / 3600)}h ${Math.floor((diffSec % 3600) / 60)}m ago`;
    } else if (diffSec >= 60) {
      relative = `${Math.floor(diffSec / 60)}m ago`;
    } else if (diffSec > 5) {
      relative = `${diffSec}s ago`;
    }
    return {
      dateStr,
      timeStr,
      relative,
      full: `${dateStr} at ${timeStr} (${relative})`
    };
  };

  const getLatestSellerInformedInfo = (order: any) => {
    const sellerChats = (order.trackingChatMessages || []).filter((m: any) => m.senderRole === 'seller');
    if (sellerChats.length > 0) {
      const latestMsg = sellerChats[sellerChats.length - 1];
      return {
        timestamp: latestMsg.timestamp,
        sellerName: latestMsg.senderName || 'Seller',
        note: latestMsg.message,
        location: latestMsg.location || order.currentLocation
      };
    }
    if (order.sellerDecisions) {
      const decisions = Object.values(order.sellerDecisions) as any[];
      const withTime = decisions.filter((d) => d?.decisionAt);
      if (withTime.length > 0) {
        const latestDec = withTime[withTime.length - 1];
        return {
          timestamp: latestDec.decisionAt,
          sellerName: latestDec.shopName || 'Seller',
          note: latestDec.reason || `Order ${latestDec.status}`,
          location: order.currentLocation
        };
      }
    }
    if (order.locationHistory && order.locationHistory.length > 0) {
      const latestLoc = order.locationHistory[order.locationHistory.length - 1];
      return {
        timestamp: latestLoc.timestamp,
        sellerName: (latestLoc as any).updatedBy || 'Seller',
        note: latestLoc.note || `Status: ${latestLoc.status}`,
        location: latestLoc.location
      };
    }
    return null;
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
      style={{
        paddingTop: 'max(env(safe-area-inset-top, 0px), 16px)'
      }}
    >
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base">Order &amp; Shipment Tracking 📦</h3>
              <p className="text-[11px] text-slate-400">Live order status, checkpoints &amp; verified delivery timeline</p>
            </div>
          </div>
          <button
            onClick={handleCloseOrdersModal}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
            title="Close Orders & Shipment"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 text-xs text-slate-700 dark:text-slate-200">
          {orders.length === 0 ? (
            <div className="text-center py-12 text-slate-500 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800">
              <Package className="w-10 h-10 mx-auto mb-2 text-indigo-500" />
              <p className="font-bold text-slate-800 dark:text-slate-100">No active orders placed yet</p>
              <p className="text-[11px] mt-1">
                Place an order on the storefront to track your delivery and tap &ldquo;TRACK ON GOOGLE MAP SHIPPING LIVE&rdquo;.
              </p>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850 space-y-3"
              >
                {/* Order Top Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold font-mono text-sm text-slate-900 dark:text-white">
                        #{order.orderNumber}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 text-[10px] font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Synced to Web Store
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Placed on {new Date(order.createdAt).toLocaleDateString()} at {new Date(order.createdAt).toLocaleTimeString()}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-bold text-sm text-indigo-600 dark:text-indigo-400">
                      ${order.total.toFixed(2)}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      Track: {order.trackingNumber}
                    </div>
                  </div>
                </div>

                {/* Order Status & Payment Badges + Permanent Delete Action */}
                {(() => {
                  const isDeclined = order.orderStatus === 'declined' || (order.status as any) === 'declined';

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
                    } else if (
                      order.sellerDecisions &&
                      Object.values(order.sellerDecisions).some((d: any) => d.status === 'accepted' || d.status === 'accept')
                    ) {
                      resolvedStep = 2;
                    } else {
                      resolvedStep = 1;
                    }
                  }

                  const activeStep = isDeclined ? 0 : resolvedStep;
                  const isDelivered = !isDeclined && activeStep === 5;
                  const isOutForDelivery = !isDeclined && activeStep >= 4;
                  const isInTransit = !isDeclined && activeStep >= 3;
                  const isAccepted = !isDeclined && activeStep >= 2;

                  // Calculate 5-minute auto-deletion countdown if order is declined
                  let declinedRemainingSec: number | null = null;
                  if (isDeclined) {
                    const decIso =
                      order.declinedAt ||
                      (order.sellerDecisions
                        ? (Object.values(order.sellerDecisions).find((d: any) => d.status === 'declined') as any)?.decisionAt
                        : undefined) ||
                      (order.locationHistory || []).find((l: any) => l.status === 'declined')?.timestamp ||
                      order.createdAt;
                    const decTime = new Date(decIso).getTime();
                    if (!isNaN(decTime)) {
                      const diffMs = 5 * 60 * 1000 - (nowMs - decTime);
                      declinedRemainingSec = Math.max(0, Math.ceil(diffMs / 1000));
                    }
                  }

                  return (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 pb-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {/* Separate Payment Status Badge — Cash on Delivery Only */}
                          <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 text-[10px] font-extrabold flex items-center gap-1 border border-emerald-300 dark:border-emerald-700">
                            <Truck className="w-3 h-3 text-emerald-600" />
                            CASH ON DELIVERY (COD 🚚)
                          </span>

                          {/* Reconciled Order Workflow Status */}
                          {isDeclined ? (
                            <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 text-[10px] font-extrabold">
                              DECLINED BY SELLER
                            </span>
                          ) : activeStep === 5 ? (
                            <span className="px-2.5 py-1 rounded-full bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 text-[10px] font-extrabold">
                              STEP 5: DELIVERED
                            </span>
                          ) : activeStep === 4 ? (
                            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 text-[10px] font-extrabold">
                              STEP 4: OUT FOR DELIVERY
                            </span>
                          ) : activeStep === 3 ? (
                            <span className="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 text-[10px] font-extrabold">
                              STEP 3: IN TRANSIT / SHIPPED
                            </span>
                          ) : activeStep === 2 ? (
                            <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 text-[10px] font-extrabold">
                              STEP 2: ACCEPTED / PROCESSING
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200 text-[10px] font-extrabold">
                              STEP 1: ORDER PLACED
                            </span>
                          )}

                          {/* Separate Shipment Status Badge */}
                          {isDelivered ? (
                            <span className="px-2.5 py-1 rounded-full bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 text-[10px] font-extrabold flex items-center gap-1 border border-green-300">
                              <CheckCircle2 className="w-3 h-3 text-green-600" /> DELIVERED
                            </span>
                          ) : activeStep === 4 ? (
                            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 text-[10px] font-extrabold flex items-center gap-1 border border-amber-300 animate-pulse">
                              <Truck className="w-3 h-3 text-amber-600" /> OUT FOR DELIVERY
                            </span>
                          ) : activeStep === 3 ? (
                            <span className="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 text-[10px] font-extrabold flex items-center gap-1 border border-indigo-300">
                              <Truck className="w-3 h-3 text-indigo-600" /> SHIPPED / IN TRANSIT
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 text-[10px] font-bold flex items-center gap-1 border border-slate-200 dark:border-slate-700">
                              <Clock className="w-3 h-3" /> NOT SHIPPED
                            </span>
                          )}
                        </div>

                        {/* Customer Permanent Delete Order Button */}
                        <button
                          type="button"
                          disabled={cancellingKey === order.id}
                          onClick={() => handleCancelOrderOrProduct(order.id)}
                          className="px-3 py-1.5 rounded-xl active:scale-95 bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10.5px] flex items-center gap-1.5 shadow-xs transition cursor-pointer disabled:opacity-50"
                          title="Permanently delete this order so it is never seen again"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>
                            {cancellingKey === order.id ? 'Deleting...' : 'Delete Order Permanently 🚫'}
                          </span>
                        </button>
                      </div>

                      {/* 5-MINUTE AUTO-DELETE BANNER FOR SELLER DECLINED ORDERS */}
                      {isDeclined && (
                        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 font-bold">
                            <Ban className="w-4 h-4 text-rose-600 shrink-0 animate-pulse" />
                            <span>
                              Seller declined this order. It will be <strong>automatically deleted</strong> from Order &amp; Shipment in{' '}
                              <span className="px-2 py-0.5 rounded bg-rose-600 text-white font-mono">
                                {declinedRemainingSec !== null
                                  ? `${String(Math.floor(declinedRemainingSec / 60)).padStart(2, '0')}:${String(declinedRemainingSec % 60).padStart(2, '0')}`
                                  : '05:00'}
                              </span>
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCancelOrderOrProduct(order.id)}
                            className="px-2.5 py-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-[10px] font-bold cursor-pointer transition"
                          >
                            Delete Immediately
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()}

                {/* Payment Feedback Banner for this Order */}
                {payFeedback && payFeedback.orderId === order.id && (
                  <div
                    className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
                      payFeedback.type === 'success'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                        : 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                    }`}
                  >
                    {payFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <span className="font-bold">{payFeedback.message}</span>
                  </div>
                )}

                {/* CASH ON DELIVERY (COD 🚚) ONLY SECTION IN ORDER & SHIPMENT */}
                {order.orderStatus !== 'declined' && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800/80 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-sm shadow-xs shrink-0">
                        🚚
                      </div>
                      <div>
                        <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-950 dark:text-white">
                          <span>Cash on Delivery (COD) 🚚</span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-black uppercase">
                            Only COD Cash
                          </span>
                        </div>
                        <p className="text-[10.5px] text-emerald-800 dark:text-emerald-300 mt-0.5">
                          Pay <strong>${order.total.toFixed(2)}</strong> in cash on delivery for{' '}
                          <strong>{order.items.map((i: any) => i.product?.name).join(', ')}</strong>
                        </p>
                      </div>
                    </div>
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>COD 🚚 (${order.total.toFixed(2)})</span>
                    </span>
                  </div>
                )}

                {/* Real Dynamic Tracking Progress Timeline with Forward Arrows (Permanently Reconciled) */}
                {(() => {
                  const isDeclined = order.orderStatus === 'declined' || (order.status as any) === 'declined';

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
                    } else if (
                      order.sellerDecisions &&
                      Object.values(order.sellerDecisions).some((d: any) => d.status === 'accepted' || d.status === 'accept')
                    ) {
                      resolvedStep = 2;
                    } else {
                      resolvedStep = 1;
                    }
                  }

                  const activeStep = isDeclined ? 0 : resolvedStep;
                  const isDelivered = !isDeclined && activeStep === 5;
                  const isOutForDelivery = !isDeclined && activeStep >= 4;
                  const isInTransit = !isDeclined && activeStep >= 3;
                  const isAccepted = !isDeclined && activeStep >= 2;

                  return (
                    <div className="p-3 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200/70 dark:border-slate-750">
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-2">
                        <span className={`flex items-center gap-1 px-2 py-0.5 rounded-md ${
                          activeStep === 1
                            ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 ring-1 ring-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}>
                          <CheckCircle2 className="w-3 h-3" /> 1. Order Placed
                        </span>

                        <ArrowRight className={`w-3.5 h-3.5 transition-all duration-500 ${
                          isAccepted ? 'text-blue-600 dark:text-blue-400 scale-110' : 'text-slate-300 dark:text-slate-600'
                        }`} />

                        <span className={`flex items-center gap-1 px-2 py-0.5 rounded-md transition-all duration-300 ${
                          activeStep === 2
                            ? 'bg-blue-600 text-white shadow-sm ring-2 ring-blue-300 scale-105'
                            : isAccepted
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400'
                        }`}>
                          <CheckCircle2 className="w-3 h-3" /> 2. Accepted {activeStep === 2 && '➔'}
                        </span>

                        <ArrowRight className={`w-3.5 h-3.5 transition-all duration-500 ${
                          isInTransit ? 'text-indigo-600 dark:text-indigo-400 scale-110' : 'text-slate-300 dark:text-slate-600'
                        }`} />

                        <span className={`flex items-center gap-1 px-2 py-0.5 rounded-md ${
                          activeStep === 3
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : isInTransit
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-slate-400'
                        }`}>
                          <Truck className="w-3 h-3" /> 3. In Transit
                        </span>

                        <ArrowRight className={`w-3.5 h-3.5 transition-all duration-500 ${
                          isOutForDelivery ? 'text-amber-600 dark:text-amber-400 scale-110' : 'text-slate-300 dark:text-slate-600'
                        }`} />

                        <span className={`flex items-center gap-1 px-2 py-0.5 rounded-md ${
                          activeStep === 4
                            ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                            : isOutForDelivery
                            ? 'text-amber-600 dark:text-amber-400 font-extrabold'
                            : 'text-slate-400'
                        }`}>
                          <Package className="w-3 h-3" /> 4. Out For Delivery
                        </span>

                        <ArrowRight className={`w-3.5 h-3.5 transition-all duration-500 ${
                          isDelivered ? 'text-green-600 dark:text-green-400 scale-110' : 'text-slate-300 dark:text-slate-600'
                        }`} />

                        <span className={`flex items-center gap-1 px-2 py-0.5 rounded-md ${
                          isDelivered ? 'bg-green-600 text-white shadow-sm' : 'text-slate-400'
                        }`}>
                          5. Delivered
                        </span>
                      </div>

                      {/* Progress Line */}
                      <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 rounded-full ${
                            isDeclined
                              ? 'w-full bg-rose-500'
                              : isDelivered
                              ? 'w-full bg-green-500'
                              : isOutForDelivery
                              ? 'w-[82%] bg-gradient-to-r from-emerald-500 via-indigo-500 to-amber-500'
                              : isInTransit
                              ? 'w-[60%] bg-gradient-to-r from-emerald-500 to-indigo-600'
                              : isAccepted
                              ? 'w-[40%] bg-gradient-to-r from-emerald-500 to-blue-600'
                              : 'w-[15%] bg-amber-500'
                          }`}
                        />
                      </div>

                      {/* Status explanation */}
                      <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
                        <span>
                          {isDeclined
                            ? '⚠️ This order was declined by the seller. Any paid amount will be refunded.'
                            : isDelivered
                            ? '🎉 Package delivered successfully!'
                            : isOutForDelivery
                            ? '🚚 Out for delivery today with courier partner.'
                            : isInTransit
                            ? '📦 Package is currently in transit to destination hub.'
                            : isAccepted
                            ? '✅ Order accepted by seller! Arrow moved forward to Step 2: ACCEPTED / PROCESSING.'
                            : '🕒 Order received. Awaiting seller confirmation before courier booking.'}
                        </span>
                        <div className="flex items-center gap-2">
                          {order.currentLocation && (
                            <span className="font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-0.5 rounded-md border border-indigo-300 dark:border-indigo-700 flex items-center gap-1">
                              <Lock className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span>🔒 Locked Seller Place: {order.currentLocation}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Dedicated Button to Open Google Map Shipping Live Page */}
                      {!isDeclined && (
                        <div className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
                          <div className="text-[10.5px] text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span>
                              Live Google Map updates automatically with every destination informed by Seller
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openLiveMapForOrder(order);
                            }}
                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 via-blue-600 to-emerald-600 hover:from-indigo-500 hover:via-blue-500 hover:to-emerald-500 text-white font-extrabold text-[11px] tracking-wide uppercase flex items-center gap-1.5 shadow-md transition cursor-pointer active:scale-95"
                          >
                            <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                            <span>TRACK ON GOOGLE MAP SHIPPING LIVE</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </button>
                        </div>
                      )}

                      {/* DELIVERED STATUS + RETURN OPTION BAR */}
                      {isDelivered && (
                        <div className="mt-3 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              DELIVERED
                            </span>
                            <span className="text-[11px] font-bold text-emerald-950 dark:text-emerald-100">
                              Product delivered! Need to return or report product quality / customer care issues?
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setReturnTarget({
                                orderId: order.id,
                                productId: order.items?.[0]?.product?.id
                              })
                            }
                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-rose-600 hover:from-orange-500 hover:to-rose-500 text-white font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5 shadow-md transition cursor-pointer active:scale-95 shrink-0"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>RETURN</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Location History checkpoints if available */}
                {order.locationHistory && order.locationHistory.length > 0 && (
                  <div className="p-3 bg-slate-100/70 dark:bg-slate-800/40 rounded-xl border border-slate-200/50 dark:border-slate-800">
                    <div className="font-bold text-[11px] text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-indigo-500" />
                      Shipment Tracking Log (With Exact Seller Informed Timing):
                    </div>
                    <div className="space-y-1.5">
                      {order.locationHistory.map((item, idx) => {
                        const tInfo = formatSellerInformedTiming(item.timestamp);
                        return (
                          <div key={idx} className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-600 dark:text-slate-300 bg-white/70 dark:bg-slate-900/50 px-2.5 py-1.5 rounded-lg border border-slate-200/60 dark:border-slate-800">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              📍 {item.location} {item.note ? `— ${item.note}` : ''}
                            </span>
                            <span className="font-mono text-[9px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-800 flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5 shrink-0" />
                              <span>
                                Informed: {tInfo ? `${tInfo.dateStr} • ${tInfo.timeStr} (${tInfo.relative})` : item.timestamp} • {item.status.replace(/_/g, ' ').toUpperCase()}
                              </span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Customer Isolated Notifications Feed */}
                {order.notifications && order.notifications.length > 0 && (
                  <div className="space-y-1">
                    {order.notifications.map((notif, idx) => {
                      const notifTiming = formatSellerInformedTiming((notif as any).timestamp);
                      return (
                        <div
                          key={idx}
                          className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-[11px] text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2">
                            <span className="p-1 rounded-md bg-amber-200 dark:bg-amber-800/60 text-amber-950 dark:text-white text-[9px] font-bold uppercase">
                              ALERT
                            </span>
                            <span>{notif.message}</span>
                          </div>
                          {notifTiming && (
                            <span className="font-mono text-[9px] font-bold text-amber-800 dark:text-amber-300">
                              🕒 {notifTiming.dateStr} • {notifTiming.timeStr}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Ordered Products with Exact Seller Informed Timing & Pre-Shipment Product Cancel */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
                    <span>Your Ordered Products ({order.items.length})</span>
                    <span>Seller Informed Timing &amp; Pre-Shipment Cancel</span>
                  </div>
                  {order.items.map((item, idx) => {
                    const itemPhotos = Array.isArray(item.product?.images) && item.product.images.length > 0
                      ? item.product.images
                      : (item.product?.image ? [item.product.image] : []);
                    const latestSellerInfo = getLatestSellerInformedInfo(order);
                    const informedTiming = formatSellerInformedTiming(latestSellerInfo?.timestamp || order.createdAt);
                    const prodId = item.product?.id || (item as any).productId;
                    const itemCancelKey = `${order.id}_${prodId}`;
                    const orderDelivered = isOrderDelivered(order);
                    const existingItemReturn = (order.returnRequests || []).find(
                      (r) => !r.productId || r.productId === prodId
                    );

                    return (
                      <div key={idx} className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200/80 dark:border-slate-750 space-y-2 shadow-2xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={itemPhotos[0] || item.product.image}
                              alt={item.product.name}
                              className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700 shadow-xs"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-slate-900 dark:text-white truncate">
                                  {item.product.name}
                                </span>
                                {orderDelivered && (
                                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-[9.5px] font-black uppercase inline-flex items-center gap-0.5 shrink-0">
                                    <CheckCircle2 className="w-2.5 h-2.5" />
                                    Delivered
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                                <span>Qty: {item.quantity} × ${Number(item.product.price).toFixed(2)}</span>
                                {item.product?.shopName && (
                                  <span className="font-semibold text-teal-600 dark:text-teal-400">
                                    • Shop: {item.product.shopName}
                                  </span>
                                )}
                                {itemPhotos.length > 1 && (
                                  <span className="font-bold text-indigo-600 dark:text-indigo-400">
                                    • {itemPhotos.length} Photos Selected
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-extrabold text-xs text-slate-900 dark:text-white mr-1">
                              ${(item.product.price * item.quantity).toFixed(2)}
                            </span>
                            {orderDelivered && (
                              <button
                                type="button"
                                onClick={() => setReturnTarget({ orderId: order.id, productId: prodId })}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wide flex items-center gap-1 transition cursor-pointer active:scale-95 ${
                                  existingItemReturn
                                    ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200 border border-amber-300 dark:border-amber-700'
                                    : 'bg-orange-600 hover:bg-orange-700 text-white shadow-xs'
                                }`}
                                title={existingItemReturn ? 'View or edit submitted return request' : 'Return this delivered product'}
                              >
                                {existingItemReturn ? (
                                  <>
                                    <FileText className="w-3 h-3" />
                                    <span>Return Submitted</span>
                                  </>
                                ) : (
                                  <>
                                    <RotateCcw className="w-3 h-3" />
                                    <span>RETURN</span>
                                  </>
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={cancellingKey === itemCancelKey || cancellingKey === order.id}
                              onClick={() => handleCancelOrderOrProduct(order.id, prodId, item.product.name)}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-600 dark:hover:text-white border border-rose-200 dark:border-rose-800 text-[10px] font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                              title="Permanently delete this product so it is never seen again"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>
                                {cancellingKey === itemCancelKey
                                  ? 'Deleting...'
                                  : 'Delete Product 🚫'}
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* 🔄 FULL 5-STEP RETURN & REPLACEMENT TRACKING SYSTEM + SELLER INFORMATION WHERE THE PRODUCT IS FOR RETURNING */}
                        {orderDelivered && existingItemReturn && (() => {
                          const mapRetStep = (st: string, explicitStep?: number): 1 | 2 | 3 | 4 | 5 => {
                            if (typeof explicitStep === 'number' && explicitStep >= 1 && explicitStep <= 5) {
                              return explicitStep as 1 | 2 | 3 | 4 | 5;
                            }
                            if (st === 'completed') return 5;
                            if (st === 'replacement_dispatched') return 4;
                            if (st === 'pickup_scheduled') return 3;
                            if (st === 'approved') return 2;
                            return 1;
                          };
                          const isRetRejected = existingItemReturn.status === 'rejected';
                          const retStep = isRetRejected ? 0 : mapRetStep(existingItemReturn.status, existingItemReturn.returnStep);
                          const retWhereNow =
                            existingItemReturn.returnCurrentLocation ||
                            (order.city ? `${order.city} (Customer Return Pickup Address)` : 'Customer Return Pickup Address');
                          const retSellerDestination =
                            existingItemReturn.sellerReturnAddress ||
                            `${existingItemReturn.shopName || item.product?.shopName || sellerDetails?.shopName || 'DoWith Seller'} Return Hub — ${sellerDetails?.sellerLocation || 'Mathura, INDIA'} (${existingItemReturn.sellerEmail || item.product?.sellerEmail || sellerDetails?.emailAddress || 'a.k.solanki746@gmail.com'})`;
                          const retCarrier =
                            existingItemReturn.returnCarrier || order.shippingCompany || 'Blue Dart Reverse Logistics';
                          const retTrackingNum =
                            existingItemReturn.returnTrackingNumber || `RET-${order.trackingNumber || 'AWB'}`;
                          const retInformedTime = formatSellerInformedTiming(
                            existingItemReturn.sellerInformedAt || existingItemReturn.updatedAt || existingItemReturn.createdAt
                          );

                          return (
                            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-orange-50/90 via-amber-50/70 to-white dark:from-slate-900 dark:via-orange-950/25 dark:to-slate-900 border-2 border-orange-300 dark:border-orange-700/80 space-y-3 shadow-sm">
                              {/* Top Return Ticket & Key Bar */}
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orange-200/80 dark:border-orange-800/60 pb-2">
                                <div className="flex flex-wrap items-center gap-2 min-w-0">
                                  <span className="px-2 py-0.5 rounded-md bg-orange-600 text-white font-black text-[10px] uppercase tracking-wider flex items-center gap-1">
                                    <RotateCcw className="w-3 h-3" />
                                    {existingItemReturn.requestType === 'replacement'
                                      ? 'Replacement Tracking System'
                                      : 'Return Tracking System'}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white font-black text-[9.5px] uppercase">
                                    🎟️ {existingItemReturn.ticketNumber || existingItemReturn.id}
                                  </span>
                                  {existingItemReturn.accessKey && (
                                    <span className="px-1.5 py-0.5 rounded bg-amber-200/80 dark:bg-amber-900/70 text-amber-950 dark:text-amber-200 font-mono font-black text-[9.5px]">
                                      🗝️ {existingItemReturn.accessKey}
                                    </span>
                                  )}
                                  <span className="inline-flex items-center gap-0.5 font-extrabold text-amber-600 dark:text-amber-400 text-[10px]">
                                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                    {existingItemReturn.qualityRating}/5
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => setReturnTarget({ orderId: order.id, productId: prodId })}
                                  className="text-orange-700 dark:text-orange-300 font-extrabold text-[10.5px] underline cursor-pointer shrink-0"
                                >
                                  View / Edit Return Ticket 📄
                                </button>
                              </div>

                              {/* 5-Step Return Progress Timeline with Forward Arrows (Just like Order Tracking!) */}
                              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800/90 border border-orange-200/80 dark:border-slate-700 space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-bold">
                                  <span
                                    className={`flex items-center gap-1 px-2 py-0.5 rounded-md ${
                                      retStep === 1
                                        ? 'bg-amber-500 text-slate-950 font-black shadow-2xs'
                                        : retStep >= 1
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3 h-3" /> 1. Return Requested
                                  </span>

                                  <ArrowRight
                                    className={`w-3 h-3 ${
                                      retStep >= 2 ? 'text-blue-600 dark:text-blue-400' : 'text-slate-300 dark:text-slate-600'
                                    }`}
                                  />

                                  <span
                                    className={`flex items-center gap-1 px-2 py-0.5 rounded-md ${
                                      retStep === 2
                                        ? 'bg-blue-600 text-white font-black shadow-2xs'
                                        : retStep >= 2
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3 h-3" /> 2. Seller Approved
                                  </span>

                                  <ArrowRight
                                    className={`w-3 h-3 ${
                                      retStep >= 3 ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-300 dark:text-slate-600'
                                    }`}
                                  />

                                  <span
                                    className={`flex items-center gap-1 px-2 py-0.5 rounded-md ${
                                      retStep === 3
                                        ? 'bg-indigo-600 text-white font-black shadow-2xs'
                                        : retStep >= 3
                                        ? 'text-indigo-600 dark:text-indigo-400'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    <Truck className="w-3 h-3" /> 3. Pickup Scheduled
                                  </span>

                                  <ArrowRight
                                    className={`w-3 h-3 ${
                                      retStep >= 4 ? 'text-orange-600 dark:text-orange-400' : 'text-slate-300 dark:text-slate-600'
                                    }`}
                                  />

                                  <span
                                    className={`flex items-center gap-1 px-2 py-0.5 rounded-md ${
                                      retStep === 4
                                        ? 'bg-orange-600 text-white font-black shadow-2xs'
                                        : retStep >= 4
                                        ? 'text-orange-600 dark:text-orange-400'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    <Package className="w-3 h-3" /> 4. Return In Transit
                                  </span>

                                  <ArrowRight
                                    className={`w-3 h-3 ${
                                      retStep >= 5 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-300 dark:text-slate-600'
                                    }`}
                                  />

                                  <span
                                    className={`flex items-center gap-1 px-2 py-0.5 rounded-md ${
                                      retStep === 5
                                        ? 'bg-emerald-600 text-white font-black shadow-2xs'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    5. Returned to Seller
                                  </span>
                                </div>

                                {/* Return Progress Bar */}
                                <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full transition-all duration-500 rounded-full ${
                                      isRetRejected
                                        ? 'w-full bg-rose-600'
                                        : retStep === 5
                                        ? 'w-full bg-emerald-500'
                                        : retStep === 4
                                        ? 'w-[82%] bg-gradient-to-r from-amber-500 via-indigo-500 to-orange-500'
                                        : retStep === 3
                                        ? 'w-[60%] bg-gradient-to-r from-amber-500 to-indigo-600'
                                        : retStep === 2
                                        ? 'w-[40%] bg-gradient-to-r from-amber-500 to-blue-600'
                                        : 'w-[18%] bg-amber-500'
                                    }`}
                                  />
                                </div>
                              </div>

                              {/* 🏪 SELLER INFORMATION & WHERE THE PRODUCT IS FOR RETURNING */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[10.5px]">
                                {/* Where the Product Is Right Now */}
                                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-orange-200 dark:border-slate-700 space-y-1">
                                  <span className="text-[9.5px] font-black uppercase tracking-wider text-orange-700 dark:text-orange-300 flex items-center gap-1">
                                    <MapPin className="w-3 h-3 text-orange-600 shrink-0" />
                                    Where Product Is Right Now (Return Location)
                                  </span>
                                  <p className="font-black text-xs text-slate-900 dark:text-white">
                                    📍 {retWhereNow}
                                  </p>
                                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                                    Reverse Courier: <strong>{retCarrier}</strong> • AWB: <strong>{retTrackingNum}</strong>
                                  </p>
                                </div>

                                {/* Seller Information — Where the Product Is Returning To */}
                                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-indigo-200 dark:border-slate-700 space-y-1">
                                  <span className="text-[9.5px] font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
                                    <Store className="w-3 h-3 text-indigo-600 shrink-0" />
                                    Seller Information (Where Product Is Returning To)
                                  </span>
                                  <p className="font-black text-xs text-slate-900 dark:text-white">
                                    🏪 {existingItemReturn.shopName || item.product?.shopName || sellerDetails?.shopName || 'DoWith Official Store'}
                                  </p>
                                  <p className="text-[10px] text-slate-600 dark:text-slate-300">
                                    Return Hub: <strong>{retSellerDestination}</strong>
                                  </p>
                                </div>
                              </div>

                              {/* Seller Return Note & Informed Timing */}
                              <div className="p-2 rounded-xl bg-orange-100/70 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800/70 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                                <div className="flex items-center gap-1.5 font-semibold text-orange-950 dark:text-orange-200">
                                  <Clock className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                                  <span>
                                    Seller Return Update:{' '}
                                    <strong>
                                      {existingItemReturn.adminNotes ||
                                        `Product at "${retWhereNow}" returning to Seller at "${retSellerDestination}".`}
                                    </strong>
                                  </span>
                                </div>
                                {retInformedTime && (
                                  <span className="font-mono text-[9.5px] font-bold text-orange-800 dark:text-orange-300">
                                    🕒 {retInformedTime.dateStr} • {retInformedTime.timeStr} ({retInformedTime.relative})
                                  </span>
                                )}
                              </div>

                              {/* Return Location Checkpoints History */}
                              {Array.isArray(existingItemReturn.returnLocationHistory) &&
                                existingItemReturn.returnLocationHistory.length > 0 && (
                                  <div className="space-y-1">
                                    <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                                      Return Journey Checkpoints (Where Product Is For Returning):
                                    </span>
                                    {existingItemReturn.returnLocationHistory.map((ckpt, cIdx) => {
                                      const ckTime = formatSellerInformedTiming(ckpt.timestamp);
                                      return (
                                        <div
                                          key={ckpt.id || cIdx}
                                          className="flex flex-wrap items-center justify-between gap-2 text-[10px] bg-white/90 dark:bg-slate-900/70 px-2.5 py-1.5 rounded-lg border border-orange-200/70 dark:border-slate-700"
                                        >
                                          <span className="font-bold text-slate-900 dark:text-white">
                                            📍 {ckpt.location} {ckpt.note ? `— ${ckpt.note}` : ''}
                                          </span>
                                          <span className="font-mono text-[9px] text-orange-700 dark:text-orange-300 font-bold">
                                            {ckTime ? `${ckTime.dateStr} • ${ckTime.timeStr}` : ckpt.timestamp} •{' '}
                                            {String(ckpt.status || '').replace(/_/g, ' ').toUpperCase()}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}

                              {/* Track Return Live on Google Map */}
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <span className="text-[10px] text-slate-600 dark:text-slate-300">
                                  Reason: <strong>{existingItemReturn.reasons.join(' • ') || existingItemReturn.whyReturning}</strong>
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openLiveMapForOrder(order);
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-indigo-600 hover:from-orange-500 hover:to-indigo-500 text-white font-black text-[10px] uppercase tracking-wide flex items-center gap-1.5 shadow-xs cursor-pointer transition"
                                >
                                  <MapPin className="w-3 h-3 text-amber-200" />
                                  <span>TRACK RETURN ON GOOGLE MAP LIVE</span>
                                </button>
                              </div>
                            </div>
                          );
                        })()}

                        {/* ⭐ DELIVERED PRODUCT 5/? STAR RATING & REVIEW PROMPT (Shown ONLY when product is DELIVERED until user gives review, then shows user rating & review below product) */}
                        {orderDelivered && (() => {
                          const revKey = `${order.id}_${prodId}`;
                          const existingReview = order.productReviews?.[prodId];
                          const draftStars = reviewRatings[revKey] || 0;
                          const draftComment = reviewComments[revKey] || '';
                          const revFb = reviewFeedback[revKey];

                          return existingReview ? (
                            <div className="p-3 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white font-black text-[9.5px] uppercase">
                                    ✓ Your Delivered Product Review
                                  </span>
                                  <div className="flex items-center gap-0.5 text-amber-500">
                                    {[1, 2, 3, 4, 5].map((st) => (
                                      <Star
                                        key={st}
                                        className={`w-3.5 h-3.5 ${
                                          st <= existingReview.rating
                                            ? 'fill-amber-400 text-amber-400'
                                            : 'text-slate-300 dark:text-slate-600'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                  <span className="font-black text-xs text-slate-900 dark:text-white">
                                    {existingReview.rating}/5 Rating
                                  </span>
                                </div>
                                <span className="text-[9.5px] font-mono text-emerald-700 dark:text-emerald-300">
                                  Shown below product rating on Storefront ✓
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-800 dark:text-slate-100 font-medium">
                                &ldquo;{existingReview.comment}&rdquo; — <strong className="text-emerald-700 dark:text-emerald-300">{existingReview.customerName}</strong>
                              </p>
                            </div>
                          ) : (
                            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-50 via-yellow-50/80 to-orange-50/70 dark:from-slate-900 dark:via-amber-950/30 dark:to-slate-900 border-2 border-amber-300 dark:border-amber-700/80 space-y-2.5 shadow-2xs">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 font-black text-[9.5px] uppercase">
                                    DELIVERED REVIEW
                                  </span>
                                  <span className="font-black text-xs text-slate-900 dark:text-white">
                                    How was the product? {draftStars > 0 ? `${draftStars}/5` : '5/?'} Rating ➔
                                  </span>
                                </div>

                                {/* Interactive 1-5 Star Selector */}
                                <div className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-xl border border-amber-300 dark:border-amber-700">
                                  {[1, 2, 3, 4, 5].map((starVal) => (
                                    <button
                                      key={starVal}
                                      type="button"
                                      onClick={() =>
                                        setReviewRatings((prev) => ({
                                          ...prev,
                                          [revKey]: starVal
                                        }))
                                      }
                                      className="p-0.5 transition hover:scale-110 cursor-pointer"
                                      title={`Rate ${starVal}/5 stars`}
                                    >
                                      <Star
                                        className={`w-4 h-4 ${
                                          starVal <= draftStars
                                            ? 'fill-amber-400 text-amber-400'
                                            : 'text-slate-300 dark:text-slate-600'
                                        }`}
                                      />
                                    </button>
                                  ))}
                                  <span className="ml-1 font-mono font-black text-xs text-amber-700 dark:text-amber-300">
                                    {draftStars > 0 ? `${draftStars}/5` : '5/?'}
                                  </span>
                                </div>
                              </div>

                              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                                <input
                                  type="text"
                                  value={draftComment}
                                  onChange={(e) =>
                                    setReviewComments((prev) => ({
                                      ...prev,
                                      [revKey]: e.target.value
                                    }))
                                  }
                                  placeholder={`Write your review for "${item.product.name}" (shown below product rating)...`}
                                  className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-amber-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500"
                                />
                                <button
                                  type="button"
                                  disabled={submittingReviewKey === revKey}
                                  onClick={() => handleDeliveredReviewSubmit(order.id, prodId)}
                                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition disabled:opacity-50 shrink-0"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  <span>
                                    {submittingReviewKey === revKey
                                      ? 'Submitting...'
                                      : `Submit ${draftStars > 0 ? `${draftStars}/5` : '5/?'} Review ➔`}
                                  </span>
                                </button>
                              </div>

                              {revFb && (
                                <p
                                  className={`text-[10.5px] font-bold ${
                                    revFb.type === 'success'
                                      ? 'text-emerald-700 dark:text-emerald-300'
                                      : 'text-rose-600 dark:text-rose-400'
                                  }`}
                                >
                                  {revFb.message}
                                </p>
                              )}
                            </div>
                          );
                        })()}

                        {/* Dedicated Seller Informed Customer Timing Bar on Each Ordered Product */}
                        <div className="p-2 rounded-lg bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/70 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                          <div className="flex items-center gap-1.5 text-indigo-950 dark:text-indigo-200 font-semibold">
                            <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            <span>
                              Seller Informed Time:{' '}
                              <strong className="font-mono text-indigo-700 dark:text-cyan-300">
                                {informedTiming ? `${informedTiming.dateStr} at ${informedTiming.timeStr} (${informedTiming.relative})` : 'Awaiting Seller Update'}
                              </strong>
                            </span>
                          </div>
                          {latestSellerInfo?.note && (
                            <span className="text-[10px] text-slate-600 dark:text-slate-300 truncate max-w-xs">
                              💬 "{latestSellerInfo.note}"
                            </span>
                          )}
                        </div>

                        {/* All 4-5 Product Photos chosen during launch */}
                        {itemPhotos.length > 1 && (
                          <div className="pt-1.5 border-t border-slate-100 dark:border-slate-700/60">
                            <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
                              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                                Product Angles ({itemPhotos.length}):
                              </span>
                              {itemPhotos.map((photoUrl, pIdx) => (
                                <a
                                  key={pIdx}
                                  href={photoUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="w-7 h-7 rounded-md overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 hover:ring-2 hover:ring-indigo-500 transition shadow-xs group"
                                  title={`View Photo ${pIdx + 1}`}
                                >
                                  <img src={photoUrl} alt="" className="w-full h-full object-cover group-hover:scale-105 transition" />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Footer status and receipt */}
                <div className="pt-2 flex items-center justify-between text-[10px] text-slate-400">
                  <div className="flex items-center gap-1.5 font-medium truncate max-w-sm">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Verified DoWith Store Order • AWB: <code className="font-mono text-indigo-500 font-bold">{order.trackingNumber}</code></span>
                  </div>
                  <button
                    onClick={() => {
                      const receipt = `DOWITH OFFICIAL STORE RECEIPT\nOrder: ${order.orderNumber}\nDate: ${order.createdAt}\nCustomer: ${order.customerName}\nTotal: $${order.total.toFixed(2)}\nTracking: ${order.trackingNumber}\nWebsite: ${syncConfig.websiteUrl}`;
                      const blob = new Blob([receipt], { type: 'text/plain' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `receipt_${order.orderNumber}.txt`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download Receipt</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={handleCloseOrdersModal}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>

      {/* Dedicated Google Map Shipping Live Page Modal (Opened ONLY when user taps "TRACK ON GOOGLE MAP SHIPPING LIVE") */}
      {liveMapOrderId && (() => {
        const trackedOrder =
          orders.find((o) => o.id === liveMapOrderId || o.orderNumber === liveMapOrderId) ||
          liveMapOrderSnapshot;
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
                customerAddress={(trackedOrder as any).shippingAddress || (trackedOrder as any).address}
                customerCity={(trackedOrder as any).city}
                currentLocationLabel={trackedOrder.currentLocation}
                sellerLocationLabel={sellerDetails?.sellerLocation || 'Mathura'}
                carrierName={(trackedOrder as any).shippingCompany || (trackedOrder as any).carrierName || 'Blue Dart Express'}
                locationHistory={(trackedOrder.locationHistory as any) || EMPTY_MAP_HISTORY}
                trackingChatMessages={(trackedOrder.trackingChatMessages as any) || EMPTY_MAP_CHATS}
                onClose={closeLiveMap}
              />
            </div>
          </div>
        );
      })()}

      {/* Dedicated Product Return Page Modal (Opened when user clicks RETURN on a delivered product) */}
      {returnTarget && (() => {
        const targetOrder = orders.find(
          (o) => o.id === returnTarget.orderId || o.orderNumber === returnTarget.orderId
        );
        if (!targetOrder) return null;
        return (
          <ProductReturnModal
            order={targetOrder}
            initialProductId={returnTarget.productId}
            onClose={() => setReturnTarget(null)}
          />
        );
      })()}
    </div>
  );
};
