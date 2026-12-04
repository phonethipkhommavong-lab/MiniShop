import React, { useMemo, useState, useEffect } from 'react';
import { Search, ShoppingCart, Package, Store, Star, Share2, X } from 'lucide-react';
import { CreditCardCheckIcon } from './ChatAndPayIcons';
import { CATEGORIES, FEATURED_COLLECTIONS } from '../data/products';
import { getProductStoreMeta } from '../data/storeReviews';
import { computeFuzzyMatchScore } from './TopSearchBar';
import {
  AppLanguage,
  CollectionFilter,
  Product,
  ProductCategory,
  ProductSize,
  ProductVariant,
  StoreProfile,
} from '../types/shop';
import {
  TRANSLATIONS,
  getLocalizedCategoryLabel,
  getLocalizedCollectionLabel,
  getLocalizedProductName,
  getLocalizedProductPromotion,
} from '../i18n/translations';
import {
  PromoCollectionLogo,
  BestSellerCollectionLogo,
  TrendingCollectionLogo,
  NewArrivalCollectionLogo,
} from './CollectionLogos';
import { RedDiscountBadge } from './RedDiscountBadge';
import { ProductMediaBox } from './ProductMediaBox';
import { PageNavBar } from './PageNavBar';
import { StoreLogoAvatar } from './StoreLogoAvatar';
import { useCurrency } from '../context/CurrencyContext';

interface ProductCatalogProps {
  products: Product[];
  stores?: StoreProfile[];
  selectedStore?: StoreProfile | null;
  onClearStore?: () => void;
  onShareStore?: (store: StoreProfile) => void;
  language: AppLanguage;
  onBack: () => void;
  onGoHome?: () => void;
  selectedCategory?: ProductCategory;
  onSelectCategory?: (category: ProductCategory) => void;
  selectedCollection?: CollectionFilter;
  onSelectCollection?: (collection: CollectionFilter) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (
    product: Product,
    variant: ProductVariant,
    selectedSize?: ProductSize,
    sourceRect?: DOMRect
  ) => void;
  onBuyNow: (
    product: Product,
    variant: ProductVariant,
    selectedSize?: ProductSize
  ) => void;
  cartQuantityByProductId?: Record<string, number>;
}

const PAGE_SIZE = 20;

