import React, { useState } from 'react';
import { useShopping } from '../context/ShoppingContext';
import { useLanguage } from '../context/LanguageContext';
import {
  Star,
  Plus,
  Heart,
  Package,
  Sliders,
  Zap,
  Settings,
  Lock,
  Bot,
  Store,
  UserPlus,
  Check,
  Truck,
  ArrowRight,
  Clock,
  CheckCircle2,
  MessageSquare,
  Megaphone,
  Calendar,
  X,
  Menu,
  ShieldCheck,
  ShieldAlert
} from 'lucide-react';
import { AdminSetupAdBanner } from './AdminSetupAdBanner';
import { ProductSearchBar } from './ProductSearchBar';
import { DeliveredProductReviewSection } from './DeliveredProductReviewSection';
import { CategoryFilterBar } from './CategoryFilterBar';
import { ProductSellerDetailsSection } from './ProductSellerDetailsSection';
import { CATEGORIES, matchesProductCategoryFilter, getCategoryLabel } from '../data/mockProducts';

export const WebStorefrontView: React.FC = () => {
  const { t } = useLanguage();
  const {
    products,
    cart,
    addToCart,
    buyNow,
    toggleWishlist,
    isInWishlist,
    toggleFavourite,
    isFavourite,
    favourites,
    setIsFavouritesOpen,
    setSelectedProduct,
    syncConfig,
    isAdminAuthenticated,
    setIsConnectionSettingsOpen,
    setIsProductManagerOpen,
    setIsPinModalOpen,
    setIsAppSettingOpen,
    openAppSetting,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    shopFollowInfo,
    toggleFollowShop,
    setIsFollowedShopsOpen,
    orders,
    setIsOrdersOpen,
    isStoreMenuOpen,
    setIsStoreMenuOpen,
    isProductSellerVerified
  } = useShopping();

  const [showOwnerNoticeModal, setShowOwnerNoticeModal] = useState(false);
  const [showOnlyFavourites, setShowOnlyFavourites] = useState(false);

  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');

  // Filter by selected category (Stationery Products, Stationery Set, Home & Living, Experiments, Gadgets, etc.), Favourites, and search query
  const filteredProducts = products
    .filter((p) => {
      if (showOnlyFavourites && !isFavourite(p.id)) return false;
      if (!matchesProductCategoryFilter(p, selectedCategory)) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.websiteSku || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const priceA = Number(a.price) || 0;
      const priceB = Number(b.price) || 0;
      const ratingA = Number(a.rating) || 0;
      const ratingB = Number(b.rating) || 0;
      if (sortBy === 'price-asc') return priceA - priceB;
      if (sortBy === 'price-desc') return priceB - priceA;
      if (sortBy === 'rating') return ratingB - ratingA;
      return 0;
    });

  return (
    <div className="w-full bg-slate-50 dark:bg-slate-900/40 min-h-screen text-slate-800 dark:text-slate-100">
      
      {/* Black line / Desktop Storefront header removed completely per requirement */}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 sm:pt-9 pb-6 space-y-6">

        {/* THE BLUE IMAGE OF DOWITH ONLY PRESENT BEHIND THE PRODUCTS SEARCH BAR (NOT UPPER SIDE) */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-900 border border-blue-400/30 shadow-2xl px-5 pt-7 pb-6 sm:px-7 sm:pt-8 sm:pb-7 text-white transition-all">
          {/* Subtle vibrant radial glow rings */}
          <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-cyan-400/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-blue-400/25 blur-3xl pointer-events-none" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.12)_0%,transparent_70%)] pointer-events-none" />

          {/* Large Stylized White DoWith Logo Watermark in Background behind Search Bar (Fully visible, not clipped at top) */}
          <div className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 w-40 h-40 sm:w-48 sm:h-48 opacity-15 pointer-events-none select-none">
            <svg
              viewBox="0 0 100 100"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-full"
            >
              <circle cx="50" cy="50" r="44" stroke="white" strokeWidth="2" strokeDasharray="3 3" />
              <path
                d="M 22 22 L 46 22 C 65 22 78 33 78 50 C 78 67 65 78 46 78 L 22 78 Z"
                stroke="#FFFFFF"
                strokeWidth="9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 35 40 L 46 65 L 56 46 L 66 65 L 75 44"
                stroke="#FFFFFF"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="56" cy="33" r="4" fill="#FFFFFF" />
            </svg>
          </div>

          <div className="relative z-10 space-y-4 max-w-3xl pt-1">
            {/* White DoWith Logo & Brand on Blue Canvas */}
            <div className="flex items-center gap-3 sm:gap-3.5 select-none py-1">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center p-2 shadow-lg shrink-0">
                <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
                  <path
                    d="M 22 22 L 46 22 C 65 22 78 33 78 50 C 78 67 65 78 46 78 L 22 78 Z"
                    stroke="#FFFFFF"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 35 40 L 46 65 L 56 46 L 66 65 L 75 44"
                    stroke="#FFFFFF"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="56" cy="33" r="4" fill="#FFFFFF" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-white tracking-widest uppercase drop-shadow-md leading-tight">
                  DOWITH
                </h1>
                <p className="text-[10px] sm:text-xs text-blue-100/90 font-medium tracking-tight mt-0.5">
                  {t('brandTagline')}
                </p>
              </div>
            </div>

            {/* When products have not launched yet, display sentence on the blue image */}
            {products.length === 0 && (
              <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-left space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-[10px] font-black uppercase tracking-wider text-cyan-200">
                    {t('officialBroadcast')}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-black text-white uppercase tracking-tight leading-snug">
                  {t('launchingTitle')}
                </h3>
                <p className="text-[11px] text-blue-100 font-bold uppercase tracking-wide">
                  {t('launchingSubtitle')}
                </p>
              </div>
            )}

            {/* PRODUCTS SEARCH BAR WITH MENU SET ON THE LEFT SIDE OF SEARCH BAR */}
            <div className="flex items-start gap-2 sm:gap-3 w-full">
              {/* THE MENU SET ON THE LEFT SIDE OF SEARCH BAR */}
              <button
                type="button"
                onClick={() => setIsStoreMenuOpen(true)}
                className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl bg-white hover:bg-blue-50 text-blue-900 font-black text-xs shadow-lg transition active:scale-95 cursor-pointer shrink-0"
                title={t('openStoreMenu')}
              >
                <Menu className="w-4 h-4 text-blue-700" />
                <span>{t('menu')}</span>
              </button>

              {/* PRODUCTS SEARCH BAR WITH VOICE-TO-TEXT */}
              <ProductSearchBar value={searchQuery} onChange={setSearchQuery} />
            </div>
          </div>
        </div>

        {/* Promotional Ad Banner: ₹250 / 1 Year Full Admin Setup */}
        <AdminSetupAdBanner />

        {/* Homepage Filter © for Stationery Products, Stationery Set, Home & Living, Experiments, Gadgets, etc. */}
        <CategoryFilterBar
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          products={products}
        />

        {/* Catalog Section (visible when products are published) */}
        {products.length > 0 && (
          <div id="catalog-grid" className="space-y-6">
          
          <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-b border-slate-200 dark:border-slate-800 pb-3">
            
            {/* 1. Selected Category / All Products Count Badge */}
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <div className="px-3.5 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-black shadow-sm flex items-center gap-2">
                <span>
                  {selectedCategory === 'all'
                    ? t('allProducts')
                    : getCategoryLabel(selectedCategory)}
                </span>
                <span className="px-1.5 py-0.2 rounded-full bg-white/20 dark:bg-slate-900/20 text-[10px] font-bold">
                  {filteredProducts.length}
                </span>
              </div>
              {selectedCategory !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold transition cursor-pointer"
                >
                  Show All ({products.length})
                </button>
              )}
            </div>

            {/* 2. Sort by */}
            <div className="flex items-center gap-3 text-xs shrink-0">
              <span className="text-slate-500 font-medium">{t('sortBy')}</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-medium outline-none cursor-pointer"
              >
                <option value="featured">{t('sortFeatured')}</option>
                <option value="price-asc">{t('sortPriceAsc')}</option>
                <option value="price-desc">{t('sortPriceDesc')}</option>
                <option value="rating">{t('sortRating')}</option>
              </select>
            </div>

          </div>

          {/* Products Grid or Empty State */}
          {filteredProducts.length === 0 ? (
            <div className="p-12 rounded-3xl bg-white dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-800 text-center max-w-xl mx-auto space-y-4 my-8 shadow-xs">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center">
                <Package className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white uppercase tracking-tight">
                  {searchQuery
                    ? `${t('noProductsMatching')} "${searchQuery}"`
                    : selectedCategory !== 'all'
                      ? `No products in ${getCategoryLabel(selectedCategory)} yet`
                      : t('launchingTitle')}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-bold uppercase leading-relaxed max-w-md mx-auto">
                  {searchQuery
                    ? t('tryDifferentKeywords')
                    : selectedCategory !== 'all'
                      ? `Select another category above or tap "Show All Products" to browse the full store catalog.`
                      : t('launchingSubtitle')}
                </p>
                {selectedCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className="mt-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
                  >
                    Show All Products ({products.length})
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {filteredProducts.map((product) => {
                const inCartItem = cart.find((c) => c.product.id === product.id);
                const inCartQty = inCartItem?.quantity || 0;
                const totalStock = product.stockCount ?? product.stock ?? 0;
                // Out of stock condition: stock is 0, inStock is false, or cart has reached total stock limit
                const isOutOfStock = !product.inStock || totalStock <= 0 || inCartQty >= totalStock;

                return (
                  <div
                    key={product.id}
                    className="bg-white dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between group"
                  >
                    {/* Product Image Frame */}
                    <div 
                      onClick={() => setSelectedProduct(product)} 
                      className="relative aspect-4/3 overflow-hidden cursor-pointer bg-slate-100 dark:bg-slate-900"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        className={`w-full h-full object-cover transition duration-500 ${
                          isOutOfStock ? 'grayscale opacity-75' : 'group-hover:scale-105'
                        }`}
                      />
                      {product.badge && (
                        <span className="absolute top-3 left-3 px-2 py-0.5 rounded-full bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-bold">
                          {product.badge}
                        </span>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavourite(product.id);
                          toggleWishlist(product.id, 'web');
                        }}
                        className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition shadow-xs cursor-pointer z-10 ${
                          isFavourite(product.id)
                            ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/80 dark:text-rose-400 ring-2 ring-rose-400/50'
                            : 'bg-white/90 dark:bg-slate-900/90 text-slate-600 hover:text-rose-500'
                        }`}
                        title={isFavourite(product.id) ? 'Saved in Favourites' : 'Add to Favourites'}
                      >
                        <Heart className={`w-4 h-4 ${isFavourite(product.id) ? 'fill-rose-500 text-rose-500' : ''}`} />
                      </button>

                      {/* Stock Status Bar overlay on Image */}
                      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between px-2.5 py-1 rounded-lg bg-black/75 backdrop-blur-xs text-[10px] text-white">
                        <span className="font-mono text-slate-200 font-semibold">{product.websiteSku}</span>
                        {isOutOfStock ? (
                          <span className="text-rose-400 font-bold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                            {t('outOfStock')}
                          </span>
                        ) : (
                          <span className="text-emerald-400 font-medium">
                            {t('inStock')} ({totalStock})
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Details */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h3
                          onClick={() => setSelectedProduct(product)}
                          className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1 cursor-pointer hover:text-slate-600 dark:hover:text-slate-300 transition"
                        >
                          {product.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                          {product.description}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-amber-500">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          <span className="font-bold text-slate-700 dark:text-slate-300">{product.rating}</span>
                          <span className="text-slate-400">({product.reviewCount} {t('reviews')})</span>
                        </div>
                        {/* Below the product rating: User rating & review of delivered product (and 5/? rating prompt until user reviews) */}
                        <DeliveredProductReviewSection productId={product.id} />
                      </div>

                      {/* Stock Quantity Display (writtened down of the product) */}
                      <div className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-slate-50 dark:bg-slate-900/80 border border-slate-100 dark:border-slate-800 text-[11px]">
                        <span className="text-slate-500 font-medium">{t('stockQuantity')}</span>
                        <span className={`font-mono font-bold ${totalStock > 0 ? 'text-slate-900 dark:text-slate-100' : 'text-rose-600 dark:text-rose-400'}`}>
                          {totalStock > 0 ? `${totalStock} ${t('unitsAvailable')}` : `0 (${t('soldOut')})`}
                        </span>
                      </div>

                      {/* Pricing & Favourite Button row */}
                      <div className="flex items-center justify-between pt-1 gap-2">
                        <div>
                          <span className="text-lg font-black text-slate-900 dark:text-white">
                            ${(Number(product.price) || 0).toFixed(2)}
                          </span>
                          {product.originalPrice !== undefined && product.originalPrice !== null && (
                            <span className="text-xs text-slate-400 line-through ml-1.5">
                              ${(Number(product.originalPrice) || 0).toFixed(2)}
                            </span>
                          )}
                        </div>

                        {/* Dedicated Favourite Product Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavourite(product.id);
                            toggleWishlist(product.id, 'web');
                          }}
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition flex items-center gap-1 cursor-pointer active:scale-95 border ${
                            isFavourite(product.id)
                              ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                              : 'bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                          }`}
                          title={isFavourite(product.id) ? t('favourited') : t('favourite')}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isFavourite(product.id) ? 'fill-white text-white' : 'text-rose-500'}`} />
                          <span>{isFavourite(product.id) ? t('favourited') : t('favourite')}</span>
                        </button>
                      </div>

                      {/* Buttons Area: Add to Cart + BUY NOW, or OUT OF STOCK Message */}
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                        {isOutOfStock ? (
                          /* Prompt Requirement: if product is out of stock limit cross of quantity of stock of the product that is writtened down of the product where are the buttons of add to cart and buy now APPERAS --> THE PRODUCT IS NOT AVAILABLE IT IS OUT OF STOCK */
                          <div className="w-full text-center py-2.5 px-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-900/80 text-rose-600 dark:text-rose-400 font-black text-[10.5px] uppercase tracking-tight shadow-xs leading-snug">
                            {t('outOfStockBanner')}
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 w-full">
                            {/* Button 1: Add to Cart */}
                            <button
                              onClick={() => addToCart(product, 1, 'web')}
                              className="flex-1 flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-900 dark:text-white text-xs font-bold transition cursor-pointer active:scale-95 shadow-xs"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span className="whitespace-nowrap">{t('addToCart')}</span>
                            </button>

                            {/* Button 2: BUY NOW */}
                            <button
                              onClick={() => buyNow(product, 1, 'web')}
                              className="flex-1 flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-black shadow-md transition cursor-pointer active:scale-95"
                            >
                              <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                              <span className="whitespace-nowrap">{t('buyNow')}</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Follow Shop, Admin Seller Verification Message & Below 👇🏻 Seller Detail's (Followers, Products, Verify/Unverified by Admin) */}
                      <ProductSellerDetailsSection product={product} />

                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      </div>

      <footer className="mt-8 py-6 text-center text-xs text-slate-400">
        <span>{t('footerBrand')}</span>
      </footer>

      {/* OWNER NOTICE MODAL */}
      {showOwnerNoticeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-cyan-200" />
                <h3 className="font-bold text-sm">Owner Announcement &amp; Launch Status</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowOwnerNoticeModal(false)}
                className="p-1 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-700 dark:text-slate-200">
              <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Message from Store Owner
                </span>
                <p className="font-black text-sm text-slate-900 dark:text-white uppercase leading-snug">
                  &ldquo;PRODUCTS LAUNCHING IN A ONE OR TWO DAY — PLEASE WAIT STILL FOR A ONE OR TWO DAYS&rdquo;
                </p>
              </div>

              <div className="space-y-2 text-slate-600 dark:text-slate-300 leading-relaxed">
                <p>
                  <strong>Owner Update:</strong> Physical products and items are currently undergoing two-way database preparation and verification.
                </p>
                <p>
                  New products will automatically appear on this home page as soon as the launch batch completes within 24–48 hours.
                </p>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowOwnerNoticeModal(false);
                    openAppSetting('talk_owner');
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Send Message to Owner</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowOwnerNoticeModal(false)}
                  className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
