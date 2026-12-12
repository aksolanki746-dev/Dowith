# 1. Update WebStorefrontView.tsx
with open('src/components/WebStorefrontView.tsx', 'r') as f:
    web_c = f.read()

web_c = web_c.replace(
    '    toggleWishlist,\n    isInWishlist,',
    '    toggleWishlist,\n    isInWishlist,\n    toggleFavourite,\n    isFavourite,'
)

old_web_heart = '''                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWishlist(product.id, 'web');
                        }}
                        className="absolute top-3 right-3 p-2 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md text-slate-600 hover:text-rose-500 transition shadow-xs cursor-pointer"
                        title="Add to Wishlist"
                      >
                        <Heart className={`w-4 h-4 ${isInWishlist(product.id) ? 'fill-rose-500 text-rose-500' : ''}`} />
                      </button>'''

new_web_heart = '''                      <button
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
                      </button>'''

web_c = web_c.replace(old_web_heart, new_web_heart)

with open('src/components/WebStorefrontView.tsx', 'w') as f:
    f.write(web_c)
print('WebStorefrontView.tsx updated')

# 2. Update MobileAppView.tsx
with open('src/components/MobileAppView.tsx', 'r') as f:
    mob_c = f.read()

mob_c = mob_c.replace(
    '    toggleWishlist,\n    isInWishlist,',
    '    toggleWishlist,\n    isInWishlist,\n    toggleFavourite,\n    isFavourite,\n    setIsFavouritesOpen,'
)

old_mob_heart = '''                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWishlist(product.id, 'mobile_app');
                        }}
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-600"
                      >
                        <Heart className={`w-3.5 h-3.5 ${isInWishlist(product.id) ? 'fill-rose-500 text-rose-500' : ''}`} />
                      </button>'''

new_mob_heart = '''                      <button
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
                      </button>'''

mob_c = mob_c.replace(old_mob_heart, new_mob_heart)

# Also update bottom nav
mob_c = mob_c.replace(
    '''        <button
          onClick={() => setActiveTab('wishlist')}''',
    '''        <button
          onClick={() => setIsFavouritesOpen(true)}'''
)

mob_c = mob_c.replace('<span>Wishlist</span>', '<span>Favourites</span>')

with open('src/components/MobileAppView.tsx', 'w') as f:
    f.write(mob_c)
print('MobileAppView.tsx updated')

# 3. Update ProductDetailModal.tsx
with open('src/components/ProductDetailModal.tsx', 'r') as f:
    modal_c = f.read()

modal_c = modal_c.replace(
    '    toggleWishlist,\n    isInWishlist,',
    '    toggleWishlist,\n    isInWishlist,\n    toggleFavourite,\n    isFavourite,'
)

old_detail_heart = '''                      <button
                        onClick={() => toggleWishlist(selectedProduct.id, 'web')}
                        className={`p-2.5 rounded-xl border transition ${
                          isInWishlist(selectedProduct.id)
                            ? 'border-rose-200 bg-rose-50 text-rose-600'
                            : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-600'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isInWishlist(selectedProduct.id) ? 'fill-current' : ''}`} />
                      </button>'''

new_detail_heart = '''                      <button
                        onClick={() => {
                          toggleFavourite(selectedProduct.id);
                          toggleWishlist(selectedProduct.id, 'web');
                        }}
                        className={`p-2.5 rounded-xl border transition cursor-pointer ${
                          isFavourite(selectedProduct.id)
                            ? 'border-rose-300 bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 ring-2 ring-rose-400/40'
                            : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-600'
                        }`}
                        title={isFavourite(selectedProduct.id) ? 'Saved in Favourites' : 'Add to Favourites'}
                      >
                        <Heart className={`w-4 h-4 ${isFavourite(selectedProduct.id) ? 'fill-rose-500 text-rose-500' : ''}`} />
                      </button>'''

modal_c = modal_c.replace(old_detail_heart, new_detail_heart)

with open('src/components/ProductDetailModal.tsx', 'w') as f:
    f.write(modal_c)
print('ProductDetailModal.tsx updated')
