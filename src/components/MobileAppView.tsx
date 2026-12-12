import React, { useState } from 'react';
import { useShopping } from '../context/ShoppingContext';
import { useLanguage } from '../context/LanguageContext';
import {
  Search,
  Heart,
  ShoppingBag,
  Star,
  Plus,
  Package,
  Sliders,
  Lock,
  Settings,
  Bot,
  Store,
  Truck,
  ArrowRight,
  CheckCircle2,
  MessageSquare,
  Megaphone,
  Menu,
  X,
  ChevronRight,
  AlertTriangle,
  Bell,
  ShieldCheck,
  ShieldAlert
} from 'lucide-react';

import { DoWithLogo } from './DoWithLogo';
import { IndiaTimeClock } from './IndiaTimeClock';
import { AdminSetupAdBanner } from './AdminSetupAdBanner';
import { ProductSearchBar } from './ProductSearchBar';
import { DeliveredProductReviewSection } from './DeliveredProductReviewSection';
import { LanguageSwitcher } from './LanguageSwitcher';
import { CategoryFilterBar } from './CategoryFilterBar';
import { ProductSellerDetailsSection } from './ProductSellerDetailsSection';
import { matchesProductCategoryFilter, getCategoryLabel } from '../data/mockProducts';

interface MobileAppViewProps {
  embeddedInFrame?: boolean;
}

