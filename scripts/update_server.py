import re

with open('server.ts', 'r') as f:
    c = f.read()

# 1. Update create-intent: if not configured, return 503 instead of mock challenge
old_fallback = """  // Standard Server-Signed Payment Intent (Google Pay Web API & Debit/Credit Gateway ready)
  const challengeToken = crypto
    .createHmac('sha256', serverSignSecret)
    .update(`${paymentOrderId}:${numAmount.toFixed(2)}:${currency}:${customerEmail}`)
    .digest('hex');

  res.json({
    success: true,
    gateway: 'standard_verified_gateway',
    orderId: paymentOrderId,
    challengeToken,
    amount: numAmount,
    currency,
    liveGatewayActive: false,
    googlePayConfig: {
      environment: 'TEST',
      merchantId: process.env.GPAY_MERCHANT_ID || '12345678901234567890',
      merchantName: 'DoWith Official Store',
      allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
      allowedCardNetworks: ['MASTERCARD', 'VISA', 'AMEX', 'DISCOVER']
    },
    notice: 'Connected to Real Payment Verification Engine. To bind live merchant accounts, supply STRIPE_SECRET_KEY or RAZORPAY_KEY_ID in .env.'
  });
});"""

new_fallback = """  // STRICT REQUIREMENT: If real payment gateway is not configured, clearly display that online payment is unavailable
  res.status(503).json({
    success: false,
    gatewayConfigured: false,
    liveGatewayActive: false,
    error: 'Online payment gateway is not configured with live merchant credentials. Real payment gateway integration (Razorpay or Stripe) is required. Please select Cash on Delivery (COD) to place your order, or configure payment credentials in .env.'
  });
});"""

if old_fallback in c:
    c = c.replace(old_fallback, new_fallback)
    print("Replaced old fallback in create-intent")
else:
    print("Warning: old_fallback not found directly in create-intent")

