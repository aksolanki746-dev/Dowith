import React, { useState } from 'react';
import { useShopping } from '../context/ShoppingContext';
import {
  X,
  Star,
  ShoppingBag,
  Heart,
  Check,
  ShieldCheck,
  Truck,
  ArrowLeftRight,
  Globe,
  Smartphone,
  Plus,
  Store,
  UserPlus,
  AlertTriangle,
  ShieldAlert
} from 'lucide-react';
import { DeliveredProductReviewSection } from './DeliveredProductReviewSection';
import { ProductSellerDetailsSection } from './ProductSellerDetailsSection';

export const ProductDetailModal: React.FC = () => {
  const {
    selectedProduct,
    setSelectedProduct,
    cart,
    addToCart,
    buyNow,
    toggleWishlist,
    isInWishlist,
    toggleFavourite,
    isFavourite,
    syncConfig,
    shopFollowInfo,
    toggleFollowShop,
    isAdminAuthenticated,
    openAppSetting,
    isProductSellerVerified
  } = useShopping();

  const [quantity, setQuantity] = useState(1);
  const [addedNotice, setAddedNotice] = useState<string | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  if (!selectedProduct) return null;

  const productPhotos = selectedProduct.images && selectedProduct.images.length > 0
    ? selectedProduct.images
    : [selectedProduct.image];
  const currentPhoto = productPhotos[activePhotoIndex] || selectedProduct.image;

  const inCartItem = cart.find((c) => c.product.id === selectedProduct.id);
  const inCartQty = inCartItem?.quantity || 0;
  const totalStock = selectedProduct.stockCount ?? selectedProduct.stock ?? 0;
  const isOutOfStock = !selectedProduct.inStock || totalStock <= 0 || inCartQty >= totalStock;

  const handleAddToCart = (origin: 'web' | 'mobile_app') => {
    addToCart(selectedProduct, quantity, origin);
    setAddedNotice(`Added to cart via ${origin === 'web' ? 'Website' : 'Mobile App'}!`);
    setTimeout(() => {
      setAddedNotice(null);
      setSelectedProduct(null);
    }, 1200);
  };

  const handleBuyNow = (origin: 'web' | 'mobile_app') => {
    buyNow(selectedProduct, quantity, origin);
    setSelectedProduct(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300 text-xs font-bold uppercase">
              {selectedProduct.category}
            </span>
            <span className="text-xs text-slate-400 font-mono">
              SKU: {selectedProduct.sku}
            </span>
          </div>
          <button
            onClick={() => setSelectedProduct(null)}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Multi-Photo Gallery (5-6 Photos) */}
            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden aspect-square border border-slate-200/80 dark:border-slate-800 shadow-inner group">
                <img
                  src={currentPhoto}
                  alt={`${selectedProduct.name} - view ${activePhotoIndex + 1}`}
                  className="w-full h-full object-cover transition duration-300"
                />
                {selectedProduct.badge && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-bold tracking-wider uppercase">
                    {selectedProduct.badge}
                  </span>
                )}
                {productPhotos.length > 1 && (
                  <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-xs text-white text-[10px] font-bold">
                    {activePhotoIndex + 1} / {productPhotos.length} Photos
                  </span>
                )}
              </div>

              {/* Thumbnails of 5-6 Photos */}
              {productPhotos.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
                  {productPhotos.map((pImg, pIdx) => (
                    <button
                      key={pIdx}
                      type="button"
                      onClick={() => setActivePhotoIndex(pIdx)}
                      className={`relative w-12 h-12 rounded-xl overflow-hidden border-2 shrink-0 transition cursor-pointer ${
                        activePhotoIndex === pIdx
                          ? 'border-indigo-600 ring-2 ring-indigo-500/30'
                          : 'border-slate-200 dark:border-slate-700 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={pImg} alt={`Thumbnail ${pIdx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {/* Two-Way sync cross-device verification */}
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Website SKU:</span>
                </div>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {selectedProduct.websiteSku}
                </span>
              </div>
            </div>

            {/* Details */}
            <div className="flex flex-col justify-between space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                  {selectedProduct.name}
                </h2>

                <div className="flex items-center gap-2 mt-2">
                  <div className="flex items-center text-amber-500">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {selectedProduct.rating}
                  </span>
                  <span className="text-xs text-slate-400">
                    ({selectedProduct.reviewCount} reviews)
                  </span>
                </div>

                {/* Below the product rating: User rating & review of delivered product (and 5/? rating prompt until user reviews) */}
                <DeliveredProductReviewSection productId={selectedProduct.id} />

                {/* Price */}
                <div className="flex items-baseline gap-2.5 mt-3">
                  <span className="text-2xl font-black text-slate-900 dark:text-white">
                    ${(Number(selectedProduct.price) || 0).toFixed(2)}
                  </span>
                  {selectedProduct.originalPrice !== undefined && selectedProduct.originalPrice !== null && (
                    <span className="text-sm text-slate-400 line-through">
                      ${(Number(selectedProduct.originalPrice) || 0).toFixed(2)}
                    </span>
                  )}
                  {selectedProduct.originalPrice !== undefined && selectedProduct.originalPrice !== null && (
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md">
                      Save ${(Number(selectedProduct.originalPrice) - Number(selectedProduct.price)).toFixed(2)}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
                  {selectedProduct.description}
                </p>

                {/* Features */}
                <div className="mt-4 space-y-1.5">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Key Features:</span>
                  {selectedProduct.features.map((feature, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Notice */}
              {addedNotice && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>{addedNotice}</span>
                </div>
              )}

              {/* Stock Quantity Display (writtened down of the product) */}
              <div className="flex items-center justify-between text-xs py-2 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 font-medium">Stock quantity:</span>
                <span className={`font-mono font-bold ${totalStock > 0 ? 'text-slate-900 dark:text-slate-100' : 'text-rose-600 dark:text-rose-400'}`}>
                  {totalStock > 0 ? `${totalStock} units available` : '0 units (Sold out)'}
                </span>
              </div>

              {/* Action Buttons or Out of Stock Alert */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                {isOutOfStock ? (
                  <div className="w-full text-center py-3 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-900 text-rose-600 dark:text-rose-400 font-black text-xs uppercase tracking-tight shadow-xs">
                    THE PRODUCT IS NOT AVAILABLE IT IS OUT OF STOCK
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      {/* Quantity selector */}
                      <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-xl p-1 bg-slate-50 dark:bg-slate-800">
                        <button
                          onClick={() => setQuantity(Math.max(1, quantity - 1))}
                          className="w-7 h-7 flex items-center justify-center font-bold text-slate-600 hover:bg-white dark:hover:bg-slate-700 rounded-lg cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-8 text-center text-xs font-bold">{quantity}</span>
                        <button
                          onClick={() => setQuantity(Math.min(totalStock, quantity + 1))}
                          className="w-7 h-7 flex items-center justify-center font-bold text-slate-600 hover:bg-white dark:hover:bg-slate-700 rounded-lg cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      {/* Favourite Product button */}
                      <button
                        type="button"
                        onClick={() => {
                          toggleFavourite(selectedProduct.id);
                          toggleWishlist(selectedProduct.id);
                        }}
                        className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                          isFavourite(selectedProduct.id)
                            ? 'border-rose-600 bg-rose-600 text-white shadow-xs'
                            : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 hover:bg-rose-100'
                        }`}
                        title={isFavourite(selectedProduct.id) ? 'Remove from Favourite Products' : 'Add to Favourite Products'}
                      >
                        <Heart className={`w-4 h-4 ${isFavourite(selectedProduct.id) ? 'fill-white text-white' : 'text-rose-500'}`} />
                        <span>{isFavourite(selectedProduct.id) ? 'Saved in Favourites' : 'Add to Favourites'}</span>
                      </button>
                    </div>

                    {/* Add to Cart and BUY NOW */}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        onClick={() => handleAddToCart('web')}
                        className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-bold shadow-xs transition cursor-pointer active:scale-98"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add to Cart</span>
                      </button>

                      <button
                        onClick={() => handleBuyNow('web')}
                        className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 hover:bg-black active:scale-98 text-white text-xs font-black shadow-md transition cursor-pointer"
                      >
                        <span>BUY NOW</span>
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Follow Shop, Admin Seller Verification Message & Below 👇🏻 Seller Detail's (Followers, Products, Verify/Unverified by Admin) */}
              <ProductSellerDetailsSection product={selectedProduct} />

              {/* Complaints for this Product */}
              <div className="pt-2 flex items-center justify-between text-xs px-1">
                <span className="text-[11px] text-slate-500">
                  Damaged or defective item?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    openAppSetting('complaints', selectedProduct);
                    setSelectedProduct(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-amber-600 hover:text-amber-700 dark:text-amber-400 font-bold transition cursor-pointer"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Complaints for this product</span>
                </button>
              </div>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
