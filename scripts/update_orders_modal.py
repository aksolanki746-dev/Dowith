with open('src/components/OrdersModal.tsx', 'r') as f:
    c = f.read()

old_badges = '''                {/* Order Status & Payment Badges */}
                <div className="flex flex-wrap items-center gap-2 pt-1 pb-2">
                  {/* Payment Status Badge */}
                  {order.paymentStatus === 'paid' ? (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 text-[10px] font-bold flex items-center gap-1 border border-emerald-300 dark:border-emerald-700">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Payment: Verified Paid ({order.paymentMethod?.toUpperCase() || 'ONLINE'})
                    </span>
                  ) : order.paymentStatus === 'failed' ? (
                    <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 text-[10px] font-bold flex items-center gap-1 border border-rose-300 dark:border-rose-700">
                      <X className="w-3 h-3 text-rose-600" />
                      Payment: Failed
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 text-[10px] font-bold flex items-center gap-1 border border-amber-300 dark:border-amber-700">
                      <Clock className="w-3 h-3 text-amber-600" />
                      Payment: Cash On Delivery (Pending Collection)
                    </span>
                  )}

                  {/* Shipment Status Badge */}
                  {order.shipmentStatus === 'delivered' ? (
                    <span className="px-2.5 py-1 rounded-full bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 text-[10px] font-bold flex items-center gap-1 border border-green-300">
                      <CheckCircle2 className="w-3 h-3 text-green-600" /> Shipment: Delivered
                    </span>
                  ) : order.shipmentStatus === 'out_for_delivery' ? (
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 text-[10px] font-bold flex items-center gap-1 border border-amber-300 animate-pulse">
                      <Truck className="w-3 h-3 text-amber-600" /> Shipment: Out For Delivery
                    </span>
                  ) : order.shipmentStatus === 'in_transit' ? (
                    <span className="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 text-[10px] font-bold flex items-center gap-1 border border-indigo-300">
                      <Truck className="w-3 h-3 text-indigo-600" /> Shipment: In Transit
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300 text-[10px] font-bold flex items-center gap-1 border border-slate-300 dark:border-slate-600">
                      <Clock className="w-3 h-3" /> Shipment: Not Shipped (Awaiting Courier)
                    </span>
                  )}

                  {/* Order Workflow Status */}
                  {order.orderStatus === 'declined' ? (
                    <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 text-[10px] font-bold">
                      Order Declined
                    </span>
                  ) : order.orderStatus === 'accepted' ? (
                    <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 text-[10px] font-bold">
                      Owner Accepted & Processing
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 text-[10px] font-bold">
                      Order Placed (Awaiting Review)
                    </span>
                  )}
                </div>'''

new_badges = '''                {/* Order Status & Payment Badges */}
                <div className="flex flex-wrap items-center gap-2 pt-1 pb-2">
                  {/* Separate Payment Status Badge */}
                  {order.paymentStatus === 'paid' ? (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 text-[10px] font-extrabold flex items-center gap-1 border border-emerald-300 dark:border-emerald-700">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      PAYMENT VERIFIED ({order.paymentMethod?.toUpperCase() || 'ONLINE'})
                    </span>
                  ) : order.paymentStatus === 'failed' ? (
                    <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 text-[10px] font-extrabold flex items-center gap-1 border border-rose-300 dark:border-rose-700">
                      <X className="w-3 h-3 text-rose-600" />
                      PAYMENT FAILED
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 text-[10px] font-extrabold flex items-center gap-1 border border-amber-300 dark:border-amber-700">
                      <Clock className="w-3 h-3 text-amber-600" />
                      PAYMENT PENDING (Due on Delivery)
                    </span>
                  )}

                  {/* Separate Order Workflow Status */}
                  {order.orderStatus === 'declined' ? (
                    <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 text-[10px] font-extrabold">
                      DECLINED
                    </span>
                  ) : order.orderStatus === 'accepted' || order.orderStatus === 'processing' ? (
                    <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 text-[10px] font-extrabold">
                      ACCEPTED / PROCESSING
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200 text-[10px] font-extrabold animate-pulse">
                      ORDER PLACED (Pending Seller Confirmation)
                    </span>
                  )}

                  {/* Separate Shipment Status Badge */}
                  {order.shipmentStatus === 'delivered' ? (
                    <span className="px-2.5 py-1 rounded-full bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 text-[10px] font-extrabold flex items-center gap-1 border border-green-300">
                      <CheckCircle2 className="w-3 h-3 text-green-600" /> DELIVERED
                    </span>
                  ) : order.shipmentStatus === 'out_for_delivery' ? (
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 text-[10px] font-extrabold flex items-center gap-1 border border-amber-300 animate-pulse">
                      <Truck className="w-3 h-3 text-amber-600" /> OUT FOR DELIVERY
                    </span>
                  ) : order.shipmentStatus === 'in_transit' ? (
                    <span className="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300 text-[10px] font-extrabold flex items-center gap-1 border border-indigo-300">
                      <Truck className="w-3 h-3 text-indigo-600" /> SHIPPED / IN TRANSIT
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 text-[10px] font-bold flex items-center gap-1 border border-slate-200 dark:border-slate-700">
                      <Clock className="w-3 h-3" /> NOT SHIPPED
                    </span>
                  )}
                </div>'''

c = c.replace(old_badges, new_badges)

with open('src/components/OrdersModal.tsx', 'w') as f:
    f.write(c)

print('OrdersModal.tsx updated')