export const ProductCatalog: React.FC<ProductCatalogProps> = ({
  products,
  stores,
  selectedStore,
  onClearStore,
  onShareStore,
  language,
  onBack,
  onGoHome,
  selectedCategory: controlledCategory,
  onSelectCategory,
  selectedCollection: controlledCollection,
  onSelectCollection,
  searchQuery: controlledSearch,
  onSearchChange,
  onSelectProduct,
  onQuickAdd,
  onBuyNow,
  cartQuantityByProductId = {},
}) => {
  const { formatPrice } = useCurrency();
  const [internalCategory, setInternalCategory] = useState<ProductCategory>('all');
  const selectedCategory = controlledCategory ?? internalCategory;
  const setSelectedCategory = (cat: ProductCategory) => {
    if (onSelectCategory) onSelectCategory(cat);
    else setInternalCategory(cat);
  };

  const [internalCollection, setInternalCollection] = useState<CollectionFilter>('all');
  const selectedCollection = controlledCollection ?? internalCollection;
  const setSelectedCollection = (col: CollectionFilter) => {
    if (onSelectCollection) onSelectCollection(col);
    else setInternalCollection(col);
  };

  const [internalSearch, setInternalSearch] = useState('');
  const searchQuery = controlledSearch ?? internalSearch;
  const setSearchQuery = (q: string) => {
    if (onSearchChange) onSearchChange(q);
    else setInternalSearch(q);
  };

  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const t = TRANSLATIONS[language];

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedCategory, selectedCollection, searchQuery, selectedStore]);

  const dynamicCategories = useMemo(() => {
    const list: Array<{ id: ProductCategory; label: string }> = [...CATEGORIES];
    const seen = new Set<string>(
      CATEGORIES.flatMap((c) => [
        c.id.toLowerCase(),
        c.label.toLowerCase(),
        getLocalizedCategoryLabel(c.id, language).toLowerCase(),
      ])
    );
    products.forEach((p) => {
      const displayLabel = getLocalizedCategoryLabel(
        p.category,
        language,
        p.categoryLabel
      ).trim();
      if (!displayLabel) return;
      const key = displayLabel.toLowerCase();
      if (!seen.has(key) && !seen.has(p.category.toLowerCase())) {
        seen.add(key);
        seen.add(p.category.toLowerCase());
        list.push({ id: p.category, label: displayLabel });
      }
    });
    return list;
  }, [products, language]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const gameTopUpStoreIds = new Set(
      (stores || [])
        .filter((s) => s.shopType === 'game_topup')
        .map((s) => s.id)
    );
    const matchedWithScore: Array<{ product: Product; score: number }> = [];

    for (const product of products) {
      const storeMeta = getProductStoreMeta(product, language, stores);
      if (
        storeMeta.store.shopType === 'game_topup' ||
        gameTopUpStoreIds.has(storeMeta.store.id)
      ) {
        continue;
      }

      const localizedCat = getLocalizedCategoryLabel(
        product.category,
        language,
        product.categoryLabel
      );

      const matchesCategory =
        selectedCategory === 'all' ||
        product.category === selectedCategory ||
        product.categoryLabel === selectedCategory ||
        localizedCat === selectedCategory;

      const matchesCollection =
        selectedCollection === 'all' ||
        (product.collectionTags && product.collectionTags.includes(selectedCollection)) ||
        (selectedCollection === 'promotion' &&
          ((product.discountPercent || 0) > 0 || product.isBuyOneGetOne));

      const matchesStore =
        !selectedStore || storeMeta.store.id === selectedStore.id;

      if (!matchesStore || !matchesCategory || !matchesCollection) {
        continue;
      }

      if (!q) {
        matchedWithScore.push({ product, score: 0 });
        continue;
      }

      const localizedName = getLocalizedProductName(product, language);
      const relevanceScore = Math.max(
        computeFuzzyMatchScore(q, localizedName),
        computeFuzzyMatchScore(q, product.name),
        computeFuzzyMatchScore(q, product.nameEn || ''),
        computeFuzzyMatchScore(q, product.nameTh || ''),
        computeFuzzyMatchScore(q, product.nameZh || ''),
        computeFuzzyMatchScore(q, product.categoryLabel || '') * 0.98,
        computeFuzzyMatchScore(q, localizedCat) * 0.98,
        computeFuzzyMatchScore(q, product.category || '') * 0.92,
        computeFuzzyMatchScore(q, storeMeta.storeName) * 0.96,
        computeFuzzyMatchScore(q, product.sku || '') * 0.9
      );

      const directSubstringMatch =
        product.name.toLowerCase().includes(q) ||
        product.nameEn.toLowerCase().includes(q) ||
        (product.nameTh && product.nameTh.toLowerCase().includes(q)) ||
        (product.nameZh && product.nameZh.toLowerCase().includes(q)) ||
        storeMeta.storeName.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.categoryLabel.toLowerCase().includes(q) ||
        localizedCat.toLowerCase().includes(q) ||
        product.promotion.toLowerCase().includes(q) ||
        (product.promotionTh && product.promotionTh.toLowerCase().includes(q)) ||
        (product.promotionEn && product.promotionEn.toLowerCase().includes(q)) ||
        (product.promotionZh && product.promotionZh.toLowerCase().includes(q)) ||
        product.description.toLowerCase().includes(q) ||
        (product.descriptionTh && product.descriptionTh.toLowerCase().includes(q)) ||
        (product.descriptionEn && product.descriptionEn.toLowerCase().includes(q)) ||
        (product.descriptionZh && product.descriptionZh.toLowerCase().includes(q));

      if (relevanceScore >= 35 || directSubstringMatch) {
        matchedWithScore.push({
          product,
          score: directSubstringMatch ? Math.max(relevanceScore, 60) : relevanceScore,
        });
      }
    }

    if (q) {
      matchedWithScore.sort((a, b) => b.score - a.score);
    }

    return matchedWithScore.map((entry) => entry.product);
  }, [products, stores, selectedStore, selectedCategory, selectedCollection, searchQuery, language]);

  const displayedProducts = filteredProducts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredProducts.length;

  const renderCollectionIcon = (colId: CollectionFilter) => {
    switch (colId) {
      case 'promotion':
        return <PromoCollectionLogo className="w-5 h-5 shrink-0" />;
      case 'best-seller':
        return <BestSellerCollectionLogo className="w-5 h-5 shrink-0" />;
      case 'trending':
        return <TrendingCollectionLogo className="w-5 h-5 shrink-0" />;
      case 'new-arrival':
        return <NewArrivalCollectionLogo className="w-5 h-5 shrink-0" />;
      default:
        return null;
    }
  };

  return (
    <section id="catalog" className="w-full py-6 sm:py-10">
      <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10">
        {/* Top Header + Horizontal Search Bar on Desktop */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div className="space-y-3">
            <PageNavBar
              language={language}
              onBack={onBack}
              onGoHome={onGoHome || onBack}
            />
            <div>
              <p className="text-xs font-bold text-[#0369A1] mb-1">
                {t.catalogKicker} · {products.length} {t.itemsUnit}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0A2540] tracking-tight">
                {t.catalogHeading}
              </h2>
            </div>
          </div>

          <div className="w-full lg:w-[420px] xl:w-[480px] relative shrink-0">
            <Search className="w-4 h-4 text-[#0284C7] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchBtn}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white/80 backdrop-blur-md border border-white/90 rounded-2xl text-[#0A2540] placeholder:text-slate-400 shadow-[0_6px_20px_-8px_rgba(7,37,79,0.2)] focus:outline-none focus:bg-white focus:border-sky-400 focus:ring-2 focus:ring-sky-200/70 transition-all"
            />
          </div>
        </div>

        {/* Dedicated Storefront Header Cover Banner when viewing all products of a specific store */}
        {selectedStore && (
          selectedStore.bannerUrl?.trim() ? (
            <div className="relative rounded-3xl overflow-hidden mb-6 border border-sky-200/80 shadow-[0_18px_42px_-16px_rgba(7,37,79,0.38)] bg-slate-900">
              <div className="relative w-full min-h-[172px] sm:min-h-[212px] lg:min-h-[236px] flex items-end">
                <img
                  src={selectedStore.bannerUrl.trim()}
                  alt={`${selectedStore.name} cover banner`}
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/20" />

                <div className="relative z-10 w-full p-4 sm:p-6 flex flex-wrap items-end justify-between gap-4">
                  <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                    <StoreLogoAvatar
                      store={selectedStore}
                      size="lg"
                      className="ms-logo-box-banner"
                    />
                    <div className="min-w-0 space-y-0.5 text-white">
                      <p className="text-[11px] font-bold text-cyan-200 drop-shadow-xs">
                        ໂປຣໄຟລ໌ຮ້ານຄ້າ · ສິນຄ້າທັງໝົດໃນຮ້ານ
                      </p>
                      <h3 className="font-display text-lg sm:text-2xl font-extrabold text-white truncate drop-shadow">
                        {selectedStore.name}
                      </h3>
                      <p className="text-xs text-sky-100/95 font-medium flex flex-wrap items-center gap-2">
                        <span>{selectedStore.city[language] || selectedStore.city.lo}</span>
                        <span>·</span>
                        <span className="font-mono-tabular font-bold text-cyan-200">
                          {filteredProducts.length} {t.itemsUnit}
                        </span>
                        {selectedStore.phone && (
                          <>
                            <span>·</span>
                            <span className="font-mono-tabular">{selectedStore.phone}</span>
                          </>
                        )}
                        {selectedStore.promotion?.title && (
                          <>
                            <span>·</span>
                            <span className="text-amber-300 font-bold">
                              {selectedStore.promotion.title}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {onShareStore && (
                      <button
                        type="button"
                        onClick={() => onShareStore(selectedStore)}
                        className="btn-3d-blue inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>ແຊຣ໌ຮ້ານຄ້າ</span>
                      </button>
                    )}
                    {onClearStore && (
                      <button
                        type="button"
                        onClick={onClearStore}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-white/90 hover:bg-white text-[#0A2540] hover:text-rose-600 shadow-sm whitespace-nowrap cursor-pointer transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>ປິດ / ເບິ່ງຮ້ານອື່ນ</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-3xl p-4 sm:p-5 mb-6 flex flex-wrap items-center justify-between gap-4 border-sky-200">
              <div className="flex items-center gap-3.5 min-w-0">
                <StoreLogoAvatar store={selectedStore} size="lg" />
                <div className="min-w-0 space-y-0.5">
                  <p className="text-[11px] font-bold text-[#0369A1]">
                    ໂປຣໄຟລ໌ຮ້ານຄ້າ · ສິນຄ້າທັງໝົດໃນຮ້ານ
                  </p>
                  <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#0A2540] truncate">
                    {selectedStore.name}
                  </h3>
                  <p className="text-xs text-[#3C5675] font-medium flex flex-wrap items-center gap-2">
                    <span>{selectedStore.city[language] || selectedStore.city.lo}</span>
                    <span>·</span>
                    <span className="font-mono-tabular font-bold text-[#0369A1]">
                      {filteredProducts.length} {t.itemsUnit}
                    </span>
                    {selectedStore.phone && (
                      <>
                        <span>·</span>
                        <span className="font-mono-tabular">{selectedStore.phone}</span>
                      </>
                    )}
                    {selectedStore.promotion?.title && (
                      <>
                        <span>·</span>
                        <span className="text-rose-600 font-semibold">
                          {selectedStore.promotion.title}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {onShareStore && (
                  <button
                    type="button"
                    onClick={() => onShareStore(selectedStore)}
                    className="btn-3d-blue inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>ແຊຣ໌ຮ້ານຄ້າ</span>
                  </button>
                )}
                {onClearStore && (
                  <button
                    type="button"
                    onClick={onClearStore}
                    className="glass-capsule inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-[#0B3B68] hover:text-rose-600 whitespace-nowrap cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>ປິດ / ເບິ່ງຮ້ານອື່ນ</span>
                  </button>
                )}
              </div>
            </div>
          )
        )}

        {/* 4 Featured Collection Tabs */}
        <div
          className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-4"
          role="tablist"
          aria-label={t.colPromo}
        >
          {FEATURED_COLLECTIONS.map((col) => {
            const isActive = selectedCollection === col.id;
            return (
              <button
                key={col.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedCollection(col.id)}
                className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs sm:text-sm font-bold rounded-2xl transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'btn-3d-blue text-white'
                    : 'glass-capsule text-[#0B3B68] hover:text-[#0284C7]'
                }`}
              >
                {renderCollectionIcon(col.id)}
                <span>{getLocalizedCollectionLabel(col.id, language)}</span>
              </button>
            );
          })}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center justify-between gap-4 mb-8 flex-wrap">
          <div
            className="flex items-center gap-1.5 p-1.5 glass-panel rounded-2xl overflow-x-auto"
            role="tablist"
            aria-label={t.categories.all}
          >
            {dynamicCategories.map((category) => {
              const isActive = selectedCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedCategory(category.id)}
                  className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'btn-3d-blue text-white'
                      : 'text-[#0B3B68] hover:text-[#0284C7] hover:bg-white/60'
                  }`}
                >
                  {getLocalizedCategoryLabel(category.id, language, category.label)}
                </button>
              );
            })}
          </div>

          <p className="text-xs font-semibold text-[#3C5675] font-mono-tabular">
            {t.foundItemsPrefix} {filteredProducts.length} {t.itemsUnit} ({t.showingItemsPrefix} {displayedProducts.length})
          </p>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="glass-panel rounded-3xl p-12 text-center">
            <Package className="w-10 h-10 text-sky-400 mx-auto mb-3" />
            <p className="text-base font-bold text-[#0A2540]">
              {t.noCatalogResultsTitle}
            </p>
            <p className="text-sm text-[#3C5675] mt-1 mb-4">
              {t.noCatalogResultsSubtitle}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSelectedCollection('all');
                setSearchQuery('');
              }}
              className="px-5 py-2.5 text-sm font-bold text-white btn-3d-blue rounded-full cursor-pointer"
            >
              {t.showAllProductsBtn}
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-5">
              {displayedProducts.map((product) => {
                const isOutOfStock = product.stock <= 0;
                const defaultSize = product.sizes?.[1] || product.sizes?.[0];
                const localizedName = getLocalizedProductName(product, language);
                const storeMeta = getProductStoreMeta(product, language, stores);

                return (
                  <article
                    key={product.id}
                    className="product-card-opt group glass-card rounded-3xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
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
                      className="text-left focus-visible:outline-2 focus-visible:outline-sky-600 w-full cursor-pointer"
                    >
                      <ProductMediaBox
                        product={product}
                        language={language}
                        className="aspect-[4/3] border-b border-white/75"
                      />
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1 font-semibold text-sky-800 bg-sky-50 border border-sky-100 px-2 py-0.5 rounded-md truncate">
                            <Store className="w-3 h-3 text-sky-600 shrink-0" />
                            <span className="truncate">{storeMeta.storeName}</span>
                          </span>
                          <span
                            className={`font-mono-tabular font-semibold whitespace-nowrap shrink-0 ${
                              isOutOfStock ? 'text-rose-600' : 'text-sky-700'
                            }`}
                          >
                            {isOutOfStock
                              ? t.outOfStock
                              : `${t.inStockPrefix}: ${product.stock}`}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-left block w-full"
                        >
                          <h3 className="text-base font-semibold text-slate-900 group-hover:text-sky-700 transition-colors leading-snug line-clamp-2">
                            {localizedName}
                          </h3>
                        </button>

                        {/* Star Rating + Review Count + Sold Count */}
                        <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                          <span className="inline-flex items-center gap-1 font-bold text-amber-600 font-mono-tabular">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span>{storeMeta.rating.toFixed(1)}</span>
                          </span>
                          <span className="text-slate-400 font-mono-tabular">
                            ({storeMeta.reviewCount} {t.reviewsUnit})
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="font-mono-tabular font-medium text-slate-600">
                            {t.soldCountPrefix} {storeMeta.soldCount.toLocaleString('en-US')}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <div className="flex items-center gap-1.5">
                            {product.variants.slice(0, 4).map((v) => (
                              <span
                                key={v.id}
                                title={v.label}
                                className="w-3.5 h-3.5 rounded-full border border-slate-300"
                                style={{ backgroundColor: v.colorHex }}
                              />
                            ))}
                            <span className="text-[11px] text-slate-400">
                              {product.variants.length} {t.colorsUnit}
                            </span>
                          </div>
                          {product.sizes && product.sizes.length > 0 && (
                            <span className="text-[11px] text-slate-500 font-mono-tabular">
                              {product.sizes.length} {t.sizesUnit}
                            </span>
                          )}
                        </div>

                        {product.isBuyOneGetOne ? (
                          <p className="text-xs font-semibold text-rose-600 line-clamp-1">
                            {t.bogoPromoLabel}
                          </p>
                        ) : (
                          <p className="text-xs font-medium text-sky-700 line-clamp-1">
                            {getLocalizedProductPromotion(product, language)}
                          </p>
                        )}

                        <div className="pt-1 flex items-center gap-2 flex-wrap">
                          <span className="font-mono-tabular text-lg font-bold text-sky-950">
                            {formatPrice(product.price)}
                          </span>
                          {product.originalPrice && product.originalPrice > product.price && (
                            <span className="font-mono-tabular text-xs text-slate-400 line-through">
                              {formatPrice(product.originalPrice)}
                            </span>
                          )}
                          <RedDiscountBadge discountPercent={product.discountPercent} />
                          {product.productType === 'grouped' &&
                            product.groupedItems &&
                            product.groupedItems.length > 0 && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-800 text-[10px] font-extrabold">
                                {language === 'en'
                                  ? `Bundle · ${product.groupedItems.length} items`
                                  : language === 'th'
                                  ? `สินค้าชุด · ${product.groupedItems.length} รายการ`
                                  : language === 'zh'
                                  ? `套装 · ${product.groupedItems.length} 项`
                                  : `ສິນຄ້າກຸ່ມ · ${product.groupedItems.length} ລາຍການ`}
                              </span>
                            )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-white/75 grid grid-cols-2 gap-2.5">
                        {(() => {
                          const inCartQty = cartQuantityByProductId[product.id] || 0;
                          const isGrouped =
                            product.productType === 'grouped' &&
                            Boolean(product.groupedItems && product.groupedItems.length > 0);
                          return (
                            <button
                              type="button"
                              data-catalog-add-cart={product.id}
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
                                  e.currentTarget.getBoundingClientRect()
                                );
                              }}
                              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold disabled:opacity-50 rounded-xl whitespace-nowrap cursor-pointer transition-all active:scale-95 ${
                                inCartQty > 0
                                  ? 'bg-slate-950 hover:bg-slate-900 text-white border border-slate-800 shadow-sm'
                                  : 'text-[#0B3B68] glass-capsule'
                              }`}
                            >
                              <ShoppingCart
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  inCartQty > 0 ? 'text-white' : 'text-[#0284C7]'
                                }`}
                              />
                              <span>
                                {isGrouped
                                  ? inCartQty > 0
                                    ? `ຢູ່ໃນກະຕ່າ (${inCartQty})`
                                    : 'ເລືອກສິນຄ້າໃນກຸ່ມ'
                                  : inCartQty > 0
                                  ? `ຢູ່ໃນກະຕ່າ (${inCartQty})`
                                  : t.addToCartBtn}
                              </span>
                            </button>
                          );
                        })()}

                        <button
                          type="button"
                          disabled={isOutOfStock}
                          onClick={() =>
                            onBuyNow(product, product.variants[0], defaultSize)
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold text-white btn-3d-blue disabled:opacity-50 rounded-xl whitespace-nowrap cursor-pointer"
                        >
                          <CreditCardCheckIcon className="w-4 h-4 shrink-0" />
                          <span>{t.buyNowBtn}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {hasMore && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="px-6 py-3 text-sm font-bold text-[#0B3B68] glass-capsule rounded-full cursor-pointer"
                >
                  {t.loadMoreBtn} (+{Math.min(PAGE_SIZE, filteredProducts.length - visibleCount)})
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
