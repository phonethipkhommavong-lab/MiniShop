import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  ArrowRight,
  Clock,
  Sparkles,
  Store,
  Gamepad2,
  Megaphone,
} from 'lucide-react';
import { AppLanguage, Product, PromoAdRecord, StoreProfile } from '../types/shop';
import { HERO_BANNER_URL, STORE_LOGO_URL } from '../data/products';
import { GameTopUpItem } from './GameTopUpBanner';
import { useCurrency } from '../context/CurrencyContext';

interface SplashAdModalProps {
  open: boolean;
  sessionKey?: number;
  language?: AppLanguage;
  popupAds?: PromoAdRecord[];
  products?: Product[];
  stores?: StoreProfile[];
  gameTopUps?: GameTopUpItem[];
  onClose: () => void;
  onViewPromotions?: () => void;
  onSelectProduct?: (productId: string) => void;
  onSelectGame?: (game: GameTopUpItem) => void;
}

interface PopupSlideItem {
  id: string;
  title: string;
  storeName: string;
  storeLogoUrl?: string;
  storeBannerUrl?: string;
  shopType: 'general' | 'game_topup';
  imageUrl: string;
  discountPercent: number;
  priceLak?: number;
  originalPriceLak?: number;
  stockCount: number;
  targetType: 'product' | 'game';
  targetId: string;
}

