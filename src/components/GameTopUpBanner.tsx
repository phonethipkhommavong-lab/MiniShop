import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Gamepad2,
  Gem,
  MessageCircle,
  Package,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
  Upload,
  X,
  Zap,
  LayoutGrid,
} from 'lucide-react';
import {
  AppLanguage,
  BankAccountSettings,
  GamePaymentCustomField,
  GameTopUpPackage,
  PromoAdRecord,
  StoreProfile,
} from '../types/shop';
import { PageNavBar } from './PageNavBar';
import { StoreLogoAvatar } from './StoreLogoAvatar';
import { notifyQrPaymentOpenedWebhook } from '../services/gmailWebhookService';
import {
  BANNER_GAME_PUBG_MOBILE_URL,
  LOGO_GAMING_CATEGORY_URL,
} from '../data/brandLogos';
import {
  DEFAULT_GAME_PAYMENT_FIELDS,
  SAMPLE_GAME_TOPUP_ITEMS,
} from '../data/gameTopUpSamples';
import { useCurrency } from '../context/CurrencyContext';

export interface GameTopUpItem {
  id: string;
  name: string;
  currencyName: string;
  discountBadge: string;
  headline: string;
  subtitle: string;
  description?: string;
  regularPrice?: number;
  promoPrice?: number;
  stock?: number;
  image: string;
  logoUrl?: string;
  logoBgClass?: string;
  logoImgClass?: string;
  gradient: string;
  accentColor: string;
  isCustom?: boolean;
  storeId?: string;
  storeName?: string;
  storeLogoUrl?: string;
  packages?: GameTopUpPackage[];
  customFields?: GamePaymentCustomField[];
  paused?: boolean;
}

const GAME_BANNER_ROTATION_MS = 15 * 60 * 1000;

