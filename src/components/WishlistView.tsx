import React from 'react';
import {
  Eye,
  Heart,
  Info,
  Package,
  ShoppingCart,
  Star,
  Trash2,
} from 'lucide-react';
import {
  AppLanguage,
  Product,
  ProductSize,
  ProductVariant,
  StoreProfile,
} from '../types/shop';
import { getDefaultSizesForCategory } from '../data/products';
import { getProductStoreMeta } from '../data/storeReviews';
import { getLocalizedProductName } from '../i18n/translations';
import { useCurrency } from '../context/CurrencyContext';
import { useWishlist } from '../context/WishlistContext';
import { PageNavBar } from './PageNavBar';
import { RedDiscountBadge } from './RedDiscountBadge';
import { StoreLogoAvatar } from './StoreLogoAvatar';

interface WishlistViewProps {
  products: Product[];
  stores: StoreProfile[];
  language: AppLanguage;
  cartQuantityByProductId: Record<string, number>;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (
    product: Product,
    variant: ProductVariant,
    size: ProductSize,
    sourceRect?: DOMRect,
    brand?: string
  ) => void;
  onOpenCart: () => void;
  onBack: () => void;
  onGoHome: () => void;
}

export const WishlistView: React.FC<WishlistViewProps> = ({
  products,
  stores,
  language,
  cartQuantityByProductId,
  onSelectProduct,
  onQuickAdd,
  onOpenCart,
  onBack,
  onGoHome,
}) => {
  const { wishlistIds, removeFromWishlist } = useWishlist();
  const { formatPrice } = useCurrency();

  const savedProducts = wishlistIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p && !p.paused));

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-20 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shadow-md shrink-0">
            <Heart className="w-5 h-5 fill-white" />
          </div>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#0A2540]">
              ລາຍການທີ່ມັກ ({savedProducts.length})
            </h1>
            <p className="text-xs text-slate-600">
              ສິນຄ້າທີ່ເກັບໄວ້ເບິ່ງພາຍຫຼັງ
            </p>
          </div>
        </div>
        <PageNavBar language={language} onBack={onBack} onGoHome={onGoHome} />
      </div>

      {/* Explicit Lao Notice: Cannot pay directly in Wishlist — must view product or add to cart first */}
      <div className="px-4 py-3 rounded-2xl bg-amber-50/90 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-950">
        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <p className="font-semibold leading-relaxed text-pretty">
          ໜ້ານີ້ໃຊ້ເກັບສິນຄ້າທີ່ສົນໃຈໄວ້ກ່ອນ — ຖ້າພ້ອມສັ່ງຊື້ ກົດເບິ່ງລາຍລະອຽດ ຫຼື ກົດ &ldquo;ເພີ່ມໃສ່ກະຕ່າ&rdquo; ແລ້ວໄປຊຳລະໃນກະຕ່າໄດ້ເລີຍ.
        </p>
      </div>

      {savedProducts.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-rose-50 border border-rose-200 text-rose-500 flex items-center justify-center mx-auto">
            <Heart className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <p className="font-display text-base font-extrabold text-[#0A2540]">
              ຍັງບໍ່ມີສິນຄ້າທີ່ເກັບໄວ້
            </p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto text-pretty">
              ຖ້າເຫັນສິນຄ້າທີ່ຖືກໃຈ ແຕະຮູບຫົວໃຈມຸມຂວາເທິງຂອງຮູບສິນຄ້າເພື່ອເກັບໄວ້ເບິ່ງຄືນພາຍຫຼັງ
            </p>
          </div>
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-3d-blue text-xs font-extrabold cursor-pointer"
          >
            <span>ໄປເບິ່ງສິນຄ້າໜ້າຮ້ານ</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {savedProducts.map((product) => {
            const storeMeta = getProductStoreMeta(product, language, stores);
            const localizedName = getLocalizedProductName(product, language);
            const defaultSize =
              product.sizes?.[0] || getDefaultSizesForCategory(product.category)[0];
            const isOutOfStock = product.stock <= 0;
            const inCartQty = cartQuantityByProductId[product.id] || 0;
            const isGrouped =
              product.productType === 'grouped' &&
              Boolean(product.groupedItems && product.groupedItems.length > 0);

            return (
              <div
                key={product.id}
                className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectProduct(product)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectProduct(product);
                    }
                  }}
                  className="flex items-start gap-3.5 flex-1 min-w-0 cursor-pointer group"
                >
                  <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border border-sky-100 bg-white overflow-hidden shrink-0 flex items-center justify-center">
                    {product.image?.trim() ? (
                      <img
                        src={product.image.trim()}
                        alt={localizedName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <Package className="w-8 h-8 text-slate-300" />
                    )}
                    {product.discountPercent && product.discountPercent > 0 && (
                      <div className="absolute top-1.5 left-1.5">
                        <RedDiscountBadge discountPercent={product.discountPercent} />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-sky-50 border border-sky-100 text-[11px] font-bold text-[#0B3B68]">
                        <StoreLogoAvatar store={storeMeta.store} size="xs" />
                        <span className="truncate max-w-[160px]">{storeMeta.storeName}</span>
                      </span>
                      <span className="text-[11px] font-mono-tabular text-slate-400">
                        {product.sku}
                      </span>
                      {isGrouped && (
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-800 text-[10px] font-extrabold">
                          ສິນຄ້າກຸ່ມ · {product.groupedItems?.length} ລາຍການ
                        </span>
                      )}
                    </div>

                    <h2 className="text-sm sm:text-base font-extrabold text-[#0A2540] group-hover:text-sky-700 transition-colors line-clamp-2">
                      {localizedName}
                    </h2>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-bold text-amber-600 font-mono-tabular">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{storeMeta.rating.toFixed(1)}</span>
                      </span>
                      <span>·</span>
                      <span
                        className={`font-semibold ${
                          isOutOfStock ? 'text-rose-600' : 'text-emerald-700'
                        }`}
                      >
                        {isOutOfStock
                          ? 'ສິນຄ້າໝົດສະຕັອກ'
                          : `ມີສິນຄ້າພ້ອມສົ່ງ (${product.stock} ຊິ້ນ)`}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-2 flex-wrap pt-0.5">
                      <span className="font-mono-tabular text-lg font-extrabold text-[#0369A1]">
                        {formatPrice(product.price)}
                      </span>
                      {product.originalPrice && product.originalPrice > product.price && (
                        <span className="font-mono-tabular text-xs text-slate-400 line-through">
                          {formatPrice(product.originalPrice)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions: View Detail, Add to Cart (NO Checkout/Pay here), Remove */}
                <div className="flex flex-wrap sm:flex-col items-stretch gap-2 w-full sm:w-48 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    <span>ເບິ່ງລາຍລະອຽດສິນຄ້າ</span>
                  </button>

                  <button
                    type="button"
                    disabled={isOutOfStock}
                    onClick={(e) => {
                      if (isGrouped) {
                        onSelectProduct(product);
                        return;
                      }
                      onQuickAdd(
                        product,
                        product.variants[0],
                        defaultSize,
                        e.currentTarget.getBoundingClientRect(),
                        product.brandOptions?.[0]
                      );
                    }}
                    className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold border transition-all disabled:opacity-45 cursor-pointer ${
                      inCartQty > 0
                        ? 'bg-slate-950 hover:bg-slate-900 text-white border-slate-900 shadow-sm'
                        : 'bg-white hover:bg-sky-50 text-[#0B3B68] border-sky-200'
                    }`}
                  >
                    <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isGrouped
                        ? 'ເລືອກສິນຄ້າໃນກຸ່ມ'
                        : inCartQty > 0
                        ? `ຢູ່ໃນກະຕ່າ (${inCartQty})`
                        : 'ເພີ່ມໃສ່ກະຕ່າ'}
                    </span>
                  </button>

                  {inCartQty > 0 && (
                    <button
                      type="button"
                      onClick={onOpenCart}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      <span>ໄປທີ່ກະຕ່າສິນຄ້າ</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => removeFromWishlist(product.id)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>ລຶບອອກ</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
