with open('src/context/ShoppingContext.tsx', 'r') as f:
    c = f.read()

# 1. Add SellerOrderItem to imports
c = c.replace(
    '  SellerDetails,\n  ShopFollowInfo\n} from \'../types/shopping\';',
    '  SellerDetails,\n  ShopFollowInfo,\n  SellerOrderItem\n} from \'../types/shopping\';'
)

# 2. Add interface declarations
interface_additions = """  // Customer Favourites
  favourites: string[];
  isFavouritesOpen: boolean;
  setIsFavouritesOpen: (open: boolean) => void;
  toggleFavourite: (productId: string) => Promise<void>;
  isFavourite: (productId: string) => boolean;

  // Seller Order Portal
  isSellerPortalOpen: boolean;
  setIsSellerPortalOpen: (open: boolean) => void;
  sellerPortalEmail: string;
  setSellerPortalEmail: (email: string) => void;
  sellerOrders: SellerOrderItem[];
  isSellerOrdersLoading: boolean;
  fetchSellerOrders: (email?: string) => Promise<void>;
  decideSellerOrder: (orderId: string, decision: 'accept' | 'decline', reason?: string) => Promise<{ success: boolean; error?: string }>;
  shipSellerOrder: (orderId: string, payload: { carrier: string; trackingNumber: string; location: string }) => Promise<{ success: boolean; error?: string }>;
"""

c = c.replace(
    '  isOrdersOpen: boolean;\n  setIsOrdersOpen: (open: boolean) => void;',
    '  isOrdersOpen: boolean;\n  setIsOrdersOpen: (open: boolean) => void;\n' + interface_additions
)

# 3. Add states
states_additions = """  // Favourites State
  const [favourites, setFavourites] = useState<string[]>([]);
  const [isFavouritesOpen, setIsFavouritesOpen] = useState(false);

  // Seller Portal State
  const [isSellerPortalOpen, setIsSellerPortalOpen] = useState(false);
  const [sellerPortalEmail, setSellerPortalEmail] = useState('');
  const [sellerOrders, setSellerOrders] = useState<SellerOrderItem[]>([]);
  const [isSellerOrdersLoading, setIsSellerOrdersLoading] = useState(false);
"""

c = c.replace(
    '  const [isOrdersOpen, setIsOrdersOpen] = useState(false);',
    '  const [isOrdersOpen, setIsOrdersOpen] = useState(false);\n' + states_additions
)

# 4. Add methods implementation before return
methods_code = """  // ---------------------------------------------------------------------------
  // Customer Favourites Methods
  // ---------------------------------------------------------------------------
  const fetchFavourites = useCallback(async () => {
    try {
      const param = currentCustomerUser?.id
        ? `?customerId=${encodeURIComponent(currentCustomerUser.id)}`
        : (currentCustomerUser?.email ? `?email=${encodeURIComponent(currentCustomerUser.email)}` : '');
      const res = await fetch(`/api/favourites${param}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.favourites)) {
        setFavourites(data.favourites);
      }
    } catch (e) {
      console.error('Failed to load favourites:', e);
    }
  }, [currentCustomerUser?.id, currentCustomerUser?.email]);

  useEffect(() => {
    fetchFavourites();
  }, [fetchFavourites]);

  const toggleFavourite = useCallback(async (productId: string) => {
    // Optimistic toggle
    setFavourites(prev => (prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]));
    try {
      const res = await fetch('/api/favourites/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: currentCustomerUser?.id,
          customerEmail: currentCustomerUser?.email,
          productId
        })
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.favourites)) {
        setFavourites(data.favourites);
      }
    } catch (err) {
      console.error('Failed to toggle favourite:', err);
    }
  }, [currentCustomerUser?.id, currentCustomerUser?.email]);

  const isFavourite = useCallback((productId: string) => {
    return favourites.includes(productId);
  }, [favourites]);

  // ---------------------------------------------------------------------------
  // Seller Order Portal Methods
  // ---------------------------------------------------------------------------
  const fetchSellerOrders = useCallback(async (customEmail?: string) => {
    const emailToUse = customEmail || sellerPortalEmail || sellerDetails.emailAddress;
    if (!emailToUse) return;
    setIsSellerOrdersLoading(true);
    try {
      const res = await fetch(`/api/seller/orders?sellerEmail=${encodeURIComponent(emailToUse)}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.orders)) {
        setSellerOrders(data.orders);
      }
    } catch (err) {
      console.error('Failed to fetch seller orders:', err);
    } finally {
      setIsSellerOrdersLoading(false);
    }
  }, [sellerPortalEmail, sellerDetails.emailAddress]);

  // Initialize seller portal email with sellerDetails when loaded
  useEffect(() => {
    if (sellerDetails.emailAddress && !sellerPortalEmail) {
      setSellerPortalEmail(sellerDetails.emailAddress);
    }
  }, [sellerDetails.emailAddress, sellerPortalEmail]);

  const decideSellerOrder = useCallback(async (orderId: string, decision: 'accept' | 'decline', reason?: string) => {
    try {
      const res = await fetch(`/api/seller/orders/${orderId}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerEmail: sellerPortalEmail || sellerDetails.emailAddress,
          decision,
          reason
        })
      });
      const data = await res.json();
      if (data.success) {
        await fetchSellerOrders();
        await fetchOrders();
        return { success: true };
      }
      return { success: false, error: data.error || 'Failed to update order decision.' };
    } catch (e: any) {
      return { success: false, error: e.message || 'Network error.' };
    }
  }, [sellerPortalEmail, sellerDetails.emailAddress, fetchSellerOrders, fetchOrders]);

  const shipSellerOrder = useCallback(async (orderId: string, payload: { carrier: string; trackingNumber: string; location: string }) => {
    try {
      const res = await fetch(`/api/seller/orders/${orderId}/ship`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerEmail: sellerPortalEmail || sellerDetails.emailAddress,
          ...payload
        })
      });
      const data = await res.json();
      if (data.success) {
        await fetchSellerOrders();
        await fetchOrders();
        return { success: true };
      }
      return { success: false, error: data.error || 'Failed to book shipment.' };
    } catch (e: any) {
      return { success: false, error: e.message || 'Network error.' };
    }
  }, [sellerPortalEmail, sellerDetails.emailAddress, fetchSellerOrders, fetchOrders]);
"""

provider_marker = "  return (\n    <ShoppingContext.Provider"
c = c.replace(provider_marker, methods_code + "\n" + provider_marker)

# 5. Add to Provider value
context_values = """        // Customer Favourites
        favourites,
        isFavouritesOpen,
        setIsFavouritesOpen,
        toggleFavourite,
        isFavourite,

        // Seller Order Portal
        isSellerPortalOpen,
        setIsSellerPortalOpen,
        sellerPortalEmail,
        setSellerPortalEmail,
        sellerOrders,
        isSellerOrdersLoading,
        fetchSellerOrders,
        decideSellerOrder,
        shipSellerOrder,
"""

c = c.replace(
    '        isOrdersOpen,\n        setIsOrdersOpen,',
    '        isOrdersOpen,\n        setIsOrdersOpen,\n' + context_values
)

with open('src/context/ShoppingContext.tsx', 'w') as f:
    f.write(c)

print('ShoppingContext.tsx updated successfully')
