with open('src/components/CheckoutModal.tsx', 'r') as f:
    c = f.read()

# 1. Destructure gatewayConfig and fetchGatewayConfig
c = c.replace(
    '    createPaymentIntent,\n    verifyPayment\n  } = useShopping();',
    '    createPaymentIntent,\n    verifyPayment,\n    gatewayConfig,\n    fetchGatewayConfig\n  } = useShopping();'
)

# 2. Add useEffect to fetch gatewayConfig when modal opens
c = c.replace(
    '  const [isSubmitting, setIsSubmitting] = useState(false);',
    '''  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isCheckoutOpen) {
      fetchGatewayConfig();
    }
  }, [isCheckoutOpen, fetchGatewayConfig]);'''
)

# 3. Add Online Gateway Unavailable Alert above payment inputs
old_payment_header = '''              {/* Dynamic Gateway View for Card Payment */}
              {paymentMethod === 'card' && ('''

new_payment_header = '''              {/* Gateway Unconfigured Alert: Do not simulate online payments if real gateway credentials are missing */}
              {(paymentMethod === 'google_pay' || paymentMethod === 'card') && gatewayConfig && !gatewayConfig.liveGatewayActive && (
                <div className="mt-3 p-3.5 bg-amber-50 dark:bg-amber-950/40 rounded-2xl border border-amber-300 dark:border-amber-700/60 text-amber-900 dark:text-amber-200 text-xs space-y-1.5 animate-in fade-in duration-200">
                  <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Real Payment Gateway Credentials Required</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    Online payment verification requires live merchant keys in <code>.env</code> (<code>RAZORPAY_KEY_ID</code> or <code>STRIPE_SECRET_KEY</code>). Payment simulation has been disabled per security requirements.
                  </p>
                  <div className="pt-1 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-amber-900 dark:text-amber-100">👉 Please switch to Cash on Delivery:</span>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('cod')}
                      className="px-3 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] transition cursor-pointer shadow-xs"
                    >
                      Select Cash on Delivery
                    </button>
                  </div>
                </div>
              )}

              {/* Dynamic Gateway View for Card Payment */}
              {paymentMethod === 'card' && ('''

c = c.replace(old_payment_header, new_payment_header)

# 4. Update submit button when online payment is chosen but gateway is not configured
old_submit_button = '''            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-bold text-sm shadow-md transition disabled:opacity-50 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {isSubmitting
                  ? (paymentProcessingNote || 'Verifying Payment Gateway...')
                  : paymentMethod === 'google_pay'
                  ? `Pay $${(cartTotal + (cartSubtotal >= 100 ? 0 : 4.99)).toFixed(2)} with Google Pay`
                  : paymentMethod === 'card'
                  ? `Verify & Pay $${(cartTotal + (cartSubtotal >= 100 ? 0 : 4.99)).toFixed(2)} via Card`
                  : 'Confirm Cash on Delivery Order'}
              </span>
            </button>'''

new_submit_button = '''            {/* Submit Button */}
            {paymentMethod !== 'cod' && gatewayConfig && !gatewayConfig.liveGatewayActive ? (
              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-amber-600 hover:bg-amber-700 active:scale-98 text-white font-bold text-sm shadow-md transition cursor-pointer"
              >
                <Package className="w-4 h-4" />
                <span>Online Gateway Unavailable — Click to Use Cash on Delivery</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-bold text-sm shadow-md transition disabled:opacity-50 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {isSubmitting
                    ? (paymentProcessingNote || 'Verifying with Gateway...')
                    : paymentMethod === 'google_pay'
                    ? `Verify & Pay $${(cartTotal + (cartSubtotal >= 100 ? 0 : 4.99)).toFixed(2)} with Google Pay`
                    : paymentMethod === 'card'
                    ? `Verify & Pay $${(cartTotal + (cartSubtotal >= 100 ? 0 : 4.99)).toFixed(2)} via Card`
                    : `Confirm Cash on Delivery Order ($${(cartTotal + (cartSubtotal >= 100 ? 0 : 4.99)).toFixed(2)} Due on Delivery)`}
                </span>
              </button>
            )}'''

c = c.replace(old_submit_button, new_submit_button)

# 5. Update Success Screen to clearly show ORDER PLACED — PAYMENT DUE ON DELIVERY for COD
old_success_banner = '''              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-black uppercase tracking-wider mb-2">
                <CheckCircle2 className="w-3.5 h-3.5" />
                ORDER PLACED
              </div>
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">Order Successfully Placed!</h4>
              <p className="text-xs text-slate-500 mt-1">
                Your order is confirmed on server and waiting for seller review. It has <strong>NOT been shipped</strong> yet.
              </p>'''

new_success_banner = '''              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-black uppercase tracking-wider mb-2">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {completedOrder?.paymentStatus === 'paid'
                  ? 'ORDER PLACED — PAYMENT VERIFIED'
                  : 'ORDER PLACED — PAYMENT DUE ON DELIVERY'}
              </div>
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                {completedOrder?.paymentStatus === 'paid' ? 'Payment Verified & Order Placed!' : 'Order Placed — Cash on Delivery'}
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                Your order is saved on the server and forwarded to the seller for confirmation. It has <strong>NOT been shipped</strong> yet.
              </p>'''

c = c.replace(old_success_banner, new_success_banner)

# 6. Update payment status display on success
old_pay_status = '''                  {completedOrder?.paymentStatus === 'paid' ? 'PAID (Verified)' : 'PENDING (Cash on Delivery)'}'''
new_pay_status = '''                  {completedOrder?.paymentStatus === 'paid' ? 'PAYMENT VERIFIED (Paid via Gateway)' : 'PAYMENT PENDING (Due in Cash on Delivery)'}'''
c = c.replace(old_pay_status, new_pay_status)

with open('src/components/CheckoutModal.tsx', 'w') as f:
    f.write(c)

print('CheckoutModal.tsx updated')
