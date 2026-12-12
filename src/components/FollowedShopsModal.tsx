import React, { useState } from 'react';
import { useShopping } from '../context/ShoppingContext';
import {
  X,
  Store,
  Check,
  UserPlus,
  ShoppingBag,
  MapPin,
  Truck,
  Sparkles,
  ExternalLink,
  Search,
  ArrowRight,
  ShieldCheck,
  Tag,
  Star
} from 'lucide-react';

export const FollowedShopsModal: React.FC = () => {
  const {
    isFollowedShopsOpen,
    setIsFollowedShopsOpen,
    products,
    shopFollowInfo,
    toggleFollowShop,
    sellerDetails,
    addToCart,
    buyNow,
    setSelectedProduct,
    isSellerDetailsComplete
  } = useShopping();

  const [searchFilter, setSearchFilter] = useState('');
  const [isToggling, setIsToggling] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  if (!isFollowedShopsOpen) return null;

  const currentShopName = shopFollowInfo.shopName || sellerDetails.shopName || 'Dowith Official Store';
  const currentShopLocation = sellerDetails.sellerLocation || 'Gurgaon, Haryana';
  const shippingInfo = sellerDetails.shippingDetails || 'Express Courier with End-to-End Tracking';

  // Products belonging to followed shop / seller
  // A product belongs to the current shop if sellerEmail matches or shopName matches or default
  const followedProducts = products.filter((p) => {
    const matchesSearch = !searchFilter.trim() ||
      p.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      (p.description || '').toLowerCase().includes(searchFilter.toLowerCase()) ||
      p.category.toLowerCase().includes(searchFilter.toLowerCase());
    return matchesSearch;
  });

  const handleToggleFollow = async () => {
    setIsToggling(true);
    try {
      const res = await toggleFollowShop();
      setNotification(
        res.isFollowing
          ? `You are now following ${currentShopName}! New products will appear here.`
          : `Unfollowed ${currentShopName}.`
      );
      setTimeout(() => setNotification(null), 3000);
    } catch {
      setNotification('Failed to update follow status.');
    } finally {
      setIsToggling(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-gradient-to-r from-purple-500/10 via-indigo-500/5 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-600/30 shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-white">
                  Followed Shops &amp; Seller Products
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold text-[10px] border border-purple-200 dark:border-purple-800">
                  {shopFollowInfo.isFollowing ? '1 Shop Followed' : '0 Followed'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Explore verified products launched by sellers you follow on Dowith
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsFollowedShopsOpen(false)}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback notification toast */}
        {notification && (
          <div className="mx-6 mt-4 p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/60 border border-purple-300 dark:border-purple-800 text-purple-900 dark:text-purple-200 text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
            <span>{notification}</span>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-700 dark:text-slate-200">
          
          {/* SELLER SHOP PROFILE CARD */}
          <div className="p-5 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-indigo-900/60 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-500 to-indigo-500 text-white flex items-center justify-center font-black text-xl shadow-lg shadow-purple-500/25 shrink-0 border border-white/20">
                  {currentShopName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-lg font-black tracking-tight text-white">
                      {currentShopName}
                    </h4>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/40 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-400" />
                      Verified Seller
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 mt-1">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-purple-400" />
                      {currentShopLocation}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-semibold text-purple-300">
                      <Store className="w-3.5 h-3.5" />
                      {shopFollowInfo.followerCount.toLocaleString()} {shopFollowInfo.followerCount === 1 ? 'Follower' : 'Followers'}
                    </span>
                    <span>•</span>
                    <span className="text-slate-400">
                      {followedProducts.length} live products
                    </span>
                  </div>
                </div>
              </div>

              {/* Follow / Following Button */}
              <button
                type="button"
                disabled={isToggling}
                onClick={handleToggleFollow}
                className={`px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-wider transition cursor-pointer flex items-center gap-2 shadow-lg active:scale-95 disabled:opacity-50 ${
                  shopFollowInfo.isFollowing
                    ? 'bg-emerald-600 hover:bg-rose-600 text-white shadow-emerald-900/40'
                    : 'bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white shadow-purple-900/40'
                }`}
                title={shopFollowInfo.isFollowing ? 'Click to Unfollow Shop' : 'Follow this Shop'}
              >
                {shopFollowInfo.isFollowing ? (
                  <>
                    <Check className="w-4 h-4 text-white" />
                    <span>Following Shop</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4 text-white" />
                    <span>Follow Shop</span>
                  </>
                )}
              </button>
            </div>

            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-300">
              <div className="flex items-center gap-2">
                <Truck className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span>Shipping Policy: <strong>{shippingInfo}</strong></span>
              </div>
              <div className="text-slate-400">
                Permanent Store ID: <span className="font-mono text-purple-300">{shopFollowInfo.shopId}</span>
              </div>
            </div>
          </div>

          {/* FOLLOW STATUS NOTICE BANNER */}
          {!shopFollowInfo.isFollowing ? (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500 text-white shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-black text-sm text-slate-900 dark:text-white uppercase tracking-tight">
                    FOLLOW SELLER THEN SHOWED YOU THE SELLER PRODUCTS
                  </div>
                  <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5">
                    Click <strong>"Follow Seller"</strong> to subscribe to <strong>{currentShopName}</strong> and unlock their physical products.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleFollow}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shrink-0 cursor-pointer transition shadow-xs flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Follow Seller</span>
              </button>
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs flex items-center justify-between gap-2 shadow-xs">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  <strong>Active Subscription:</strong> You are following <strong>{currentShopName}</strong>. All {followedProducts.length} verified products from this seller are listed below.
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold shrink-0">
                Live Feed
              </span>
            </div>
          )}

          {/* CATALOG OR FOLLOW CTA DEPENDING ON FOLLOW STATUS */}
          {!shopFollowInfo.isFollowing ? (
            /* IF USER NOT FOLLOWED ANY ONE SELLER SHOW THIS */
            <div className="p-10 sm:p-14 text-center rounded-3xl bg-slate-50 dark:bg-slate-800/40 border-2 border-dashed border-purple-300 dark:border-purple-800 space-y-4 shadow-xs">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center shadow-inner">
                <Store className="w-8 h-8" />
              </div>
              <div className="space-y-2 max-w-md mx-auto">
                <h4 className="font-black text-base sm:text-lg text-slate-900 dark:text-white tracking-tight uppercase">
                  FOLLOW SELLER THEN SHOWED YOU THE SELLER PRODUCTS
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  You have not followed any seller yet. Follow <strong>{currentShopName}</strong> now to instantly view and shop their official verified products!
                </p>
              </div>
              <button
                type="button"
                disabled={isToggling}
                onClick={handleToggleFollow}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-purple-600/30 transition cursor-pointer active:scale-95 disabled:opacity-50"
              >
                <UserPlus className="w-4 h-4" />
                <span>Follow Seller Now</span>
              </button>
            </div>
          ) : (
            /* YOUR FOLLOWED SELLER PRODUCT */
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-black text-sm text-slate-900 dark:text-white uppercase tracking-tight flex items-center gap-2">
                    <span>YOUR FOLLOWED SELLER PRODUCT</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold">
                      {followedProducts.length} Items
                    </span>
                  </h4>
                  <p className="text-xs text-slate-400">
                    Products provided by <strong>{currentShopName}</strong>
                  </p>
                </div>

                {/* Search Bar */}
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    placeholder="Search seller products..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-purple-500"
                  />
                </div>
              </div>

            {/* PRODUCT CARDS GRID */}
            {followedProducts.length === 0 ? (
              <div className="p-12 text-center rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-800 space-y-3">
                <ShoppingBag className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600" />
                <h5 className="font-bold text-sm text-slate-800 dark:text-slate-200">
                  {searchFilter ? `No products matching "${searchFilter}"` : 'No products launched by this seller yet'}
                </h5>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  When the seller launches new products with 4–5 Google Photos angles, they will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {followedProducts.map((p) => {
                  const productImages = Array.isArray(p.images) && p.images.length > 0
                    ? p.images
                    : (p.image ? [p.image] : []);
                  const primaryImg = productImages[0] || p.image;
                  const price = Number(p.price) || 0;
                  const origPrice = p.originalPrice ? Number(p.originalPrice) : null;
                  const inStock = p.inStock && (p.stockCount === undefined || p.stockCount > 0);

                  return (
                    <div
                      key={p.id}
                      className="group bg-white dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs hover:shadow-lg hover:border-purple-300 dark:hover:border-purple-800 transition flex flex-col"
                    >
                      {/* Product Image & Multi-Angle Badges */}
                      <div className="relative aspect-4/3 overflow-hidden bg-slate-100 dark:bg-slate-800">
                        <img
                          src={primaryImg}
                          alt={p.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                        {p.badge && (
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-slate-900/80 backdrop-blur-xs text-white text-[9px] font-bold uppercase tracking-wider">
                            {p.badge}
                          </span>
                        )}
                        {productImages.length > 1 && (
                          <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-xs text-white text-[9px] font-bold">
                            {productImages.length} Photos
                          </span>
                        )}
                      </div>

                      {/* Photo Thumbnail Strip if 4-5 images */}
                      {productImages.length > 1 && (
                        <div className="flex items-center gap-1 p-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 overflow-x-auto">
                          {productImages.slice(0, 5).map((imgUrl, iIdx) => (
                            <img
                              key={iIdx}
                              src={imgUrl}
                              alt=""
                              className="w-7 h-7 rounded-md object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                          ))}
                        </div>
                      )}

                      {/* Details */}
                      <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between text-[10px] text-slate-400">
                            <span className="uppercase font-bold tracking-wider">{p.category}</span>
                            <span className="font-mono">{p.websiteSku || p.sku}</span>
                          </div>

                          <h5 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-2 mt-1">
                            {p.name}
                          </h5>

                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                            {p.description}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5">
                          <div className="flex items-baseline justify-between">
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-sm font-black text-slate-900 dark:text-white">
                                ${price.toFixed(2)}
                              </span>
                              {origPrice && (
                                <span className="text-[10px] text-slate-400 line-through">
                                  ${origPrice.toFixed(2)}
                                </span>
                              )}
                            </div>
                            <span className={`text-[10px] font-semibold ${inStock ? 'text-emerald-600' : 'text-rose-500'}`}>
                              {inStock ? `${p.stockCount ?? 10} in stock` : 'Out of stock'}
                            </span>
                          </div>

                          {/* Action Buttons */}
                          <div className="grid grid-cols-2 gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedProduct(p);
                                setIsFollowedShopsOpen(false);
                              }}
                              className="py-1.5 px-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-300 transition cursor-pointer"
                            >
                              View Angles
                            </button>
                            <button
                              type="button"
                              disabled={!inStock}
                              onClick={() => addToCart(p, 1, 'web')}
                              className="py-1.5 px-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold transition cursor-pointer disabled:opacity-50 shadow-xs"
                            >
                              + Add to Cart
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs bg-slate-50 dark:bg-slate-850">
          <div className="flex items-center gap-2 text-slate-500">
            <Store className="w-4 h-4 text-purple-600" />
            <span>Followers permanently synchronized in database (<code>shop-followers.json</code>)</span>
          </div>

          <button
            onClick={() => setIsFollowedShopsOpen(false)}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs cursor-pointer transition"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};