export const MobileAppView: React.FC<MobileAppViewProps> = ({ embeddedInFrame = false }) => {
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
    setIsCartOpen,
    setIsOrdersOpen,
    orders,
    cartItemCount,
    syncConfig,
    isAdminAuthenticated,
    setIsConnectionSettingsOpen,
    setIsPinModalOpen,
    setIsAppSettingOpen,
    openAppSetting,
    shopFollowInfo,
    toggleFollowShop,
    isProductSellerVerified,
    setIsFollowedShopsOpen,
    unreadNotificationCount,
    setIsUserNotificationCentreOpen,
    setIsPrivacyPolicyOpen,
    setUserNotificationTab,
    setSelectedNotificationItem,
    triedAdminSettingFromMenu,
    setTriedAdminSettingFromMenu,
    setIsAdminUnlockSetupPageOpen,
    isLifetimeAdFree,
    selectedCategory,
    setSelectedCategory
  } = useShopping();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'home' | 'search' | 'wishlist' | 'orders'>('home');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleCloseMobileMenu = () => {
    setIsMobileMenuOpen(false);
    setIsPinModalOpen(false);
    if (triedAdminSettingFromMenu) {
      setTriedAdminSettingFromMenu(false);
      if (!isLifetimeAdFree && !isAdminAuthenticated) {
        setIsAdminUnlockSetupPageOpen(true);
      }
    }
  };

  // Filter products by selected Category © (Stationery Products, Stationery Set, Home & Living, Experiments, Gadgets, etc.) and search query
  const filteredProducts = products.filter((p) => {
    if (!matchesProductCategoryFilter(p, selectedCategory)) return false;
    const q = (searchQuery || '').toLowerCase().trim();
    if (!q) return true;
    const matchesSearch = (p.name || '').toLowerCase().includes(q) ||
                          (p.description || '').toLowerCase().includes(q) ||
                          (p.category || '').toLowerCase().includes(q) ||
                          (p.sku || '').toLowerCase().includes(q) ||
                          (p.websiteSku || '').toLowerCase().includes(q);
    return matchesSearch;
  });

  return (
    <div className={`flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 ${embeddedInFrame ? 'h-full overflow-y-auto' : 'min-h-[calc(100vh-110px)] max-w-md mx-auto my-4 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden'}`}>
      
      {/* Mobile App Top Header */}
      <div 
        className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 pb-3 border-b border-slate-200/80 dark:border-slate-800 transition-all"
        style={{
          paddingTop: embeddedInFrame ? '1.15rem' : 'max(calc(env(safe-area-inset-top, 0px) + 18px), 34px)'
        }}
      >
        <div className="flex items-center justify-between pt-1">
          <div className="flex flex-col items-start gap-1">
            <IndiaTimeClock />
            <div className="flex items-center gap-2.5 py-0.5">
              <DoWithLogo size={30} className="w-7.5 h-7.5 shrink-0" />
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-sm tracking-tight text-slate-900 dark:text-white leading-tight">
                    DoWith
                  </span>
                  <span className="px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[9px] font-bold">
                    App
                  </span>
                </div>
                <div className="text-[9px] text-slate-400 font-medium leading-tight">
                  {t('brandTagline')}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <LanguageSwitcher compact />
            <button
              type="button"
              onClick={() => {
                setSelectedNotificationItem(null);
                setUserNotificationTab('inbox');
                setIsUserNotificationCentreOpen(true);
              }}
              className="relative p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-indigo-950/60 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition cursor-pointer"
              title={t('openNotifications')}
            >
              <Bell className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 px-3.5 pt-5 space-y-4 pb-20">
        
        {/* THE BLUE IMAGE OF DOWITH ONLY PRESENT BEHIND THE PRODUCTS SEARCH BAR (NOT UPPER SIDE) */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-900 border border-blue-400/30 shadow-xl px-4 pt-5 pb-4 text-white transition-all">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.14)_0%,transparent_70%)] pointer-events-none" />

          {/* Stylized White DoWith Logo Watermark in Background behind Search Bar (Fully visible, not clipped) */}
          <div className="absolute right-3 top-1/2 -translate-y-1/2 w-28 h-28 opacity-15 pointer-events-none select-none">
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

          <div className="relative z-10 space-y-3 pt-1">
            {/* White DoWith Logo & Brand on Blue Canvas */}
            <div className="flex items-center gap-2.5 select-none py-0.5">
              <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center p-1.5 shadow-md shrink-0">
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
                <h2 className="text-base font-black text-white tracking-widest uppercase drop-shadow-md leading-tight">
                  DOWITH
                </h2>
                <p className="text-[9px] text-blue-100/90 font-medium tracking-tight mt-0.5">
                  {t('brandTagline')}
                </p>
              </div>
            </div>

            {/* When products have not launched yet, display sentence on the blue image */}
            {products.length === 0 && (
              <div className="p-3 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-left space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-[9px] font-black uppercase tracking-wider text-cyan-200">
                    {t('officialOwnerMsg')}
                  </span>
                </div>
                <h3 className="text-xs font-black text-white uppercase tracking-tight leading-snug">
                  {t('launchingTitle')}
                </h3>
                <p className="text-[9px] text-blue-100 font-bold uppercase tracking-wide">
                  {t('launchingSubtitle')}
                </p>
              </div>
            )}

            {/* PRODUCTS SEARCH BAR WITH MENU SET ON THE LEFT SIDE */}
            <div className="flex items-start gap-2 w-full">
              {/* THE MENU SET ON THE LEFT SIDE OF SEARCH BAR */}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                className="flex items-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-blue-50 text-blue-900 font-black text-xs shadow-md transition active:scale-95 cursor-pointer shrink-0"
                title={t('openStoreMenu')}
              >
                <Menu className="w-3.5 h-3.5 text-blue-600" />
                <span>{t('menu')}</span>
                {(cartItemCount > 0 || favourites.length > 0 || orders.length > 0) && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                )}
              </button>

              {/* PRODUCTS SEARCH BAR WITH VOICE-TO-TEXT */}
              <ProductSearchBar value={searchQuery} onChange={setSearchQuery} compact />
            </div>
          </div>
        </div>

        {/* Promotional Ad Banner: ₹250 / 1 Year Full Admin Setup */}
        <AdminSetupAdBanner compact />

        {/* Homepage Filter © for Stationery Products, Stationery Set, Home & Living, Experiments, Gadgets, etc. */}
        <CategoryFilterBar
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          products={products}
          compact
        />

        {/* Products Grid (visible when products exist) */}
        {products.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2 gap-2">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider truncate">
                {selectedCategory === 'all' ? t('allItems') : getCategoryLabel(selectedCategory)} ({filteredProducts.length})
              </h4>
              {selectedCategory !== 'all' ? (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0 cursor-pointer"
                >
                  Show All ({products.length})
                </button>
              ) : (
                <span className="text-[10px] text-slate-500 font-medium">{t('catalog')}</span>
              )}
            </div>

            {filteredProducts.length === 0 ? (
              <div className="p-6 text-center rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 text-xs text-slate-500 space-y-2">
                <div>
                  {searchQuery
                    ? `${t('noProductsMatching')} "${searchQuery}".`
                    : `No products found in ${getCategoryLabel(selectedCategory)}.`}
                </div>
                {selectedCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-bold text-[11px] cursor-pointer"
                  >
                    Show All Products ({products.length})
                  </button>
                )}
              </div>
            ) : (
            <div className="grid grid-cols-2 gap-3">
              {filteredProducts.map((product) => {
                const inCartItem = cart.find((c) => c.product.id === product.id);
                const inCartQty = inCartItem?.quantity || 0;
                const totalStock = product.stockCount ?? product.stock ?? 0;
                // Out of stock condition: stock is 0, inStock is false, or cart has reached total stock limit
                const isOutOfStock = !product.inStock || totalStock <= 0 || inCartQty >= totalStock;

                return (
                  <div
                    key={product.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden shadow-xs flex flex-col justify-between"
                  >
                    <div 
                      onClick={() => setSelectedProduct(product)} 
                      className="relative aspect-square cursor-pointer bg-slate-100 dark:bg-slate-800"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        className={`w-full h-full object-cover ${
                          isOutOfStock ? 'grayscale opacity-75' : ''
                        }`}
                      />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavourite(product.id);
                          toggleWishlist(product.id, 'mobile_app');
                        }}
                        className={`absolute top-2 right-2 p-1.5 rounded-full transition z-10 ${
                          isFavourite(product.id)
                            ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/80 dark:text-rose-400 ring-2 ring-rose-400/50'
                            : 'bg-white/90 dark:bg-slate-900/90 text-slate-600'
                        }`}
                        title={isFavourite(product.id) ? 'Saved in Favourites' : 'Add to Favourites'}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFavourite(product.id) ? 'fill-rose-500 text-rose-500' : ''}`} />
                      </button>

                      <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between px-1.5 py-0.5 rounded bg-black/75 text-[9px] text-white">
                        <span className="font-mono">{product.websiteSku}</span>
                        {isOutOfStock ? (
                          <span className="text-rose-400 font-bold">{t('outOfStock')}</span>
                        ) : (
                          <span className="text-emerald-400 font-medium">{t('stock')}: {totalStock}</span>
                        )}
                      </div>
                    </div>

                    <div className="p-2.5 flex-1 flex flex-col justify-between space-y-1.5">
                      <div>
                        <h5
                          onClick={() => setSelectedProduct(product)}
                          className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1 cursor-pointer"
                        >
                          {product.name}
                        </h5>
                        <div className="flex items-center gap-1 text-[10px] text-amber-500 mt-0.5">
                          <Star className="w-3 h-3 fill-current" />
                          <span className="font-bold text-slate-700 dark:text-slate-300">{product.rating}</span>
                        </div>
                        {/* Below the product rating: User rating & review of delivered product (and 5/? rating prompt until user reviews) */}
                        <DeliveredProductReviewSection productId={product.id} compact />
                      </div>

                      {/* Stock Quantity Display (writtened down of the product) */}
                      <div className="py-1 px-1.5 rounded bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800 text-[9.5px]">
                        <span className="text-slate-500">{t('stock')}: </span>
                        <span className={`font-mono font-bold ${totalStock > 0 ? 'text-slate-900 dark:text-slate-100' : 'text-rose-600 dark:text-rose-400'}`}>
                          {totalStock > 0 ? `${totalStock} ${t('available')}` : t('soldOut')}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800 gap-1">
                        <div>
                          <span className="text-xs font-black text-slate-900 dark:text-white">
                            ${(Number(product.price) || 0).toFixed(2)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavourite(product.id);
                            toggleWishlist(product.id, 'mobile_app');
                          }}
                          className={`px-2 py-1 rounded-lg text-[9.5px] font-bold transition flex items-center gap-1 cursor-pointer active:scale-95 border ${
                            isFavourite(product.id)
                              ? 'bg-rose-600 text-white border-rose-600'
                              : 'bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                          }`}
                          title={isFavourite(product.id) ? t('saved') : t('favourite')}
                        >
                          <Heart className={`w-3 h-3 ${isFavourite(product.id) ? 'fill-white text-white' : 'text-rose-500'}`} />
                          <span>{isFavourite(product.id) ? t('saved') : t('favourite')}</span>
                        </button>
                      </div>

                      {/* Action buttons or out of stock */}
                      <div className="pt-1">
                        {isOutOfStock ? (
                          <div className="w-full text-center py-2 px-1 rounded-xl bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-900 text-rose-600 dark:text-rose-400 font-extrabold text-[9px] uppercase tracking-tighter leading-tight">
                            {t('outOfStockBanner')}
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => addToCart(product, 1, 'mobile_app')}
                              className="flex-1 py-1.5 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-900 dark:text-slate-100 text-[10px] font-bold transition cursor-pointer active:scale-95 text-center"
                            >
                              {t('addToCart')}
                            </button>
                            <button
                              onClick={() => buyNow(product, 1, 'mobile_app')}
                              className="flex-1 py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-black text-white text-[10px] font-black shadow-xs transition cursor-pointer active:scale-95 text-center"
                            >
                              {t('buyNow')}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Follow Shop, Admin Seller Verification Message & Below 👇🏻 Seller Detail's (Followers, Products, Verify/Unverified by Admin) */}
                      <ProductSellerDetailsSection product={product} compact />

                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      </div>

      {/* Slide-over Menu for Mobile App */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex justify-end animate-in fade-in duration-200">
          <div 
            onClick={handleCloseMobileMenu}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />

          <div 
            className="relative w-full max-w-[300px] h-full bg-white dark:bg-slate-900 shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col z-10 animate-in slide-in-from-right duration-250"
            style={{
              paddingTop: 'max(env(safe-area-inset-top, 0px), 12px)'
            }}
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <DoWithLogo size={24} />
                <h4 className="font-black text-sm text-slate-900 dark:text-white">
                  {t('dowithMenu')}
                </h4>
              </div>
              <button
                type="button"
                onClick={handleCloseMobileMenu}
                className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Menu List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
              {/* App Setting */}
              <button
                type="button"
                onClick={() => {
                  openAppSetting('login');
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-indigo-50/70 hover:bg-indigo-100 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/80 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-indigo-600 text-white">
                    <Settings className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{t('appSetting')}</div>
                    <div className="text-[10px] text-slate-500">{t('appSettingDescShort')}</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-indigo-400" />
              </button>

              {/* Admin Setting */}
              <button
                type="button"
                onClick={() => {
                  setTriedAdminSettingFromMenu(true);
                  setIsPinModalOpen(true);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-amber-50/80 hover:bg-amber-100 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-700/80 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-amber-500 text-white">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{t('adminSetting')}</div>
                    <div className="text-[10px] text-slate-500">{t('pinProtected')} 🔐</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-500" />
              </button>

              {/* Follow Shop */}
              <button
                type="button"
                onClick={() => {
                  setIsFollowedShopsOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-purple-50/70 hover:bg-purple-100 dark:bg-purple-950/40 border border-purple-200/80 dark:border-purple-800/80 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-purple-600 text-white">
                    <Store className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{t('followShop')}</div>
                    <div className="text-[10px] text-slate-500">{t('followShopDescShort')}</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-purple-400" />
              </button>

              {/* Favourite Products */}
              <button
                type="button"
                onClick={() => {
                  setIsFavouritesOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-rose-50/80 hover:bg-rose-100 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-800/80 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-rose-500 text-white">
                    <Heart className="w-4 h-4 fill-white" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{t('favouriteProducts')} ({favourites.length})</div>
                    <div className="text-[10px] text-slate-500">{t('favouriteDescShort')}</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-rose-400" />
              </button>

              {/* Cart */}
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-slate-900 text-white">
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{t('cart')} ({cartItemCount})</div>
                    <div className="text-[10px] text-slate-500">{t('cartDescShort')}</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              {/* Orders */}
              <button
                type="button"
                onClick={() => {
                  setIsOrdersOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-blue-600 text-white">
                    <Package className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{t('orders')} ({orders.length})</div>
                    <div className="text-[10px] text-slate-500">{t('ordersDescShort')}</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
              {/* Talk to Owner */}
              <button
                type="button"
                onClick={() => {
                  openAppSetting('talk_owner');
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/80 hover:bg-emerald-100 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/80 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-emerald-600 text-white">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{t('talkToOwner')}</div>
                    <div className="text-[10px] text-slate-500">{t('talkToOwnerDesc')}</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-emerald-500" />
              </button>
              {/* Privacy Policy */}
              <button
                type="button"
                onClick={() => {
                  setIsPrivacyPolicyOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-indigo-600 text-white">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{t('privacyPolicy')} 🔏</div>
                    <div className="text-[10px] text-slate-500">{t('privacyPolicyDesc')}</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-indigo-500" />
              </button>
            </div>

            <div className="p-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={handleCloseMobileMenu}
                className="w-full py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
              >
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