# 2. Add seller email notification and favourites helper functions
seller_helpers = """// ---------------------------------------------------------------------------
// Multi-Seller Order Email Dispatcher
// Dispatches isolated order notices exclusively to the responsible seller
// ---------------------------------------------------------------------------
interface SellerNotificationRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  sellerEmail: string;
  sellerShopName: string;
  timestamp: string;
  itemsCount: number;
  sellerSubtotal: number;
  paymentStatus: string;
  shippingCity: string;
  shippingState: string;
  deliveryPincode: string;
  status: 'sent' | 'failed';
  emailDeliveryStatus: 'delivered' | 'logged_for_seller_portal';
  method: string;
}

function loadSellerNotificationsFromDisk(): SellerNotificationRecord[] {
  try {
    if (fs.existsSync(SELLER_NOTIFICATIONS_FILE)) {
      return JSON.parse(fs.readFileSync(SELLER_NOTIFICATIONS_FILE, 'utf-8'));
    }
  } catch (err) {
    console.error('Error reading seller notifications file:', err);
  }
  return [];
}

function saveSellerNotificationsToDisk(items: SellerNotificationRecord[]): void {
  try {
    const tempFile = `${SELLER_NOTIFICATIONS_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, JSON.stringify(items, null, 2), 'utf-8');
    fs.renameSync(tempFile, SELLER_NOTIFICATIONS_FILE);
  } catch (err) {
    console.error('Error saving seller notifications file:', err);
  }
}

async function sendSellerOrderEmailNotification(
  order: ServerOrder,
  sellerEmail: string,
  sellerShopName: string,
  sellerItems: any[],
  sellerSubtotal: number
): Promise<{ delivered: boolean; method: string; note: string }> {
  const now = new Date().toISOString();
  const subject = `🛍️ [NEW SELLER ORDER #${order.orderNumber}] ${sellerShopName} — ${sellerItems.length} item(s) ($${sellerSubtotal.toFixed(2)})`;
  const reviewUrl = `https://dowith.com.free/seller-portal?orderId=${encodeURIComponent(order.id)}&sellerEmail=${encodeURIComponent(sellerEmail)}`;

  const itemsHtml = sellerItems.map((it: any) => `
    <tr style="border-bottom: 1px solid #e2e8f0;">
      <td style="padding: 10px; font-size: 13px;">${it.product?.name || 'Product'}</td>
      <td style="padding: 10px; font-size: 13px; text-align: center;">${it.quantity}</td>
      <td style="padding: 10px; font-size: 13px; text-align: right;">$${Number(it.product?.price || 0).toFixed(2)}</td>
      <td style="padding: 10px; font-size: 13px; text-align: right; font-weight: bold;">$${(Number(it.product?.price || 0) * Number(it.quantity || 1)).toFixed(2)}</td>
    </tr>
  `).join('');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
      <div style="background: linear-gradient(135deg, #1e293b, #0f172a); color: #ffffff; padding: 20px; border-radius: 12px; margin-bottom: 20px;">
        <h2 style="margin: 0; font-size: 18px; font-weight: 800;">DoWith Seller Order Dispatch</h2>
        <p style="margin: 6px 0 0; font-size: 12px; color: #94a3b8;">Shop: <strong>${sellerShopName}</strong> • Recipient: ${sellerEmail}</p>
      </div>

      <div style="margin-bottom: 20px;">
        <h3 style="margin: 0 0 4px; font-size: 20px; font-weight: 800; color: #0f172a;">New Order #${order.orderNumber}</h3>
        <p style="margin: 0; font-size: 12px; color: #64748b;">Order Date: ${new Date(order.createdAt).toLocaleString()}</p>
      </div>

      <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 14px; border-radius: 12px; margin-bottom: 16px;">
        <h4 style="margin: 0 0 8px; font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 800;">Delivery & Payment Status</h4>
        <p style="margin: 3px 0; font-size: 13px;"><strong>Destination City:</strong> ${order.city || 'N/A'}</p>
        <p style="margin: 3px 0; font-size: 13px;"><strong>Pincode:</strong> ${order.zipCode || 'N/A'}</p>
        <p style="margin: 3px 0; font-size: 13px;"><strong>Payment Status:</strong> <span style="font-weight: 800; color: ${order.paymentStatus === 'paid' ? '#16a34a' : '#d97706'};">${order.paymentStatus === 'paid' ? 'PAYMENT VERIFIED (PAID)' : 'PAYMENT DUE ON DELIVERY (COD)'}</span></p>
      </div>

      <div style="margin-bottom: 20px;">
        <h4 style="margin: 0 0 10px; font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 800;">Your Ordered Products</h4>
        <table style="width: 100%; border-collapse: collapse; border: 1px solid #e2e8f0; border-radius: 8px;">
          <thead>
            <tr style="background: #f1f5f9; text-align: left; font-size: 11px; text-transform: uppercase;">
              <th style="padding: 8px 10px;">Item</th>
              <th style="padding: 8px 10px; text-align: center;">Qty</th>
              <th style="padding: 8px 10px; text-align: right;">Unit Price</th>
              <th style="padding: 8px 10px; text-align: right;">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>
        <div style="text-align: right; padding-top: 10px; font-size: 14px; font-weight: 800; color: #0f172a;">
          Your Order Subtotal: $${sellerSubtotal.toFixed(2)}
        </div>
      </div>

      <div style="background: #eef2ff; border: 1px solid #c7d2fe; padding: 18px; border-radius: 12px; margin-bottom: 16px; text-align: center;">
        <p style="margin: 0 0 12px; font-size: 13px; font-weight: 700; color: #3730a3;">
          ⚠️ ACTION REQUIRED: Review order details and ACCEPT or DECLINE this order in your Seller Dashboard.
        </p>
        <a href="${reviewUrl}" style="display: inline-block; padding: 10px 24px; background: #4f46e5; color: #ffffff; text-decoration: none; border-radius: 8px; font-size: 13px; font-weight: 800;">
          Open Seller Order Management Portal
        </a>
      </div>

      <p style="margin: 0; font-size: 11px; color: #94a3b8; text-align: center;">
        This dispatch contains only items assigned to ${sellerShopName}. Competing items and sensitive customer credentials are never exposed.
      </p>
    </div>
  `;

  let emailDelivered = false;
  let method = 'logged_for_seller_portal';
  let note = 'Notification queued in Seller Portal. Configure SMTP or RESEND_API_KEY in .env for direct inbox dispatch.';

  // Attempt real SMTP if configured
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587,
        secure: process.env.SMTP_SECURE === 'true' || process.env.SMTP_PORT === '465',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
      await transporter.sendMail({
        from: `"DoWith Seller Portal" <${process.env.SMTP_USER}>`,
        to: sellerEmail,
        subject,
        html
      });
      emailDelivered = true;
      method = 'smtp';
      note = `Delivered to seller ${sellerEmail} via SMTP.`;
    } catch (err: any) {
      console.error(`Seller email SMTP error (${sellerEmail}):`, err.message);
      note = `SMTP delivery error: ${err.message}. Notification saved in Seller Dashboard.`;
    }
  } else if (process.env.RESEND_API_KEY) {
    try {
      const rRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: 'orders@dowith.com',
          to: [sellerEmail],
          subject,
          html
        })
      });
      if (rRes.ok) {
        emailDelivered = true;
        method = 'resend';
        note = `Delivered to seller ${sellerEmail} via Resend.`;
      }
    } catch (err: any) {
      console.error(`Seller email Resend error (${sellerEmail}):`, err.message);
    }
  }

  const notifItem: SellerNotificationRecord = {
    id: `snotif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    orderId: order.id,
    orderNumber: order.orderNumber,
    sellerEmail,
    sellerShopName,
    timestamp: now,
    itemsCount: sellerItems.length,
    sellerSubtotal,
    paymentStatus: order.paymentStatus,
    shippingCity: order.city || '',
    shippingState: '',
    deliveryPincode: order.zipCode || '',
    status: 'sent',
    emailDeliveryStatus: emailDelivered ? 'delivered' : 'logged_for_seller_portal',
    method
  };

  const sellerNotifs = loadSellerNotificationsFromDisk();
  sellerNotifs.unshift(notifItem);
  saveSellerNotificationsToDisk(sellerNotifs);

  return { delivered: emailDelivered, method, note };
}

// ---------------------------------------------------------------------------
// CUSTOMER FAVOURITES API STORAGE (Isolated by Customer Account)
// ---------------------------------------------------------------------------
interface FavouritesDb {
  [customerKey: string]: string[];
}

function loadFavouritesFromDisk(): FavouritesDb {
  try {
    if (fs.existsSync(FAVOURITES_FILE)) {
      return JSON.parse(fs.readFileSync(FAVOURITES_FILE, 'utf-8'));
    }
  } catch (err) {
    console.error('Error reading favourites file:', err);
  }
  return {};
}

function saveFavouritesToDisk(data: FavouritesDb): void {
  try {
    const temp = `${FAVOURITES_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(temp, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(temp, FAVOURITES_FILE);
  } catch (err) {
    console.error('Error saving favourites file:', err);
  }
}
"""