const POPUP_ROTATION_MS = 5 * 60 * 1000; // 5 minutes endless real-time random rotation

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const SplashAdModal: React.FC<SplashAdModalProps> = ({
  open,
  sessionKey = 0,
  popupAds = [],
  products = [],
  stores = [],
  gameTopUps = [],
  onClose,
  onViewPromotions,
  onSelectProduct,
  onSelectGame,
}) => {
  const { formatPrice } = useCurrency();
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [randomSeed, setRandomSeed] = useState<number>(
    () => Math.floor(Date.now() / POPUP_ROTATION_MS) + Math.floor(Math.random() * 999)
  );

  // Tick every second to show live 5-minute countdown & re-randomize every 5 minutes endlessly
  useEffect(() => {
    if (!open) return;
    setNowMs(Date.now());
    const ticker = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(ticker);
  }, [open, sessionKey]);

  const rotationSlot = Math.floor(nowMs / POPUP_ROTATION_MS);
  const msLeftInSlot = (rotationSlot + 1) * POPUP_ROTATION_MS - nowMs;
  const minsLeft = Math.floor(Math.max(0, msLeftInSlot) / 60_000);
  const secsLeft = Math.floor((Math.max(0, msLeftInSlot) % 60_000) / 1000);
  const formattedCountdown = `${String(minsLeft).padStart(2, '0')}:${String(
    secsLeft
  ).padStart(2, '0')}`;

  // Advance random seed whenever 5-minute slot advances OR popup re-opens
  useEffect(() => {
    setRandomSeed(
      rotationSlot * 31 + sessionKey * 17 + Math.floor(Math.random() * 1000)
    );
  }, [rotationSlot, sessionKey]);

  // Unified pool: active Popup Ads (General + Game Top-Up) + fallback eligible >=50% & >=30 stock items
  const allPopupCandidates = useMemo<PopupSlideItem[]>(() => {
    const items: PopupSlideItem[] = [];
    const seen = new Set<string>();
    const storeById = new Map(stores.map((s) => [s.id, s]));

    // 1. Admin / Shop-Owner published Popup Ads (active & not expired)
    popupAds
      .filter(
        (ad) =>
          ad.adType === 'popup' &&
          ad.expiresAt > nowMs &&
          ad.discountPercent >= 50 &&
          ad.stock >= 30
      )
      .forEach((ad) => {
        const targetType: 'product' | 'game' =
          ad.shopType === 'game_topup' ? 'game' : 'product';
        const key = `${targetType}:${ad.itemId}`;
        if (seen.has(key)) return;
        seen.add(key);
        const linkedStore = storeById.get(ad.storeId);

        items.push({
          id: ad.id,
          title: ad.itemName,
          storeName: ad.storeName,
          storeLogoUrl: linkedStore?.logoUrl || ad.storeLogoUrl,
          storeBannerUrl: ad.storeBannerUrl || linkedStore?.bannerUrl,
          shopType: ad.shopType,
          imageUrl: ad.imageUrl || HERO_BANNER_URL,
          discountPercent: ad.discountPercent,
          priceLak: ad.itemPrice,
          originalPriceLak: ad.originalPrice,
          stockCount: ad.stock,
          targetType,
          targetId: ad.itemId,
        });
      });

    // 2. Auto-eligible Game Top-Up items (>=50% discount & >=30 stock)
    gameTopUps.forEach((g) => {
      if (g.paused) return;
      const reg = g.regularPrice || 0;
      const promo = g.promoPrice || reg;
      const disc = reg > 0 && promo < reg ? Math.round(((reg - promo) / reg) * 100) : 0;
      const stock = g.stock ?? 0;
      const key = `game:${g.id}`;
      if (disc >= 50 && stock >= 30 && !seen.has(key)) {
        seen.add(key);
        const linkedStore = g.storeId ? storeById.get(g.storeId) : undefined;
        items.push({
          id: `auto-popup-game-${g.id}`,
          title: g.name,
          storeName: g.storeName || linkedStore?.name || 'ຮ້ານເຕີມເກມ',
          storeLogoUrl: linkedStore?.logoUrl || g.storeLogoUrl,
          storeBannerUrl: linkedStore?.bannerUrl,
          shopType: 'game_topup',
          imageUrl: g.image || g.logoUrl || HERO_BANNER_URL,
          discountPercent: disc,
          priceLak: promo,
          originalPriceLak: reg,
          stockCount: stock,
          targetType: 'game',
          targetId: g.id,
        });
      }
    });

    // 3. Auto-eligible General Store products (>=50% discount & >=30 stock)
    products.forEach((p) => {
      if (p.paused) return;
      const disc =
        p.discountPercent ||
        (p.originalPrice && p.originalPrice > p.price
          ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
          : 0);
      const key = `product:${p.id}`;
      if (disc >= 50 && p.stock >= 30 && !seen.has(key)) {
        seen.add(key);
        const linkedStore = p.storeId ? storeById.get(p.storeId) : undefined;
        items.push({
          id: `auto-popup-prod-${p.id}`,
          title: p.name,
          storeName: linkedStore?.name || 'ຮ້ານຄ້າທົ່ວໄປ',
          storeLogoUrl: linkedStore?.logoUrl,
          storeBannerUrl: linkedStore?.bannerUrl,
          shopType: 'general',
          imageUrl: p.bannerImageUrl || p.image || HERO_BANNER_URL,
          discountPercent: disc,
          priceLak: p.price,
          originalPriceLak: p.originalPrice,
          stockCount: p.stock,
          targetType: 'product',
          targetId: p.id,
        });
      }
    });

    // 4. Fallback padding if fewer than 3 items meet >=50% so 3 cards always display nicely
    if (items.length < 3) {
      const topDiscountProducts = [...products]
        .filter((p) => !p.paused && p.stock > 0 && !seen.has(`product:${p.id}`))
        .sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));

      for (const p of topDiscountProducts) {
        if (items.length >= 6) break;
        const disc = p.discountPercent || 50;
        const linkedStore = p.storeId ? storeById.get(p.storeId) : undefined;
        items.push({
          id: `pad-popup-prod-${p.id}`,
          title: p.name,
          storeName: linkedStore?.name || 'ສິນຄ້າໂປຣໂມຊັນ',
          storeLogoUrl: linkedStore?.logoUrl,
          storeBannerUrl: linkedStore?.bannerUrl,
          shopType: 'general',
          imageUrl: p.bannerImageUrl || p.image || HERO_BANNER_URL,
          discountPercent: disc,
          priceLak: p.price,
          originalPriceLak: p.originalPrice,
          stockCount: p.stock,
          targetType: 'product',
          targetId: p.id,
        });
      }
    }

    return items;
  }, [popupAds, products, stores, gameTopUps, nowMs]);

  // Always pick 3 randomized items for the current 5-minute window
  const visibleThreeAds = useMemo(() => {
    if (allPopupCandidates.length <= 3) return allPopupCandidates;
    return seededShuffle(allPopupCandidates, randomSeed).slice(0, 3);
  }, [allPopupCandidates, randomSeed]);

  if (!open) return null;

  const handleCardClick = (item: PopupSlideItem) => {
    if (item.targetType === 'game') {
      const matchedGame = gameTopUps.find((g) => g.id === item.targetId);
      if (matchedGame && onSelectGame) {
        onClose();
        onSelectGame(matchedGame);
        return;
      }
    } else if (item.targetType === 'product' && onSelectProduct) {
      onClose();
      onSelectProduct(item.targetId);
      return;
    }
    if (onViewPromotions) {
      onViewPromotions();
    } else {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A2540]/65 backdrop-blur-sm p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="ໂຄສະນາໂປຣໂມຊັນພິເສດ Mini Shop"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-3xl bg-white border border-sky-200 shadow-2xl overflow-hidden max-h-[calc(100dvh-1.75rem)] sm:max-h-[90dvh] flex flex-col my-auto"
      >
        {/* Top Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-gradient-to-r from-[#0A2540] via-[#0369A1] to-[#0284C7] text-white flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl ms-logo-box ms-logo-box-banner p-1 flex items-center justify-center shrink-0">
              <img
                src={STORE_LOGO_URL}
                alt="Mini Shop"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain ms-transparent-logo"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-cyan-200 flex items-center gap-1">
                <Megaphone className="w-3.5 h-3.5 shrink-0" />
                <span>ໂຄສະນາໂປຣໂມຊັນຮ້ອນແຮງ · ຮ້ານຄ້າທົ່ວໄປ & ຮ້ານເຕີມເກມ</span>
              </p>
              <h2 className="font-display text-base sm:text-xl font-extrabold truncate">
                ດີລພິເສດຫຼຸດສູງສຸດ 50%+ (3 ລາຍການແນະນຳ)
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/30 text-[11px] font-bold font-mono-tabular">
              <Clock className="w-3.5 h-3.5 text-cyan-200" />
              <span>ສຸ່ມໃໝ່ໃນ {formattedCountdown}</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="ປິດໜ້າຕ່າງໂຄສະນາ"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white text-[#0A2540] text-xs font-extrabold shadow-xs cursor-pointer"
            >
              <span>ປິດ</span>
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3 Promotional Ad Images Grid */}
        <div className="p-4 sm:p-6 bg-gradient-to-b from-sky-50/70 to-white space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {visibleThreeAds.map((item, idx) => (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                onClick={() => handleCardClick(item)}
                className="group text-left rounded-2xl overflow-hidden bg-white border-2 border-sky-100 hover:border-sky-400 shadow-sm hover:shadow-lg transition-all flex flex-col cursor-pointer"
              >
                <div className="relative aspect-[4/3] w-full bg-slate-900 overflow-hidden">
                  {item.storeBannerUrl?.trim() ? (
                    <>
                      <img
                        src={item.storeBannerUrl.trim()}
                        alt={`${item.storeName} banner`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/25" />
                      {/* Overlay Promoted Product Card on Store Banner */}
                      <div className="absolute inset-x-3 bottom-9 flex items-end justify-between gap-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          {item.storeLogoUrl?.trim() && (
                            <div className="w-9 h-9 rounded-xl ms-logo-box ms-logo-box-banner p-1 flex items-center justify-center shrink-0">
                              <img
                                src={item.storeLogoUrl.trim()}
                                alt={item.storeName}
                                className="w-full h-full object-contain ms-transparent-logo"
                              />
                            </div>
                          )}
                        </div>
                        <div className="w-20 h-20 rounded-xl bg-white/95 p-1 shadow-xl border border-white/80 overflow-hidden shrink-0">
                          <img
                            src={item.imageUrl?.trim() || HERO_BANNER_URL}
                            alt={item.title}
                            className="w-full h-full object-cover rounded-lg group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <img
                        src={item.imageUrl?.trim() || HERO_BANNER_URL}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                    </>
                  )}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        item.shopType === 'game_topup'
                          ? 'bg-indigo-600/90 text-white'
                          : 'bg-sky-600/90 text-white'
                      }`}
                    >
                      {item.shopType === 'game_topup' ? (
                        <Gamepad2 className="w-3 h-3" />
                      ) : (
                        <Store className="w-3 h-3" />
                      )}
                      <span>
                        {item.shopType === 'game_topup' ? 'ເຕີມເກມ' : 'ຮ້ານຄ້າ'}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-0.5 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-rose-600 to-orange-500 text-white text-[11px] font-extrabold shadow">
                      <Sparkles className="w-3 h-3" />
                      <span>ຫຼຸດ -{item.discountPercent}%</span>
                    </span>
                  </div>
                  <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center gap-1.5">
                    <p className="text-[11px] font-bold text-cyan-200 truncate drop-shadow-xs">
                      {item.storeName}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                  <h3 className="font-display text-sm font-extrabold text-[#0A2540] line-clamp-2 leading-snug group-hover:text-sky-700">
                    {item.title}
                  </h3>

                  <div className="flex items-end justify-between gap-2 pt-1 border-t border-sky-100">
                    <div>
                      {typeof item.priceLak === 'number' && item.priceLak > 0 && (
                        <p className="font-mono-tabular text-sm font-extrabold text-[#0369A1]">
                          {formatPrice(item.priceLak)}
                        </p>
                      )}
                      {typeof item.originalPriceLak === 'number' &&
                        typeof item.priceLak === 'number' &&
                        item.originalPriceLak > item.priceLak && (
                          <p className="font-mono-tabular text-[11px] text-slate-400 line-through">
                            {formatPrice(item.originalPriceLak)}
                          </p>
                        )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-sky-700 group-hover:translate-x-0.5 transition-transform">
                      <span>ເບິ່ງເລີຍ</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-[#3C5675] font-medium">
              ລະບົບສຸ່ມປ່ຽນໂຄສະນາໃໝ່ 3 ຮູບອັດຕະໂນມັດທຸກ 5 ນາທີແບບ Real-time (ລວມຮ້ານຄ້າທົ່ວໄປ & ຮ້ານເຕີມເກມ)
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (onViewPromotions) {
                    onViewPromotions();
                  } else {
                    onClose();
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full btn-3d-blue text-white text-xs font-extrabold cursor-pointer"
              >
                <span>ເບິ່ງໂປຣໂມຊັນທັງໝົດ</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                ເຂົ້າສູ່ໜ້າຫຼັກ
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
