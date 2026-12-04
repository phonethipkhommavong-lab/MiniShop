import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Gamepad2,
  Image as ImageIcon,
  Info,
  Lock,
  Megaphone,
  Package,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
} from 'lucide-react';
import {
  AdminRole,
  Product,
  PromoAdRecord,
  PromoAdType,
  ShopType,
  StoreProfile,
} from '../../types/shop';
import type { GameTopUpItem } from '../GameTopUpBanner';
import { getStoreIdForProduct } from '../../data/storeReviews';
import {
  createPromoAdOnServer,
  deletePromoAdOnServer,
} from '../../services/accountSyncService';
import { AdminPasswordConfirmModal } from './AdminPasswordConfirmModal';

interface AdminAdsManagerTabProps {
  stores: StoreProfile[];
  products: Product[];
  gameTopUps: GameTopUpItem[];
  promoAds: PromoAdRecord[];
  onPromoAdsChange: (nextAds: PromoAdRecord[]) => void;
  currentRole: AdminRole;
  lockedStoreId?: string;
  lockedShopType?: ShopType;
  formatPrice: (lak: number) => string;
  onOpenStoreBannerSetup?: (storeId: string, shopType: ShopType) => void;
}

interface CandidateAdItem {
  itemId: string;
  itemName: string;
  imageUrl: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  stock: number;
  shopType: ShopType;
  storeId: string;
  storeName: string;
  storeLogoUrl?: string;
}