marker = "// 1. PAYMENT GATEWAY: CREATE PAYMENT INTENT / SESSION"
if marker in c:
    c = c.replace(marker, seller_helpers + "\n\n" + marker)
    print("Added seller_helpers before create-intent")
else:
    print("Warning: marker for create-intent not found")

# 3. In POST /api/orders, route items to sellers and dispatch seller-isolated emails
old_order_save = """  // Save to persistent database
  ordersDb = loadOrdersFromDisk();
  ordersDb.unshift(newOrder);
  saveOrdersToDisk(ordersDb);

  // 7. PRIVATE OWNER NOTIFICATION (ONLY to a.ksolanki746@gmail.com)
  try {
    await sendOwnerEmailNotification('new_order', newOrder);
  } catch (notifErr) {
    console.error('Failed to trigger owner notification:', notifErr);
  }"""

new_order_save = """  // 6.5. ROUTE PRODUCTS TO RESPECTIVE SELLERS
  const defaultSeller = loadSellerDetailsFromDisk();
  const sellerItemsMap = new Map<string, { sellerEmail: string; shopName: string; items: any[]; sellerSubtotal: number }>();

  for (const item of items) {
    const sEmail = (item.product?.sellerEmail || defaultSeller.emailAddress || OWNER_EMAIL).trim().toLowerCase();
    const sShop = item.product?.shopName || defaultSeller.shopName || 'DoWith Verified Shop';
    if (!sellerItemsMap.has(sEmail)) {
      sellerItemsMap.set(sEmail, { sellerEmail: sEmail, shopName: sShop, items: [], sellerSubtotal: 0 });
    }
    const group = sellerItemsMap.get(sEmail)!;
    group.items.push(item);
    group.sellerSubtotal += (Number(item.product?.price || 0) * Number(item.quantity || 1));
  }

  newOrder.sellerDecisions = {};
  newOrder.sellerNotificationsSent = [];

  for (const [sEmail, group] of sellerItemsMap.entries()) {
    newOrder.sellerDecisions[sEmail] = {
      shopName: group.shopName,
      status: 'pending',
      itemsCount: group.items.length,
      sellerSubtotal: Number(group.sellerSubtotal.toFixed(2))
    };
  }

  // Save to persistent database
  ordersDb = loadOrdersFromDisk();
  ordersDb.unshift(newOrder);
  saveOrdersToDisk(ordersDb);

  // 7. SEND SELLER ORDER EMAIL NOTIFICATIONS (Isolated to each seller for their own products only)
  for (const [sEmail, group] of sellerItemsMap.entries()) {
    try {
      await sendSellerOrderEmailNotification(
        newOrder,
        sEmail,
        group.shopName,
        group.items,
        group.sellerSubtotal
      );
      newOrder.sellerNotificationsSent?.push({
        sellerEmail: sEmail,
        sentAt: new Date().toISOString(),
        itemsCount: group.items.length,
        sellerSubtotal: group.sellerSubtotal
      });
    } catch (sErr) {
      console.error(`Failed to send seller notification to ${sEmail}:`, sErr);
    }
  }
  // Re-save order with seller dispatch logs
  saveOrdersToDisk(ordersDb);

  // 8. PRIVATE OWNER NOTIFICATION (ONLY to a.ksolanki746@gmail.com)
  try {
    await sendOwnerEmailNotification('new_order', newOrder);
  } catch (notifErr) {
    console.error('Failed to trigger owner notification:', notifErr);
  }"""

