import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gamepad2,
  ShoppingCart,
  Star,
  ArrowUp,
  Video,
  Zap,
} from 'lucide-react';
import { CreditCardCheckIcon } from './ChatAndPayIcons';
import {
  AppLanguage,
  CollectionFilter,
  Product,
  ProductSize,
  ProductVariant,
  PromoAdRecord,
  StoreProfile,
} from '../types/shop';
import {
  TRANSLATIONS,
  getLocalizedCategoryLabel,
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
import { StoreLogoAvatar } from './StoreLogoAvatar';
import { GameTopUpItem } from './GameTopUpBanner';
import {
  BANNER_GAME_PUBG_MOBILE_URL,
  LOGO_GAMING_CATEGORY_URL,
} from '../data/brandLogos';
import { getProductStoreMeta } from '../data/storeReviews';
import { useCurrency } from '../context/CurrencyContext';

const MIN_SLIDE_DISCOUNT_PERCENT = 30;
const MAX_SLIDES_PER_WINDOW = 10;
const ROTATION_INTERVAL_MS = 15 * 60 * 1000;
const HOME_PAGE_SIZE = 20;

const SLIDE_GRADIENTS = [
  'from-[#0284C7] via-[#06B6D4] to-[#2DD4BF]',
  'from-[#0369A1] via-[#0284C7] to-[#38BDF8]',
  'from-[#0E7490] via-[#0891B2] to-[#14B8A6]',
  'from-[#1D4ED8] via-[#0284C7] to-[#06B6D4]',
  'from-[#0F766E] via-[#0D9488] to-[#2DD4BF]',
];

const ROTATION_COPY: Record<
  AppLanguage,
  {
    rotatesEvery15m: (minsLeft: number) => string;
    poolCount: (shown: number, total: number) => string;
  }
> = {
  lo: {
    rotatesEvery15m: (mins) => `ປ່ຽນຮອບທຸກ 15 ນາທີ (${mins} ນາທີ)`,
    poolCount: (shown, total) => `${shown}/${total} ລາຍການ 30%+`,
  },
  th: {
    rotatesEvery15m: (mins) => `เปลี่ยนทุก 15 นาที (อีก ${mins} นาที)`,
    poolCount: (shown, total) => `${shown}/${total} รายการ 30%+`,
  },
  en: {
    rotatesEvery15m: (mins) => `Rotates every 15m (${mins}m left)`,
    poolCount: (shown, total) => `${shown}/${total} deals 30%+`,
  },
  zh: {
    rotatesEvery15m: (mins) => `每15分钟轮换（剩${mins}分钟）`,
    poolCount: (shown, total) => `${shown}/${total} 件30%+特惠`,
  },
};

function isStorePromoActiveToday(store: StoreProfile, todayKey: string): boolean {
  const promo = store.promotion;
  if (!promo || !promo.discountPercent || promo.discountPercent <= 0) return false;
  if (promo.startDate && todayKey < promo.startDate) return false;
  if (promo.endDate && todayKey > promo.endDate) return false;
  return true;
}

interface EligiblePromoCandidate {
  product: Product;
  storeName: string;
  storeId: string;
  effectiveDiscount: number;
  promoLabel: string;
}

function interleaveEligibleByCategory(
  items: EligiblePromoCandidate[]
): EligiblePromoCandidate[] {
  const byCategory = new Map<string, EligiblePromoCandidate[]>();
  items.forEach((item) => {
    const bucket = byCategory.get(item.product.category) || [];
    bucket.push(item);
    byCategory.set(item.product.category, bucket);
  });

  const categoryQueues = Array.from(byCategory.values()).map((bucket) => {
    const sorted = [...bucket].sort((a, b) => {
      if (b.effectiveDiscount !== a.effectiveDiscount) {
        return b.effectiveDiscount - a.effectiveDiscount;
      }
      return a.product.id.localeCompare(b.product.id);
    });
    const byStore = new Map<string, EligiblePromoCandidate[]>();
    sorted.forEach((it) => {
      const list = byStore.get(it.storeId) || [];
      list.push(it);
      byStore.set(it.storeId, list);
    });
    const storeQueues = Array.from(byStore.values());
    const spread: EligiblePromoCandidate[] = [];
    let added = true;
    while (added) {
      added = false;
      for (const q of storeQueues) {
        const next = q.shift();
        if (next) {
          spread.push(next);
          added = true;
        }
      }
    }
    return spread;
  });

  const interleaved: EligiblePromoCandidate[] = [];
  let hasMore = true;
  while (hasMore) {
    hasMore = false;
    for (const q of categoryQueues) {
      const next = q.shift();
      if (next) {
        interleaved.push(next);
        hasMore = true;
      }
    }
  }
  return interleaved;
}

interface PostLoginHomeViewProps {
  products: Product[];
  stores: StoreProfile[];
  gameTopUps?: GameTopUpItem[];
  generalBannerAds?: PromoAdRecord[];
  gameBannerAds?: PromoAdRecord[];
  language: AppLanguage;
  couponClaimed: boolean;
  couponUsed: boolean;
  onClaimCoupon: () => void;
  onSelectCollectionShortcut: (collection: CollectionFilter) => void;
  onSelectGameTopUp: (game: GameTopUpItem) => void;
  onOpenGameTopUpHub?: () => void;
  onViewAllProducts: () => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (
    product: Product,
    variant: ProductVariant,
    selectedSize?: ProductSize,
    sourceRect?: DOMRect,
    selectedBrand?: string
  ) => void;
  onBuyNow: (
    product: Product,
    variant: ProductVariant,
    selectedSize?: ProductSize,
    selectedBrand?: string
  ) => void;
  cartQuantityByProductId?: Record<string, number>;
}

export const PostLoginHomeView: React.FC<PostLoginHomeViewProps> = ({
  products,
  stores,
  gameTopUps,
  generalBannerAds = [],
  gameBannerAds = [],
  language,
  couponClaimed,
  couponUsed,
  onClaimCoupon,
  onSelectCollectionShortcut,
  onSelectGameTopUp,
  onOpenGameTopUpHub,
  onViewAllProducts,
  onSelectProduct,
  onQuickAdd,
  onBuyNow,
  cartQuantityByProductId = {},
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [isPaused, setIsPaused] = useState(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartXRef = useRef<number | null>(null);
  const dragStartYRef = useRef<number | null>(null);
  const isHorizontalSwipeRef = useRef<boolean | null>(null);
  const didSwipeRef = useRef<boolean>(false);
  const [visibleFeedCount, setVisibleFeedCount] = useState<number>(HOME_PAGE_SIZE);
  const [showScrollUpMenu, setShowScrollUpMenu] = useState(false);
  const lastScrollYRef = useRef<number>(0);
  // Stable per-visit random seed so admin-created stores & products mix randomly on Home
  const [mixSeed] = useState<number>(() => Math.floor(Math.random() * 10_000));
  const t = TRANSLATIONS[language];
  const rotCopy = ROTATION_COPY[language] || ROTATION_COPY.lo;
  const { formatPrice } = useCurrency();

  useEffect(() => {
    const ticker = window.setInterval(() => {
      setNowMs(Date.now());
    }, 10_000);
    return () => window.clearInterval(ticker);
  }, []);

  const rotationSlotIndex = Math.floor(nowMs / ROTATION_INTERVAL_MS);
  const minutesUntilNextSlot = Math.max(
    1,
    Math.ceil(((rotationSlotIndex + 1) * ROTATION_INTERVAL_MS - nowMs) / 60_000)
  );
  const todayKey = useMemo(
    () => new Date(nowMs).toISOString().slice(0, 10),
    [nowMs]
  );

  useEffect(() => {
    setActiveSlide(0);
  }, [rotationSlotIndex]);

  useEffect(() => {
    let rafId: number | null = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const currentY = window.scrollY;
        const lastY = lastScrollYRef.current;

        if (currentY <= 320) {
          setShowScrollUpMenu((prev) => (prev ? false : prev));
        } else if (currentY < lastY - 28 && currentY > 380) {
          setShowScrollUpMenu((prev) => (prev ? prev : true));
        } else if (currentY > lastY + 28) {
          setShowScrollUpMenu((prev) => (prev ? false : prev));
        }

        if (Math.abs(currentY - lastY) >= 20 || currentY <= 320) {
          lastScrollYRef.current = currentY;
        }
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const eligible30Pool = useMemo(() => {
    const candidates: EligiblePromoCandidate[] = [];

    for (const product of products) {
      const storeMeta = getProductStoreMeta(product, language, stores);
      const storePromoActive = isStorePromoActiveToday(storeMeta.store, todayKey);
      const storeDiscount = storePromoActive
        ? storeMeta.store.promotion?.discountPercent || 0
        : 0;
      const productDiscount = product.discountPercent || 0;
      const effectiveDiscount = Math.max(productDiscount, storeDiscount);

      if (effectiveDiscount >= MIN_SLIDE_DISCOUNT_PERCENT) {
        const promoLabel =
          storeDiscount >= productDiscount && storeMeta.store.promotion?.title
            ? storeMeta.store.promotion.title
            : getLocalizedProductPromotion(product, language);

        candidates.push({
          product,
          storeName: storeMeta.storeName,
          storeId: storeMeta.store.id,
          effectiveDiscount,
          promoLabel,
        });
      }
    }

    return interleaveEligibleByCategory(candidates);
  }, [products, stores, language, todayKey]);

  // Active General & Game Top-Up Banner Ads (shown together inside the main Ad Banner)
  const activeGeneralBannerAds = useMemo(
    () =>
      generalBannerAds.filter(
        (ad) =>
          ad.adType === 'banner' &&
          ad.shopType === 'general' &&
          ad.expiresAt > nowMs
      ),
    [generalBannerAds, nowMs]
  );

  const activeGameBannerAds = useMemo(
    () =>
      gameBannerAds.filter(
        (ad) =>
          ad.adType === 'banner' &&
          ad.shopType === 'game_topup' &&
          ad.expiresAt > nowMs
      ),
    [gameBannerAds, nowMs]
  );

  const gameTopUpStores = useMemo(
    () => (stores || []).filter((s) => s.shopType === 'game_topup'),
    [stores]
  );

  const isAuto30Mode =
    activeGeneralBannerAds.length > 0 ||
    activeGameBannerAds.length > 0 ||
    eligible30Pool.length > 0;

  interface HeroPromoSlide {
    id: string;
    kind: 'product' | 'game_topup';
    badge: string;
    title: string;
    subtitle: string;
    gradient: string;
    product?: Product;
    game?: GameTopUpItem;
    customBannerImageUrl?: string;
    bgImageUrl?: string;
    storeLogoUrl?: string;
    storeName?: string;
    gameThumbUrl?: string;
    effectiveDiscount?: number;
    isCouponSlide: boolean;
  }

  const promoSlides = useMemo<HeroPromoSlide[]>(() => {
    const allStoresById = new Map((stores || []).map((s) => [s.id, s]));
    const storeById = new Map(gameTopUpStores.map((s) => [s.id, s]));
    const activeGames = (gameTopUps || []).filter((g) => !g.paused);

    // Build Game Top-Up Ad Banner slides (prioritize published Game Top-Up Banner Ads,
    // otherwise feature Game Top-Up shops that have banners)
    const gameAdSlides: HeroPromoSlide[] =
      activeGameBannerAds.length > 0
        ? activeGameBannerAds.map((ad, idx) => {
            const matchedGame = activeGames.find((g) => g.id === ad.itemId);
            const linkedStore = storeById.get(ad.storeId);
            const resolvedGame: GameTopUpItem = matchedGame
              ? {
                  ...matchedGame,
                  storeName: ad.storeName || matchedGame.storeName,
                  storeLogoUrl:
                    linkedStore?.logoUrl || ad.storeLogoUrl || matchedGame.storeLogoUrl,
                }
              : {
                  id: `ad-banner-${ad.id}`,
                  name: ad.itemName,
                  currencyName:
                    language === 'en'
                      ? 'Game Top-Up Promo'
                      : language === 'th'
                      ? 'โปรเติมเกม'
                      : language === 'zh'
                      ? '游戏充值特惠'
                      : 'ໂປຣເຕີມເກມ',
                  discountBadge: ad.discountPercent > 0 ? `-${ad.discountPercent}%` : '',
                  headline: ad.itemName,
                  subtitle: `${ad.storeName}`,
                  image: ad.imageUrl || linkedStore?.bannerUrl || BANNER_GAME_PUBG_MOBILE_URL,
                  logoUrl: linkedStore?.logoUrl || ad.storeLogoUrl || LOGO_GAMING_CATEGORY_URL,
                  gradient: 'from-[#0F172A] via-[#1E3A8A] to-[#0284C7]',
                  accentColor: 'text-cyan-200',
                  storeId: ad.storeId,
                  storeName: ad.storeName,
                  storeLogoUrl: linkedStore?.logoUrl || ad.storeLogoUrl,
                };
            return {
              id: `game-banner-ad-${rotationSlotIndex}-${ad.id}`,
              kind: 'game_topup',
              badge: ad.storeName || resolvedGame.name,
              title: ad.itemName || resolvedGame.headline,
              subtitle:
                language === 'en'
                  ? `Game Top-Up · ${ad.storeName}`
                  : language === 'th'
                  ? `ร้านเติมเกม · ${ad.storeName}`
                  : language === 'zh'
                  ? `游戏充值店 · ${ad.storeName}`
                  : `ຮ້ານເຕີມເກມ · ${ad.storeName}`,
              gradient: SLIDE_GRADIENTS[(idx + 3) % SLIDE_GRADIENTS.length],
              game: resolvedGame,
              bgImageUrl:
                ad.storeBannerUrl || linkedStore?.bannerUrl || ad.imageUrl || resolvedGame.image,
              storeLogoUrl: linkedStore?.logoUrl || ad.storeLogoUrl || resolvedGame.storeLogoUrl,
              storeName: ad.storeName || linkedStore?.name,
              gameThumbUrl:
                ad.imageUrl || resolvedGame.image || resolvedGame.logoUrl || LOGO_GAMING_CATEGORY_URL,
              effectiveDiscount: ad.discountPercent,
              isCouponSlide: false,
            };
          })
        : gameTopUpStores.slice(0, 3).map((shop, idx) => {
            const firstShopGame = activeGames.find((g) => g.storeId === shop.id);
            const syntheticGame: GameTopUpItem = firstShopGame || {
              id: `shop-banner-${shop.id}`,
              name: shop.name,
              currencyName:
                language === 'en'
                  ? 'Game Top-Up / Diamonds / Coupons'
                  : language === 'th'
                  ? 'เติมเกม / เพชร / คูปอง'
                  : language === 'zh'
                  ? '游戏充值 / 钻石 / 点券'
                  : 'ເຕີມເກມ / ເພັດ / ຄູປອງ',
              discountBadge: shop.shopCode || 'Game Top-Up',
              headline:
                language === 'en'
                  ? `${shop.name} · Online Game Top-Up`
                  : language === 'th'
                  ? `${shop.name} · รับเติมเกมออนไลน์`
                  : language === 'zh'
                  ? `${shop.name} · 在线游戏充值`
                  : `${shop.name} · ຮັບເຕີມເກມອອນລາຍ`,
              subtitle:
                language === 'en'
                  ? `Direct ID top-up with ${shop.name}`
                  : language === 'th'
                  ? `เติมเพชรและคูปองเข้าไอดีโดยตรงกับ ${shop.name}`
                  : language === 'zh'
                  ? `${shop.name} 账号直充，快速到账`
                  : `ເຕີມເພັດ ແລະ ຄູປອງເຂົ້າໄອດີໂດຍກົງກັບຮ້ານ ${shop.name}`,
              image: shop.bannerUrl || BANNER_GAME_PUBG_MOBILE_URL,
              logoUrl: shop.logoUrl || LOGO_GAMING_CATEGORY_URL,
              gradient: 'from-[#0F172A] via-[#1E3A8A] to-[#0284C7]',
              accentColor: 'text-cyan-200',
              storeId: shop.id,
              storeName: shop.name,
              storeLogoUrl: shop.logoUrl,
            };
            return {
              id: `game-shop-ad-${rotationSlotIndex}-${shop.id}`,
              kind: 'game_topup',
              badge: shop.shopCode ? `${shop.name} · ${shop.shopCode}` : shop.name,
              title: syntheticGame.headline,
              subtitle: syntheticGame.subtitle,
              gradient: 'from-[#0F172A] via-[#1E3A8A] to-[#0284C7]',
              game: firstShopGame || undefined,
              bgImageUrl: shop.bannerUrl || firstShopGame?.image || BANNER_GAME_PUBG_MOBILE_URL,
              storeLogoUrl: shop.logoUrl,
              storeName: shop.name,
              gameThumbUrl: firstShopGame?.image || firstShopGame?.logoUrl || shop.logoUrl || LOGO_GAMING_CATEGORY_URL,
              isCouponSlide: false,
            };
          });

    const mergeWithGameAds = (generalSlides: HeroPromoSlide[]): HeroPromoSlide[] => {
      if (gameAdSlides.length === 0) return generalSlides.slice(0, MAX_SLIDES_PER_WINDOW);
      const merged: HeroPromoSlide[] = [];
      let gIdx = 0;
      let gmIdx = 0;
      while (
        merged.length < MAX_SLIDES_PER_WINDOW &&
        (gIdx < generalSlides.length || gmIdx < gameAdSlides.length)
      ) {
        if (gIdx < generalSlides.length) merged.push(generalSlides[gIdx++]);
        if (gIdx < generalSlides.length && merged.length < MAX_SLIDES_PER_WINDOW) {
          merged.push(generalSlides[gIdx++]);
        }
        if (gmIdx < gameAdSlides.length && merged.length < MAX_SLIDES_PER_WINDOW) {
          merged.push(gameAdSlides[gmIdx++]);
        }
      }
      return merged;
    };

    // 1. Prioritize real-time published Banner Ads (General + Game Top-Up)
    if (activeGeneralBannerAds.length > 0 || activeGameBannerAds.length > 0) {
      const shuffled = [...activeGeneralBannerAds];
      let seed = (rotationSlotIndex * 37 + 11) % 2147483647;
      if (seed <= 0) seed += 2147483646;
      for (let i = shuffled.length - 1; i > 0; i--) {
        seed = (seed * 16807) % 2147483647;
        const j = seed % (i + 1);
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      const genSlides: HeroPromoSlide[] = shuffled
        .slice(0, MAX_SLIDES_PER_WINDOW)
        .map((ad, idx) => {
          const matchedProduct =
            products.find((p) => p.id === ad.itemId) || products[0];
          const linkedStore = allStoresById.get(ad.storeId);
          return {
            id: `general-banner-ad-${rotationSlotIndex}-${ad.id}`,
            kind: 'product',
            badge: `${ad.storeName}`,
            title: ad.itemName,
            subtitle: matchedProduct
              ? `${formatPrice(matchedProduct.price)} · ${ad.stock}`
              : `${formatPrice(ad.itemPrice)} · ${ad.stock}`,
            gradient: SLIDE_GRADIENTS[idx % SLIDE_GRADIENTS.length],
            product: matchedProduct,
            customBannerImageUrl: ad.imageUrl,
            bgImageUrl: ad.storeBannerUrl || linkedStore?.bannerUrl || undefined,
            storeLogoUrl: linkedStore?.logoUrl || ad.storeLogoUrl || undefined,
            storeName: ad.storeName || linkedStore?.name,
            effectiveDiscount: ad.discountPercent,
            isCouponSlide: false,
          };
        });
      return mergeWithGameAds(genSlides);
    }

    if (eligible30Pool.length > 0) {
      const total = eligible30Pool.length;
      const batchSize = Math.min(MAX_SLIDES_PER_WINDOW, total);
      // Randomize endlessly every 15 minutes
      const shuffledPool = [...eligible30Pool];
      let seed = (rotationSlotIndex * 29 + 17) % 2147483647;
      if (seed <= 0) seed += 2147483646;
      for (let i = shuffledPool.length - 1; i > 0; i--) {
        seed = (seed * 16807) % 2147483647;
        const j = seed % (i + 1);
        [shuffledPool[i], shuffledPool[j]] = [shuffledPool[j], shuffledPool[i]];
      }

      const selectedBatch = shuffledPool.slice(0, batchSize);

      const genSlides: HeroPromoSlide[] = selectedBatch.map((entry, idx) => {
        const catLabel = getLocalizedCategoryLabel(
          entry.product.category,
          language,
          entry.product.categoryLabel
        );
        const linkedStore = allStoresById.get(entry.storeId);
        return {
          id: `promo30-slot${rotationSlotIndex}-${entry.product.id}`,
          kind: 'product',
          badge: `${entry.storeName} · ${catLabel}`,
          title: getLocalizedProductName(entry.product, language),
          subtitle: `${formatPrice(entry.product.price)}${
            entry.promoLabel ? ` · ${entry.promoLabel}` : ''
          }`,
          gradient: SLIDE_GRADIENTS[idx % SLIDE_GRADIENTS.length],
          product: entry.product,
          customBannerImageUrl: entry.product.bannerImageUrl,
          bgImageUrl: linkedStore?.bannerUrl || undefined,
          storeLogoUrl: linkedStore?.logoUrl || undefined,
          storeName: entry.storeName,
          effectiveDiscount: entry.effectiveDiscount,
          isCouponSlide: false,
        };
      });
      return mergeWithGameAds(genSlides);
    }

    const promoList = products.filter((p) => (p.discountPercent || 0) > 0);
    const bogoList = products.filter((p) => p.isBuyOneGetOne);
    const p1 = promoList[0] || products[0];
    const p2 = promoList[1] || products[1] || products[0];
    const p3 = bogoList[0] || promoList[2] || products[0];

    const fallbackSlides: HeroPromoSlide[] = [
      {
        id: 'slide-1',
        kind: 'product',
        badge: t.promoSlide1Badge,
        title: t.promoSlide1Title,
        subtitle: p1
          ? `${getLocalizedProductName(p1, language)} · ${formatPrice(p1.price)}`
          : '',
        gradient: SLIDE_GRADIENTS[0],
        product: p1,
        effectiveDiscount: p1?.discountPercent,
        isCouponSlide: true,
      },
      {
        id: 'slide-2',
        kind: 'product',
        badge: p2?.discountPercent
          ? `${t.promoSlide2BadgePrefix} -${p2.discountPercent}%`
          : t.colBestSeller,
        title: p2 ? getLocalizedProductName(p2, language) : 'Mini Shop',
        subtitle: p2
          ? `${formatPrice(p2.price)} · ${getLocalizedProductPromotion(p2, language)}`
          : '',
        gradient: SLIDE_GRADIENTS[1],
        product: p2,
        effectiveDiscount: p2?.discountPercent,
        isCouponSlide: false,
      },
      {
        id: 'slide-3',
        kind: 'product',
        badge: t.promoSlide3Badge,
        title: p3 ? getLocalizedProductName(p3, language) : 'Buy 1 Get 1',
        subtitle: p3 ? `${formatPrice(p3.price)} · ${t.bogoPromoLabel}` : '',
        gradient: SLIDE_GRADIENTS[2],
        product: p3,
        effectiveDiscount: p3?.discountPercent,
        isCouponSlide: false,
      },
    ];
    return mergeWithGameAds(fallbackSlides);
  }, [
    activeGeneralBannerAds,
    activeGameBannerAds,
    stores,
    gameTopUpStores,
    gameTopUps,
    eligible30Pool,
    rotationSlotIndex,
    products,
    language,
    t,
    formatPrice,
  ]);

  const safeActiveSlide =
    promoSlides.length > 0 ? activeSlide % promoSlides.length : 0;

  useEffect(() => {
    if (isPaused || isDragging || promoSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % promoSlides.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [isPaused, isDragging, promoSlides.length]);

  const beginSwipe = (clientX: number, clientY: number) => {
    dragStartXRef.current = clientX;
    dragStartYRef.current = clientY;
    isHorizontalSwipeRef.current = null;
    didSwipeRef.current = false;
    setIsDragging(true);
    setDragOffsetPx(0);
  };

  const moveSwipe = (clientX: number, clientY: number) => {
    if (dragStartXRef.current === null || dragStartYRef.current === null) return;
    const dx = clientX - dragStartXRef.current;
    const dy = clientY - dragStartYRef.current;

    if (isHorizontalSwipeRef.current === null) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      isHorizontalSwipeRef.current = Math.abs(dx) >= Math.abs(dy);
    }

    if (isHorizontalSwipeRef.current) {
      setDragOffsetPx(dx);
      if (Math.abs(dx) > 10) {
        didSwipeRef.current = true;
      }
    }
  };

  const endSwipe = () => {
    if (dragStartXRef.current === null) return;
    const threshold = 42;
    if (isHorizontalSwipeRef.current && promoSlides.length > 0) {
      if (dragOffsetPx <= -threshold) {
        setActiveSlide((prev) => (prev + 1) % promoSlides.length);
      } else if (dragOffsetPx >= threshold) {
        setActiveSlide(
          (prev) => (prev - 1 + promoSlides.length) % promoSlides.length
        );
      }
    }
    dragStartXRef.current = null;
    dragStartYRef.current = null;
    isHorizontalSwipeRef.current = null;
    setIsDragging(false);
    setDragOffsetPx(0);
  };

  const shortcuts: Array<{
    id: CollectionFilter;
    label: string;
    accentBg: string;
    Logo: React.FC<{ className?: string }>;
  }> = [
    {
      id: 'promotion',
      label: t.colPromo,
      accentBg: 'hover:bg-rose-50/50 hover:border-rose-200',
      Logo: PromoCollectionLogo,
    },
    {
      id: 'best-seller',
      label: t.colBestSeller,
      accentBg: 'hover:bg-amber-50/50 hover:border-amber-200',
      Logo: BestSellerCollectionLogo,
    },
    {
      id: 'trending',
      label: t.colTrending,
      accentBg: 'hover:bg-sky-50/70 hover:border-sky-300',
      Logo: TrendingCollectionLogo,
    },
    {
      id: 'new-arrival',
      label: t.colNewArrival,
      accentBg: 'hover:bg-emerald-50/50 hover:border-emerald-200',
      Logo: NewArrivalCollectionLogo,
    },
  ];

  // Filter + deduplicate by ID + randomly intersperse Admin-created stores & products across Home
  // Strictly exclude any game_topup shop items from the general home product feed
  const displayedFeed = useMemo(() => {
    const gameTopUpStoreIds = new Set(
      stores.filter((s) => s.shopType === 'game_topup').map((s) => s.id)
    );
    const customStoreIds = new Set(
      stores
        .filter((s) => s.isCustom && s.shopType !== 'game_topup')
        .map((s) => s.id)
    );
    const seen = new Set<string>();
    const base = products.filter((p) => {
      if (p.paused) return false;
      if (p.storeId && gameTopUpStoreIds.has(p.storeId)) return false;
      if (seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });

    const adminItems = base.filter(
      (p) => p.isAdminCreated || (p.storeId && customStoreIds.has(p.storeId))
    );
    const regularItems = base.filter(
      (p) => !(p.isAdminCreated || (p.storeId && customStoreIds.has(p.storeId)))
    );

    if (adminItems.length === 0) return regularItems;

    // Insert admin-created items at pseudo-random positions near top & throughout feed
    const mixed = [...regularItems];
    adminItems.forEach((item, idx) => {
      const slot = Math.min(
        mixed.length,
        ((mixSeed + idx * 7 + item.id.length * 3) % Math.max(4, Math.min(mixed.length + 1, 24)))
      );
      mixed.splice(slot, 0, item);
    });
    return mixed;
  }, [products, stores, mixSeed]);

  return (
    <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-4 pb-12 space-y-6">
      {/* Scroll-Up Floating Quick Choices Bar (Category list removed from Home to avoid clutter) */}
      <div
        aria-hidden={!showScrollUpMenu}
        className={`fixed top-16 left-0 right-0 z-25 bg-white/96 md:backdrop-blur-md border-b border-sky-200 shadow-md transition-all duration-250 ease-out ${
          showScrollUpMenu
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : '-translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <div className="w-full max-w-none px-3 sm:px-6 lg:px-8 xl:px-10 py-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {shortcuts.map(({ id, label, Logo }) => (
              <button
                key={`float-${id}`}
                type="button"
                onClick={() => onSelectCollectionShortcut(id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-sky-50/90 hover:bg-sky-100 border border-sky-200 text-[11px] sm:text-xs font-bold text-sky-900 whitespace-nowrap shrink-0 transition-colors"
              >
                <Logo className="h-4 w-auto max-w-[26px] shrink-0" />
                <span>{label}</span>
              </button>
            ))}

            {onOpenGameTopUpHub && (
              <button
                type="button"
                onClick={onOpenGameTopUpHub}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-indigo-50/90 hover:bg-indigo-100 border border-indigo-200 text-[11px] sm:text-xs font-bold text-indigo-950 whitespace-nowrap shrink-0 transition-colors"
              >
                <img
                  src={LOGO_GAMING_CATEGORY_URL}
                  alt="ເຕີມເກມ"
                  className="h-4 w-auto max-w-[24px] object-contain shrink-0"
                />
                <span>
                  {language === 'en'
                    ? 'Game Top-Up'
                    : language === 'th'
                    ? 'เติมเกม'
                    : language === 'zh'
                    ? '游戏充值'
                    : 'ເຕີມເກມ'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              <ArrowUp className="w-3.5 h-3.5 shrink-0" />
              <span>{t.backToTopLabel}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Store Promotion Carousel */}
      <section
        aria-label={t.colPromo}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => {
          setIsPaused(false);
          if (isDragging) endSwipe();
        }}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={() => setIsPaused(false)}
        onTouchStart={(e) => {
          const touch = e.touches[0];
          if (touch) beginSwipe(touch.clientX, touch.clientY);
        }}
        onTouchMove={(e) => {
          const touch = e.touches[0];
          if (touch) moveSwipe(touch.clientX, touch.clientY);
        }}
        onTouchEnd={endSwipe}
        onTouchCancel={endSwipe}
        onMouseDown={(e) => {
          if (e.button !== 0) return;
          beginSwipe(e.clientX, e.clientY);
        }}
        onMouseMove={(e) => {
          if (isDragging) moveSwipe(e.clientX, e.clientY);
        }}
        onMouseUp={endSwipe}
        onClickCapture={(e) => {
          if (didSwipeRef.current) {
            e.preventDefault();
            e.stopPropagation();
            didSwipeRef.current = false;
          }
        }}
        className="relative rounded-3xl overflow-hidden shadow-[0_22px_48px_-14px_rgba(2,132,199,0.42)] border border-white/80 select-none touch-pan-y cursor-grab active:cursor-grabbing"
      >
        {isAuto30Mode && (
          <div className="absolute top-3 right-3 sm:top-4 sm:right-5 z-20 inline-flex items-center gap-1.5 rounded-lg bg-slate-950/35 backdrop-blur-xs px-2.5 py-1 text-[10px] sm:text-[11px] font-medium text-white/95 font-mono-tabular">
            <Clock className="w-3 h-3 shrink-0 text-sky-200" />
            <span>
              {safeActiveSlide + 1}/{promoSlides.length}
            </span>
            <span aria-hidden="true" className="text-white/50">
              ·
            </span>
            <span className="hidden sm:inline">
              {rotCopy.rotatesEvery15m(minutesUntilNextSlot)}
            </span>
            <span className="sm:hidden">{minutesUntilNextSlot}m</span>
            {eligible30Pool.length > MAX_SLIDES_PER_WINDOW && (
              <>
                <span aria-hidden="true" className="text-white/50 hidden md:inline">
                  ·
                </span>
                <span className="hidden md:inline text-sky-100">
                  {rotCopy.poolCount(promoSlides.length, eligible30Pool.length)}
                </span>
              </>
            )}
          </div>
        )}

        <div
          className={`flex will-change-transform ${
            isDragging
              ? 'transition-none'
              : 'transition-transform duration-500 ease-out'
          }`}
          style={{
            transform: `translate3d(calc(-${safeActiveSlide * 100}% + ${dragOffsetPx}px), 0, 0)`,
          }}
        >
          {promoSlides.map((slide) => (
            <div
              key={slide.id}
              className={`w-full shrink-0 h-[275px] sm:h-[310px] flex items-center bg-gradient-to-br ${slide.gradient} px-5 py-6 pb-9 sm:px-8 sm:py-8 sm:pb-10 text-white relative overflow-hidden`}
            >
              {slide.bgImageUrl?.trim() && (
                <>
                  <img
                    src={slide.bgImageUrl.trim()}
                    alt={slide.title}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/62 to-slate-950/32 pointer-events-none" />
                </>
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -bottom-12 w-48 h-48 rounded-full bg-white/15 blur-xl"
              />

              <div className="relative z-10 w-full flex items-center justify-between gap-4 sm:gap-8">
                <div className="space-y-2.5 sm:space-y-3 flex-1 min-w-0">
                  <div className="inline-flex items-center gap-2 flex-wrap">
                    {slide.storeLogoUrl?.trim() && (
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl ms-logo-box ms-logo-box-banner p-1 flex items-center justify-center shrink-0">
                        <img
                          src={slide.storeLogoUrl.trim()}
                          alt={slide.storeName || slide.badge}
                          className="w-full h-full object-contain ms-transparent-logo"
                        />
                      </div>
                    )}
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/20 backdrop-blur-xs px-3 py-1 text-[11px] sm:text-xs font-medium text-white max-w-full truncate">
                      {slide.kind === 'game_topup' && (
                        <Gamepad2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      )}
                      <span className="truncate">{slide.badge}</span>
                    </span>
                    {slide.effectiveDiscount && slide.effectiveDiscount > 0 && (
                      <RedDiscountBadge
                        discountPercent={slide.effectiveDiscount}
                        size="sm"
                      />
                    )}
                    {slide.product?.isBuyOneGetOne && (
                      <span className="rounded-lg bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        {t.bogoBadge}
                      </span>
                    )}
                  </div>

                  <h1
                    className="font-display text-xl sm:text-3xl font-bold tracking-tight leading-snug line-clamp-2 drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
                    style={{ textWrap: 'balance' }}
                  >
                    {slide.title}
                  </h1>

                  <p className="text-xs sm:text-sm text-white/90 leading-relaxed line-clamp-2">
                    {slide.subtitle}
                  </p>

                  <div className="pt-1 flex flex-wrap items-center gap-2.5">
                    {slide.kind === 'game_topup' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            if (slide.game) {
                              onSelectGameTopUp(slide.game);
                            } else {
                              onOpenGameTopUpHub?.();
                            }
                          }}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-full bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 text-slate-950 text-xs sm:text-sm font-extrabold shadow-[0_8px_18px_-4px_rgba(10,37,64,0.35)] transition-all hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
                        >
                          <Zap className="w-3.5 h-3.5 fill-slate-950 shrink-0" />
                          <span>
                            {language === 'en'
                              ? 'Top Up Now'
                              : language === 'th'
                              ? 'เติมทันที'
                              : language === 'zh'
                              ? '立即充值'
                              : 'ເຕີມທັນທີ'}
                          </span>
                        </button>
                        {onOpenGameTopUpHub && (
                          <button
                            type="button"
                            onClick={onOpenGameTopUpHub}
                            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/40 text-white text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer"
                          >
                            <span>
                              {language === 'en'
                                ? 'All Top-Up Shops'
                                : language === 'th'
                                ? 'ดูร้านเติมเกมทั้งหมด'
                                : language === 'zh'
                                ? '全部充值店铺'
                                : 'ຮ້ານເຕີມເກມທັງໝົດ'}
                            </span>
                          </button>
                        )}
                      </>
                    ) : slide.isCouponSlide ? (
                      <button
                        type="button"
                        onClick={onClaimCoupon}
                        className="min-h-[40px] inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full bg-white/95 hover:bg-white text-[#0A2540] text-xs sm:text-sm font-bold shadow-[0_8px_18px_-4px_rgba(10,37,64,0.28),inset_0_1px_0_rgba(255,255,255,1)] transition-all hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
                      >
                        {couponUsed ? (
                          <>
                            <Check className="w-4 h-4 shrink-0" />
                            <span>{t.couponUsedBtn}</span>
                          </>
                        ) : couponClaimed ? (
                          <>
                            <Check className="w-4 h-4 shrink-0" />
                            <span>{t.couponClaimedBtn}</span>
                          </>
                        ) : (
                          <span>{t.claimCouponBtn}</span>
                        )}
                      </button>
                    ) : (
                      slide.product && (
                        <>
                          <button
                            type="button"
                            onClick={() => onSelectProduct(slide.product!)}
                            className="min-h-[40px] inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full bg-white/95 hover:bg-white text-[#0A2540] text-xs sm:text-sm font-bold shadow-[0_8px_18px_-4px_rgba(10,37,64,0.28),inset_0_1px_0_rgba(255,255,255,1)] transition-all hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
                          >
                            <span>{t.viewPromoBtn}</span>
                          </button>
                          <button
                            type="button"
                            disabled={slide.product.stock <= 0}
                            onClick={(e) =>
                              onQuickAdd(
                                slide.product!,
                                slide.product!.variants[0],
                                slide.product!.sizes?.[1] ||
                                  slide.product!.sizes?.[0],
                                e.currentTarget.getBoundingClientRect(),
                                slide.product!.brandOptions?.[0]
                              )
                            }
                            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/22 hover:bg-white/32 backdrop-blur-md border border-white/40 text-white text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer"
                          >
                            <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
                            <span>{t.addToCartBtn}</span>
                          </button>
                        </>
                      )
                    )}
                  </div>
                </div>

                {slide.kind === 'game_topup' ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (slide.game) {
                        onSelectGameTopUp(slide.game);
                      } else {
                        onOpenGameTopUpHub?.();
                      }
                    }}
                    className="relative w-24 h-24 sm:w-40 sm:h-40 rounded-2xl bg-slate-900/85 border-2 border-white/60 p-1.5 shadow-xl shrink-0 overflow-hidden hover:scale-[1.02] transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
                    aria-label={slide.title}
                  >
                    <img
                      src={slide.gameThumbUrl || LOGO_GAMING_CATEGORY_URL}
                      alt={slide.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-contain rounded-xl"
                    />
                  </button>
                ) : (
                  slide.product && (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelectProduct(slide.product!)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectProduct(slide.product!);
                        }
                      }}
                      className="relative w-24 h-24 sm:w-40 sm:h-40 rounded-2xl bg-white/95 p-1.5 shadow-lg shrink-0 overflow-hidden hover:scale-[1.02] transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
                      aria-label={getLocalizedProductName(slide.product, language)}
                    >
                      {'customBannerImageUrl' in slide &&
                      typeof slide.customBannerImageUrl === 'string' &&
                      slide.customBannerImageUrl.trim() ? (
                        <img
                          src={slide.customBannerImageUrl.trim()}
                          alt={slide.title}
                          className="w-full h-full object-cover rounded-xl"
                        />
                      ) : (
                        <ProductMediaBox
                          product={slide.product}
                          language={language}
                          className="h-full rounded-xl"
                        />
                      )}
                    </div>
                  )
                )}
              </div>
            </div>
          ))}
        </div>

        {promoSlides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setActiveSlide(
                  (prev) => (prev - 1 + promoSlides.length) % promoSlides.length
                )
              }
              aria-label="Prev"
              className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/20 hover:bg-black/35 text-white items-center justify-center transition-colors z-20"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveSlide((prev) => (prev + 1) % promoSlides.length)
              }
              aria-label="Next"
              className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/20 hover:bg-black/35 text-white items-center justify-center transition-colors z-20"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20 max-w-[90%]">
              {promoSlides.map((slide, idx) => {
                const isActive = idx === safeActiveSlide;
                const compact = promoSlides.length > 5;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`rounded-full transition-colors ${
                      compact ? 'h-1.5 w-3' : 'h-2 w-4'
                    } ${
                      isActive
                        ? 'bg-white'
                        : 'bg-white/40 hover:bg-white/75'
                    }`}
                  />
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* 5 Featured Collection & Game Top-Up Shortcuts */}
      <section aria-label={t.colPromo}>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-4">
          {shortcuts.map(({ id, label, accentBg, Logo }) => (
            <button
              key={id}
              type="button"
              onClick={() => onSelectCollectionShortcut(id)}
              className={`group glass-card rounded-3xl py-3.5 px-3 sm:py-4 sm:px-4 flex flex-col items-center justify-center gap-2 hover:-translate-y-0.5 transition-all duration-200 min-h-[104px] sm:min-h-[116px] cursor-pointer ${accentBg}`}
            >
              <span className="h-14 sm:h-16 w-full flex items-center justify-center">
                <Logo className="h-12 sm:h-14 w-auto max-w-[118px] sm:max-w-[132px] drop-shadow-[0_6px_10px_rgba(15,23,42,0.14)] transition-transform duration-200 group-hover:scale-105" />
              </span>
              <span className="text-xs sm:text-sm font-bold text-[#0A2540] whitespace-nowrap">
                {label}
              </span>
            </button>
          ))}

          {/* 5th Category Shortcut: Game Top-Up ("ເຕີມເກມ") */}
          <button
            type="button"
            onClick={() => onOpenGameTopUpHub?.()}
            className="group col-span-2 sm:col-span-1 glass-card rounded-3xl py-3.5 px-3 sm:py-4 sm:px-4 flex flex-col items-center justify-center gap-2 hover:-translate-y-0.5 hover:bg-indigo-50/60 hover:border-indigo-300 transition-all duration-200 min-h-[104px] sm:min-h-[116px] cursor-pointer"
          >
            <span className="h-14 sm:h-16 w-full flex items-center justify-center">
              <img
                src={LOGO_GAMING_CATEGORY_URL}
                alt="ເຕີມເກມ"
                className="h-14 sm:h-16 w-auto max-w-[124px] sm:max-w-[136px] object-contain drop-shadow-[0_6px_12px_rgba(37,99,235,0.22)] transition-transform duration-200 group-hover:scale-105 select-none"
                draggable={false}
              />
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-[#0A2540] whitespace-nowrap">
              {language === 'en'
                ? 'Game Top-Up'
                : language === 'th'
                ? 'เติมเกม'
                : language === 'zh'
                ? '游戏充值'
                : 'ເຕີມເກມ'}
            </span>
          </button>
        </div>
      </section>

      {/* Home Product Feed (Unique Store Logos, Halved Prices, 50 New Everyday Products, Video Badges) */}
      <section aria-label={t.homeCatalogTitle} className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-xl font-extrabold text-[#0A2540]">
              {t.homeCatalogTitle}
            </h2>
            <p className="text-xs text-[#3C5675] font-medium">
              {t.homeCatalogSubtitle} ({displayedFeed.length} {t.itemsUnit})
            </p>
          </div>
          <button
            type="button"
            onClick={onViewAllProducts}
            className="glass-capsule px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold text-[#0B3B68] hover:text-[#0284C7] whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
          >
            {t.seeAllBtn} ({products.length})
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3.5 sm:gap-5">
          {displayedFeed.slice(0, visibleFeedCount).map((product) => {
            const isOutOfStock = product.stock <= 0;
            const localizedName = getLocalizedProductName(product, language);
            const defaultSize = product.sizes?.[1] || product.sizes?.[0];
            const storeMeta = getProductStoreMeta(product, language, stores);
            const storePromoActive = isStorePromoActiveToday(
              storeMeta.store,
              todayKey
            );
            const storeDiscount = storePromoActive
              ? storeMeta.store.promotion?.discountPercent || 0
              : 0;
            const effectiveDiscount = Math.max(
              product.discountPercent || 0,
              storeDiscount
            );

            return (
              <article
                key={product.id}
                className="product-card-opt group glass-card rounded-3xl p-2.5 sm:p-3 flex flex-col justify-between gap-2.5 hover:-translate-y-0.5 transition-transform duration-200"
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
                  className="text-left space-y-2 w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-500 rounded-2xl"
                >
                  <div className="relative">
                    <ProductMediaBox
                      product={product}
                      language={language}
                      className="aspect-square rounded-2xl border border-white/80 shadow-inner"
                    />
                    {(product.videoUrl || product.reviewVideo) && (
                      <span className="absolute bottom-2 right-2 z-10 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-950/75 text-cyan-300 text-[10px] font-bold backdrop-blur-xs">
                        <Video className="w-3 h-3" />
                        <span>
                          {product.videoDurationSec ||
                            product.reviewVideo?.durationSec ||
                            15}
                          s
                        </span>
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    {/* Unique Realistic Store Logo + Store Name */}
                    <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold text-[#0B3B68] bg-white/75 backdrop-blur-xs border border-white/85 px-2 py-0.5 rounded-full max-w-full shadow-[0_2px_6px_rgba(14,165,233,0.1)]">
                      <StoreLogoAvatar store={storeMeta.store} size="xs" />
                      <span className="truncate">{storeMeta.storeName}</span>
                    </div>

                    <h3 className="text-xs sm:text-sm font-bold text-[#0A2540] group-hover:text-[#0284C7] transition-colors line-clamp-2 leading-snug">
                      {localizedName}
                    </h3>

                    <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-500 flex-wrap">
                      <span className="inline-flex items-center gap-0.5 font-bold text-amber-600 font-mono-tabular">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />
                        <span>{storeMeta.rating.toFixed(1)}</span>
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono-tabular truncate">
                        {t.soldCountPrefix}{' '}
                        {storeMeta.soldCount.toLocaleString('en-US')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {product.variants.slice(0, 4).map((v) => (
                      <span
                        key={v.id}
                        className="w-2.5 h-2.5 rounded-full border border-slate-300"
                        style={{ backgroundColor: v.colorHex }}
                      />
                    ))}
                    <span className="text-[10px] text-slate-400 ml-1">
                      {product.sizes?.length || 3} {t.sizesUnit}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 w-full pt-2 border-t border-white/75">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono-tabular text-sm sm:text-base font-extrabold text-[#0369A1] whitespace-nowrap">
                        {formatPrice(product.price)}
                      </span>
                      <RedDiscountBadge
                        discountPercent={
                          effectiveDiscount > 0 ? effectiveDiscount : undefined
                        }
                      />
                    </div>
                    {product.originalPrice && product.originalPrice > product.price && (
                      <span className="font-mono-tabular text-[11px] text-slate-400 line-through block">
                        {formatPrice(product.originalPrice)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {(() => {
                      const inCartQty = cartQuantityByProductId[product.id] || 0;
                      const isGrouped =
                        product.productType === 'grouped' &&
                        Boolean(product.groupedItems && product.groupedItems.length > 0);
                      return (
                        <button
                          type="button"
                          data-home-add-cart={product.id}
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
                          aria-label={`${t.addToCartBtn} ${localizedName}`}
                          className={`relative h-9 rounded-xl disabled:opacity-40 flex items-center justify-center shrink-0 cursor-pointer transition-all active:scale-95 ${
                            inCartQty > 0
                              ? 'px-2.5 gap-1 bg-slate-950 hover:bg-slate-900 text-white border border-slate-800 shadow-sm'
                              : 'w-9 glass-capsule text-[#0284C7]'
                          }`}
                        >
                          <ShoppingCart className="w-4 h-4 shrink-0" />
                          {inCartQty > 0 && (
                            <span
                              data-cart-qty-badge={product.id}
                              className="text-[11px] font-mono-tabular font-extrabold leading-none"
                            >
                              {inCartQty}
                            </span>
                          )}
                        </button>
                      );
                    })()}

                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() =>
                        onBuyNow(
                          product,
                          product.variants[0],
                          defaultSize,
                          product.brandOptions?.[0]
                        )
                      }
                      className="flex-1 h-9 inline-flex items-center justify-center gap-1 px-2.5 rounded-xl btn-3d-blue text-white text-[11px] sm:text-xs font-bold disabled:opacity-40 whitespace-nowrap cursor-pointer"
                    >
                      <CreditCardCheckIcon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{t.buyNowBtn}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {visibleFeedCount < displayedFeed.length && (
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() =>
                setVisibleFeedCount((prev) => prev + HOME_PAGE_SIZE)
              }
              className="min-h-[44px] px-6 py-2.5 rounded-full glass-capsule text-[#0B3B68] hover:text-[#0284C7] text-xs sm:text-sm font-extrabold transition-transform active:scale-[0.98] cursor-pointer"
            >
              {language === 'th'
                ? `โหลดสินค้าเพิ่มเติม (${displayedFeed.length - visibleFeedCount})`
                : language === 'en'
                ? `Load more products (${displayedFeed.length - visibleFeedCount})`
                : language === 'zh'
                ? `加载更多商品 (${displayedFeed.length - visibleFeedCount})`
                : `ໂຫຼດສິນຄ້າເພີ່ມເຕີມ (ເຫຼືອອີກ ${displayedFeed.length - visibleFeedCount})`}
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