function formatRemainingDurationLao(expiresAt: number, now: number): string {
  const diff = expiresAt - now;
  if (diff <= 0) return 'ໝົດອາຍຸແລ້ວ';
  const totalMinutes = Math.floor(diff / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  if (days > 0) return `ເຫຼືອ ${days} ມື້ ${hours} ຊົ່ວໂມງ`;
  if (hours > 0) return `ເຫຼືອ ${hours} ຊົ່ວໂມງ ${mins} ນາທີ`;
  return `ເຫຼືອ ${Math.max(1, mins)} ນາທີ`;
}

export const AdminAdsManagerTab: React.FC<AdminAdsManagerTabProps> = ({
  stores,
  products,
  gameTopUps,
  promoAds,
  onPromoAdsChange,
  currentRole,
  lockedStoreId,
  lockedShopType,
  formatPrice,
  onOpenStoreBannerSetup,
}) => {
  const isShopOwner = currentRole === 'shop_owner' && Boolean(lockedStoreId);
  const [adTypeTab, setAdTypeTab] = useState<PromoAdType>('banner');
  const [selectedStoreId, setSelectedStoreId] = useState<string>(() => {
    if (isShopOwner && lockedStoreId) return lockedStoreId;
    return stores[0]?.id || '';
  });
  const [nowTs, setNowTs] = useState<number>(() => Date.now());
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [pendingCreateCandidate, setPendingCreateCandidate] =
    useState<CandidateAdItem | null>(null);
  const [pendingDeleteAd, setPendingDeleteAd] = useState<PromoAdRecord | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (isShopOwner && lockedStoreId) {
      setSelectedStoreId(lockedStoreId);
    } else if (!selectedStoreId && stores.length > 0) {
      setSelectedStoreId(stores[0].id);
    }
  }, [isShopOwner, lockedStoreId, selectedStoreId, stores]);

  const activeStore = useMemo(
    () => stores.find((s) => s.id === selectedStoreId) || stores[0] || null,
    [stores, selectedStoreId]
  );

  const activeShopType: ShopType =
    activeStore?.shopType === 'game_topup' || lockedShopType === 'game_topup'
      ? 'game_topup'
      : 'general';

  const hasStoreBanner = Boolean(activeStore?.bannerUrl?.trim());

  const activeStoreBanners = useMemo(
    () =>
      promoAds.filter(
        (ad) =>
          ad.adType === 'banner' &&
          ad.storeId === activeStore?.id &&
          ad.expiresAt > nowTs
      ),
    [promoAds, activeStore?.id, nowTs]
  );

  const activeStorePopups = useMemo(
    () =>
      promoAds.filter(
        (ad) =>
          ad.adType === 'popup' &&
          ad.storeId === activeStore?.id &&
          ad.expiresAt > nowTs
      ),
    [promoAds, activeStore?.id, nowTs]
  );

  // Build candidate items for selected store (either general products OR game top-up items)
  const candidates = useMemo<CandidateAdItem[]>(() => {
    if (!activeStore) return [];
    if (activeShopType === 'game_topup') {
      return gameTopUps
        .filter((g) => g.storeId === activeStore.id)
        .map((g) => {
          const regular = g.regularPrice || g.packages?.[0]?.price || 0;
          const promo = g.promoPrice || g.packages?.[0]?.promoPrice || regular;
          const discountPercent =
            regular > promo && regular > 0
              ? Math.round(((regular - promo) / regular) * 100)
              : 0;
          const stock =
            typeof g.stock === 'number'
              ? g.stock
              : g.packages?.reduce((sum, p) => sum + (p.stock || 0), 0) || 0;
          return {
            itemId: g.id,
            itemName: g.name,
            imageUrl: g.image || activeStore.bannerUrl || activeStore.logoUrl || '',
            price: promo > 0 ? promo : regular,
            originalPrice: regular,
            discountPercent,
            stock,
            shopType: 'game_topup' as const,
            storeId: activeStore.id,
            storeName: activeStore.name,
            storeLogoUrl: activeStore.logoUrl,
          };
        });
    }

    return products
      .filter((p) => getStoreIdForProduct(p) === activeStore.id)
      .map((p) => {
        const discountFromPrices =
          p.originalPrice && p.originalPrice > p.price
            ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
            : 0;
        const discountPercent = Math.max(p.discountPercent || 0, discountFromPrices);
        return {
          itemId: p.id,
          itemName: p.name,
          imageUrl: p.bannerImageUrl || p.image || '',
          price: p.price,
          originalPrice: p.originalPrice || p.price,
          discountPercent,
          stock: p.stock || 0,
          shopType: 'general' as const,
          storeId: activeStore.id,
          storeName: activeStore.name,
          storeLogoUrl: activeStore.logoUrl,
        };
      });
  }, [activeStore, activeShopType, gameTopUps, products]);

  const visibleAdsList = useMemo(() => {
    if (isShopOwner && lockedStoreId) {
      return promoAds.filter((a) => a.storeId === lockedStoreId);
    }
    return promoAds;
  }, [promoAds, isShopOwner, lockedStoreId]);

  const evaluateEligibility = (item: CandidateAdItem, type: PromoAdType) => {
    const reasons: string[] = [];
    if (!hasStoreBanner) {
      reasons.push(
        'ต้องเพิ่มแบนเนอร์ร้านค้า (1700 × 400 px) ก่อนจึงจะสร้างโฆษณาได้ / ຕ້ອງເພີ່ມແບນເນີຮ້ານຄ້າກ່ອນຈຶ່ງສ້າງໂຄສະນາໄດ້'
      );
    }
    if (!item.imageUrl) {
      reasons.push('ຍັງບໍ່ມີຮູບພາບສິນຄ້າ');
    }
    if (type === 'banner') {
      if (item.discountPercent < 30) {
        reasons.push(
          `ສ່ວນຫຼຸດປັດຈຸບັນ ${item.discountPercent}% (ຕ້ອງຫຼຸດຕັ້ງແຕ່ 30% ຂຶ້ນໄປ)`
        );
      }
      if (item.stock < 20) {
        reasons.push(`ສະຕັອກປັດຈຸບັນ ${item.stock} ຊິ້ນ (ຕ້ອງມີຢ່າງໜ້ອຍ 20 ຊິ້ນ)`);
      }
      if (activeStoreBanners.length >= 2) {
        reasons.push('ຮ້ານຄ້ານີ້ລົງໂຄສະນາແບບແບນເນີຄົບ 2 ລາຍການແລ້ວໃນຮອບ 15 ມື້ນີ້');
      }
      if (activeStoreBanners.some((a) => a.itemId === item.itemId)) {
        reasons.push('ສິນຄ້ານີ້ກຳລັງສະແດງໂຄສະນາແບບແບນເນີຢູ່ແລ້ວ');
      }
    } else {
      if (item.discountPercent < 50) {
        reasons.push(
          `ສ່ວນຫຼຸດປັດຈຸບັນ ${item.discountPercent}% (ຕ້ອງຫຼຸດຕັ້ງແຕ່ 50% ຂຶ້ນໄປ)`
        );
      }
      if (item.stock < 30) {
        reasons.push(`ສະຕັອກປັດຈຸບັນ ${item.stock} ຊິ້ນ (ຕ້ອງມີຢ່າງໜ້ອຍ 30 ຊິ້ນ)`);
      }
      if (activeStorePopups.some((a) => a.itemId === item.itemId)) {
        reasons.push('ສິນຄ້ານີ້ກຳລັງລົງໂຄສະນາແບບປັອບອັບຢູ່ແລ້ວ');
      }
    }
    return { eligible: reasons.length === 0, reasons };
  };

  const handleConfirmCreateAd = async (password: string) => {
    if (!pendingCreateCandidate || !activeStore?.bannerUrl?.trim()) return;
    const res = await createPromoAdOnServer({
      adType: adTypeTab,
      shopType: pendingCreateCandidate.shopType,
      storeId: pendingCreateCandidate.storeId,
      storeName: pendingCreateCandidate.storeName,
      storeLogoUrl: pendingCreateCandidate.storeLogoUrl,
      storeBannerUrl: activeStore.bannerUrl.trim(),
      itemId: pendingCreateCandidate.itemId,
      itemName: pendingCreateCandidate.itemName,
      itemPrice: pendingCreateCandidate.price,
      originalPrice: pendingCreateCandidate.originalPrice,
      discountPercent: pendingCreateCandidate.discountPercent,
      stock: pendingCreateCandidate.stock,
      imageUrl: pendingCreateCandidate.imageUrl,
      password,
    });
    onPromoAdsChange(res.ads);
    setStatusMessage({
      type: 'success',
      text:
        adTypeTab === 'banner'
          ? `ບັນທຶກໂຄສະນາແບບແບນເນີ "${pendingCreateCandidate.itemName}" ສຳເລັດແລ້ວ! ລະບົບຈະສະແດງສຸ່ມອັດຕະໂນມັດທຸກ 15 ນາທີ ແລະ ລັອກໄວ້ເປັນເວລາ 15 ມື້`
          : `ບັນທຶກໂຄສະນາແບບປັອບອັບ "${pendingCreateCandidate.itemName}" ສຳເລັດແລ້ວ! ລະບົບຈະສຸ່ມສະແດງ 3 ຮູບທຸກ 5 ນາທີແບບ Real-time`,
    });
    setPendingCreateCandidate(null);
  };

  const handleConfirmDeleteAd = async (password: string) => {
    if (!pendingDeleteAd) return;
    const res = await deletePromoAdOnServer(pendingDeleteAd.id, password);
    onPromoAdsChange(res.ads);
    setStatusMessage({
      type: 'success',
      text: `ລຶບລາຍການໂຄສະນາ "${pendingDeleteAd.itemName}" ອອກຈາກລະບົບແລ້ວ`,
    });
    setPendingDeleteAd(null);
  };

  const bannerActiveCountAll = promoAds.filter(
    (a) => a.adType === 'banner' && a.expiresAt > nowTs
  ).length;
  const popupActiveCountAll = promoAds.filter(
    (a) => a.adType === 'popup' && a.expiresAt > nowTs
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#0F2942] via-[#124570] to-[#0284C7] rounded-3xl p-5 sm:p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Megaphone className="w-6 h-6 text-cyan-200" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold">
                ຈັດການໂຄສະນາ ແລະ ໂປຣໂມຊັນ (Real-time)
              </h2>
              <p className="text-xs sm:text-sm text-sky-100 mt-0.5">
                {isShopOwner
                  ? 'ເລືອກສິນຄ້າທີ່ຜ່ານເງື່ອນໄຂຂອງຮ້ານທ່ານເພື່ອລົງໂຄສະນາແບບແບນເນີ ແລະ ປັອບອັບ'
                  : 'ແອັດມິນສາມາດເລືອກຮ້ານຄ້າທົ່ວໄປ ຫຼື ຮ້ານເຕີມເກມ ເພື່ອດຶງສິນຄ້າລົງໂຄສະນາໄດ້ທັນທີ'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <div className="px-3.5 py-2 rounded-2xl bg-white/15 border border-white/20">
              <p className="text-[10px] text-sky-200 font-bold">ແບນເນີກຳລັງສະແດງ</p>
              <p className="text-base font-extrabold font-mono-tabular">
                {bannerActiveCountAll} ລາຍການ
              </p>
            </div>
            <div className="px-3.5 py-2 rounded-2xl bg-white/15 border border-white/20">
              <p className="text-[10px] text-sky-200 font-bold">ປັອບອັບກຳລັງສະແດງ</p>
              <p className="text-base font-extrabold font-mono-tabular">
                {popupActiveCountAll} ລາຍການ
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Clear Lao Rules & Guidelines Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-sky-50/90 border border-sky-200 rounded-2xl p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sky-900">
            <ImageIcon className="w-5 h-5 text-sky-600 shrink-0" />
            <h3 className="text-sm font-extrabold">
              ເງື່ອນໄຂໂຄສະນາແບບແບນເນີ (Banner Ads)
            </h3>
          </div>
          <ul className="text-xs text-slate-700 space-y-1.5 list-disc pl-5 leading-relaxed">
            <li>
              <strong>ໂຄຕ້າຕໍ່ຮ້ານ:</strong> ລົງໄດ້ສູງສຸດ <strong>2 ລາຍການຕໍ່ຮ້ານຄ້າ</strong>{' '}
              (ໄລຍະເວລາສະແດງ <strong>15 ມື້</strong> ແລະ ໝົດອາຍຸອັດຕະໂນມັດ)
            </li>
            <li>
              <strong>ເງື່ອນໄຂສິນຄ້າ:</strong> ຕ້ອງມີສ່ວນຫຼຸດຕັ້ງແຕ່{' '}
              <span className="font-extrabold text-rose-600">30% ຂຶ້ນໄປ</span> ແລະ ມີສະຕັອກຕັ້ງແຕ່{' '}
              <span className="font-extrabold text-emerald-700">20 ຊິ້ນຂຶ້ນໄປ</span>
            </li>
            <li>
              <strong>ການສະແດງຜົນ Real-time:</strong> ແຍກສະແດງລະຫວ່າງ{' '}
              <strong>ແບນເນີຮ້ານຄ້າທົ່ວໄປ</strong> ແລະ <strong>ແບນເນີຮ້ານເຕີມເກມ</strong>{' '}
              ພ້ອມສຸ່ມໝູນວຽນໃໝ່ທຸກໆ <strong>15 ນາທີ</strong> ແບບບໍ່ມີທີ່ສິ້ນສຸດ
            </li>
            <li>
              <strong>ການລັອກ 15 ມື້:</strong> ຕ້ອງປ້ອນລະຫັດຜ່ານຢືນຢັນກ່ອນບັນທຶກ —
              ເມື່ອບັນທຶກແລ້ວຈະ{' '}
              <span className="font-extrabold text-amber-800">
                ບໍ່ສາມາດແກ້ໄຂ ຫຼື ຍົກເລີກໄດ້ຈົນກວ່າຈະຄົບ 15 ມື້
              </span>
            </li>
          </ul>
        </div>

        <div className="bg-indigo-50/90 border border-indigo-200 rounded-2xl p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-indigo-950">
            <Sparkles className="w-5 h-5 text-indigo-600 shrink-0" />
            <h3 className="text-sm font-extrabold">
              ເງື່ອນໄຂໂຄສະນາແບບປັອບອັບ (Popup Ads)
            </h3>
          </div>
          <ul className="text-xs text-slate-700 space-y-1.5 list-disc pl-5 leading-relaxed">
            <li>
              <strong>ການສະແດງຜົນໜ້າຫຼັກ:</strong> ສະແດງປັອບອັບ{' '}
              <strong>3 ຮູບພາບ</strong> ທັນທີຫຼັງລູກຄ້າເຂົ້າສູ່ລະບົບ (ລວມທັງຮ້ານຄ້າທົ່ວໄປ &amp;
              ຮ້ານເຕີມເກມ)
            </li>
            <li>
              <strong>ສຸ່ມປ່ຽນອັດຕະໂນມັດ:</strong> ລະບົບຈະສຸ່ມປ່ຽນຊຸດໂຄສະນາປັອບອັບໃໝ່ທຸກໆ{' '}
              <strong>5 ນາທີ</strong> ແບບ Real-time ຕະຫຼອດເວລາ
            </li>
            <li>
              <strong>ເງື່ອນໄຂສິນຄ້າ:</strong> ຕ້ອງມີສ່ວນຫຼຸດຕັ້ງແຕ່{' '}
              <span className="font-extrabold text-rose-600">50% ຂຶ້ນໄປ</span> ແລະ ມີສະຕັອກຕັ້ງແຕ່{' '}
              <span className="font-extrabold text-emerald-700">30 ຊິ້ນຂຶ້ນໄປ</span>
            </li>
            <li>
              <strong>ການຢືນຢັນຄວາມປອດໄພ:</strong> ຕ້ອງປ້ອນລະຫັດຜ່ານເຈົ້າຂອງຮ້ານ ຫຼື
              ແອັດມິນເພື່ອຢືນຢັນທຸກຄັ້ງກ່ອນບັນທຶກ
            </li>
          </ul>
        </div>
      </div>

      {/* Status Notice */}
      {statusMessage && (
        <div
          className={`p-3.5 rounded-2xl border flex items-center gap-2.5 text-xs font-bold ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Store Selector + Ad Type Switch */}
      <div className="bg-white border border-sky-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex-1 space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              {activeShopType === 'game_topup' ? (
                <Gamepad2 className="w-4 h-4 text-indigo-600" />
              ) : (
                <Store className="w-4 h-4 text-sky-600" />
              )}
              <span>
                {isShopOwner
                  ? 'ຮ້ານຄ້າຂອງທ່ານ'
                  : 'ເລືອກຮ້ານຄ້າເພື່ອດຶງສິນຄ້າລົງໂຄສະນາ (ທັງຮ້ານທົ່ວໄປ & ຮ້ານເຕີມເກມ)'}
              </span>
            </label>

            {isShopOwner ? (
              <div className="px-3.5 py-2.5 rounded-xl bg-sky-50 border border-sky-200 text-sm font-extrabold text-sky-950 flex items-center justify-between">
                <span>{activeStore?.name || 'ຮ້ານຄ້າຂອງທ່ານ'}</span>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white border border-sky-200 text-sky-700">
                  {activeShopType === 'game_topup' ? 'ຮ້ານເຕີມເກມ' : 'ຮ້ານຄ້າທົ່ວໄປ'}
                </span>
              </div>
            ) : (
              <select
                value={activeStore?.id || ''}
                onChange={(e) => setSelectedStoreId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-sky-200 bg-white text-sm font-bold text-slate-800 focus:outline-none focus:border-sky-500"
              >
                <optgroup label="ຮ້ານເຕີມເກມ">
                  {stores
                    .filter((s) => s.shopType === 'game_topup')
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.shopCode || s.id})
                      </option>
                    ))}
                </optgroup>
                <optgroup label="ຮ້ານຄ້າທົ່ວໄປ">
                  {stores
                    .filter((s) => s.shopType !== 'game_topup')
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.shopCode || s.id})
                      </option>
                    ))}
                </optgroup>
              </select>
            )}
          </div>

          {/* Switch Ad Type */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAdTypeTab('banner')}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                adTypeTab === 'banner'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              <span>ແບນເນີ ({activeStoreBanners.length}/2)</span>
            </button>
            <button
              type="button"
              onClick={() => setAdTypeTab('popup')}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                adTypeTab === 'popup'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>ປັອບອັບ ({activeStorePopups.length})</span>
            </button>
          </div>
        </div>

        {/* Mandatory Store Banner Gate & Live Preview */}
        {activeStore && !hasStoreBanner ? (
          <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-xs sm:text-sm font-extrabold text-rose-900">
                  บังคับต้องมีแบนเนอร์ร้านค้าก่อนสร้างโฆษณา / ຕ້ອງເພີ່ມແບນເນີຮ້ານຄ້າກ່ອນສ້າງໂຄສະນາ
                </p>
                <p className="text-[11px] text-rose-800 leading-relaxed">
                  ระบบโฆษณาจะนำ <strong>แบนเนอร์ร้านค้า (1700 × 400 px)</strong> มาเป็นพื้นหลัง และแสดง <strong>โลโก้ร้าน + สินค้าที่โปรโมต</strong> ซ้อนอยู่ด้านบน กรุณาอัปโหลดแบนเนอร์ร้านก่อน
                </p>
              </div>
            </div>
            {onOpenStoreBannerSetup && (
              <button
                type="button"
                onClick={() => onOpenStoreBannerSetup(activeStore.id, activeShopType)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-xs cursor-pointer shrink-0"
              >
                <ImageIcon className="w-4 h-4" />
                <span>ไปเพิ่มแบนเนอร์ร้านค้า</span>
              </button>
            )}
          </div>
        ) : activeStore?.bannerUrl?.trim() ? (
          <div className="rounded-2xl overflow-hidden border border-sky-200 bg-slate-900 relative h-28 sm:h-32 flex items-end">
            <img
              src={activeStore.bannerUrl.trim()}
              alt={`${activeStore.name} banner preview`}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/88 via-slate-950/55 to-slate-950/25" />
            <div className="relative z-10 w-full p-3.5 sm:p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {activeStore.logoUrl && (
                  <div className="w-11 h-11 rounded-xl ms-logo-box ms-logo-box-banner p-1 flex items-center justify-center shrink-0">
                    <img
                      src={activeStore.logoUrl}
                      alt={activeStore.name}
                      className="w-full h-full object-contain ms-transparent-logo"
                    />
                  </div>
                )}
                <div className="text-white min-w-0">
                  <p className="text-[10px] font-bold text-emerald-300 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>ພ້ອມສ້າງໂຄສະນາ · ໃຊ້ແບນເນີຮ້ານເປັນພື້ນຫຼັງ + ໂລໂກ້ &amp; ສິນຄ້າຊ້ອນດ້ານເທິງ</span>
                  </p>
                  <p className="text-sm font-extrabold truncate">{activeStore.name}</p>
                </div>
              </div>
              <span className="hidden sm:inline-flex px-2.5 py-1 rounded-lg bg-white/15 border border-white/25 text-[10px] font-bold text-white shrink-0">
                1700 × 400 px
              </span>
            </div>
          </div>
        ) : null}

        {/* Helpful Lao Tip */}
        <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            {adTypeTab === 'banner'
              ? 'ໝາຍເຫດ: ຖ້າສິນຄ້າໃດຍັງບໍ່ຜ່ານເງື່ອນໄຂ (ສ່ວນຫຼຸດ < 30% ຫຼື ສະຕັອກ < 20 ຊິ້ນ) ກະລຸນາກັບໄປແກ້ໄຂສ່ວນຫຼຸດ ແລະ ເພີ່ມສະຕັອກຢູ່ໜ້າຈັດການສິນຄ້າກ່ອນແລ້ວຈຶ່ງກັບມາເລືອກ.'
              : 'ໝາຍເຫດ: ໂຄສະນາແບບປັອບອັບຮັບສະເພາະສິນຄ້າທີ່ຫຼຸດຕັ້ງແຕ່ 50% ຂຶ້ນໄປ ແລະ ມີສະຕັອກຢ່າງໜ້ອຍ 30 ຊິ້ນເທົ່ານັ້ນ (ສຸ່ມສະແດງ 3 ຮູບທຸກ 5 ນາທີ).'}
          </span>
        </div>

        {/* Candidate Items Grid */}
        {candidates.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500">
            ຍັງບໍ່ມີສິນຄ້າ ຫຼື ລາຍການເຕີມເກມໃນຮ້ານ "{activeStore?.name}" — ກະລຸນາເພີ່ມສິນຄ້າກ່ອນ
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {candidates.map((item) => {
              const check = evaluateEligibility(item, adTypeTab);
              return (
                <div
                  key={item.itemId}
                  className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 transition-all ${
                    check.eligible
                      ? 'bg-white border-emerald-200 shadow-xs hover:border-emerald-400'
                      : 'bg-slate-50/90 border-slate-200 opacity-85'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-16 h-16 rounded-xl border border-slate-200 bg-white overflow-hidden shrink-0">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.itemName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                          <Package className="w-6 h-6" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-xs font-extrabold text-slate-900 line-clamp-2">
                        {item.itemName}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span
                          className={`px-2 py-0.5 rounded-full font-extrabold ${
                            item.discountPercent >= (adTypeTab === 'banner' ? 30 : 50)
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          ຫຼຸດ {item.discountPercent}%
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold ${
                            item.stock >= (adTypeTab === 'banner' ? 20 : 30)
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          ສະຕັອກ {item.stock}
                        </span>
                      </div>
                      <p className="text-xs font-mono-tabular font-extrabold text-sky-800">
                        {formatPrice(item.price)}
                      </p>
                    </div>
                  </div>

                  {check.eligible ? (
                    <button
                      type="button"
                      onClick={() => {
                        setStatusMessage(null);
                        setPendingCreateCandidate(item);
                      }}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-extrabold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        adTypeTab === 'banner'
                          ? 'bg-sky-600 hover:bg-sky-700'
                          : 'bg-indigo-600 hover:bg-indigo-700'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>
                        {adTypeTab === 'banner'
                          ? 'ເລືອກລົງແບນເນີ (ຢືນຢັນລະຫັດຜ່ານ)'
                          : 'ເລືອກລົງປັອບອັບ (ຢືນຢັນລະຫັດຜ່ານ)'}
                      </span>
                    </button>
                  ) : (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 space-y-1">
                      <p className="text-[11px] font-extrabold text-rose-700 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>ຍັງບໍ່ຜ່ານເງື່ອນໄຂ:</span>
                      </p>
                      {check.reasons.map((r, i) => (
                        <p key={i} className="text-[11px] text-rose-700 pl-4 leading-snug">
                          • {r}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Active & Expired Ads List */}
      <div className="bg-white border border-sky-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
              ລາຍການໂຄສະນາທັງໝົດ ({visibleAdsList.length})
            </h3>
            <p className="text-xs text-slate-500">
              ສະແດງສະຖານະແບບ Real-time ພ້ອມເວລາຄົງເຫຼືອ ແລະ ສະຖານະການລັອກ 15 ມື້
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800">
            <RefreshCw className="w-3.5 h-3.5" />
            <span>ອັບເດດ Real-time</span>
          </div>
        </div>

        {visibleAdsList.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500">
            ຍັງບໍ່ມີລາຍການໂຄສະນາທີ່ບັນທຶກໄວ້ — ເລືອກສິນຄ້າທີ່ຜ່ານເງື່ອນໄຂດ້ານເທິງເພື່ອເລີ່ມລົງໂຄສະນາ
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
            {visibleAdsList.map((ad) => {
              const isExpired = ad.expiresAt <= nowTs;
              const isLockedBanner = ad.adType === 'banner' && ad.lockedUntil > nowTs;
              return (
                <div
                  key={ad.id}
                  className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 bg-white hover:bg-sky-50/30"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <img
                      src={ad.imageUrl}
                      alt={ad.itemName}
                      className="w-16 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                            ad.adType === 'banner'
                              ? 'bg-sky-100 text-sky-800'
                              : 'bg-indigo-100 text-indigo-800'
                          }`}
                        >
                          {ad.adType === 'banner' ? 'ແບນເນີ (15 ນາທີ)' : 'ປັອບອັບ (5 ນາທີ)'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            ad.shopType === 'game_topup'
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {ad.shopType === 'game_topup' ? 'ຮ້ານເຕີມເກມ' : 'ຮ້ານຄ້າທົ່ວໄປ'}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-rose-100 text-rose-700">
                          -{ad.discountPercent}%
                        </span>
                        <span className="text-[10px] font-bold text-slate-500">
                          ສະຕັອກ {ad.stock}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                        {ad.itemName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        ຮ້ານ: {ad.storeName} · ລາຄາ {formatPrice(ad.itemPrice)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                        isExpired
                          ? 'bg-slate-100 text-slate-500 border-slate-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatRemainingDurationLao(ad.expiresAt, nowTs)}</span>
                    </span>

                    {isLockedBanner ? (
                      <span
                        title="ໂຄສະນາແບບແບນເນີຖືກລັອກ 15 ມື້ ບໍ່ສາມາດແກ້ໄຂ ຫຼື ຍົກເລີກໄດ້"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>ລັອກ 15 ມື້</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPendingDeleteAd(ad)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>ລຶບ</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Password Confirm Modal for Creating Ad */}
      <AdminPasswordConfirmModal
        isOpen={pendingCreateCandidate !== null}
        danger={false}
        title={
          adTypeTab === 'banner'
            ? 'ຢືນຢັນການລົງໂຄສະນາແບບແບນເນີ (ລັອກ 15 ມື້)'
            : 'ຢືນຢັນການລົງໂຄສະນາແບບປັອບອັບ'
        }
        description={
          pendingCreateCandidate
            ? adTypeTab === 'banner'
              ? `ທ່ານກຳລັງລົງໂຄສະນາແບບແບນເນີໃຫ້ "${pendingCreateCandidate.itemName}" (ຫຼຸດ ${pendingCreateCandidate.discountPercent}% · ສະຕັອກ ${pendingCreateCandidate.stock}). ເມື່ອຢືນຢັນແລ້ວຈະລັອກໄວ້ 15 ມື້ ບໍ່ສາມາດແກ້ໄຂ ຫຼື ຍົກເລີກໄດ້. ກະລຸນາປ້ອນລະຫັດຜ່ານ${isShopOwner ? 'ເຈົ້າຂອງຮ້ານ' : 'ແອັດມິນ'}ເພື່ອຢືນຢັນ.`
              : `ທ່ານກຳລັງລົງໂຄສະນາແບບປັອບອັບໃຫ້ "${pendingCreateCandidate.itemName}" (ຫຼຸດ ${pendingCreateCandidate.discountPercent}% · ສະຕັອກ ${pendingCreateCandidate.stock}). ກະລຸນາປ້ອນລະຫັດຜ່ານ${isShopOwner ? 'ເຈົ້າຂອງຮ້ານ' : 'ແອັດມິນ'}ເພື່ອຢືນຢັນ.`
            : ''
        }
        passwordLabel={isShopOwner ? 'ລະຫັດຜ່ານເຈົ້າຂອງຮ້ານ' : 'ລະຫັດຜ່ານແອັດມິນ'}
        confirmLabel="ຢືນຢັນ ແລະ ບັນທຶກໂຄສະນາ"
        customSubmitWithPassword={handleConfirmCreateAd}
        onClose={() => setPendingCreateCandidate(null)}
      />

      {/* Password Confirm Modal for Deleting Expired/Popup Ad */}
      <AdminPasswordConfirmModal
        isOpen={pendingDeleteAd !== null}
        danger={true}
        title="ຢືນຢັນການລຶບລາຍການໂຄສະນາ"
        description={
          pendingDeleteAd
            ? `ກະລຸນາປ້ອນລະຫັດຜ່ານເພື່ອຢືນຢັນການລຶບໂຄສະນາ "${pendingDeleteAd.itemName}"`
            : ''
        }
        confirmLabel="ຢືນຢັນລຶບໂຄສະນາ"
        customSubmitWithPassword={handleConfirmDeleteAd}
        onClose={() => setPendingDeleteAd(null)}
      />
    </div>
  );
};
