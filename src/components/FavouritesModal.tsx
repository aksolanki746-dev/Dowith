import React from 'react';
import { useShopping } from '../context/ShoppingContext';
import { useLanguage } from '../context/LanguageContext';
import {
  Heart,
  X,
  ShoppingCart,
  Trash2,
  Package,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Zap
} from 'lucide-react';

export const FavouritesModal: React.FC = () => {
  const { t } = useLanguage();
  const {
    isFavouritesOpen,
    setIsFavouritesOpen,
    favourites,
    toggleFavourite,
    products,
    addToCart,
    buyNow,
    setSelectedProduct,
    currentCustomerUser
  } = useShopping();

  if (!isFavouritesOpen) return null;

  const favouriteProducts = products.filter((p) => favourites.includes(p.id));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-rose-600 via-pink-600 to-rose-700 text-white flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-inner">
              <Heart className="w-5 h-5 fill-white text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white">{t('userFavouriteProducts')}</h3>
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-extrabold uppercase tracking-wider">
                  {favouriteProducts.length} {t('saved')}
                </span>
              </div>
              <p className="text-xs text-rose-100 flex items-center gap-1 mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{t('savedFor')} <strong>{currentCustomerUser?.email || 'Current User'}</strong></span>
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsFavouritesOpen(false)}
            className="p-1.5 rounded-full hover:bg-white/20 text-white transition cursor-pointer"
            title={t('close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 text-xs text-slate-700 dark:text-slate-200">
          {favouriteProducts.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <div className="w-16 h-16 mx-auto rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-center justify-center text-rose-500">
                <Heart className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-base text-slate-900 dark:text-white">{t('favouritesEmpty')}</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  {t('favouritesEmptyDesc')}
                </p>
              </div>
              <button
                onClick={() => setIsFavouritesOpen(false)}
                className="mt-2 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold shadow-md hover:opacity-90 transition cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>{t('exploreProducts')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {favouriteProducts.map((product) => (
                <div
                  key={product.id}
                  className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-850 hover:border-rose-300 dark:hover:border-rose-900/60 transition shadow-sm flex flex-col justify-between space-y-3 group"
                >
                  <div className="flex gap-3">
                    <div
                      onClick={() => {
                        setSelectedProduct(product);
                        setIsFavouritesOpen(false);
                      }}
                      className="relative w-20 h-20 rounded-xl overflow-hidden bg-white dark:bg-slate-800 shrink-0 cursor-pointer border border-slate-200/80 dark:border-slate-700"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                          {product.category}
                        </span>
                        <button
                          onClick={() => toggleFavourite(product.id)}
                          className="p-1 text-rose-500 hover:text-slate-400 transition cursor-pointer"
                          title="Remove from favourites"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <h5
                        onClick={() => {
                          setSelectedProduct(product);
                          setIsFavouritesOpen(false);
                        }}
                        className="font-bold text-xs text-slate-900 dark:text-white truncate cursor-pointer hover:text-rose-600 dark:hover:text-rose-400"
                      >
                        {product.name}
                      </h5>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                          ${product.price.toFixed(2)}
                        </span>
                        {product.originalPrice && product.originalPrice > product.price && (
                          <span className="text-[10px] line-through text-slate-400">
                            ${product.originalPrice.toFixed(2)}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {product.inStock ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">● {t('inStock')} ({product.stockCount})</span>
                        ) : (
                          <span className="text-rose-500 font-semibold">● {t('outOfStock')}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        setSelectedProduct(product);
                        setIsFavouritesOpen(false);
                      }}
                      className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                    >
                      {t('viewDetails')}
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => addToCart(product)}
                        disabled={!product.inStock}
                        className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-[11px] shadow transition flex items-center gap-1 cursor-pointer"
                      >
                        <ShoppingCart className="w-3 h-3" />
                        <span>{t('addToCart')}</span>
                      </button>
                      <button
                        onClick={() => {
                          setIsFavouritesOpen(false);
                          buyNow(product, 1, 'web');
                        }}
                        disabled={!product.inStock}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-black disabled:opacity-50 text-white font-black text-[11px] shadow transition flex items-center gap-1 cursor-pointer"
                      >
                        <Zap className="w-3 h-3 text-amber-400 fill-amber-400" />
                        <span>{t('buyNow')}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
          <span className="text-slate-500 text-[11px]">
            {t('savedSecurely')}
          </span>
          <button
            onClick={() => setIsFavouritesOpen(false)}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold transition cursor-pointer"
          >
            {t('close')}
          </button>
        </div>

      </div>
    </div>
  );
};