if old_order_save in c:
    c = c.replace(old_order_save, new_order_save)
    print("Updated order save with multi-seller routing")
else:
    print("Warning: old_order_save not found")

# 4. Add Favourites and Seller Order Portal Endpoints
new_endpoints = """// ---------------------------------------------------------------------------
// CUSTOMER FAVOURITES API
// ---------------------------------------------------------------------------
app.get('/api/favourites', (req: Request, res: Response) => {
  const customerId = (req.query.customerId as string)?.trim();
  const email = (req.query.email as string)?.trim().toLowerCase();
  const key = customerId || email || 'guest_device';

  const db = loadFavouritesFromDisk();
  res.json({
    success: true,
    customerId: key,
    favourites: db[key] || []
  });
});

app.post('/api/favourites/toggle', (req: Request, res: Response) => {
  const { customerId, customerEmail, productId } = req.body;
  if (!productId) {
    res.status(400).json({ success: false, error: 'Product ID is required.' });
    return;
  }

  const key = (customerId as string)?.trim() || (customerEmail as string)?.trim().toLowerCase() || 'guest_device';
  const db = loadFavouritesFromDisk();
  const current = db[key] || [];

  const index = current.indexOf(productId);
  let isFavourite = false;
  if (index > -1) {
    current.splice(index, 1);
    isFavourite = false;
  } else {
    current.push(productId);
    isFavourite = true;
  }

  db[key] = current;
  saveFavouritesToDisk(db);

  res.json({
    success: true,
    customerId: key,
    productId,
    isFavourite,
    favourites: current
  });
});

// ---------------------------------------------------------------------------
// SELLER ORDER MANAGEMENT PORTAL ENDPOINTS
// ---------------------------------------------------------------------------
app.get('/api/seller/orders', (req: Request, res: Response) => {
  const sellerEmail = (req.query.sellerEmail as string)?.trim().toLowerCase();
  if (!sellerEmail || !sellerEmail.includes('@')) {
    res.status(400).json({ success: false, error: 'Valid seller email required.' });
    return;
  }

  ordersDb = loadOrdersFromDisk();
  const defaultSeller = loadSellerDetailsFromDisk();

  // Find orders containing items for this seller
  const matchingOrders = ordersDb.filter((order) => {
    return order.items.some((item) => {
      const itemSeller = (item.product?.sellerEmail || defaultSeller.emailAddress || OWNER_EMAIL).trim().toLowerCase();
      return itemSeller === sellerEmail;
    });
  });

  // Isolate ONLY this seller's products (protecting other sellers and customer data)
  const sanitizedSellerOrders = matchingOrders.map((order) => {
    const sellerItems = order.items.filter((item) => {
      const itemSeller = (item.product?.sellerEmail || defaultSeller.emailAddress || OWNER_EMAIL).trim().toLowerCase();
      return itemSeller === sellerEmail;
    });
    const sellerSubtotal = Number(sellerItems.reduce((acc, it) => acc + (Number(it.product?.price || 0) * Number(it.quantity || 1)), 0).toFixed(2));
    const decision = order.sellerDecisions?.[sellerEmail] || {
      status: order.orderStatus === 'order_placed' ? 'pending' : (order.orderStatus === 'accepted' ? 'accepted' : (order.orderStatus === 'declined' ? 'declined' : 'pending')),
      itemsCount: sellerItems.length,
      sellerSubtotal
    };

    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      createdAt: order.createdAt,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      orderStatus: order.orderStatus,
      shipmentStatus: order.shipmentStatus,
      shippingCity: order.city,
      shippingState: '',
      shippingPincode: order.zipCode,
      shippingCompany: order.shippingCompany,
      items: sellerItems,
      sellerSubtotal,
      sellerDecision: decision.status,
      sellerDecisionAt: decision.decisionAt,
      sellerDecisionReason: decision.reason,
      currentLocation: order.currentLocation
    };
  });

  res.json({
    success: true,
    sellerEmail,
    totalOrders: sanitizedSellerOrders.length,
    orders: sanitizedSellerOrders
  });
});

app.post('/api/seller/orders/:id/decision', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { sellerEmail, decision, reason } = req.body;

  if (!sellerEmail || !['accept', 'decline'].includes(decision)) {
    res.status(400).json({ success: false, error: 'Valid sellerEmail and decision ("accept" or "decline") are required.' });
    return;
  }

  ordersDb = loadOrdersFromDisk();
  const orderIndex = ordersDb.findIndex((o) => o.id === id || o.orderNumber === id);
  if (orderIndex === -1) {
    res.status(404).json({ success: false, error: `Order ${id} not found.` });
    return;
  }

  const order = ordersDb[orderIndex];
  const normalizedEmail = sellerEmail.trim().toLowerCase();
  const defaultSeller = loadSellerDetailsFromDisk();

  // Verify seller owns products in this order
  const ownsItems = order.items.some((it) => {
    const sEmail = (it.product?.sellerEmail || defaultSeller.emailAddress || OWNER_EMAIL).trim().toLowerCase();
    return sEmail === normalizedEmail;
  });

  if (!ownsItems) {
    res.status(403).json({ success: false, error: 'Forbidden: You do not sell products in this order.' });
    return;
  }

  const now = new Date().toISOString();
  if (!order.sellerDecisions) order.sellerDecisions = {};
  
  order.sellerDecisions[normalizedEmail] = {
    ...order.sellerDecisions[normalizedEmail],
    status: decision,
    decisionAt: now,
    reason: reason || (decision === 'accept' ? 'Order confirmed by seller' : 'Stock unavailable / Seller declined')
  };

  if (decision === 'accept') {
    // Check if all sellers have accepted
    const allAccepted = Object.values(order.sellerDecisions).every((d) => d.status === 'accept' || d.status === 'accepted');
    if (allAccepted) {
      order.orderStatus = 'accepted';
      order.status = 'accepted';
      // CRITICAL REQUIREMENT: Acceptance moves to ACCEPTED / PROCESSING. Does NOT start shipment.
      order.shipmentStatus = 'not_shipped';
    }
    
    if (!order.customerNotifications) order.customerNotifications = [];
    order.customerNotifications.unshift({
      id: `cnotif-${Date.now()}`,
      title: 'Order Confirmed by Seller',
      message: `Seller ${order.sellerDecisions[normalizedEmail]?.shopName || normalizedEmail} has ACCEPTED your order. Status: ACCEPTED / PROCESSING. Packaging in progress.`,
      type: 'order_status_update',
      timestamp: now
    });
  } else {
    // Decline
    order.orderStatus = 'declined';
    order.status = 'declined';

    // Restore inventory stock for this seller's items
    productsDb = loadProductsFromDisk();
    for (const it of order.items) {
      const itSeller = (it.product?.sellerEmail || defaultSeller.emailAddress || OWNER_EMAIL).trim().toLowerCase();
      if (itSeller === normalizedEmail) {
        const prodId = it.product?.id || (it as any).productId;
        const prod = productsDb.find((p) => p.id === prodId);
        if (prod) {
          prod.stockCount = (prod.stockCount || 0) + (it.quantity || 1);
          prod.inStock = prod.stockCount > 0;
        }
      }
    }
    saveProductsToDisk(productsDb);

    if (!order.customerNotifications) order.customerNotifications = [];
    order.customerNotifications.unshift({
      id: `cnotif-${Date.now()}`,
      title: 'Order Declined by Seller',
      message: `Order #${order.orderNumber} was declined by seller ${order.sellerDecisions[normalizedEmail]?.shopName || normalizedEmail}. Reason: ${reason || 'Item unavailable'}. Cancellation & refund process initiated.`,
      type: 'order_status_update',
      timestamp: now
    });
  }

  saveOrdersToDisk(ordersDb);

  res.json({
    success: true,
    message: `Order ${decision === 'accept' ? 'ACCEPTED' : 'DECLINED'} successfully by seller.`,
    order
  });
});

app.post('/api/seller/orders/:id/ship', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { sellerEmail, carrier, trackingNumber, location } = req.body;

  ordersDb = loadOrdersFromDisk();
  const order = ordersDb.find((o) => o.id === id || o.orderNumber === id);
  if (!order) {
    res.status(404).json({ success: false, error: 'Order not found.' });
    return;
  }

  if (order.orderStatus !== 'accepted') {
    res.status(400).json({ success: false, error: 'Order must be ACCEPTED by seller before shipment can be booked.' });
    return;
  }

  const now = new Date().toISOString();
  order.shipmentStatus = 'in_transit';
  order.status = 'shipped';
  if (trackingNumber) order.trackingNumber = trackingNumber;
  if (carrier) order.shippingCompany = carrier;
  order.currentLocation = location || 'Origin Courier Logistics Facility';

  if (!order.locationHistory) order.locationHistory = [];
  order.locationHistory.push({
    id: `loc-${Date.now()}`,
    location: order.currentLocation,
    status: 'in_transit',
    note: `Courier booked by seller (${carrier || 'Courier Partner'}). Tracking: ${order.trackingNumber}`,
    timestamp: now,
    updatedBy: sellerEmail || 'Seller'
  });

  saveOrdersToDisk(ordersDb);

  res.json({
    success: true,
    message: 'Shipment booked. Order status updated to SHIPPED / IN TRANSIT.',
    order
  });
});
"""

# Place new endpoints before gateway config
gateway_marker = "// 9. GATEWAY & EMAIL CONFIGURATION STATUS"
if gateway_marker in c:
    c = c.replace(gateway_marker, new_endpoints + "\n\n" + gateway_marker)
    print("Added new_endpoints before gateway_marker")
else:
    print("Warning: gateway_marker not found")

with open('server.ts', 'w') as f:
    f.write(c)

print("Update completed successfully.")