function seededShuffleGames<T>(arr: T[], seed: number): T[] {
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

export const GAME_TOPUP_LIST: GameTopUpItem[] = SAMPLE_GAME_TOPUP_ITEMS;

const DEFAULT_GAME_BY_ID = new Map(GAME_TOPUP_LIST.map((g) => [g.id, g]));

/**
 * Normalizes persisted game top-up records so legacy "pubg" entries are migrated
 * cleanly to "pubg-mobile" with the new PUBG Mobile icon & banner, while preserving
 * all Admin-created or Admin-edited games.
 */
export function normalizeGameTopUpList(
  incoming?: GameTopUpItem[] | null
): GameTopUpItem[] {
  if (!Array.isArray(incoming) || incoming.length === 0) {
    return GAME_TOPUP_LIST;
  }

  const normalized: GameTopUpItem[] = [];
  const seenIds = new Set<string>();

  for (const raw of incoming) {
    if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string') continue;
    const mappedId = raw.id === 'pubg' ? 'pubg-mobile' : raw.id;
    if (seenIds.has(mappedId)) continue;
    seenIds.add(mappedId);

    const def = DEFAULT_GAME_BY_ID.get(mappedId);
    const hasLegacyBundledBanner =
      typeof raw.image === 'string' &&
      (raw.image.includes('game_topup_banner_') || !raw.image.trim());

    if (def) {
      normalized.push({
        ...def,
        ...raw,
        id: mappedId,
        name: raw.id === 'pubg' ? def.name : raw.name || def.name,
        image: hasLegacyBundledBanner ? def.image : raw.image || def.image,
        logoUrl: raw.logoUrl || def.logoUrl,
        description: raw.description || def.description,
        regularPrice:
          typeof raw.regularPrice === 'number' && Number.isFinite(raw.regularPrice)
            ? raw.regularPrice
            : def.regularPrice,
        promoPrice:
          typeof raw.promoPrice === 'number' && Number.isFinite(raw.promoPrice)
            ? raw.promoPrice
            : def.promoPrice,
        stock:
          typeof raw.stock === 'number' && Number.isFinite(raw.stock)
            ? raw.stock
            : def.stock,
      });
    } else {
      normalized.push({
        ...raw,
        id: mappedId,
        gradient: raw.gradient || 'from-[#0F172A] via-[#0369A1] to-[#0284C7]',
        accentColor: raw.accentColor || 'text-cyan-200',
      });
    }
  }

  return normalized.length > 0 ? normalized : GAME_TOPUP_LIST;
}

interface GameTopUpBannerProps {
  language: AppLanguage;
  games?: GameTopUpItem[];
  gameTopUpStores?: StoreProfile[];
  bannerAds?: PromoAdRecord[];
  onSelectGame: (game: GameTopUpItem) => void;
  onViewAllGames?: () => void;
}

export const GameTopUpBanner: React.FC<GameTopUpBannerProps> = ({
  language,
  games,
  gameTopUpStores,
  bannerAds = [],
  onSelectGame,
  onViewAllGames,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const ticker = window.setInterval(() => setNowMs(Date.now()), 10_000);
    return () => window.clearInterval(ticker);
  }, []);
  const rotationSlot = Math.floor(nowMs / GAME_BANNER_ROTATION_MS);
  const minsUntilNextRotate = Math.max(
    1,
    Math.ceil(((rotationSlot + 1) * GAME_BANNER_ROTATION_MS - nowMs) / 60_000)
  );

  const activeGameBannerAds = useMemo(
    () =>
      bannerAds.filter(
        (ad) =>
          ad.adType === 'banner' &&
          ad.shopType === 'game_topup' &&
          ad.expiresAt > nowMs
      ),
    [bannerAds, nowMs]
  );

  const gameList = useMemo(() => {
    const baseList = (games && games.length > 0 ? games : GAME_TOPUP_LIST).filter(
      (g) => !g.paused
    );
    const storeById = new Map((gameTopUpStores || []).map((s) => [s.id, s]));
    const enriched = baseList.map((g) => {
      const linked = g.storeId ? storeById.get(g.storeId) : undefined;
      if (!linked) return g;
      return {
        ...g,
        storeName: linked.name || g.storeName,
        storeLogoUrl: linked.logoUrl || g.storeLogoUrl,
        image: g.image || linked.bannerUrl || BANNER_GAME_PUBG_MOBILE_URL,
      };
    });

    // Real-time 15-minute randomly rotated Game Top-Up Banner Ads (isolated from general stores)
    if (activeGameBannerAds.length > 0) {
      const shuffledAds = seededShuffleGames(activeGameBannerAds, rotationSlot * 19 + 7);
      const adSlides: GameTopUpItem[] = shuffledAds.map((ad) => {
        const matchedGame = enriched.find((g) => g.id === ad.itemId);
        const linked = storeById.get(ad.storeId);
        if (matchedGame) {
          return {
            ...matchedGame,
            id: `ad-banner-${ad.id}-${matchedGame.id}`,
            headline: ad.itemName || matchedGame.headline,
            discountBadge: `ຫຼຸດ -${ad.discountPercent}%`,
            image: ad.imageUrl || matchedGame.image,
            storeName: ad.storeName || matchedGame.storeName,
            storeLogoUrl: linked?.logoUrl || ad.storeLogoUrl || matchedGame.storeLogoUrl,
          };
        }
        return {
          id: `ad-banner-${ad.id}`,
          name: ad.itemName,
          currencyName: 'ໂປຣເຕີມເກມ',
          discountBadge: `ຫຼຸດ -${ad.discountPercent}%`,
          headline: ad.itemName,
          subtitle: `${ad.storeName} · ພ້ອມເຕີມ ${ad.stock}`,
          image: ad.imageUrl || linked?.bannerUrl || BANNER_GAME_PUBG_MOBILE_URL,
          logoUrl: linked?.logoUrl || ad.storeLogoUrl || LOGO_GAMING_CATEGORY_URL,
          gradient: 'from-[#0F172A] via-[#1E3A8A] to-[#0284C7]',
          accentColor: 'text-cyan-200',
          storeId: ad.storeId,
          storeName: ad.storeName,
          storeLogoUrl: linked?.logoUrl || ad.storeLogoUrl,
        };
      });
      return adSlides;
    }

    // Also include dedicated Game Top-Up Shops that uploaded a promotional banner
    // even if they haven't created a standalone game entry yet
    const representedStoreIds = new Set(
      enriched.map((g) => g.storeId).filter(Boolean)
    );
    const extraStoreSlides: GameTopUpItem[] = (gameTopUpStores || [])
      .filter(
        (s) =>
          s.shopType === 'game_topup' &&
          Boolean(s.bannerUrl) &&
          !representedStoreIds.has(s.id)
      )
      .map((s) => ({
        id: `shop-banner-${s.id}`,
        name: s.name,
        currencyName: 'ເຕີມເກມ / ເພັດ / ຄູປອງ',
        discountBadge: s.shopCode || 'ຮ້ານເຕີມເກມ',
        headline: `${s.name} · ຮັບເຕີມເກມອອນລາຍ`,
        subtitle: `${s.city.lo || 'ນະຄອນຫຼວງວຽງຈັນ'} · ເລືອກແພັກເກັດແລ້ວໂອນ QR ໄດ້ເລີຍ`,
        description: `ເຕີມເພັດ ແລະ ຄູປອງເຂົ້າໄອດີໂດຍກົງກັບຮ້ານ ${s.name}`,
        image: s.bannerUrl!,
        logoUrl: s.logoUrl || LOGO_GAMING_CATEGORY_URL,
        logoBgClass: 'bg-slate-900',
        logoImgClass: 'object-cover',
        gradient: 'from-[#0F172A] via-[#1E3A8A] to-[#0284C7]',
        accentColor: 'text-cyan-200',
        storeId: s.id,
        storeName: s.name,
        storeLogoUrl: s.logoUrl,
      }));

    // Rotate 10 shuffled slides every 15 minutes endlessly so customers see fresh deals
    const combined = [...extraStoreSlides, ...enriched];
    if (combined.length > 10) {
      return seededShuffleGames(combined, rotationSlot * 13 + 5).slice(0, 10);
    }
    return combined;
  }, [games, gameTopUpStores, activeGameBannerAds, rotationSlot]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const isHorizontalRef = useRef<boolean | null>(null);
  const didSwipeRef = useRef<boolean>(false);

  const safeIndex = gameList.length > 0 ? activeIndex % gameList.length : 0;

  // Auto-slide every 2.8 seconds
  useEffect(() => {
    if (isPaused || isDragging || gameList.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % gameList.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [isPaused, isDragging, gameList.length]);

  const startDrag = (x: number, y: number) => {
    startXRef.current = x;
    startYRef.current = y;
    isHorizontalRef.current = null;
    didSwipeRef.current = false;
    setIsDragging(true);
    setDragOffset(0);
  };

  const moveDrag = (x: number, y: number) => {
    if (startXRef.current === null || startYRef.current === null) return;
    const dx = x - startXRef.current;
    const dy = y - startYRef.current;
    if (isHorizontalRef.current === null) {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
      isHorizontalRef.current = Math.abs(dx) >= Math.abs(dy);
    }
    if (isHorizontalRef.current) {
      setDragOffset(dx);
      if (Math.abs(dx) > 8) didSwipeRef.current = true;
    }
  };

  const endDrag = () => {
    if (startXRef.current === null) return;
    const threshold = 38;
    if (isHorizontalRef.current && gameList.length > 0) {
      if (dragOffset <= -threshold) {
        setActiveIndex((prev) => (prev + 1) % gameList.length);
      } else if (dragOffset >= threshold) {
        setActiveIndex((prev) => (prev - 1 + gameList.length) % gameList.length);
      }
    }
    startXRef.current = null;
    startYRef.current = null;
    isHorizontalRef.current = null;
    setIsDragging(false);
    setDragOffset(0);
  };

  const sectionTitle =
    language === 'en'
      ? 'Game Top-Up Center'
      : language === 'zh'
      ? '热门游戏充值特惠'
      : 'ໂປຣໂມຊັນເຕີມເກມ ແລະ ເພັດລາຄາພິເສດ';

  const ctaLabel =
    language === 'en'
      ? 'Top Up Now'
      : language === 'zh'
      ? '立即充值'
      : 'ເຕີມທັນທີ';

  const popularCountLabel =
    language === 'en'
      ? `${gameList.length} Games`
      : language === 'zh'
      ? `${gameList.length} 款游戏`
      : `ເບິ່ງທັງໝົດ (${gameList.length} ເກມ)`;

  return (
    <section aria-label={sectionTitle} className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-white/95 border border-sky-200 flex items-center justify-center shadow-xs overflow-hidden p-0.5 shrink-0">
            <img
              src={LOGO_GAMING_CATEGORY_URL}
              alt="ເຕີມເກມ"
              className="w-full h-full object-contain"
            />
          </span>
          <h2 className="font-display text-sm sm:text-base font-extrabold text-[#0A2540] truncate">
            {sectionTitle}
          </h2>
          <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-[10px] font-bold text-indigo-800 font-mono-tabular shrink-0">
            <Clock className="w-3 h-3 text-indigo-600" />
            <span>ສຸ່ມໃໝ່ທຸກ 15 ນາທີ ({minsUntilNextRotate} ນາທີ)</span>
          </span>
        </div>

        {onViewAllGames ? (
          <button
            type="button"
            onClick={onViewAllGames}
            className="glass-capsule px-3 py-1 rounded-full inline-flex items-center gap-1 text-[11px] font-bold text-[#0B3B68] hover:text-[#0284C7] shrink-0 cursor-pointer"
          >
            <Gem className="w-3.5 h-3.5 text-cyan-600" />
            <span>{popularCountLabel}</span>
          </button>
        ) : (
          <div className="flex items-center gap-1 text-[11px] font-semibold text-sky-700 shrink-0">
            <Gem className="w-3.5 h-3.5 text-cyan-500" />
            <span>{popularCountLabel}</span>
          </div>
        )}
      </div>

      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => {
          setIsPaused(false);
          if (isDragging) endDrag();
        }}
        onTouchStart={(e) => {
          const touch = e.touches[0];
          if (touch) startDrag(touch.clientX, touch.clientY);
        }}
        onTouchMove={(e) => {
          const touch = e.touches[0];
          if (touch) moveDrag(touch.clientX, touch.clientY);
        }}
        onTouchEnd={endDrag}
        onTouchCancel={endDrag}
        onMouseDown={(e) => {
          if (e.button !== 0) return;
          startDrag(e.clientX, e.clientY);
        }}
        onMouseMove={(e) => {
          if (isDragging) moveDrag(e.clientX, e.clientY);
        }}
        onMouseUp={endDrag}
        onClickCapture={(e) => {
          if (didSwipeRef.current) {
            e.preventDefault();
            e.stopPropagation();
            didSwipeRef.current = false;
          }
        }}
        className="relative rounded-3xl overflow-hidden shadow-[0_18px_40px_-14px_rgba(7,37,79,0.42)] border border-white/80 select-none touch-pan-y cursor-grab active:cursor-grabbing"
      >
        <div
          className={`flex will-change-transform ${
            isDragging
              ? 'transition-none'
              : 'transition-transform duration-500 ease-out'
          }`}
          style={{
            transform: `translate3d(calc(-${safeIndex * 100}% + ${dragOffset}px), 0, 0)`,
          }}
        >
          {gameList.map((game) => {
            const safeGameBg = typeof game.image === 'string' ? game.image.trim() : '';
            const safeGameLogo = typeof game.logoUrl === 'string' ? game.logoUrl.trim() : '';
            const safeStoreLogo =
              typeof game.storeLogoUrl === 'string' ? game.storeLogoUrl.trim() : '';
            const safeThumbSrc = safeGameLogo || safeGameBg;
            return (
            <div
              key={game.id}
              className={`w-full shrink-0 h-[230px] sm:h-[260px] lg:h-[285px] bg-gradient-to-r ${game.gradient} text-white relative overflow-hidden flex items-center`}
            >
              {/* Responsive Cover Game Background Image (no stretching or clipping distortion) */}
              {safeGameBg && (
                <img
                  src={safeGameBg}
                  alt={game.name}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
                />
              )}
              {/* Crisp readable overlay keeping vivid game artwork visible on right */}
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/50 to-slate-950/20 pointer-events-none" />
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/65 to-transparent pointer-events-none" />

              <div className="relative z-10 w-full p-4 sm:p-6 lg:p-8 pb-9 sm:pb-9 flex items-center justify-between gap-4">
                <div className="space-y-2 max-w-xl min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/55 border border-white/25 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
                      {safeGameLogo ? (
                        <img
                          src={safeGameLogo}
                          alt={game.name}
                          className={`w-4 h-4 rounded-sm shrink-0 ${game.logoBgClass || 'bg-slate-900'} ${game.logoImgClass || 'object-cover'}`}
                        />
                      ) : (
                        <Gamepad2 className="w-3 h-3 text-cyan-300" />
                      )}
                      <span>{game.name}</span>
                    </span>
                    {game.storeName && (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/25 border border-cyan-300/45 px-2.5 py-0.5 text-[11px] font-bold text-cyan-100 shadow-xs">
                        {safeStoreLogo ? (
                          <img
                            src={safeStoreLogo}
                            alt={game.storeName}
                            className="w-4 h-4 rounded-full object-cover shrink-0 border border-white/60"
                          />
                        ) : (
                          <Store className="w-3 h-3 text-cyan-200" />
                        )}
                        <span className="truncate max-w-[160px]">{game.storeName}</span>
                      </span>
                    )}
                    {game.discountBadge && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 px-2.5 py-0.5 text-[11px] font-extrabold shadow-xs">
                        <Sparkles className="w-3 h-3" />
                        <span>{game.discountBadge}</span>
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-base sm:text-2xl font-extrabold leading-snug drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
                    {game.headline || game.name}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-white/90 leading-relaxed line-clamp-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]">
                    {game.description || game.subtitle}
                  </p>

                  <div className="pt-1 flex items-center gap-2.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => onSelectGame(game)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 text-slate-950 text-xs sm:text-sm font-extrabold shadow-md transition-transform active:scale-[0.98] cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 fill-slate-950" />
                      <span>{ctaLabel}</span>
                    </button>
                    <span className={`text-[11px] font-bold ${game.accentColor} drop-shadow`}>
                      {game.currencyName}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectGame(game)}
                  className={`relative w-20 h-20 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-white/60 shadow-2xl shrink-0 hover:scale-[1.03] transition-transform cursor-pointer ${
                    safeGameLogo ? game.logoBgClass || 'bg-slate-900' : 'bg-slate-900'
                  }`}
                  aria-label={game.name}
                >
                  {safeThumbSrc ? (
                    <img
                      src={safeThumbSrc}
                      alt={game.name}
                      loading="lazy"
                      decoding="async"
                      className={`w-full h-full ${
                        safeGameLogo ? game.logoImgClass || 'object-cover' : 'object-cover'
                      }`}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-cyan-300">
                      <Gamepad2 className="w-8 h-8" />
                    </div>
                  )}
                  <span className="absolute bottom-1 right-1 bg-slate-950/85 text-cyan-300 text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                    {ctaLabel}
                  </span>
                </button>
              </div>
            </div>
            );
          })}
        </div>

        {/* Left / Right arrows on desktop */}
        {gameList.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setActiveIndex(
                  (prev) => (prev - 1 + gameList.length) % gameList.length
                )
              }
              aria-label="ເກມກ່ອນໜ້າ"
              className="hidden sm:flex absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 text-white items-center justify-center transition-colors z-20 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => (prev + 1) % gameList.length)
              }
              aria-label="ເກມຖັດໄປ"
              className="hidden sm:flex absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 text-white items-center justify-center transition-colors z-20 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Slide dots (fixed width to avoid layout reflow on slide change) */}
            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20">
              {gameList.map((game, idx) => (
                <button
                  key={`dot-${game.id}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={game.name}
                  className={`h-1.5 w-3.5 rounded-full transition-colors cursor-pointer ${
                    idx === safeIndex
                      ? 'bg-cyan-300 opacity-100'
                      : 'bg-white/40 hover:bg-white/75'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Quick game chips under banner with official game logos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {gameList.slice(0, 8).map((game) => (
          <button
            key={`chip-${game.id}`}
            type="button"
            onClick={() => onSelectGame(game)}
            className="glass-card flex items-center justify-between gap-2 px-2.5 py-2 rounded-2xl hover:border-sky-300 transition-all text-left cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              {game.logoUrl?.trim() ? (
                <div
                  className={`w-9 h-9 rounded-xl overflow-hidden border border-sky-100 shrink-0 shadow-2xs ${
                    game.logoBgClass || 'bg-slate-900'
                  }`}
                >
                  <img
                    src={game.logoUrl.trim()}
                    alt={game.name}
                    loading="lazy"
                    decoding="async"
                    className={`w-full h-full ${game.logoImgClass || 'object-cover'}`}
                  />
                </div>
              ) : (
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-slate-800 to-teal-700 text-white flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-4 h-4" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0A2540] truncate">
                  {game.name.split(':')[0]}
                </p>
                <p className="text-[10px] font-semibold text-sky-600 truncate">
                  {game.discountBadge}
                </p>
              </div>
            </div>
            <span className="text-[10px] font-extrabold text-white btn-3d-blue px-2.5 py-1 rounded-full shrink-0">
              {ctaLabel}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};

interface GameTopUpComingSoonViewProps {
  game: GameTopUpItem | null;
  games?: GameTopUpItem[];
  stores?: StoreProfile[];
  fallbackBankSettings?: BankAccountSettings;
  currentCustomer?: { customerId?: string; fullName?: string; phone?: string } | null;
  language: AppLanguage;
  onSelectGame?: (game: GameTopUpItem | null) => void;
  onOpenStoreChat?: (store: StoreProfile) => void;
  onSubmitGameTopUpOrder?: (payload: {
    orderId?: string;
    game: GameTopUpItem;
    store?: StoreProfile;
    pkg?: GameTopUpPackage;
    customFields: Record<string, string>;
    amount: number;
    slipUrl?: string;
  }) => void;
  onBack: () => void;
  onGoHome: () => void;
}

export const GameTopUpComingSoonView: React.FC<GameTopUpComingSoonViewProps> = ({
  game,
  games,
  stores = [],
  fallbackBankSettings,
  currentCustomer,
  language,
  onSelectGame,
  onOpenStoreChat,
  onSubmitGameTopUpOrder,
  onBack,
  onGoHome,
}) => {
  const { formatPrice } = useCurrency();
  const gameList = (games && games.length > 0 ? games : GAME_TOPUP_LIST).filter(
    (g) => !g.paused
  );
  const gameTopUpStores = useMemo(
    () => stores.filter((s) => s.shopType === 'game_topup'),
    [stores]
  );
  const storeById = useMemo(
    () => new Map(stores.map((s) => [s.id, s])),
    [stores]
  );
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);
  const [selectedShopFilterId, setSelectedShopFilterId] = useState<string>('all');

  // Dedicated 2-Step Game Top-Up Payment Modal State
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payStep, setPayStep] = useState<1 | 2 | 3>(1);
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, string>>({});
  const [customFieldErrors, setCustomFieldErrors] = useState<Record<string, string>>({});
  const [countdownSecLeft, setCountdownSecLeft] = useState<number>(15 * 60);
  const [slipDataUrl, setSlipDataUrl] = useState<string>('');
  const [slipError, setSlipError] = useState<string>('');
  const slipInputRef = useRef<HTMLInputElement | null>(null);
  const draftOrderIdRef = useRef<string>('');

  useEffect(() => {
    setSelectedPackageId(game?.packages?.[0]?.id || null);
    setPayModalOpen(false);
    setPayStep(1);
    setCustomFieldValues({});
    setCustomFieldErrors({});
    setSlipDataUrl('');
    setSlipError('');
    draftOrderIdRef.current = '';
  }, [game?.id]);

  // Live 1-second countdown timer during Step 2 (QR Payment)
  useEffect(() => {
    if (!payModalOpen || payStep !== 2) return;
    if (countdownSecLeft <= 0) return;
    const t = window.setInterval(() => {
      setCountdownSecLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [payModalOpen, payStep, countdownSecLeft]);

  // All-games hub view when user clicks the "ເຕີມເກມ" category button (game === null)
  if (!game) {
    const filteredGames =
      selectedShopFilterId === 'all'
        ? gameList
        : gameList.filter((item) => item.storeId === selectedShopFilterId);

    const hubCopy =
      language === 'en'
        ? {
            title: 'Game Top-Up Category',
            subtitle: (n: number) =>
              `Browse all Game Top-Up shops and packages (${n} items)`,
            shopsTitle: (n: number) => `Game Top-Up Shops (${n})`,
            showAllShops: 'Show all top-up shops',
            itemsCount: (n: number) => `${n} top-up items`,
            viewingShop: 'Viewing this shop',
            viewShopItems: 'View shop packages',
            chatShop: 'Chat',
            noItemsForShop: 'This shop has not added packages yet — tap Chat to top up directly.',
          }
        : language === 'th'
        ? {
            title: 'ประเภทเติมเกม',
            subtitle: (n: number) =>
              `รวมร้านเติมเกมและแพ็กเกจเพชร/คูปองทั้งหมด (${n} รายการ)`,
            shopsTitle: (n: number) => `ร้านเติมเกมทั้งหมด (${n} ร้าน)`,
            showAllShops: 'แสดงร้านเติมเกมทั้งหมด',
            itemsCount: (n: number) => `${n} รายการเติมเกม`,
            viewingShop: 'กำลังดูร้านนี้',
            viewShopItems: 'ดูรายการของร้าน',
            chatShop: 'แชทร้าน',
            noItemsForShop: 'ร้านนี้ยังไม่ได้เพิ่มแพ็กเกจ — กดแชทร้านเพื่อสอบถามหรือเติมได้ทันที',
          }
        : language === 'zh'
        ? {
            title: '游戏充值专区',
            subtitle: (n: number) =>
              `汇聚所有游戏充值店铺与点券/钻石套餐（共 ${n} 项）`,
            shopsTitle: (n: number) => `游戏充值店铺（${n} 家）`,
            showAllShops: '显示全部充值店铺',
            itemsCount: (n: number) => `${n} 个充值项目`,
            viewingShop: '正在查看该店',
            viewShopItems: '查看店铺套餐',
            chatShop: '联系客服',
            noItemsForShop: '该店铺暂未上架单独套餐，请点击联系客服直接充值。',
          }
        : {
            title: 'ໝວດເຕີມເກມອອນລາຍ',
            subtitle: (n: number) =>
              `ລວມຮ້ານເຕີມເກມ ແລະ ແພັກເກັດເພັດ/ຄູປອງທັງໝົດ (${n} ລາຍການ)`,
            shopsTitle: (n: number) => `ຮ້ານເຕີມເກມທັງໝົດ (${n} ຮ້ານ)`,
            showAllShops: 'ສະແດງທຸກຮ້ານເຕີມເກມ',
            itemsCount: (n: number) => `${n} ລາຍການເຕີມເກມ`,
            viewingShop: 'ກຳລັງເບິ່ງຮ້ານນີ້',
            viewShopItems: 'ເບິ່ງລາຍການຂອງຮ້ານ',
            chatShop: 'ແຊັດຮ້ານ',
            noItemsForShop: 'ຮ້ານນີ້ຍັງບໍ່ໄດ້ເພີ່ມແພັກເກັດ — ກົດແຊັດຮ້ານເພື່ອເຕີມໄດ້ເລີຍ',
          };

    return (
      <section className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 pb-16 min-h-[75vh] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white border border-sky-200 shadow-sm p-1 flex items-center justify-center shrink-0">
              <img
                src={LOGO_GAMING_CATEGORY_URL}
                alt={hubCopy.title}
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#0A2540]">
                {hubCopy.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#3C5675] font-medium">
                {hubCopy.subtitle(filteredGames.length)}
              </p>
            </div>
          </div>

          <PageNavBar language={language} onBack={onBack} onGoHome={onGoHome} />
        </div>

        {/* Dedicated Game Top-Up Shops Strip (all game_topup shops grouped together here) */}
        {gameTopUpStores.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="font-display text-sm sm:text-base font-extrabold text-[#0A2540] flex items-center gap-2">
                <Store className="w-4 h-4 text-sky-600" />
                <span>{hubCopy.shopsTitle(gameTopUpStores.length)}</span>
              </h2>
              {selectedShopFilterId !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedShopFilterId('all')}
                  className="text-xs font-bold text-sky-700 hover:text-sky-900 underline cursor-pointer"
                >
                  {hubCopy.showAllShops}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {gameTopUpStores.map((shop) => {
                const isSelected = selectedShopFilterId === shop.id;
                const shopItemCount = gameList.filter((g) => g.storeId === shop.id).length;
                return (
                  <div
                    key={shop.id}
                    className={`glass-card rounded-3xl overflow-hidden transition-all ${
                      isSelected ? 'ring-2 ring-sky-500 border-sky-400' : ''
                    }`}
                  >
                    <div className="relative h-28 bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#0284C7] overflow-hidden">
                      {shop.bannerUrl?.trim() && (
                        <img
                          src={shop.bannerUrl.trim()}
                          alt={shop.name}
                          className="w-full h-full object-cover object-center"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />
                      <div className="absolute bottom-2.5 left-3 right-3 flex items-center gap-2.5">
                        <StoreLogoAvatar store={shop} size="md" />
                        <div className="min-w-0 text-white">
                          <p className="text-sm font-extrabold truncate drop-shadow">
                            {shop.name}
                          </p>
                          <p className="text-[11px] text-cyan-200 font-semibold truncate">
                            {shop.shopCode ? `${shop.shopCode} · ` : ''}
                            {hubCopy.itemsCount(shopItemCount)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedShopFilterId(isSelected ? 'all' : shop.id)
                        }
                        className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-sky-600 text-white'
                            : 'bg-sky-50 hover:bg-sky-100 text-[#0B3B68] border border-sky-200'
                        }`}
                      >
                        {isSelected ? hubCopy.viewingShop : hubCopy.viewShopItems}
                      </button>
                      {onOpenStoreChat && (
                        <button
                          type="button"
                          onClick={() => onOpenStoreChat(shop)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl btn-3d-blue text-white text-xs font-extrabold cursor-pointer shrink-0"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{hubCopy.chatShop}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {filteredGames.length === 0 && selectedShopFilterId !== 'all' && (
          <div className="glass-panel rounded-2xl p-5 text-center space-y-2">
            <p className="text-xs sm:text-sm font-semibold text-slate-600">
              {hubCopy.noItemsForShop}
            </p>
            <button
              type="button"
              onClick={() => setSelectedShopFilterId('all')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
            >
              {hubCopy.showAllShops}
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-5">
          {filteredGames.map((item) => {
            const linkedStore = item.storeId ? storeById.get(item.storeId) : undefined;
            const hasPromo =
              typeof item.promoPrice === 'number' &&
              item.promoPrice > 0 &&
              typeof item.regularPrice === 'number' &&
              item.regularPrice > item.promoPrice;
            const displayPrice =
              typeof item.promoPrice === 'number' && item.promoPrice > 0
                ? item.promoPrice
                : item.regularPrice || 0;
            const isOutOfStock = typeof item.stock === 'number' && item.stock <= 0;
            const pkgCount = item.packages?.length || 0;

            return (
              <article
                key={item.id}
                className="product-card-opt glass-card rounded-3xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  {/* Responsive Cover Banner Header */}
                  <div className={`relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-r ${item.gradient}`}>
                    <img
                      src={item.image?.trim() || linkedStore?.bannerUrl?.trim() || BANNER_GAME_PUBG_MOBILE_URL}
                      alt={item.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />

                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 flex-wrap">
                      {item.discountBadge && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 px-2.5 py-0.5 text-[11px] font-extrabold shadow-sm">
                          <Sparkles className="w-3 h-3" />
                          <span>{item.discountBadge}</span>
                        </span>
                      )}
                      {pkgCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/75 text-cyan-200 border border-cyan-400/40 px-2.5 py-0.5 text-[10px] font-bold">
                          <Gem className="w-3 h-3" />
                          <span>{pkgCount} ແພັກເກັດ</span>
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-3 left-3 right-3 flex items-end gap-2.5">
                      <div
                        className={`w-12 h-12 rounded-2xl overflow-hidden border-2 border-white/80 shadow-lg shrink-0 ${
                          item.logoBgClass || 'bg-slate-900'
                        }`}
                      >
                        {item.logoUrl?.trim() ? (
                          <img
                            src={item.logoUrl.trim()}
                            alt={item.name}
                            className={`w-full h-full ${item.logoImgClass || 'object-cover'}`}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-cyan-300">
                            <Gamepad2 className="w-6 h-6" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 text-white">
                        <h2 className="font-display text-sm sm:text-base font-extrabold leading-tight truncate drop-shadow">
                          {item.name}
                        </h2>
                        <p className="text-[11px] text-cyan-200 font-semibold truncate">
                          {item.currencyName}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Card Details */}
                  <div className="p-4 space-y-2.5">
                    {(linkedStore || item.storeName) && (
                      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-sky-50/90 border border-sky-100">
                        {linkedStore ? (
                          <StoreLogoAvatar store={linkedStore} size="sm" />
                        ) : item.storeLogoUrl?.trim() ? (
                          <img
                            src={item.storeLogoUrl.trim()}
                            alt={item.storeName}
                            className="w-6 h-6 rounded-lg object-cover border border-sky-200 shrink-0"
                          />
                        ) : (
                          <Store className="w-4 h-4 text-sky-600 shrink-0" />
                        )}
                        <span className="text-[11px] font-bold text-[#0B3B68] truncate">
                          {linkedStore?.name || item.storeName}
                        </span>
                      </div>
                    )}

                    <p className="text-xs font-bold text-[#0A2540] line-clamp-1">
                      {item.headline}
                    </p>
                    <p className="text-xs text-[#3C5675] leading-relaxed line-clamp-2 min-h-[36px]">
                      {item.description || item.subtitle}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="min-w-0">
                        {displayPrice > 0 && (
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            <span className="font-mono-tabular text-base font-extrabold text-[#0369A1]">
                              {formatPrice(displayPrice)}
                            </span>
                            {hasPromo && item.regularPrice && (
                              <span className="font-mono-tabular text-[11px] text-slate-400 line-through">
                                {formatPrice(item.regularPrice)}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {typeof item.stock === 'number' && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold font-mono-tabular shrink-0 ${
                            isOutOfStock
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-sky-50 text-sky-800 border border-sky-200'
                          }`}
                        >
                          <Package className="w-3 h-3" />
                          <span>
                            {isOutOfStock ? 'ສິນຄ້າໝົດ' : `ສະຕັອກ ${item.stock}`}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1">
                  <button
                    type="button"
                    disabled={isOutOfStock}
                    onClick={() => onSelectGame?.(item)}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl btn-3d-blue text-white text-xs sm:text-sm font-extrabold disabled:opacity-50 cursor-pointer"
                  >
                    <Zap className="w-4 h-4 fill-white" />
                    <span>
                      {isOutOfStock
                        ? 'ສິນຄ້າໝົດຊົ່ວຄາວ'
                        : pkgCount > 0
                        ? `ເລືອກແພັກເກັດ (${pkgCount})`
                        : 'ເລືອກເຕີມເກມນີ້'}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  // Single Game Detail View
  const activeGame = game;
  const linkedStore = activeGame.storeId
    ? storeById.get(activeGame.storeId)
    : undefined;
  const gamePackages = activeGame.packages || [];
  const selectedPkg =
    gamePackages.find((p) => p.id === selectedPackageId) || gamePackages[0];
  const hasPromo =
    typeof activeGame.promoPrice === 'number' &&
    activeGame.promoPrice > 0 &&
    typeof activeGame.regularPrice === 'number' &&
    activeGame.regularPrice > activeGame.promoPrice;
  const displayPrice =
    typeof activeGame.promoPrice === 'number' && activeGame.promoPrice > 0
      ? activeGame.promoPrice
      : activeGame.regularPrice || 0;

  return (
    <section className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 pb-16 min-h-[75vh] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {activeGame.logoUrl?.trim() ? (
            <div
              className={`w-11 h-11 rounded-xl overflow-hidden border border-sky-200 shadow-sm shrink-0 ${
                activeGame.logoBgClass || 'bg-slate-900'
              }`}
            >
              <img
                src={activeGame.logoUrl.trim()}
                alt={activeGame.name}
                className={`w-full h-full ${activeGame.logoImgClass || 'object-cover'}`}
              />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white flex items-center justify-center shadow-sm">
              <Gamepad2 className="w-5 h-5" />
            </div>
          )}
          <div>
            <h1 className="font-display text-lg sm:text-xl font-extrabold text-[#0A2540]">
              {activeGame.name}
            </h1>
            <p className="text-xs text-[#3C5675]">{activeGame.currencyName}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onSelectGame && (
            <button
              type="button"
              onClick={() => onSelectGame(null)}
              className="glass-capsule inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold text-[#0B3B68] hover:text-[#0284C7] cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>ເບິ່ງເກມທັງໝົດ ({gameList.length})</span>
            </button>
          )}
          <PageNavBar language={language} onBack={onBack} onGoHome={onGoHome} />
        </div>
      </div>

      {/* Linked Game Top-Up Shop Cover Banner with Transparent Shop Logo & Direct Chat */}
      {linkedStore && (
        linkedStore.bannerUrl?.trim() ? (
          <div className="relative rounded-3xl overflow-hidden border border-sky-200/80 shadow-[0_16px_38px_-14px_rgba(7,37,79,0.4)] bg-slate-900">
            <div className="relative w-full min-h-[144px] sm:min-h-[180px] flex items-end">
              <img
                src={linkedStore.bannerUrl.trim()}
                alt={`${linkedStore.name} cover banner`}
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/15" />

              <div className="relative z-10 w-full p-4 sm:p-5 flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <StoreLogoAvatar
                    store={linkedStore}
                    size="lg"
                    className="ms-logo-box-banner"
                  />
                  <div className="min-w-0 text-white">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-500/85 text-white border border-indigo-300/40 backdrop-blur-xs">
                        ຮ້ານເຕີມເກມ
                      </span>
                      {linkedStore.shopCode && (
                        <span className="text-[11px] font-mono-tabular font-bold text-cyan-200">
                          {linkedStore.shopCode}
                        </span>
                      )}
                    </div>
                    <p className="font-display text-base sm:text-xl font-extrabold text-white truncate drop-shadow">
                      {linkedStore.name}
                    </p>
                    <p className="text-xs text-sky-100/90">
                      {linkedStore.city[language] || linkedStore.city.lo}
                      {linkedStore.phone ? ` · ${linkedStore.phone}` : ''}
                    </p>
                  </div>
                </div>

                {onOpenStoreChat && (
                  <button
                    type="button"
                    onClick={() => onOpenStoreChat(linkedStore)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full btn-3d-blue text-white text-xs sm:text-sm font-extrabold cursor-pointer shadow-lg"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>ແຊັດກັບຮ້ານເຕີມເກມ</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="glass-panel rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3 border-sky-200">
            <div className="flex items-center gap-3 min-w-0">
              <StoreLogoAvatar store={linkedStore} size="lg" />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                    ຮ້ານເຕີມເກມ
                  </span>
                  {linkedStore.shopCode && (
                    <span className="text-[11px] font-mono-tabular font-bold text-sky-700">
                      {linkedStore.shopCode}
                    </span>
                  )}
                </div>
                <p className="font-display text-base font-extrabold text-[#0A2540] truncate">
                  {linkedStore.name}
                </p>
                <p className="text-xs text-[#3C5675]">
                  {linkedStore.city[language] || linkedStore.city.lo}
                  {linkedStore.phone ? ` · ${linkedStore.phone}` : ''}
                </p>
              </div>
            </div>

            {onOpenStoreChat && (
              <button
                type="button"
                onClick={() => onOpenStoreChat(linkedStore)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full btn-3d-blue text-white text-xs sm:text-sm font-extrabold cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>ແຊັດກັບຮ້ານເຕີມເກມ</span>
              </button>
            )}
          </div>
        )
      )}

      <div className="glass-panel rounded-3xl overflow-hidden">
        <div className={`relative h-48 sm:h-64 lg:h-72 bg-gradient-to-r ${activeGame.gradient}`}>
          <img
            src={activeGame.image?.trim() || linkedStore?.bannerUrl?.trim() || BANNER_GAME_PUBG_MOBILE_URL}
            alt={activeGame.name}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/88 via-slate-950/35 to-transparent flex items-end justify-between gap-4 p-5 sm:p-6">
            <div className="text-white space-y-1.5 min-w-0">
              {activeGame.discountBadge && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 text-slate-950 px-3 py-0.5 text-xs font-extrabold">
                  {activeGame.discountBadge}
                </span>
              )}
              <h2 className="font-display text-xl sm:text-2xl font-extrabold drop-shadow">
                {activeGame.headline || activeGame.name}
              </h2>
              {displayPrice > 0 && (
                <div className="flex items-baseline gap-2 flex-wrap pt-0.5">
                  <span className="font-mono-tabular text-lg sm:text-xl font-extrabold text-cyan-300">
                    {formatPrice(displayPrice)}
                  </span>
                  {hasPromo && activeGame.regularPrice && (
                    <span className="font-mono-tabular text-xs text-white/70 line-through">
                      {formatPrice(activeGame.regularPrice)}
                    </span>
                  )}
                  {typeof activeGame.stock === 'number' && (
                    <span className="text-[11px] font-bold text-white/90 bg-white/15 px-2.5 py-0.5 rounded-full">
                      ສະຕັອກ: {activeGame.stock}
                    </span>
                  )}
                </div>
              )}
            </div>
            {activeGame.logoUrl?.trim() && (
              <div
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-white/60 shadow-xl shrink-0 ${
                  activeGame.logoBgClass || 'bg-slate-900'
                }`}
              >
                <img
                  src={activeGame.logoUrl.trim()}
                  alt={activeGame.name}
                  className={`w-full h-full ${activeGame.logoImgClass || 'object-cover'}`}
                />
              </div>
            )}
          </div>
        </div>

        <div className="p-5 sm:p-8 space-y-6">
          {activeGame.description && (
            <div className="text-sm font-medium text-[#0A2540] leading-relaxed bg-sky-50/85 border border-sky-200 rounded-2xl px-4 py-3.5">
              <p className="text-[11px] font-extrabold text-sky-700 mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>ລາຍລະອຽດໂປຣໂມຊັນ & ຂໍ້ມູນການເຕີມ</span>
              </p>
              <p>{activeGame.description}</p>
            </div>
          )}

          {/* Selectable Multi-Package Grid */}
          {gamePackages.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="font-display text-base sm:text-lg font-extrabold text-[#0A2540] flex items-center gap-2">
                  <Gem className="w-5 h-5 text-sky-600" />
                  <span>ເລືອກແພັກເກັດເພັດ / ຄູປອງ ({gamePackages.length} ແພັກເກັດ)</span>
                </h3>
                {selectedPkg && (
                  <span className="text-xs font-extrabold text-sky-800 bg-sky-100 border border-sky-200 px-3 py-1 rounded-full">
                    ເລືອກຢູ່: {selectedPkg.name} ({selectedPkg.amountLabel})
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {gamePackages.map((pkg) => {
                  const isActivePkg = selectedPkg?.id === pkg.id;
                  const pkgHasPromo =
                    typeof pkg.promoPrice === 'number' &&
                    pkg.promoPrice > 0 &&
                    pkg.promoPrice < pkg.price;
                  const pkgFinalPrice = pkgHasPromo
                    ? pkg.promoPrice!
                    : pkg.price;

                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedPackageId(pkg.id)}
                      className={`text-left rounded-2xl p-3.5 border-2 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                        isActivePkg
                          ? 'bg-gradient-to-br from-sky-50 to-cyan-50 border-sky-500 shadow-md'
                          : 'bg-white/90 hover:bg-sky-50/50 border-sky-100 hover:border-sky-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-14 h-14 rounded-xl bg-slate-900 border border-sky-200 overflow-hidden shrink-0 flex items-center justify-center">
                          {pkg.imageUrl?.trim() ? (
                            <img
                              src={pkg.imageUrl.trim()}
                              alt={pkg.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Gem className="w-6 h-6 text-cyan-300" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-sm font-extrabold text-[#0A2540] truncate">
                              {pkg.name}
                            </p>
                            {isActivePkg && (
                              <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                            )}
                          </div>
                          <p className="text-xs font-bold text-sky-700 mt-0.5">
                            {pkg.amountLabel}
                          </p>
                          {pkg.promoDetails && (
                            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-0.5 mt-1.5 line-clamp-2">
                              {pkg.promoDetails}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-sky-100 flex items-baseline justify-between gap-2">
                        <span className="font-mono-tabular text-base font-extrabold text-[#0369A1]">
                          {formatPrice(pkgFinalPrice)}
                        </span>
                        {pkgHasPromo && (
                          <span className="font-mono-tabular text-[11px] text-slate-400 line-through">
                            {formatPrice(pkg.price)}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-sky-50/80 border border-sky-200">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-[#3C5675]">
                    ແພັກເກັດທີ່ເລືອກ:
                  </p>
                  <p className="text-sm sm:text-base font-extrabold text-[#0A2540]">
                    {selectedPkg?.name} · {selectedPkg?.amountLabel} —{' '}
                    <span className="text-[#0369A1] font-mono-tabular">
                      {formatPrice(
                        selectedPkg?.promoPrice && selectedPkg.promoPrice > 0
                          ? selectedPkg.promoPrice
                          : selectedPkg?.price || 0
                      )}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      const minutes =
                        linkedStore?.gamePaymentConfig?.countdownMinutes || 15;
                      setCountdownSecLeft(minutes * 60);
                      setPayStep(1);
                      setCustomFieldErrors({});
                      setSlipError('');
                      setPayModalOpen(true);
                    }}
                    className="btn-3d-emerald inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-white text-xs sm:text-sm font-extrabold cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>ຊຳລະເງິນ & ເຕີມເກມທັນທີ</span>
                  </button>
                  {linkedStore && onOpenStoreChat && (
                    <button
                      type="button"
                      onClick={() => onOpenStoreChat(linkedStore)}
                      className="btn-3d-blue inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-white text-xs sm:text-sm font-extrabold cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>ແຊັດຮ້ານເຕີມເກມ</span>
                    </button>
                  )}
                  {onSelectGame && (
                    <button
                      type="button"
                      onClick={() => onSelectGame(null)}
                      className="glass-capsule inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold text-[#0B3B68] cursor-pointer"
                    >
                      <LayoutGrid className="w-4 h-4" />
                      <span>ເບິ່ງເກມທັງໝົດ</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center space-y-4 py-4">
              <div className="w-16 h-16 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 mx-auto flex items-center justify-center shadow-xs">
                <Zap className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <p className="font-display text-xl sm:text-2xl font-extrabold text-[#0A2540]">
                  ພ້ອມໃຫ້ບໍລິການເຕີມເກມ {activeGame.name}
                </p>
                <p className="text-xs sm:text-sm text-[#3C5675] max-w-md mx-auto leading-relaxed">
                  ກົດປຸ່ມຊຳລະເງິນເພື່ອປ້ອນ UID/Server ແລະ ສະແກນ QR Code ຊຳລະເງິນສະເພາະຮ້ານເຕີມເກມໄດ້ທັນທີ
                </p>
              </div>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                {displayPrice > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const minutes =
                        linkedStore?.gamePaymentConfig?.countdownMinutes || 15;
                      setCountdownSecLeft(minutes * 60);
                      setPayStep(1);
                      setCustomFieldErrors({});
                      setSlipError('');
                      setPayModalOpen(true);
                    }}
                    className="btn-3d-emerald inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-white text-xs sm:text-sm font-extrabold cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>ຊຳລະເງິນ & ເຕີມເກມທັນທີ</span>
                  </button>
                )}
                {linkedStore && onOpenStoreChat && (
                  <button
                    type="button"
                    onClick={() => onOpenStoreChat(linkedStore)}
                    className="btn-3d-blue inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>ແຊັດກັບຮ້ານເຕີມເກມ</span>
                  </button>
                )}
                {onSelectGame && (
                  <button
                    type="button"
                    onClick={() => onSelectGame(null)}
                    className="glass-capsule inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold text-[#0B3B68] cursor-pointer"
                  >
                    <LayoutGrid className="w-4 h-4" />
                    <span>ເບິ່ງເກມທັງໝົດ</span>
                  </button>
                )}
                <PageNavBar language={language} onBack={onBack} onGoHome={onGoHome} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* DEDICATED 2-STEP GAME TOP-UP PAYMENT MODAL (ISOLATED FROM STORE CART) */}
      {/* ===================================================================== */}
      {payModalOpen && (() => {
        const payConfig = linkedStore?.gamePaymentConfig;
        const fieldsToRender: GamePaymentCustomField[] =
          (activeGame.customFields && activeGame.customFields.length > 0
            ? activeGame.customFields
            : payConfig?.customFields && payConfig.customFields.length > 0
            ? payConfig.customFields
            : DEFAULT_GAME_PAYMENT_FIELDS);

        const payableAmount = selectedPkg
          ? selectedPkg.promoPrice && selectedPkg.promoPrice > 0
            ? selectedPkg.promoPrice
            : selectedPkg.price
          : displayPrice;

        const bankName =
          payConfig?.bankName || fallbackBankSettings?.bankName || 'BCEL One';
        const accountName =
          payConfig?.accountName ||
          fallbackBankSettings?.accountName ||
          linkedStore?.name ||
          'GAME TOP-UP SHOP';
        const accountNumber =
          payConfig?.accountNumber ||
          fallbackBankSettings?.accountNumber ||
          '010-12-00-889900-001';
        const qrImage =
          payConfig?.qrCodeImageUrl || fallbackBankSettings?.qrCodeImageUrl || '';

        const mins = Math.floor(countdownSecLeft / 60);
        const secs = countdownSecLeft % 60;
        const countdownFormatted = `${String(mins).padStart(2, '0')}:${String(
          secs
        ).padStart(2, '0')}`;
        const isExpired = countdownSecLeft <= 0;

        const handleValidateStep1 = (e: React.FormEvent) => {
          e.preventDefault();
          const errs: Record<string, string> = {};
          fieldsToRender.forEach((f) => {
            const val = (customFieldValues[f.id] || '').trim();
            if (f.required && !val) {
              errs[f.id] = `ກະລຸນາປ້ອນ "${f.label}" ໃຫ້ຄົບຖ້ວນ`;
            }
          });
          if (Object.keys(errs).length > 0) {
            setCustomFieldErrors(errs);
            return;
          }
          setCustomFieldErrors({});
          setCountdownSecLeft((payConfig?.countdownMinutes || 15) * 60);
          setPayStep(2);

          const draftOrderId = `GAME-${Date.now().toString(36).toUpperCase().slice(-6)}`;
          draftOrderIdRef.current = draftOrderId;
          const fieldSummary = fieldsToRender
            .map((f) => `${f.label}: ${(customFieldValues[f.id] || '').trim()}`)
            .filter((s) => !s.endsWith(': '))
            .join(' | ');
          const pkgLabel = selectedPkg
            ? `${activeGame.name} — ${selectedPkg.name} (${selectedPkg.amountLabel})`
            : activeGame.name;
          void notifyQrPaymentOpenedWebhook({
            orderId: draftOrderId,
            itemsSummary: fieldSummary ? `${pkgLabel} [${fieldSummary}]` : pkgLabel,
            total: payableAmount,
            customerName: currentCustomer?.fullName || 'ລູກຄ້າເຕີມເກມ',
            customerId: currentCustomer?.customerId,
            customerPhone: currentCustomer?.phone || '-',
            shippingBranch: `ເຕີມເກມອອນລາຍ · ${linkedStore?.name || activeGame.storeName || 'Mini Shop'}`,
            paymentMethodLabel: payConfig?.bankName || fallbackBankSettings?.bankName || 'QR ໂອນເງິນເຕີມເກມ',
            paymentAccountUsed: payConfig?.accountNumber || fallbackBankSettings?.accountNumber,
            mode: 'game_topup',
            storeId: linkedStore?.id || activeGame.storeId,
            storeName: linkedStore?.name || activeGame.storeName,
            storeOwnerEmail: linkedStore?.ownerEmail,
            shopCode: linkedStore?.shopCode,
          });
        };

        const handleSlipUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
          const file = e.target.files?.[0];
          if (!file) return;
          if (!file.type.startsWith('image/')) {
            setSlipError('ກະລຸນາເລືອກໄຟລ໌ຮູບພາບສະລິບໂອນເງິນ');
            return;
          }
          setSlipError('');
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              setSlipDataUrl(reader.result);
            }
          };
          reader.readAsDataURL(file);
        };

        const handleConfirmGameOrder = () => {
          if (isExpired) {
            setSlipError('ໝົດເວລາຊຳລະເງິນແລ້ວ ກະລຸນາກົດສ້າງລາຍການໃໝ່');
            return;
          }
          const labeledValues: Record<string, string> = {};
          fieldsToRender.forEach((f) => {
            labeledValues[f.label] = (customFieldValues[f.id] || '').trim();
          });
          onSubmitGameTopUpOrder?.({
            orderId: draftOrderIdRef.current || undefined,
            game: activeGame,
            store: linkedStore,
            pkg: selectedPkg,
            customFields: labeledValues,
            amount: payableAmount,
            slipUrl: slipDataUrl || undefined,
          });
          setPayStep(3);
        };

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
            role="dialog"
            aria-modal="true"
            aria-label="ລະບົບຊຳລະເງິນເຕີມເກມ"
            onClick={() => setPayModalOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl bg-white border border-sky-200 shadow-2xl overflow-hidden max-h-[calc(100dvh-1.75rem)] sm:max-h-[90dvh] flex flex-col my-auto"
            >
              {/* Modal Header */}
              <div className="px-5 py-4 bg-gradient-to-r from-[#0A2540] via-[#1E3A8A] to-[#0284C7] text-white flex items-center justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-cyan-200">
                    ລະບົບຊຳລະເງິນຮ້ານເຕີມເກມ (ແຍກສະເພາະ)
                  </p>
                  <h3 className="font-display text-base sm:text-lg font-extrabold truncate">
                    {activeGame.name} {selectedPkg ? `· ${selectedPkg.amountLabel}` : ''}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPayModalOpen(false)}
                  className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Step Indicator */}
              <div className="px-5 py-2.5 bg-sky-50 border-b border-sky-100 flex items-center justify-between text-xs font-bold shrink-0">
                <span className={payStep === 1 ? 'text-sky-700' : 'text-emerald-700'}>
                  1. ປ້ອນຂໍ້ມູນໄອດີເກມ
                </span>
                <span className="text-slate-300">→</span>
                <span
                  className={
                    payStep === 2
                      ? 'text-sky-700'
                      : payStep === 3
                      ? 'text-emerald-700'
                      : 'text-slate-400'
                  }
                >
                  2. ສະແກນ QR ຊຳລະເງິນ
                </span>
                <span className="text-slate-300">→</span>
                <span className={payStep === 3 ? 'text-emerald-700' : 'text-slate-400'}>
                  3. ສຳເລັດ
                </span>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
              {/* STEP 1: Custom Required Fields */}
              {payStep === 1 && (
                <form onSubmit={handleValidateStep1} noValidate className="p-5 space-y-4">
                  <div className="p-3.5 rounded-2xl bg-indigo-50/80 border border-indigo-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-indigo-900 truncate">
                        {selectedPkg ? selectedPkg.name : activeGame.name}
                      </p>
                      <p className="text-[11px] text-indigo-700">
                        {selectedPkg ? selectedPkg.amountLabel : activeGame.currencyName}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-lg font-extrabold text-[#0369A1] shrink-0">
                      {formatPrice(payableAmount)}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {fieldsToRender.map((field) => {
                      const err = customFieldErrors[field.id];
                      return (
                        <div key={field.id} className="space-y-1">
                          <label className="text-xs font-bold text-[#0A2540] block">
                            {field.label} {field.required ? '*' : '(ບໍ່ບັງຄັບ)'}
                          </label>
                          <input
                            type="text"
                            value={customFieldValues[field.id] || ''}
                            onChange={(e) => {
                              setCustomFieldValues((prev) => ({
                                ...prev,
                                [field.id]: e.target.value,
                              }));
                              if (err) {
                                setCustomFieldErrors((prev) => ({
                                  ...prev,
                                  [field.id]: '',
                                }));
                              }
                            }}
                            placeholder={field.placeholder || `ປ້ອນ ${field.label}...`}
                            className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-2xl focus:outline-none ${
                              err
                                ? 'border-rose-500 ring-2 ring-rose-200'
                                : 'border-sky-200 focus:border-sky-500'
                            }`}
                          />
                          {err && (
                            <p className="text-[11px] font-bold text-rose-600">
                              {err}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setPayModalOpen(false)}
                      className="px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      ຍົກເລີກ
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full btn-3d-blue text-white text-xs sm:text-sm font-extrabold cursor-pointer"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>ດຳເນີນການໄປໜ້າ QR ຊຳລະເງິນ</span>
                    </button>
                  </div>
                </form>
              )}

              {/* STEP 2: Dedicated QR Code + Live Countdown Timer */}
              {payStep === 2 && (
                <div className="p-5 space-y-4">
                  <div
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                      isExpired
                        ? 'bg-rose-50 border-rose-300 text-rose-800'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <Clock className="w-4 h-4 shrink-0" />
                      <span>
                        {isExpired
                          ? 'ໝົດເວລາຊຳລະເງິນແລ້ວ'
                          : 'ເວລາທີ່ເຫຼືອໃນການໂອນເງິນ:'}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-base font-extrabold">
                      {countdownFormatted}
                    </span>
                  </div>

                  {/* QR Code Card */}
                  <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 flex flex-col items-center text-center space-y-2.5">
                    {qrImage ? (
                      <img
                        src={qrImage}
                        alt="QR ຊຳລະເງິນເຕີມເກມ"
                        className="w-48 h-48 rounded-2xl object-contain bg-white p-2 border border-sky-200 shadow-sm"
                      />
                    ) : (
                      <div className="w-44 h-44 rounded-2xl bg-white border-2 border-dashed border-sky-300 flex flex-col items-center justify-center gap-2 p-3">
                        <QrCode className="w-20 h-20 text-[#0A2540]" />
                        <span className="text-[11px] font-bold text-sky-700">
                          QR ໂອນເງິນ {bankName}
                        </span>
                      </div>
                    )}
                    <div className="space-y-0.5">
                      <p className="text-xs font-extrabold text-[#0A2540]">
                        {bankName} · {accountName}
                      </p>
                      <p className="text-sm font-mono-tabular font-extrabold text-[#0369A1]">
                        {accountNumber}
                      </p>
                      <p className="text-base font-mono-tabular font-extrabold text-emerald-700 pt-1">
                        ຍອດໂອນ: {formatPrice(payableAmount)}
                      </p>
                    </div>
                  </div>

                  {/* Optional Payment Slip Upload */}
                  <div className="space-y-2">
                    <input
                      ref={slipInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleSlipUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => slipInputRef.current?.click()}
                      className="w-full py-2.5 px-4 rounded-2xl border border-dashed border-sky-300 bg-white hover:bg-sky-50 text-xs font-bold text-[#0B3B68] inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Upload className="w-4 h-4 text-sky-600" />
                      <span>
                        {slipDataUrl
                          ? 'ປ່ຽນຮູບສະລິບໂອນເງິນ (ແນບແລ້ວ ✓)'
                          : 'ແນບຮູບສະລິບໂອນເງິນ (ເພື່ອກວດສອບໄວຂຶ້ນ)'}
                      </span>
                    </button>
                    {slipDataUrl && (
                      <img
                        src={slipDataUrl}
                        alt="ສະລິບໂອນເງິນ"
                        className="w-full max-h-36 object-contain rounded-xl border border-sky-200 bg-slate-50"
                      />
                    )}
                    {slipError && (
                      <p className="text-xs font-bold text-rose-600">{slipError}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setPayStep(1)}
                      className="px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      ← ແກ້ໄຂຂໍ້ມູນ
                    </button>
                    <button
                      type="button"
                      disabled={isExpired}
                      onClick={handleConfirmGameOrder}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full btn-3d-emerald text-white text-xs sm:text-sm font-extrabold disabled:opacity-50 cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>ຢືນຢັນແຈ້ງຊຳລະເງິນ</span>
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: Order Submitted Success */}
              {payStep === 3 && (
                <div className="p-6 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-display text-lg font-extrabold text-[#0A2540]">
                      ສົ່ງຄຳສັ່ງເຕີມເກມສຳເລັດແລ້ວ!
                    </h4>
                    <p className="text-xs text-[#3C5675] leading-relaxed">
                      ລະບົບໄດ້ສົ່ງຂໍ້ມູນການຊຳລະເງິນໄປຍັງຮ້ານເຕີມເກມແລ້ວ. ເພັດ/ຄູປອງຈະເຂົ້າໄອດີຂອງທ່ານພາຍໃນ 1-5 ນາທີ ຫຼັງກວດສອບຍອດເງິນ.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPayModalOpen(false)}
                    className="px-6 py-2.5 rounded-full btn-3d-blue text-white text-xs sm:text-sm font-extrabold cursor-pointer"
                  >
                    ຕົກລົງ
                  </button>
                </div>
              )}
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
};
