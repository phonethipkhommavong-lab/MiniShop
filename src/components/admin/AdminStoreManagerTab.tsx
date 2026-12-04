import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  Edit3,
  Film,
  Gamepad2,
  Gem,
  ImagePlus,
  Layers,
  Lock,
  Minus,
  Package,
  Palette,
  PauseCircle,
  Phone,
  PlayCircle,
  Plus,
  PowerOff,
  Ruler,
  Save,
  Search,
  Store,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  GameTopUpPackage,
  Product,
  ProductCategory,
  ProductGroupedItem,
  ProductOptionGroup,
  ProductSize,
  ProductTypeMode,
  ProductVariant,
  StoreChangeFieldKey,
  StoreChangeRequestRecord,
  StoreProfile,
} from '../../types/shop';
import {
  CATEGORIES,
  getDefaultSizesForCategory,
  getDefaultVariants,
} from '../../data/products';
import {
  STANDARD_PRODUCT_COLORS,
  standardColorToVariant,
} from '../../data/standardColors';
import { getStoreIdForProduct } from '../../data/storeReviews';
import { ADMIN_I18N, AdminTranslations } from '../../i18n/adminTranslations';
import {
  getLocalizedCategoryLabel,
  getLocalizedProductName,
} from '../../i18n/translations';
import {
  compressImageFileToDataUrl,
  processLogoFileToTransparentDataUrl,
  processStoreBannerFileToDataUrl,
  sanitizeImageUrl,
  STORE_BANNER_GUIDE_TH,
} from '../../utils/safeImage';
import { useCurrency } from '../../context/CurrencyContext';
import { StoreLogoAvatar } from '../StoreLogoAvatar';
import { SquareAutoplayVideo } from '../SquareAutoplayVideo';
import type { GameTopUpItem } from '../GameTopUpBanner';
import { DEFAULT_GAME_PAYMENT_FIELDS } from '../../data/gameTopUpSamples';
import {
  uploadImageToCloudIfEnabled,
  uploadProductVideoOnServer,
  uploadVideoDirectToR2IfEnabled,
} from '../../services/accountSyncService';
import { firebaseApp } from '../../services/firebaseAuth';
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
} from 'firebase/storage';
import { AdminPasswordConfirmModal } from './AdminPasswordConfirmModal';
import {
  StoreChangeRequestsModal,
  StoreClosureRequestModal,
  StorePendingClockButton,
} from './StoreChangeRequestsModal';

interface AdminStoreManagerTabProps {
  language: AppLanguage;
  stores: StoreProfile[];
  products: Product[];
  onSaveStore: (store: StoreProfile) => void;
  onDeleteStore?: (storeId: string) => void;
  onSaveProductEdit: (product: Product) => void;
  onAddProductToStore: (product: Product) => void;
  onDeleteProduct?: (productId: string) => void;
  onSaveGameTopUp?: (game: GameTopUpItem) => void;
  storeChangeRequests?: StoreChangeRequestRecord[];
  onSubmitStoreChangeRequest?: (payload: {
    storeId: string;
    changes: Array<{
      field: StoreChangeFieldKey;
      newValue?: string;
      reason?: string;
    }>;
  }) => Promise<void>;
  isShopOwnerView?: boolean;
  scopedStoreId?: string;
}

const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v',
  'video/ogg',
]);

function isSupportedVideoFile(file: File): boolean {
  if (file.type && ALLOWED_VIDEO_MIMES.has(file.type.toLowerCase())) {
    return true;
  }
  const lowerName = (file.name || '').toLowerCase();
  return /\.(mp4|webm|mov|m4v|ogg)$/i.test(lowerName);
}

function readVideoFileDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    const timeoutId = window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('ບໍ່ສາມາດອ່ານຂໍ້ມູນໄຟລ໌ວິດີໂອນີ້ໄດ້ ກະລຸນາລອງໄຟລ໌ MP4 ຫຼື WebM ອື່ນ'));
    }, 10000);
    video.onloadedmetadata = () => {
      window.clearTimeout(timeoutId);
      const durationSec = video.duration;
      URL.revokeObjectURL(objectUrl);
      if (!Number.isFinite(durationSec) || durationSec <= 0) {
        reject(new Error('ບໍ່ສາມາດອ່ານຄວາມຍາວຂອງໄຟລ໌ວິດີໂອນີ້ໄດ້'));
        return;
      }
      if (durationSec < 0.5 || durationSec > 60) {
        reject(
          new Error(
            `ຄວາມຍາວວິດີໂອຕ້ອງຢູ່ລະຫວ່າງ 1 ຫາ 60 ວິນາທີ (ວິດີໂອທີ່ເລືອກຍາວ ${durationSec.toFixed(1)} ວິນາທີ)`
          )
        );
        return;
      }
      resolve(durationSec);
    };
    video.onerror = () => {
      window.clearTimeout(timeoutId);
      URL.revokeObjectURL(objectUrl);
      reject(new Error('ໄຟລ໌ວິດີໂອບໍ່ຖືກຕ້ອງ ກະລຸນາເລືອກໄຟລ໌ MP4, WebM ຫຼື MOV'));
    };
    video.src = objectUrl;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ບໍ່ສາມາດອ່ານໄຟລ໌ວິດີໂອໄດ້'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

async function uploadVideoToFirebaseStorage(file: File): Promise<string> {
  const storage = getStorage(firebaseApp);
  const extMatch = (file.name || '').toLowerCase().match(/\.(mp4|webm|mov|m4v|ogg)$/);
  const ext = extMatch ? extMatch[1] : file.type === 'video/webm' ? 'webm' : 'mp4';
  const safePath = `product-videos/vid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const fileRef = storageRef(storage, safePath);
  const contentType =
    file.type && file.type.startsWith('video/')
      ? file.type
      : ext === 'webm'
      ? 'video/webm'
      : ext === 'mov'
      ? 'video/quicktime'
      : 'video/mp4';

  const uploadPromise = uploadBytes(fileRef, file, { contentType }).then((snap) =>
    getDownloadURL(snap.ref)
  );
  const timeoutPromise = new Promise<never>((_, reject) => {
    window.setTimeout(() => reject(new Error('storage_timeout')), 18000);
  });
  return Promise.race([uploadPromise, timeoutPromise]);
}

function generateUniqueProductSku(existingProducts: Product[]): string {
  const existingSet = new Set(
    existingProducts.map((p) => (p.sku || '').trim().toUpperCase())
  );
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 200; attempt += 1) {
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    const candidate = `SKU-${code}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }
  return `SKU-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

function getPromoStatusLabel(
  startDate: string,
  endDate: string,
  t: AdminTranslations
): {
  text: string;
  cls: string;
} | null {
  if (!startDate && !endDate) return null;
  const today = new Date().toISOString().slice(0, 10);
  if (startDate && today < startDate) {
    return { text: t.promoWaiting, cls: 'text-amber-700' };
  }
  if (endDate && today > endDate) {
    return { text: t.promoExpired, cls: 'text-rose-700' };
  }
  return { text: t.promoActive, cls: 'text-emerald-700' };
}

interface ColorAndCustomOptionsEditorProps {
  variants: ProductVariant[];
  onChangeVariants: (next: ProductVariant[]) => void;
  customGroups: ProductOptionGroup[];
  onChangeCustomGroups: (next: ProductOptionGroup[]) => void;
}

const ColorAndCustomOptionsEditor: React.FC<ColorAndCustomOptionsEditorProps> = ({
  variants,
  onChangeVariants,
  customGroups,
  onChangeCustomGroups,
}) => {
  const [newGroupName, setNewGroupName] = useState('');
  const [choiceDrafts, setChoiceDrafts] = useState<
    Record<string, { label: string; priceDelta: string }>
  >({});

  const toggleStandardColor = (preset: (typeof STANDARD_PRODUCT_COLORS)[number]) => {
    const exists = variants.some(
      (v) =>
        v.id === preset.id ||
        v.colorHex.toLowerCase() === preset.colorHex.toLowerCase() ||
        v.label === preset.labelLo
    );
    if (exists) {
      if (variants.length <= 1) return; // Keep at least 1 color
      onChangeVariants(
        variants.filter(
          (v) =>
            v.id !== preset.id &&
            v.colorHex.toLowerCase() !== preset.colorHex.toLowerCase() &&
            v.label !== preset.labelLo
        )
      );
    } else {
      onChangeVariants([...variants, standardColorToVariant(preset)]);
    }
  };

  const handleAddGroup = () => {
    const clean = newGroupName.trim();
    if (!clean) return;
    const group: ProductOptionGroup = {
      id: `optgrp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: clean,
      options: [],
    };
    onChangeCustomGroups([...customGroups, group]);
    setNewGroupName('');
  };

  const handleAddChoice = (groupId: string) => {
    const draft = choiceDrafts[groupId];
    const cleanLabel = (draft?.label || '').trim();
    if (!cleanLabel) return;
    const delta = Math.max(0, Number(draft?.priceDelta || 0) || 0);
    onChangeCustomGroups(
      customGroups.map((grp) =>
        grp.id === groupId
          ? {
              ...grp,
              options: [
                ...grp.options,
                {
                  id: `opt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                  label: cleanLabel,
                  priceDelta: delta > 0 ? delta : undefined,
                },
              ],
            }
          : grp
      )
    );
    setChoiceDrafts((prev) => ({
      ...prev,
      [groupId]: { label: '', priceDelta: '0' },
    }));
  };

  return (
    <div className="space-y-4 pt-2 border-t border-sky-100">
      {/* 12 Standard International Product Colors */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-sky-600" />
            <span>ສີສິນຄ້າ (12 ສີມາດຕະຖານສາກົນ · ເລືອກແລ້ວ {variants.length} ສີ)</span>
          </p>
          <span className="text-[10px] text-slate-500">
            ຄລິກເພື່ອເລືອກ ຫຼື ຍົກເລີກ (ຕ້ອງມີຢ່າງໜ້ອຍ 1 ສີ)
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {STANDARD_PRODUCT_COLORS.map((preset) => {
            const isSelected = variants.some(
              (v) =>
                v.id === preset.id ||
                v.colorHex.toLowerCase() === preset.colorHex.toLowerCase() ||
                v.label === preset.labelLo
            );
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => toggleStandardColor(preset)}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-sky-50 border-sky-500 text-sky-950 ring-1 ring-sky-400'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-sky-300'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-slate-300 shrink-0 flex items-center justify-center"
                  style={{ backgroundColor: preset.colorHex }}
                >
                  {isSelected && (
                    <Check
                      className={`w-2.5 h-2.5 ${
                        preset.id === 'std-white' ||
                        preset.id === 'std-yellow' ||
                        preset.id === 'std-silver'
                          ? 'text-slate-900'
                          : 'text-white'
                      }`}
                    />
                  )}
                </span>
                <span className="truncate">{preset.labelLo}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Unlimited Custom Option Groups */}
      <div className="space-y-2.5 pt-2 border-t border-sky-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span>
              ກຸ່ມຕົວເລືອກສິນຄ້າແບບກຳນົດເອງ ({customGroups.length} ກຸ່ມ)
            </span>
          </p>
          <span className="text-[10px] text-slate-500">
            ເຊັ່ນ: ຄວາມຈຸ, ລຸ້ນ, ວັດສະດຸ, ແພັກເກັດ (ເພີ່ມໄດ້ບໍ່ຈຳກັດ)
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddGroup();
              }
            }}
            placeholder="ຊື່ກຸ່ມຕົວເລືອກໃໝ່ (ເຊັ່ນ: ຄວາມຈຸ, ລຸ້ນ, ປະເພດປັກສຽບ)"
            className="flex-1 px-3 py-1.5 text-xs bg-white border border-indigo-200 rounded-lg focus:outline-none focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={handleAddGroup}
            className="inline-flex items-center justify-center gap-1 px-3.5 py-1.5 text-xs font-bold text-indigo-900 bg-indigo-100 hover:bg-indigo-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>ເພີ່ມກຸ່ມຕົວເລືອກ</span>
          </button>
        </div>

        {customGroups.length > 0 && (
          <div className="space-y-2.5">
            {customGroups.map((group) => {
              const draft = choiceDrafts[group.id] || {
                label: '',
                priceDelta: '0',
              };
              return (
                <div
                  key={group.id}
                  className="p-3 rounded-xl bg-white border border-indigo-200/80 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={group.name}
                      onChange={(e) =>
                        onChangeCustomGroups(
                          customGroups.map((g) =>
                            g.id === group.id ? { ...g, name: e.target.value } : g
                          )
                        )
                      }
                      className="flex-1 px-2.5 py-1 text-xs font-bold text-indigo-950 bg-indigo-50/50 border border-indigo-200 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChangeCustomGroups(
                          customGroups.filter((g) => g.id !== group.id)
                        )
                      }
                      title="ລຶບກຸ່ມຕົວເລືອກ"
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>ລຶບກຸ່ມ</span>
                    </button>
                  </div>

                  {/* Existing Choices */}
                  <div className="flex flex-wrap gap-1.5">
                    {group.options.length === 0 ? (
                      <span className="text-[11px] text-slate-400">
                        ຍັງບໍ່ມີຕົວເລືອກຍ່ອຍໃນກຸ່ມນີ້ — ເພີ່ມດ້ານລຸ່ມ
                      </span>
                    ) : (
                      group.options.map((opt) => (
                        <span
                          key={opt.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-950"
                        >
                          <span>{opt.label}</span>
                          {opt.priceDelta && opt.priceDelta > 0 && (
                            <span className="font-mono-tabular text-[11px] text-sky-700">
                              +₭{opt.priceDelta.toLocaleString('en-US')}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onChangeCustomGroups(
                                customGroups.map((g) =>
                                  g.id === group.id
                                    ? {
                                        ...g,
                                        options: g.options.filter(
                                          (o) => o.id !== opt.id
                                        ),
                                      }
                                    : g
                                )
                              )
                            }
                            aria-label="ລຶບຕົວເລືອກ"
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>

                  {/* Add New Choice Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={draft.label}
                      onChange={(e) =>
                        setChoiceDrafts((prev) => ({
                          ...prev,
                          [group.id]: { ...draft, label: e.target.value },
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddChoice(group.id);
                        }
                      }}
                      placeholder="ຊື່ຕົວເລືອກຍ່ອຍ (ເຊັ່ນ: 128GB, 256GB)"
                      className="sm:col-span-6 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="number"
                      min="0"
                      value={draft.priceDelta}
                      onChange={(e) =>
                        setChoiceDrafts((prev) => ({
                          ...prev,
                          [group.id]: { ...draft, priceDelta: e.target.value },
                        }))
                      }
                      placeholder="ລາຄາບວກເພີ່ມ (ກີບ)"
                      className="sm:col-span-3 px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-slate-200 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddChoice(group.id)}
                      className="sm:col-span-3 px-2.5 py-1.5 text-xs font-bold text-sky-900 bg-sky-100 hover:bg-sky-200 rounded-lg cursor-pointer"
                    >
                      + ເພີ່ມຕົວເລືອກ
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

function createEmptyGroupedItem(): ProductGroupedItem {
  return {
    id: `grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    imageUrl: '',
    color: '',
    brand: '',
    size: '',
    price: 0,
    costPrice: 0,
    promoPrice: 0,
    stock: 10,
  };
}

function summarizeGroupedItems(items: ProductGroupedItem[]): {
  validItems: ProductGroupedItem[];
  minPrice: number;
  originalPrice?: number;
  discountPercent?: number;
  minCostPrice: number;
  totalStock: number;
} {
  const validItems = items
    .map((item) => {
      const price = Math.max(0, Number(item.price) || 0);
      const costPrice = Math.max(0, Number(item.costPrice) || 0);
      const rawPromo = Math.max(0, Number(item.promoPrice) || 0);
      const promoPrice = rawPromo > 0 && rawPromo < price ? rawPromo : undefined;
      const stock = Math.max(0, Math.floor(Number(item.stock) || 0));
      const safeImage = item.imageUrl?.trim()
        ? sanitizeImageUrl(item.imageUrl.trim(), '') || undefined
        : undefined;
      return {
        id: item.id || `grp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        imageUrl: safeImage,
        color: (item.color || '').trim() || undefined,
        brand: (item.brand || '').trim() || undefined,
        size: (item.size || '').trim() || undefined,
        price,
        costPrice: costPrice > 0 ? costPrice : undefined,
        promoPrice,
        stock,
      } as ProductGroupedItem;
    })
    .filter((item) => item.price > 0);

  if (validItems.length === 0) {
    return {
      validItems: [],
      minPrice: 0,
      minCostPrice: 0,
      totalStock: 0,
    };
  }

  let bestItem = validItems[0];
  let bestEffectivePrice =
    bestItem.promoPrice && bestItem.promoPrice < bestItem.price
      ? bestItem.promoPrice
      : bestItem.price;

  validItems.forEach((it) => {
    const eff = it.promoPrice && it.promoPrice < it.price ? it.promoPrice : it.price;
    if (eff < bestEffectivePrice) {
      bestEffectivePrice = eff;
      bestItem = it;
    }
  });

  const originalPrice =
    bestItem.promoPrice && bestItem.promoPrice < bestItem.price
      ? bestItem.price
      : undefined;
  const discountPercent =
    originalPrice && originalPrice > bestEffectivePrice
      ? Math.min(99, Math.max(1, Math.round(((originalPrice - bestEffectivePrice) / originalPrice) * 100)))
      : undefined;

  const costCandidates = validItems
    .map((it) => it.costPrice || 0)
    .filter((c) => c > 0);
  const minCostPrice = costCandidates.length > 0 ? Math.min(...costCandidates) : 0;
  const totalStock = validItems.reduce((sum, it) => sum + (it.stock || 0), 0);

  return {
    validItems,
    minPrice: bestEffectivePrice,
    originalPrice,
    discountPercent,
    minCostPrice,
    totalStock,
  };
}

interface ProductTypeSelectorBarProps {
  value: ProductTypeMode;
  onChange: (next: ProductTypeMode) => void;
}

const ProductTypeSelectorBar: React.FC<ProductTypeSelectorBarProps> = ({
  value,
  onChange,
}) => {
  const options: Array<{
    mode: ProductTypeMode;
    badge: string;
    title: string;
    desc: string;
    icon: React.ReactNode;
    activeCls: string;
  }> = [
    {
      mode: 'simple',
      badge: 'ແບບທີ 1',
      title: 'ສິນຄ້າທຳມະດາ',
      desc: 'ສິນຄ້າຊິ້ນດຽວ ບໍ່ມີຕົວເລືອກຍ່ອຍ (ຊ່ອນສີ, ຂະໜາດ, ຍີ່ຫໍ້)',
      icon: <Package className="w-4 h-4" />,
      activeCls:
        'border-sky-600 bg-sky-50 text-sky-950 ring-2 ring-sky-200 shadow-xs',
    },
    {
      mode: 'variable',
      badge: 'ແບບທີ 2',
      title: 'ສິນຄ້າມີຕົວເລືອກ',
      desc: 'ກຳນົດຂະໜາດ, ສີ, ຍີ່ຫໍ້ ແລະ ກຸ່ມຕົວເລືອກໄດ້ຄົບຖ້ວນ',
      icon: <Palette className="w-4 h-4" />,
      activeCls:
        'border-violet-600 bg-violet-50 text-violet-950 ring-2 ring-violet-200 shadow-xs',
    },
    {
      mode: 'grouped',
      badge: 'ແບບທີ 3',
      title: 'ສິນຄ້າກຸ່ມ / ຊຸດ',
      desc: 'ຮູບໜ້າປົກຫຼັກ + ເພີ່ມສິນຄ້າຍ່ອຍແຍກສີ/ຍີ່ຫໍ້/ຂະໜາດ/ລາຄາໄດ້ບໍ່ຈຳກັດ',
      icon: <Layers className="w-4 h-4" />,
      activeCls:
        'border-indigo-600 bg-indigo-50 text-indigo-950 ring-2 ring-indigo-200 shadow-xs',
    },
  ];

  return (
    <div className="space-y-2 pb-3 border-b border-sky-200/80">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-extrabold text-slate-900">
          ເລືອກປະເພດສິນຄ້າກ່ອນປ້ອນຂໍ້ມູນ *
        </p>
        <span className="text-[11px] text-slate-500">
          ລະບົບຈະປັບຊ່ອງປ້ອນຂໍ້ມູນໃຫ້ເໝາະສົມກັບປະເພດທີ່ເລືອກໂດຍອັດຕະໂນມັດ
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {options.map((opt) => {
          const isActive = value === opt.mode;
          return (
            <button
              key={opt.mode}
              type="button"
              data-product-type-option={opt.mode}
              onClick={() => onChange(opt.mode)}
              className={`flex items-start gap-2.5 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                isActive
                  ? opt.activeCls
                  : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isActive
                    ? 'bg-white/90 text-sky-700 shadow-2xs'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {opt.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wide opacity-75">
                    {opt.badge}
                  </span>
                  {isActive && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-emerald-700">
                      <Check className="w-3 h-3" />
                      ກຳລັງໃຊ້
                    </span>
                  )}
                </div>
                <p className="text-xs font-extrabold mt-0.5">{opt.title}</p>
                <p className="text-[11px] opacity-80 leading-snug mt-0.5">
                  {opt.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface BrandOptionsEditorProps {
  brands: string[];
  onChangeBrands: (next: string[]) => void;
}

const BrandOptionsEditor: React.FC<BrandOptionsEditorProps> = ({
  brands,
  onChangeBrands,
}) => {
  const [brandInput, setBrandInput] = useState('');

  const handleAddBrand = () => {
    const clean = brandInput.trim();
    if (!clean) return;
    if (!brands.some((b) => b.toLowerCase() === clean.toLowerCase())) {
      onChangeBrands([...brands, clean]);
    }
    setBrandInput('');
  };

  return (
    <div className="space-y-2 pt-2 border-t border-sky-100">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-sky-600" />
          <span>ຍີ່ຫໍ້ສິນຄ້າ ({brands.length})</span>
        </p>
        <span className="text-[10px] text-slate-500">
          ເພີ່ມຍີ່ຫໍ້ໃຫ້ລູກຄ້າເລືອກໄດ້ຫຼາຍລາຍການ (ເຊັ່ນ: Apple, Samsung, Nike)
        </span>
      </div>
      {brands.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {brands.map((brand) => (
            <span
              key={brand}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-xs font-bold text-sky-900"
            >
              <span>{brand}</span>
              <button
                type="button"
                onClick={() => onChangeBrands(brands.filter((b) => b !== brand))}
                aria-label={`ລຶບຍີ່ຫໍ້ ${brand}`}
                className="text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={brandInput}
          onChange={(e) => setBrandInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddBrand();
            }
          }}
          placeholder="ປ້ອນຊື່ຍີ່ຫໍ້ສິນຄ້າ..."
          className="flex-1 px-3 py-1.5 text-xs bg-white border border-sky-200 rounded-lg focus:outline-none focus:border-sky-500"
        />
        <button
          type="button"
          onClick={handleAddBrand}
          className="inline-flex items-center justify-center gap-1 px-3.5 py-1.5 text-xs font-bold text-sky-900 bg-sky-100 hover:bg-sky-200 rounded-lg whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>ເພີ່ມຍີ່ຫໍ້</span>
        </button>
      </div>
    </div>
  );
};

interface GroupedItemsTableEditorProps {
  items: ProductGroupedItem[];
  onChangeItems: (next: ProductGroupedItem[]) => void;
  errorText?: string;
}

const GroupedItemsTableEditor: React.FC<GroupedItemsTableEditorProps> = ({
  items,
  onChangeItems,
  errorText,
}) => {
  const summary = useMemo(() => summarizeGroupedItems(items), [items]);

  const updateRow = (idx: number, patch: Partial<ProductGroupedItem>) => {
    onChangeItems(items.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  };

  const handleUploadSubImage = async (
    idx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 480, 0.8);
      const finalUrl = await uploadImageToCloudIfEnabled(dataUrl, 'product-images');
      updateRow(idx, { imageUrl: finalUrl });
    } catch {
      // ignore invalid image
    }
  };

  return (
    <div className="space-y-3 pt-3 border-t border-indigo-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold text-indigo-950 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-indigo-600" />
            <span>
              ລາຍການສິນຄ້າຍ່ອຍໃນກຸ່ມ ({items.length} ລາຍການ)
            </span>
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            ປ້ອນລາຍລະອຽດສິນຄ້າຍ່ອຍແຕ່ລະແຖວໃຫ້ຄົບ (ຮູບ, ສີ, ຍີ່ຫໍ້, ຂະໜາດ, ລາຄາຂາຍ, ລາຄາຕົ້ນທຶນ, ລາຄາໂປຣໂມຊັນ, ສະຕັອກ)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
          <span className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 font-mono-tabular">
            ລາຄາເລີ່ມຕົ້ນ: ₭{summary.minPrice.toLocaleString('en-US')}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono-tabular">
            ສະຕັອກລວມ: {summary.totalStock.toLocaleString('en-US')} ຊິ້ນ
          </span>
        </div>
      </div>

      {errorText && (
        <p className="text-xs font-bold text-rose-600 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{errorText}</span>
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-indigo-200 bg-white">
        <table className="w-full min-w-[920px] text-left border-collapse">
          <thead>
            <tr className="bg-indigo-50/80 border-b border-indigo-200 text-[11px] font-extrabold text-indigo-950">
              <th className="px-2.5 py-2.5 w-10 text-center">#</th>
              <th className="px-2.5 py-2.5 w-28">ຮູບສິນຄ້າຍ່ອຍ</th>
              <th className="px-2.5 py-2.5">ສີ</th>
              <th className="px-2.5 py-2.5">ຍີ່ຫໍ້</th>
              <th className="px-2.5 py-2.5">ຂະໜາດ</th>
              <th className="px-2.5 py-2.5 w-28">ລາຄາຂາຍ (ກີບ) *</th>
              <th className="px-2.5 py-2.5 w-28">ລາຄາຕົ້ນທຶນ</th>
              <th className="px-2.5 py-2.5 w-28">ລາຄາໂປຣໂມຊັນ</th>
              <th className="px-2.5 py-2.5 w-24">ສະຕັອກ *</th>
              <th className="px-2 py-2.5 w-10 text-center">ລຶບ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {items.map((row, idx) => (
              <tr key={row.id} className="hover:bg-indigo-50/20">
                <td className="px-2 py-2 text-center font-mono-tabular font-bold text-slate-500">
                  {idx + 1}
                </td>
                <td className="px-2 py-2">
                  <div className="flex items-center gap-1.5">
                    <div className="w-11 h-11 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center">
                      {row.imageUrl?.trim() ? (
                        <img
                          src={row.imageUrl.trim()}
                          alt={`ຮູບຍ່ອຍ #${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImagePlus className="w-4 h-4 text-slate-300" />
                      )}
                    </div>
                    <label className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-[10px] font-bold text-indigo-800 cursor-pointer whitespace-nowrap">
                      <span>{row.imageUrl ? 'ປ່ຽນຮູບ' : 'ອັບໂຫຼດ'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={(e) => void handleUploadSubImage(idx, e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                </td>
                <td className="px-2 py-2">
                  <input
                    type="text"
                    value={row.color || ''}
                    onChange={(e) => updateRow(idx, { color: e.target.value })}
                    placeholder="ເຊັ່ນ: ດຳ, ຂາວ"
                    className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                </td>
                <td className="px-2 py-2">
                  <input
                    type="text"
                    value={row.brand || ''}
                    onChange={(e) => updateRow(idx, { brand: e.target.value })}
                    placeholder="ເຊັ່ນ: Nike, Zara"
                    className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                </td>
                <td className="px-2 py-2">
                  <input
                    type="text"
                    value={row.size || ''}
                    onChange={(e) => updateRow(idx, { size: e.target.value })}
                    placeholder="ເຊັ່ນ: M, L, 42"
                    className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                </td>
                <td className="px-2 py-2">
                  <input
                    type="number"
                    min="0"
                    value={row.price || ''}
                    onChange={(e) =>
                      updateRow(idx, {
                        price: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    placeholder="0"
                    className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                </td>
                <td className="px-2 py-2">
                  <input
                    type="number"
                    min="0"
                    value={row.costPrice || ''}
                    onChange={(e) =>
                      updateRow(idx, {
                        costPrice: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    placeholder="0"
                    className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-amber-50/40 border border-amber-200 rounded-lg focus:outline-none focus:border-amber-500"
                  />
                </td>
                <td className="px-2 py-2">
                  <input
                    type="number"
                    min="0"
                    value={row.promoPrice || ''}
                    onChange={(e) =>
                      updateRow(idx, {
                        promoPrice: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    placeholder="ບໍ່ມີ"
                    className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-rose-50/30 border border-rose-200 rounded-lg focus:outline-none focus:border-rose-500"
                  />
                </td>
                <td className="px-2 py-2">
                  <input
                    type="number"
                    min="0"
                    value={row.stock}
                    onChange={(e) =>
                      updateRow(idx, {
                        stock: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                      })
                    }
                    placeholder="0"
                    className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                  />
                </td>
                <td className="px-2 py-2 text-center">
                  <button
                    type="button"
                    disabled={items.length <= 1}
                    onClick={() =>
                      onChangeItems(items.filter((_, i) => i !== idx))
                    }
                    title="ລຶບແຖວນີ້"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onChangeItems([...items, createEmptyGroupedItem()])}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>+ ເພີ່ມສິນຄ້າໃນກຸ່ມອີກ</span>
        </button>
        <span className="text-[11px] text-slate-500">
          ສາມາດກົດເພີ່ມລາຍການສິນຄ້າຍ່ອຍໃນກຸ່ມໄດ້ບໍ່ຈຳກັດ
        </span>
      </div>
    </div>
  );
};

export const AdminStoreManagerTab: React.FC<AdminStoreManagerTabProps> = ({
  language,
  stores,
  products,
  onSaveStore,
  onDeleteStore,
  onSaveProductEdit,
  onAddProductToStore,
  onDeleteProduct,
  onSaveGameTopUp,
  storeChangeRequests = [],
  onSubmitStoreChangeRequest,
  isShopOwnerView = false,
  scopedStoreId,
}) => {
  const t = ADMIN_I18N[language] || ADMIN_I18N.lo;
  const { formatPrice } = useCurrency();
  const visibleStores = useMemo(
    () =>
      isShopOwnerView && scopedStoreId
        ? stores.filter((s) => s.id === scopedStoreId)
        : stores,
    [stores, isShopOwnerView, scopedStoreId]
  );
  const [storeQuery, setStoreQuery] = useState('');
  const [selectedStoreId, setSelectedStoreId] = useState<string>(
    (isShopOwnerView && scopedStoreId) || stores[0]?.id || ''
  );
  const [showCreateStoreForm, setShowCreateStoreForm] = useState(false);
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreCity, setNewStoreCity] = useState('ນະຄອນຫຼວງວຽງຈັນ');
  const [newStoreLogo, setNewStoreLogo] = useState('');
  const [confirmDeleteStoreId, setConfirmDeleteStoreId] = useState<string | null>(null);
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<string | null>(null);
  const [showChangeRequestsModal, setShowChangeRequestsModal] = useState(false);
  const [showClosureModal, setShowClosureModal] = useState(false);
  const [submittingChangeRequest, setSubmittingChangeRequest] = useState(false);

  React.useEffect(() => {
    if (isShopOwnerView && scopedStoreId) {
      setSelectedStoreId(scopedStoreId);
    }
  }, [isShopOwnerView, scopedStoreId]);

  // Editable store form draft
  const selectedStore = useMemo(
    () =>
      visibleStores.find((s) => s.id === selectedStoreId) ||
      visibleStores[0] ||
      null,
    [visibleStores, selectedStoreId]
  );

  const selectedStoreRequests = useMemo(
    () =>
      selectedStore
        ? storeChangeRequests.filter((r) => r.storeId === selectedStore.id)
        : [],
    [storeChangeRequests, selectedStore]
  );

  const [storeDraftName, setStoreDraftName] = useState('');
  const [storeDraftPhone, setStoreDraftPhone] = useState('');
  const [isQuickRenamingStore, setIsQuickRenamingStore] = useState(false);
  const [quickRenameValue, setQuickRenameValue] = useState('');
  const [storeDraftLogo, setStoreDraftLogo] = useState('');
  const [storeDraftBanner, setStoreDraftBanner] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoDiscount, setPromoDiscount] = useState('');
  const [promoStartDate, setPromoStartDate] = useState('');
  const [promoEndDate, setPromoEndDate] = useState('');
  const [storeFeedback, setStoreFeedback] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Selected store's products & local editable drafts
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productDraft, setProductDraft] = useState<Product | null>(null);
  const [productDraftBaseline, setProductDraftBaseline] = useState<string>('');
  const [productSavedId, setProductSavedId] = useState<string | null>(null);

  const isStoreFormDirty = useMemo(() => {
    if (!selectedStore) return false;
    const curName = storeDraftName.trim();
    if (!curName) return false;
    const origName = selectedStore.name.trim();
    const curPhone = storeDraftPhone.trim();
    const origPhone = (selectedStore.phone || '').trim();
    const curLogo = storeDraftLogo.trim();
    const origLogo = (selectedStore.logoUrl || '').trim();
    const curBanner = storeDraftBanner.trim();
    const origBanner = (selectedStore.bannerUrl || '').trim();
    const curPromoTitle = promoTitle.trim();
    const origPromoTitle = (selectedStore.promotion?.title || '').trim();
    const curPromoDiscount = promoDiscount.trim();
    const origPromoDiscount =
      selectedStore.promotion?.discountPercent != null
        ? String(selectedStore.promotion.discountPercent)
        : '';
    const curPromoStart = promoStartDate;
    const origPromoStart = selectedStore.promotion?.startDate || '';
    const curPromoEnd = promoEndDate;
    const origPromoEnd = selectedStore.promotion?.endDate || '';
    return (
      curName !== origName ||
      curPhone !== origPhone ||
      curLogo !== origLogo ||
      curBanner !== origBanner ||
      curPromoTitle !== origPromoTitle ||
      curPromoDiscount !== origPromoDiscount ||
      curPromoStart !== origPromoStart ||
      curPromoEnd !== origPromoEnd
    );
  }, [
    selectedStore,
    storeDraftName,
    storeDraftPhone,
    storeDraftLogo,
    storeDraftBanner,
    promoTitle,
    promoDiscount,
    promoStartDate,
    promoEndDate,
  ]);

  const isProductDraftDirty = useMemo(() => {
    if (!productDraft || !productDraftBaseline) return false;
    try {
      return JSON.stringify(productDraft) !== productDraftBaseline;
    } catch {
      return true;
    }
  }, [productDraft, productDraftBaseline]);

  // Add Size draft for editing product
  const [newSizeLabel, setNewSizeLabel] = useState('');
  const [newSizeDim, setNewSizeDim] = useState('');
  const [newSizePriceDelta, setNewSizePriceDelta] = useState('0');

  // Add New Product to Store form
  const [showAddProductForm, setShowAddProductForm] = useState(false);
  const [newProdType, setNewProdType] = useState<ProductTypeMode>('simple');
  const [newProdSku, setNewProdSku] = useState('');
  const [newProdName, setNewProdName] = useState('');
  const [newProdNameTh, setNewProdNameTh] = useState('');
  const [newProdNameEn, setNewProdNameEn] = useState('');
  const [newProdNameZh, setNewProdNameZh] = useState('');
  const [newProdCategory, setNewProdCategory] = useState<string>('');
  const [newProdPrice, setNewProdPrice] = useState('250000');
  const [newProdCostPrice, setNewProdCostPrice] = useState('0');
  const [newProdShippingFee, setNewProdShippingFee] = useState('');
  const [newProdStock, setNewProdStock] = useState('20');
  const [newProdDiscount, setNewProdDiscount] = useState('0');
  const [newProdPromo, setNewProdPromo] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdDescTh, setNewProdDescTh] = useState('');
  const [newProdDescEn, setNewProdDescEn] = useState('');
  const [newProdDescZh, setNewProdDescZh] = useState('');
  const [showNewProdI18n, setShowNewProdI18n] = useState(false);
  const [newProdImage, setNewProdImage] = useState(
    '/src/assets/images/prod_ceramic_tumbler_1795798107046.jpg'
  );
  const [newProdExtraImages, setNewProdExtraImages] = useState<string[]>([]);
  const [newProdBannerImageUrl, setNewProdBannerImageUrl] = useState<string>('');
  const [newProdVideoUrl, setNewProdVideoUrl] = useState<string>('');
  const [newProdVideoDuration, setNewProdVideoDuration] = useState<number>(0);
  const [videoUploading, setVideoUploading] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoSuccess, setVideoSuccess] = useState<string | null>(null);
  const [createStoreFieldErrors, setCreateStoreFieldErrors] = useState<Record<string, string>>({});
  const [newProdFieldErrors, setNewProdFieldErrors] = useState<Record<string, string>>({});
  const [editProdError, setEditProdError] = useState<string | null>(null);

  // Bulk select states (Stores + Products) & Admin Password Delete Confirmation
  const [selectedStoreIdsBulk, setSelectedStoreIdsBulk] = useState<string[]>([]);
  const [selectedProductIdsBulk, setSelectedProductIdsBulk] = useState<string[]>([]);
  const [passwordModalConfig, setPasswordModalConfig] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirmed: () => void;
  } | null>(null);

  // Add Game Top-Up Shop Builder inside Store Manager (Admin Only)
  const [showCreateGameShopModal, setShowCreateGameShopModal] = useState(false);
  const [gsName, setGsName] = useState('');
  const [gsCity, setGsCity] = useState('ນະຄອນຫຼວງວຽງຈັນ');
  const [gsLogoUrl, setGsLogoUrl] = useState('');
  const [gsBannerUrl, setGsBannerUrl] = useState('');
  const [gsGameNameInput, setGsGameNameInput] = useState('');
  const [gsGamesDraft, setGsGamesDraft] = useState<
    Array<{
      id: string;
      gameName: string;
      packages: Array<{
        id: string;
        amountLabel: string;
        costPrice: number;
        price: number;
        promoPrice: number;
        promoDetails: string;
      }>;
    }>
  >([]);
  const [gsPkgDraftByGame, setGsPkgDraftByGame] = useState<
    Record<
      string,
      { amountLabel: string; costPrice: string; price: string; promoPrice: string; promoDetails: string }
    >
  >({});
  const [gsFieldErrors, setGsFieldErrors] = useState<Record<string, string>>({});

  const [newProdSizes, setNewProdSizes] = useState<ProductSize[]>(() =>
    getDefaultSizesForCategory('home-living')
  );
  const [newProdVariants, setNewProdVariants] = useState<ProductVariant[]>(() =>
    STANDARD_PRODUCT_COLORS.slice(0, 3).map(standardColorToVariant)
  );
  const [newProdBrands, setNewProdBrands] = useState<string[]>([]);
  const [newProdCustomGroups, setNewProdCustomGroups] = useState<
    ProductOptionGroup[]
  >([]);
  const [newProdGroupedItems, setNewProdGroupedItems] = useState<
    ProductGroupedItem[]
  >(() => [createEmptyGroupedItem()]);
  const [createSizeLabel, setCreateSizeLabel] = useState('');
  const [createSizeDim, setCreateSizeDim] = useState('');
  const [createSizeDelta, setCreateSizeDelta] = useState('0');

  // Sync store editor fields whenever selected store changes
  const selectStoreForEdit = (store: StoreProfile) => {
    setSelectedStoreId(store.id);
    setStoreDraftName(store.name);
    setStoreDraftPhone(store.phone || '');
    setIsQuickRenamingStore(false);
    setQuickRenameValue(store.name);
    setStoreDraftLogo(store.logoUrl || '');
    setStoreDraftBanner(store.bannerUrl || '');
    setPromoTitle(store.promotion?.title || '');
    setPromoDiscount(
      store.promotion?.discountPercent ? String(store.promotion.discountPercent) : ''
    );
    setPromoStartDate(store.promotion?.startDate || '');
    setPromoEndDate(store.promotion?.endDate || '');
    setEditingProductId(null);
    setProductDraft(null);
    setShowAddProductForm(false);
    setStoreFeedback(null);
    setUploadError(null);
  };

  // Initialize first store once
  React.useEffect(() => {
    if (selectedStore && !storeDraftName && selectedStore.id === selectedStoreId) {
      setStoreDraftName(selectedStore.name);
      setStoreDraftPhone(selectedStore.phone || '');
      setStoreDraftLogo(selectedStore.logoUrl || '');
      setStoreDraftBanner(selectedStore.bannerUrl || '');
      setPromoTitle(selectedStore.promotion?.title || '');
      setPromoDiscount(
        selectedStore.promotion?.discountPercent
          ? String(selectedStore.promotion.discountPercent)
          : ''
      );
      setPromoStartDate(selectedStore.promotion?.startDate || '');
      setPromoEndDate(selectedStore.promotion?.endDate || '');
    }
  }, [selectedStore, selectedStoreId, storeDraftName]);

  const productCountByStore = useMemo(() => {
    const map: Record<string, number> = {};
    products.forEach((p) => {
      const sid = getStoreIdForProduct(p);
      map[sid] = (map[sid] || 0) + 1;
    });
    return map;
  }, [products]);

  const filteredStores = useMemo(() => {
    const q = storeQuery.trim().toLowerCase();
    if (!q) return visibleStores;
    return visibleStores.filter((s) => {
      const typeLabel = s.shopType === 'game_topup' ? 'ຮ້ານເຕີມເກມ game topup' : 'ຮ້ານທົ່ວໄປ general';
      return (
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        (s.shopCode || '').toLowerCase().includes(q) ||
        (s.city[language] || '').toLowerCase().includes(q) ||
        (s.city.lo || '').toLowerCase().includes(q) ||
        (s.city.th || '').toLowerCase().includes(q) ||
        (s.city.en || '').toLowerCase().includes(q) ||
        typeLabel.toLowerCase().includes(q)
      );
    });
  }, [visibleStores, storeQuery, language]);

  const storeProducts = useMemo(() => {
    if (!selectedStore) return [];
    return products.filter((p) => getStoreIdForProduct(p) === selectedStore.id);
  }, [products, selectedStore]);

  const handleUploadStoreLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const transparentDataUrl = await processLogoFileToTransparentDataUrl(file, 420);
      const finalUrl = await uploadImageToCloudIfEnabled(transparentDataUrl, 'store-logos');
      setStoreDraftLogo(finalUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t.logoUploadError);
    }
  };

  const handleUploadStoreBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const processed = await processStoreBannerFileToDataUrl(file);
      const finalUrl = await uploadImageToCloudIfEnabled(processed.dataUrl, 'store-banners');
      setStoreDraftBanner(finalUrl);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถอัปโหลดแบนเนอร์ได้ กรุณาใช้รูปความละเอียดอย่างน้อย 1700 × 400 พิกเซล'
      );
    }
  };

  const handleSaveStoreForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStore || !storeDraftName.trim()) return;
    setUploadError(null);

    const safeLogo = storeDraftLogo.trim()
      ? sanitizeImageUrl(storeDraftLogo.trim(), '')
      : undefined;
    if (storeDraftLogo.trim() && !safeLogo) {
      setUploadError(t.logoInvalidUrlError);
      return;
    }

    const safeBanner = storeDraftBanner.trim()
      ? sanitizeImageUrl(storeDraftBanner.trim(), '')
      : undefined;
    if (storeDraftBanner.trim() && !safeBanner) {
      setUploadError('ลิงก์แบนเนอร์ร้านไม่ถูกต้อง');
      return;
    }

    const parsedDiscount = promoDiscount
      ? Math.min(99, Math.max(0, Number(promoDiscount) || 0))
      : undefined;
    const hasPromo = Boolean(
      promoTitle.trim() || promoStartDate || promoEndDate || parsedDiscount
    );
    const nextPromotion = hasPromo
      ? {
          title: promoTitle.trim() || t.defaultStorePromoTitle,
          discountPercent: parsedDiscount,
          startDate: promoStartDate,
          endDate: promoEndDate,
        }
      : undefined;

    // Shop Owner: critical fields (name, phone, logoUrl, bannerUrl) MUST be submitted for Admin Approval
    if (isShopOwnerView && onSubmitStoreChangeRequest) {
      const criticalChanges: Array<{
        field: StoreChangeFieldKey;
        newValue?: string;
      }> = [];
      if (storeDraftName.trim() !== selectedStore.name.trim()) {
        criticalChanges.push({ field: 'name', newValue: storeDraftName.trim() });
      }
      if (storeDraftPhone.trim() !== (selectedStore.phone || '').trim() && storeDraftPhone.trim()) {
        criticalChanges.push({ field: 'phone', newValue: storeDraftPhone.trim() });
      }
      if ((safeLogo || '') !== (selectedStore.logoUrl || '').trim() && safeLogo) {
        criticalChanges.push({ field: 'logoUrl', newValue: safeLogo });
      }
      if ((safeBanner || '') !== (selectedStore.bannerUrl || '').trim() && safeBanner) {
        criticalChanges.push({ field: 'bannerUrl', newValue: safeBanner });
      }

      const promoChanged =
        JSON.stringify(nextPromotion || null) !==
        JSON.stringify(selectedStore.promotion || null);

      if (promoChanged) {
        onSaveStore({
          ...selectedStore,
          promotion: nextPromotion,
        });
      }

      if (criticalChanges.length > 0) {
        setSubmittingChangeRequest(true);
        try {
          await onSubmitStoreChangeRequest({
            storeId: selectedStore.id,
            changes: criticalChanges,
          });
          // Reset draft critical fields back to live approved values while pending
          setStoreDraftName(selectedStore.name);
          setStoreDraftPhone(selectedStore.phone || '');
          setStoreDraftLogo(selectedStore.logoUrl || '');
          setStoreDraftBanner(selectedStore.bannerUrl || '');
          setStoreFeedback(
            `ส่งคำขอแก้ไขข้อมูลสำคัญ ${criticalChanges.length} รายการให้แอดมินตรวจสอบแล้ว (คลิกไอคอนนาฬิกาด้านบนขวาเพื่อดูสถานะ)`
          );
          window.setTimeout(() => setStoreFeedback(null), 5000);
        } catch (err) {
          setUploadError(
            err instanceof Error
              ? err.message
              : 'ไม่สามารถส่งคำขอเปลี่ยนแปลงข้อมูลได้ กรุณาลองใหม่'
          );
        } finally {
          setSubmittingChangeRequest(false);
        }
        return;
      }

      if (promoChanged) {
        setStoreFeedback(t.storeSavedFeedback(selectedStore.name));
        window.setTimeout(() => setStoreFeedback(null), 3000);
      }
      return;
    }

    // Admin direct edit: save immediately
    const updatedStore: StoreProfile = {
      ...selectedStore,
      name: storeDraftName.trim(),
      phone: storeDraftPhone.trim() || undefined,
      logoUrl: safeLogo,
      bannerUrl: safeBanner,
      promotion: nextPromotion,
    };

    onSaveStore(updatedStore);
    setStoreFeedback(t.storeSavedFeedback(updatedStore.name));
    window.setTimeout(() => setStoreFeedback(null), 3000);
  };

  const handleQuickRenameSave = async () => {
    if (!selectedStore) return;
    const cleanName = quickRenameValue.trim();
    if (!cleanName || cleanName === selectedStore.name.trim()) return;

    if (isShopOwnerView && onSubmitStoreChangeRequest) {
      setSubmittingChangeRequest(true);
      setUploadError(null);
      try {
        await onSubmitStoreChangeRequest({
          storeId: selectedStore.id,
          changes: [{ field: 'name', newValue: cleanName }],
        });
        setIsQuickRenamingStore(false);
        setStoreFeedback(
          `ส่งคำขอเปลี่ยนชื่อร้านเป็น "${cleanName}" ให้แอดมินอนุมัติแล้ว (ดูสถานะที่ไอคอนนาฬิกาด้านบนขวา)`
        );
        window.setTimeout(() => setStoreFeedback(null), 4500);
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : 'ไม่สามารถส่งคำขอเปลี่ยนชื่อร้านได้'
        );
      } finally {
        setSubmittingChangeRequest(false);
      }
      return;
    }

    const updatedStore: StoreProfile = {
      ...selectedStore,
      name: cleanName,
    };
    onSaveStore(updatedStore);
    setStoreDraftName(cleanName);
    setIsQuickRenamingStore(false);
    setStoreFeedback(`ແກ້ໄຂຊື່ຮ້ານເປັນ "${cleanName}" ສຳເລັດແລ້ວ`);
    window.setTimeout(() => setStoreFeedback(null), 3000);
  };

  const handleSubmitClosureRequest = async (reason: string) => {
    if (!selectedStore || !onSubmitStoreChangeRequest) return;
    setSubmittingChangeRequest(true);
    setUploadError(null);
    try {
      await onSubmitStoreChangeRequest({
        storeId: selectedStore.id,
        changes: [
          {
            field: 'close_store',
            newValue:
              reason ||
              'ขอยกเลิกการเปิดร้านและลบบัญชีร้านค้า / ຂໍຍົກເລີກການເປີດຮ້ານ',
            reason,
          },
        ],
      });
      setStoreFeedback(
        'ส่งคำขอยกเลิกการเปิดร้านให้แอดมินตรวจสอบแล้ว (คลิกไอคอนนาฬิกาด้านบนขวาเพื่อติดตามสถานะ)'
      );
      window.setTimeout(() => setStoreFeedback(null), 5000);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'ไม่สามารถส่งคำขอปิดร้านได้'
      );
    } finally {
      setSubmittingChangeRequest(false);
    }
  };

  const handleCreateNewStore = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newStoreName.trim();
    if (!cleanName) {
      setCreateStoreFieldErrors({ newStoreName: 'ກະລຸນາປ້ອນຊື່ຮ້ານຄ້າ' });
      return;
    }
    setCreateStoreFieldErrors({});
    const cityLabel = newStoreCity.trim() || 'ນະຄອນຫຼວງວຽງຈັນ';
    const createdStore: StoreProfile = {
      id: `store-custom-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      name: cleanName,
      shopType: 'general',
      city: {
        lo: cityLabel,
        th: cityLabel,
        en: cityLabel,
        zh: cityLabel,
      },
      logoUrl: newStoreLogo.trim()
        ? sanitizeImageUrl(newStoreLogo.trim(), '') || undefined
        : undefined,
      isCustom: true,
    };
    onSaveStore(createdStore);
    selectStoreForEdit(createdStore);
    setNewStoreName('');
    setNewStoreLogo('');
    setShowCreateStoreForm(false);
    setStoreFeedback(`ສ້າງຮ້ານຄ້າໃໝ່ "${createdStore.name}" ຮຽບຮ້ອຍແລ້ວ`);
    window.setTimeout(() => setStoreFeedback(null), 3500);
  };

  const handleUploadProductVideo = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: 'create' | 'edit'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setVideoError(null);
    setVideoSuccess(null);
    if (!isSupportedVideoFile(file)) {
      setVideoError('ຮອງຮັບສະເພາະໄຟລ໌ວິດີໂອ MP4, WebM, MOV ຫຼື M4V ເທົ່ານັ້ນ');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setVideoError('ຂະໜາດໄຟລ໌ວິດີໂອຕ້ອງບໍ່ເກີນ 25MB');
      return;
    }
    setVideoUploading(true);
    try {
      const durationSec = await readVideoFileDuration(file);
      const roundedDuration = Math.max(1, Math.round(durationSec));
      let uploadedUrl = '';

      // Primary: Direct Presigned PUT to Cloudflare R2 CDN (zero egress fee, supports up to 25MB bypassing Vercel body limit)
      const r2DirectUrl = await uploadVideoDirectToR2IfEnabled(file);
      if (r2DirectUrl) {
        uploadedUrl = r2DirectUrl;
      } else {
        // Secondary: Direct upload to Firebase Storage (supports up to 25MB)
        try {
          uploadedUrl = await uploadVideoToFirebaseStorage(file);
        } catch {
          // Fallback: Upload via Express API (R2 server-side if configured, or inline/tmp up to 3MB)
          if (file.size > 3 * 1024 * 1024) {
            throw new Error(
              'ໄຟລ໌ວິດີໂອມີຂະໜາດໃຫຍ່ເກີນ 3MB ແລະ ບໍ່ສາມາດເຊື່ອມຕໍ່ຄລາວດ໌ໄດ້ ກະລຸນາບີບອັດວິດີໂອໃຫ້ຕ່ຳກວ່າ 3MB ແລ້ວລອງໃໝ່'
            );
          }
          const dataUrl = await readFileAsDataUrl(file);
          const uploaded = await uploadProductVideoOnServer({
            dataUrl,
            durationSec: roundedDuration,
          });
          uploadedUrl = uploaded.url;
        }
      }

      if (!uploadedUrl) {
        throw new Error('ບໍ່ສາມາດບັນທຶກວິດີໂອໄດ້ ກະລຸນາລອງໃໝ່');
      }

      if (mode === 'create') {
        setNewProdVideoUrl(uploadedUrl);
        setNewProdVideoDuration(roundedDuration);
      } else if (productDraft) {
        setProductDraft({
          ...productDraft,
          videoUrl: uploadedUrl,
          videoDurationSec: roundedDuration,
        });
      }
      setVideoSuccess(`ອັບໂຫຼດວິດີໂອສຳເລັດແລ້ວ (${roundedDuration} ວິນາທີ)`);
    } catch (err) {
      setVideoError(
        err instanceof Error ? err.message : 'ບໍ່ສາມາດອັບໂຫຼດວິດີໂອໄດ້ ກະລຸນາລອງໃໝ່'
      );
    } finally {
      setVideoUploading(false);
    }
  };

  const handleCreateGameTopUpShopSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!gsName.trim()) {
      errs.gsName = 'ກະລຸນາປ້ອນຊື່ຮ້ານເຕີມເກມ';
    }
    if (gsGamesDraft.length === 0) {
      errs.gsGames = 'ກະລຸນາເພີ່ມຢ່າງໜ້ອຍ 1 ປະເພດເກມ';
    }
    setGsFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const shopId = `store_game_${Date.now().toString(36)}`;
    const shopCode = `GAMESHOP-${Math.floor(1000 + Math.random() * 9000)}`;
    const cityLabel = gsCity.trim() || 'ນະຄອນຫຼວງວຽງຈັນ';
    const createdShop: StoreProfile = {
      id: shopId,
      name: gsName.trim(),
      shopType: 'game_topup',
      shopCode,
      logoUrl: gsLogoUrl || undefined,
      bannerUrl: gsBannerUrl || undefined,
      city: { lo: cityLabel, th: cityLabel, en: cityLabel, zh: cityLabel },
      gamePaymentConfig: {
        bankId: 'bcel_one',
        bankName: 'BCEL One',
        accountName: gsName.trim().toUpperCase(),
        accountNumber: '',
        qrCodeImageUrl: '',
        countdownMinutes: 15,
        customFields: DEFAULT_GAME_PAYMENT_FIELDS,
      },
      isCustom: true,
    };
    onSaveStore(createdShop);

    if (onSaveGameTopUp) {
      gsGamesDraft.forEach((g, idx) => {
        const firstPkg = g.packages[0];
        const regPrice = firstPkg?.price || 100000;
        const promoPrice = firstPkg?.promoPrice || 0;
        const pct =
          promoPrice > 0 && regPrice > promoPrice
            ? Math.round(((regPrice - promoPrice) / regPrice) * 100)
            : 0;
        const packages: GameTopUpPackage[] = g.packages.map((p) => ({
          id: p.id,
          name: `${g.gameName} · ${p.amountLabel}`,
          amountLabel: p.amountLabel,
          costPrice: p.costPrice,
          price: p.price,
          promoPrice: p.promoPrice > 0 ? p.promoPrice : undefined,
          promoDetails: p.promoDetails || undefined,
          stock: 50,
        }));
        onSaveGameTopUp({
          id: `${shopId}-g-${Date.now()}-${idx}`,
          name: g.gameName,
          currencyName: firstPkg?.amountLabel || 'ເພັດ / ຄູປອງ',
          discountBadge: pct > 0 ? `ຫຼຸດສູງສຸດ ${pct}%` : 'ລາຄາພິເສດ',
          headline: `ເຕີມເກມ ${g.gameName}`,
          subtitle: `ບໍລິການເຕີມເກມໂດຍ ${createdShop.name}`,
          description: `ແພັກເກັດເຕີມເກມ ${g.gameName} ຈາກຮ້ານ ${createdShop.name}`,
          regularPrice: regPrice,
          promoPrice: promoPrice > 0 ? promoPrice : undefined,
          stock: 50,
          image: gsBannerUrl || '/assets/aistudio/images_2c6022ae.jpg',
          logoUrl: gsLogoUrl || undefined,
          logoBgClass: 'bg-slate-900',
          logoImgClass: 'object-cover',
          gradient: 'from-[#0F172A] via-[#1E3A8A] to-[#0284C7]',
          accentColor: 'text-cyan-200',
          isCustom: true,
          storeId: shopId,
          storeName: createdShop.name,
          storeLogoUrl: gsLogoUrl || undefined,
          customFields: DEFAULT_GAME_PAYMENT_FIELDS,
          packages,
        });
      });
    }

    setShowCreateGameShopModal(false);
    setGsName('');
    setGsLogoUrl('');
    setGsBannerUrl('');
    setGsGamesDraft([]);
    setGsPkgDraftByGame({});
    setGsFieldErrors({});
    setStoreFeedback(
      `ສ້າງຮ້ານເຕີມເກມ "${createdShop.name}" (${shopCode}) ພ້ອມ ${gsGamesDraft.length} ເກມ ສຳເລັດແລ້ວ`
    );
    window.setTimeout(() => setStoreFeedback(null), 4000);
  };

  const handleConfirmDeleteStore = (storeId: string) => {
    if (!onDeleteStore) return;
    const target = stores.find((s) => s.id === storeId);
    onDeleteStore(storeId);
    setConfirmDeleteStoreId(null);
    setSelectedStoreIdsBulk((prev) => prev.filter((id) => id !== storeId));
    const remaining = stores.filter((s) => s.id !== storeId);
    if (remaining[0]) {
      selectStoreForEdit(remaining[0]);
    }
    setStoreFeedback(`ລຶບຮ້ານຄ້າ "${target?.name || storeId}" ຮຽບຮ້ອຍແລ້ວ`);
    window.setTimeout(() => setStoreFeedback(null), 3500);
  };

  const startEditingProduct = (product: Product) => {
    const sizes = product.sizes?.length
      ? product.sizes.map((s) => ({ ...s }))
      : getDefaultSizesForCategory(product.category);
    const inferredType: ProductTypeMode =
      product.productType ||
      (product.groupedItems && product.groupedItems.length > 0
        ? 'grouped'
        : 'variable');
    setEditingProductId(product.id);
    setEditProdError(null);
    const initialDraft: Product = {
      ...product,
      productType: inferredType,
      categoryLabel: getLocalizedCategoryLabel(
        product.category,
        language,
        product.categoryLabel
      ),
      costPrice: product.costPrice ?? 0,
      extraImages: [...(product.extraImages || [])],
      brandOptions: [...(product.brandOptions || [])],
      variants:
        product.variants && product.variants.length > 0
          ? product.variants.map((v) => ({ ...v }))
          : STANDARD_PRODUCT_COLORS.slice(0, 3).map(standardColorToVariant),
      customOptionGroups: (product.customOptionGroups || []).map((g) => ({
        ...g,
        options: g.options.map((o) => ({ ...o })),
      })),
      groupedItems:
        product.groupedItems && product.groupedItems.length > 0
          ? product.groupedItems.map((g) => ({ ...g }))
          : [createEmptyGroupedItem()],
      sizes,
    };
    setProductDraft(initialDraft);
    setProductDraftBaseline(JSON.stringify(initialDraft));
    setNewSizeLabel('');
    setNewSizeDim('');
    setNewSizePriceDelta('0');
    setUploadError(null);
  };

  const resolveTypedCategory = (
    rawText: string
  ): { category: Exclude<ProductCategory, 'all'>; categoryLabel: string } => {
    const trimmed = rawText.trim();
    if (!trimmed) {
      return { category: 'ສິນຄ້າທົ່ວໄປ', categoryLabel: 'ສິນຄ້າທົ່ວໄປ' };
    }
    const lower = trimmed.toLowerCase();
    const matchedPreset = CATEGORIES.find(
      (c) =>
        c.id !== 'all' &&
        (c.id.toLowerCase() === lower ||
          c.label.toLowerCase() === lower ||
          getLocalizedCategoryLabel(c.id, language).toLowerCase() === lower)
    );
    if (matchedPreset && matchedPreset.id !== 'all') {
      return {
        category: matchedPreset.id as Exclude<ProductCategory, 'all'>,
        categoryLabel: trimmed,
      };
    }
    return {
      category: trimmed as Exclude<ProductCategory, 'all'>,
      categoryLabel: trimmed,
    };
  };

  const handleUploadProductPrimaryImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: 'edit' | 'create'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 720, 0.82);
      const finalUrl = await uploadImageToCloudIfEnabled(dataUrl, 'product-images');
      if (mode === 'edit' && productDraft) {
        setProductDraft({ ...productDraft, image: finalUrl });
      } else {
        setNewProdImage(finalUrl);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t.productImageUploadError);
    }
  };

  const handleUploadProductExtraImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: 'edit' | 'create'
  ) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setUploadError(null);
    try {
      const uploaded: string[] = [];
      for (const file of files.slice(0, 4)) {
        const dataUrl = await compressImageFileToDataUrl(file, 640, 0.8);
        const finalUrl = await uploadImageToCloudIfEnabled(dataUrl, 'product-images');
        uploaded.push(finalUrl);
      }
      if (mode === 'edit' && productDraft) {
        setProductDraft({
          ...productDraft,
          extraImages: [...(productDraft.extraImages || []), ...uploaded].slice(0, 6),
        });
      } else {
        setNewProdExtraImages((prev) => [...prev, ...uploaded].slice(0, 6));
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t.extraImageUploadError);
    }
  };

  const handleAddSizeToDraft = () => {
    if (!productDraft || !newSizeLabel.trim()) return;
    const nextSize: ProductSize = {
      id: `size-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label: newSizeLabel.trim(),
      dimensionText: newSizeDim.trim() || t.defaultSizeDim,
      priceDelta: Math.max(0, Number(newSizePriceDelta) || 0),
      scaleFactor: 1.0,
    };
    setProductDraft({
      ...productDraft,
      sizes: [...(productDraft.sizes || []), nextSize],
    });
    setNewSizeLabel('');
    setNewSizeDim('');
    setNewSizePriceDelta('0');
  };

  const handleSaveProductDraft = () => {
    if (!productDraft || !selectedStore) return;
    setEditProdError(null);
    const mode: ProductTypeMode = productDraft.productType || 'variable';
    const safeMainImg = sanitizeImageUrl(
      productDraft.image,
      '/src/assets/images/prod_ceramic_tumbler_1795798107046.jpg'
    );
    const safeExtras = (productDraft.extraImages || [])
      .map((u) => sanitizeImageUrl(u, ''))
      .filter(Boolean);

    const resolvedCategory = resolveTypedCategory(
      productDraft.categoryLabel || productDraft.category
    );

    const defaultSingleVariant =
      STANDARD_PRODUCT_COLORS[0]
        ? standardColorToVariant(STANDARD_PRODUCT_COLORS[0])
        : getDefaultVariants()[0];

    if (mode === 'grouped') {
      const summary = summarizeGroupedItems(productDraft.groupedItems || []);
      if (summary.validItems.length === 0) {
        setEditProdError(
          'ກະລຸນາປ້ອນສິນຄ້າຍ່ອຍໃນກຸ່ມຢ່າງໜ້ອຍ 1 ລາຍການ ແລະ ລະບຸລາຄາຂາຍໃຫ້ຖືກຕ້ອງ'
        );
        return;
      }
      const nextTags = new Set(productDraft.collectionTags || []);
      if (summary.discountPercent && summary.discountPercent > 0) {
        nextTags.add('promotion');
      }
      const cleanGroupedShipping =
        typeof productDraft.shippingFee === 'number' &&
        !Number.isNaN(productDraft.shippingFee) &&
        productDraft.shippingFee >= 0
          ? Math.round(productDraft.shippingFee)
          : undefined;
      const updatedProduct: Product = {
        ...productDraft,
        productType: 'grouped',
        storeId: selectedStore.id,
        category: resolvedCategory.category,
        categoryLabel: resolvedCategory.categoryLabel,
        image: safeMainImg,
        extraImages: safeExtras,
        price: summary.minPrice,
        costPrice: summary.minCostPrice,
        shippingFee: cleanGroupedShipping,
        originalPrice: summary.originalPrice,
        discountPercent: summary.discountPercent,
        stock: summary.totalStock,
        variants: [defaultSingleVariant],
        sizes: undefined,
        brandOptions: undefined,
        customOptionGroups: undefined,
        groupedItems: summary.validItems,
        collectionTags: Array.from(nextTags),
      };
      onSaveProductEdit(updatedProduct);
      setProductDraftBaseline(JSON.stringify(productDraft));
      setProductSavedId(updatedProduct.id);
      window.setTimeout(() => setProductSavedId(null), 2500);
      return;
    }

    const cleanPrice = Math.max(0, Number(productDraft.price) || 0);
    const cleanCostPrice = Math.max(0, Number(productDraft.costPrice) || 0);
    const cleanShippingFee =
      typeof productDraft.shippingFee === 'number' &&
      !Number.isNaN(productDraft.shippingFee) &&
      productDraft.shippingFee >= 0
        ? Math.round(productDraft.shippingFee)
        : undefined;
    const cleanDiscount =
      productDraft.discountPercent && productDraft.discountPercent > 0
        ? Math.min(99, Math.max(0, Number(productDraft.discountPercent)))
        : undefined;
    const nextOriginalPrice =
      cleanDiscount && cleanDiscount > 0
        ? Math.max(
            productDraft.originalPrice || 0,
            Math.round(cleanPrice / (1 - cleanDiscount / 100) / 1000) * 1000
          )
        : productDraft.originalPrice;

    const nextTags = new Set(productDraft.collectionTags || []);
    if (cleanDiscount && cleanDiscount > 0) {
      nextTags.add('promotion');
    }

    const cleanedCustomGroups = (productDraft.customOptionGroups || [])
      .map((g) => ({
        ...g,
        name: g.name.trim(),
        options: g.options.filter((o) => o.label.trim()),
      }))
      .filter((g) => g.name && g.options.length > 0);

    const cleanedBrands = (productDraft.brandOptions || [])
      .map((b) => b.trim())
      .filter(Boolean);

    const updatedProduct: Product = {
      ...productDraft,
      productType: mode,
      storeId: selectedStore.id,
      category: resolvedCategory.category,
      categoryLabel: resolvedCategory.categoryLabel,
      image: safeMainImg,
      extraImages: safeExtras,
      price: cleanPrice,
      costPrice: cleanCostPrice,
      shippingFee: cleanShippingFee,
      originalPrice: nextOriginalPrice,
      discountPercent: cleanDiscount,
      stock: Math.max(0, Number(productDraft.stock) || 0),
      variants:
        mode === 'simple'
          ? [defaultSingleVariant]
          : productDraft.variants && productDraft.variants.length > 0
          ? productDraft.variants
          : getDefaultVariants(),
      sizes:
        mode === 'simple'
          ? undefined
          : productDraft.sizes && productDraft.sizes.length > 0
          ? productDraft.sizes
          : getDefaultSizesForCategory(resolvedCategory.category),
      brandOptions:
        mode === 'simple'
          ? undefined
          : cleanedBrands.length > 0
          ? cleanedBrands
          : undefined,
      customOptionGroups:
        mode === 'simple'
          ? undefined
          : cleanedCustomGroups.length > 0
          ? cleanedCustomGroups
          : undefined,
      groupedItems: undefined,
      collectionTags: Array.from(nextTags),
    };
    onSaveProductEdit(updatedProduct);
    setProductDraftBaseline(JSON.stringify(productDraft));
    setProductSavedId(updatedProduct.id);
    window.setTimeout(() => setProductSavedId(null), 2500);
  };

  const handleQuickAdjustStock = (product: Product, delta: number) => {
    const nextStock = Math.max(0, product.stock + delta);
    onSaveProductEdit({
      ...product,
      stock: nextStock,
      storeId: selectedStore?.id || product.storeId,
    });
    if (productDraft && productDraft.id === product.id) {
      const nextDraft = { ...productDraft, stock: nextStock };
      setProductDraft(nextDraft);
      setProductDraftBaseline(JSON.stringify(nextDraft));
    }
  };

  const handleCreateProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStore) return;
    const errs: Record<string, string> = {};
    if (!newProdName.trim()) errs.newProdName = 'ກະລຸນາປ້ອນຊື່ສິນຄ້າ';
    if (!newProdCategory.trim()) errs.newProdCategory = 'ກະລຸນາປ້ອນໝວດໝູ່ສິນຄ້າ';

    const groupedSummary =
      newProdType === 'grouped'
        ? summarizeGroupedItems(newProdGroupedItems)
        : null;

    if (newProdType === 'grouped') {
      if (!groupedSummary || groupedSummary.validItems.length === 0) {
        errs.groupedItems =
          'ກະລຸນາເພີ່ມສິນຄ້າຍ່ອຍໃນກຸ່ມຢ່າງໜ້ອຍ 1 ລາຍການ ແລະ ລະບຸລາຄາຂາຍໃຫ້ຖືກຕ້ອງ';
      }
    } else {
      if (!newProdPrice || Number(newProdPrice) <= 0) {
        errs.newProdPrice = 'ກະລຸນາປ້ອນລາຄາຂາຍໃຫ້ຖືກຕ້ອງ';
      }
      if (newProdStock === '' || Number(newProdStock) < 0) {
        errs.newProdStock = 'ກະລຸນາປ້ອນຈຳນວນສະຕັອກ';
      }
    }

    setNewProdFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const resolvedCategory = resolveTypedCategory(newProdCategory);
    const id = `prod-${Date.now()}`;
    const existingSkus = new Set(
      products.map((p) => (p.sku || '').trim().toUpperCase())
    );
    const sku =
      newProdSku.trim() && !existingSkus.has(newProdSku.trim().toUpperCase())
        ? newProdSku.trim().toUpperCase()
        : generateUniqueProductSku(products);
    const safeMainImg = sanitizeImageUrl(
      newProdImage,
      '/src/assets/images/prod_ceramic_tumbler_1795798107046.jpg'
    );

    const defaultSingleVariant =
      STANDARD_PRODUCT_COLORS[0]
        ? standardColorToVariant(STANDARD_PRODUCT_COLORS[0])
        : getDefaultVariants()[0];

    const cleanPrice =
      newProdType === 'grouped' && groupedSummary
        ? groupedSummary.minPrice
        : Math.max(0, Number(newProdPrice) || 0);
    const cleanCostPrice =
      newProdType === 'grouped' && groupedSummary
        ? groupedSummary.minCostPrice
        : Math.max(0, Number(newProdCostPrice) || 0);
    const cleanShippingFee =
      newProdShippingFee.trim() !== ''
        ? Math.max(0, Math.round(Number(newProdShippingFee) || 0))
        : undefined;
    const cleanDiscount =
      newProdType === 'grouped' && groupedSummary
        ? groupedSummary.discountPercent || 0
        : Math.min(99, Math.max(0, Number(newProdDiscount) || 0));
    const originalPrice =
      newProdType === 'grouped' && groupedSummary
        ? groupedSummary.originalPrice
        : cleanDiscount > 0
        ? Math.round(cleanPrice / (1 - cleanDiscount / 100) / 1000) * 1000
        : undefined;
    const cleanStock =
      newProdType === 'grouped' && groupedSummary
        ? groupedSummary.totalStock
        : Math.max(0, Number(newProdStock) || 0);

    const cleanedCustomGroups = newProdCustomGroups
      .map((g) => ({
        ...g,
        name: g.name.trim(),
        options: g.options.filter((o) => o.label.trim()),
      }))
      .filter((g) => g.name && g.options.length > 0);
    const cleanedBrands = newProdBrands.map((b) => b.trim()).filter(Boolean);

    const cleanNameLo = newProdName.trim();
    const cleanNameTh = newProdNameTh.trim();
    const cleanNameEn = newProdNameEn.trim();
    const cleanNameZh = newProdNameZh.trim();
    const cleanDescLo =
      newProdDesc.trim() || t.qualityProductFromStore(selectedStore.name);
    const cleanDescTh = newProdDescTh.trim();
    const cleanDescEn = newProdDescEn.trim();
    const cleanDescZh = newProdDescZh.trim();

    const created: Product = {
      id,
      sku,
      storeId: selectedStore.id,
      productType: newProdType,
      name: cleanNameLo,
      nameEn: cleanNameEn,
      ...(cleanNameTh ? { nameTh: cleanNameTh } : {}),
      ...(cleanNameZh ? { nameZh: cleanNameZh } : {}),
      nameI18n: {
        lo: cleanNameLo,
        ...(cleanNameTh ? { th: cleanNameTh } : {}),
        ...(cleanNameEn ? { en: cleanNameEn } : {}),
        ...(cleanNameZh ? { zh: cleanNameZh } : {}),
      },
      category: resolvedCategory.category,
      categoryLabel: resolvedCategory.categoryLabel,
      price: cleanPrice,
      costPrice: cleanCostPrice,
      ...(cleanShippingFee !== undefined ? { shippingFee: cleanShippingFee } : {}),
      originalPrice,
      discountPercent: cleanDiscount > 0 ? cleanDiscount : undefined,
      stock: cleanStock,
      promotion:
        newProdPromo.trim() || selectedStore.promotion?.title || t.defaultNewProdPromo,
      image: safeMainImg,
      extraImages: newProdExtraImages,
      ...(newProdBannerImageUrl ? { bannerImageUrl: newProdBannerImageUrl } : {}),
      ...(newProdVideoUrl
        ? { videoUrl: newProdVideoUrl, videoDurationSec: newProdVideoDuration }
        : {}),
      description: cleanDescLo,
      ...(cleanDescTh ? { descriptionTh: cleanDescTh } : {}),
      ...(cleanDescEn ? { descriptionEn: cleanDescEn } : {}),
      ...(cleanDescZh ? { descriptionZh: cleanDescZh } : {}),
      descriptionI18n: {
        lo: cleanDescLo,
        ...(cleanDescTh ? { th: cleanDescTh } : {}),
        ...(cleanDescEn ? { en: cleanDescEn } : {}),
        ...(cleanDescZh ? { zh: cleanDescZh } : {}),
      },
      specs: t.readyToShipDefault,
      variants:
        newProdType === 'variable'
          ? newProdVariants.length > 0
            ? newProdVariants
            : getDefaultVariants()
          : [defaultSingleVariant],
      brandOptions:
        newProdType === 'variable' && cleanedBrands.length > 0
          ? cleanedBrands
          : undefined,
      customOptionGroups:
        newProdType === 'variable' && cleanedCustomGroups.length > 0
          ? cleanedCustomGroups
          : undefined,
      sizes:
        newProdType === 'variable'
          ? newProdSizes.length > 0
            ? newProdSizes
            : getDefaultSizesForCategory(resolvedCategory.category)
          : undefined,
      groupedItems:
        newProdType === 'grouped' && groupedSummary
          ? groupedSummary.validItems
          : undefined,
      collectionTags: ['new-arrival', 'promotion'],
      isAdminCreated: true,
    };

    onAddProductToStore(created);
    setShowAddProductForm(false);
    setNewProdType('simple');
    setNewProdSku(generateUniqueProductSku([created, ...products]));
    setNewProdName('');
    setNewProdNameTh('');
    setNewProdNameEn('');
    setNewProdNameZh('');
    setNewProdCategory('');
    setNewProdCostPrice('0');
    setNewProdShippingFee('');
    setNewProdDiscount('0');
    setNewProdPromo('');
    setNewProdDesc('');
    setNewProdDescTh('');
    setNewProdDescEn('');
    setNewProdDescZh('');
    setShowNewProdI18n(false);
    setNewProdExtraImages([]);
    setNewProdBannerImageUrl('');
    setNewProdVideoUrl('');
    setNewProdVideoDuration(0);
    setVideoError(null);
    setNewProdFieldErrors({});
    setNewProdVariants(
      STANDARD_PRODUCT_COLORS.slice(0, 3).map(standardColorToVariant)
    );
    setNewProdBrands([]);
    setNewProdCustomGroups([]);
    setNewProdGroupedItems([createEmptyGroupedItem()]);
    setStoreFeedback(t.productAddedFeedback(created.name, selectedStore.name));
    window.setTimeout(() => setStoreFeedback(null), 3000);
  };

  const promoStatus = getPromoStatusLabel(promoStartDate, promoEndDate, t);
  const parsedPromoDiscount = Number(promoDiscount) || 0;
  const parsedNewProdDiscount = Number(newProdDiscount) || 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT SIDEBAR: Store Search & Directory */}
      <div className="lg:col-span-4 bg-white border border-sky-200 rounded-2xl p-4 space-y-4">
        <div className="flex flex-col gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                {t.storeSearchTitle} ({filteredStores.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">{t.storeSearchSubtitle}</p>
            </div>
          </div>
          {!isShopOwnerView && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCreateStoreForm((v) => !v)}
                className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ສ້າງຮ້ານຄ້າທົ່ວໄປ</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCreateGameShopModal(true)}
                className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>ເພີ່ມຮ້ານເຕີມເກມ</span>
              </button>
            </div>
          )}
        </div>

        {!isShopOwnerView && showCreateStoreForm && (
          <form
            onSubmit={handleCreateNewStore}
            noValidate
            className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 space-y-2.5"
          >
            <p className="text-xs font-bold text-sky-950">ສ້າງຮ້ານຄ້າໃໝ່</p>
            <div>
              <input
                type="text"
                value={newStoreName}
                onChange={(e) => {
                  setNewStoreName(e.target.value);
                  setCreateStoreFieldErrors({});
                }}
                placeholder="ຊື່ຮ້ານຄ້າໃໝ່ *"
                className={`w-full px-3 py-2 text-xs bg-white border rounded-lg focus:outline-none ${
                  createStoreFieldErrors.newStoreName
                    ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40'
                    : 'border-sky-200'
                }`}
              />
              {createStoreFieldErrors.newStoreName && (
                <p className="text-[11px] font-bold text-rose-600 mt-1">
                  {createStoreFieldErrors.newStoreName}
                </p>
              )}
            </div>
            <input
              type="text"
              value={newStoreCity}
              onChange={(e) => setNewStoreCity(e.target.value)}
              placeholder="ເມືອງ / ສາຂາ..."
              className="w-full px-3 py-2 text-xs bg-white border border-sky-200 rounded-lg"
            />
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-sky-200 text-[11px] font-semibold text-sky-800 cursor-pointer">
                <Upload className="w-3 h-3" />
                <span>ອັບໂຫຼດໂລໂກ້</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    try {
                      const url = await processLogoFileToTransparentDataUrl(f);
                      setNewStoreLogo(url);
                    } catch {
                      // ignore
                    }
                  }}
                  className="hidden"
                />
              </label>
              {newStoreLogo && (
                <span className="text-[11px] text-emerald-700 font-semibold">
                  ເລືອກໂລໂກ້ແລ້ວ
                </span>
              )}
            </div>
            <div className="flex justify-end gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setShowCreateStoreForm(false)}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                ຍົກເລີກ
              </button>
              <button
                type="submit"
                data-save-guard="true"
                disabled={!newStoreName.trim()}
                className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                ບັນທຶກຮ້ານຄ້າ
              </button>
            </div>
          </form>
        )}

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={storeQuery}
            onChange={(e) => setStoreQuery(e.target.value)}
            placeholder={t.storeSearchPlaceholder}
            className="w-full pl-9 pr-8 py-2.5 text-sm bg-[#F8FCFF] border border-sky-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-500"
          />
          {storeQuery && (
            <button
              type="button"
              onClick={() => setStoreQuery('')}
              aria-label={t.clearStoreSearchAria}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Bulk Select All Stores Bar (Admin Only) */}
        {!isShopOwnerView && filteredStores.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between px-2 text-xs">
              <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={
                    filteredStores.length > 0 &&
                    filteredStores.every((s) => selectedStoreIdsBulk.includes(s.id))
                  }
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedStoreIdsBulk(filteredStores.map((s) => s.id));
                    } else {
                      setSelectedStoreIdsBulk([]);
                    }
                  }}
                  className="w-4 h-4 rounded border-sky-300 text-sky-600 cursor-pointer"
                />
                <span>ເລືອກທັງໝົດ ({selectedStoreIdsBulk.length})</span>
              </label>
            </div>

            {selectedStoreIdsBulk.length > 0 && (
              <div className="p-2.5 rounded-xl bg-sky-900 text-white flex flex-wrap items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    selectedStoreIdsBulk.forEach((sid) => {
                      const st = stores.find((x) => x.id === sid);
                      if (st) onSaveStore({ ...st, paused: true });
                    });
                    setStoreFeedback(`ພັກການໃຊ້ງານ ${selectedStoreIdsBulk.length} ຮ້ານຄ້າແລ້ວ`);
                    setSelectedStoreIdsBulk([]);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 font-bold cursor-pointer"
                >
                  <PauseCircle className="w-3 h-3" />
                  <span>ພັກຮ້ານ</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    selectedStoreIdsBulk.forEach((sid) => {
                      const st = stores.find((x) => x.id === sid);
                      if (st) onSaveStore({ ...st, paused: false });
                    });
                    setStoreFeedback(`ເປີດໃຊ້ງານ ${selectedStoreIdsBulk.length} ຮ້ານຄ້າແລ້ວ`);
                    setSelectedStoreIdsBulk([]);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 font-bold cursor-pointer"
                >
                  <PlayCircle className="w-3 h-3" />
                  <span>ເປີດຮ້ານ</span>
                </button>
                {onDeleteStore && (
                  <button
                    type="button"
                    onClick={() => {
                      const idsToDelete = [...selectedStoreIdsBulk];
                      setPasswordModalConfig({
                        title: `ຢືນຢັນລຶບຮ້ານຄ້າ ${idsToDelete.length} ຮ້ານ`,
                        description: `ທ່ານກຳລັງຈະລຶບຮ້ານຄ້າທີ່ເລືອກ ${idsToDelete.length} ຮ້ານອອກຈາກລະບົບ. ກະລຸນາປ້ອນລະຫັດຜ່ານແອັດມິນເພື່ອຢືນຢັນ.`,
                        confirmLabel: `ຢືນຢັນລຶບ ${idsToDelete.length} ຮ້ານ`,
                        onConfirmed: () => {
                          idsToDelete.forEach((sid) => onDeleteStore(sid));
                          setSelectedStoreIdsBulk([]);
                          setStoreFeedback(`ລຶບຮ້ານຄ້າ ${idsToDelete.length} ຮ້ານສຳເລັດແລ້ວ`);
                        },
                      });
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 font-extrabold cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>ລຶບ ({selectedStoreIdsBulk.length})</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
          {filteredStores.length === 0 ? (
            <p className="p-5 text-xs text-slate-500 text-center">
              {t.noStoreMatched} "{storeQuery}"
            </p>
          ) : (
            filteredStores.map((store) => {
              const isSelected = store.id === selectedStore?.id;
              const isBulkChecked = selectedStoreIdsBulk.includes(store.id);
              const prodCount = productCountByStore[store.id] || 0;
              return (
                <div
                  key={store.id}
                  onClick={() => selectStoreForEdit(store)}
                  className={`w-full text-left px-3 py-3 flex items-center gap-2.5 transition-colors cursor-pointer ${
                    isSelected ? 'bg-sky-50' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  {!isShopOwnerView && (
                    <input
                      type="checkbox"
                      checked={isBulkChecked}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        setSelectedStoreIdsBulk((prev) =>
                          e.target.checked
                            ? Array.from(new Set([...prev, store.id]))
                            : prev.filter((id) => id !== store.id)
                        );
                      }}
                      className="w-4 h-4 rounded border-sky-300 text-sky-600 shrink-0 cursor-pointer"
                    />
                  )}
                  <StoreLogoAvatar store={store} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p
                        className={`text-xs font-bold truncate ${
                          isSelected ? 'text-sky-950' : 'text-slate-900'
                        }`}
                      >
                        {store.name}
                      </p>
                      {store.shopType === 'game_topup' && (
                        <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 text-[9px] font-extrabold shrink-0">
                          ເກມ
                        </span>
                      )}
                      {store.paused && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-extrabold shrink-0">
                          ພັກ
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {store.city[language]} ·{' '}
                      <span className="font-mono-tabular">
                        {prodCount} {t.productsCountUnit}
                      </span>
                      {store.promotion?.discountPercent && store.promotion.discountPercent >= 30
                        ? ` · -${store.promotion.discountPercent}%`
                        : store.promotion?.title
                        ? ` · ${t.hasPromoShort}`
                        : ''}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT WORKSPACE: Store Profile + Promotion + Store Products Editor */}
      {selectedStore && (
        <div className="lg:col-span-8 space-y-6">
          {storeFeedback && (
            <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{storeFeedback}</span>
            </div>
          )}

          {uploadError && (
            <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
              {uploadError}
            </div>
          )}

          {/* 1. Store Identity & Promotion Schedule Form */}
          <form
            onSubmit={handleSaveStoreForm}
            className="bg-white border border-sky-200 rounded-2xl p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-sky-100">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl ms-logo-box ms-logo-box-store p-1 overflow-hidden flex items-center justify-center shrink-0">
                  {storeDraftLogo ? (
                    <img
                      src={storeDraftLogo}
                      alt={storeDraftName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain ms-transparent-logo"
                    />
                  ) : (
                    <Store className="w-5 h-5 text-sky-600" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 font-mono-tabular">
                    Store ID: {selectedStore.id}
                  </p>
                  <h3 className="font-display text-lg font-bold text-slate-900 truncate">
                    {t.editStoreTitlePrefix} {selectedStore.name}
                  </h3>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {isShopOwnerView && (
                  <StorePendingClockButton
                    requests={selectedStoreRequests}
                    onClick={() => setShowChangeRequestsModal(true)}
                  />
                )}

                <button
                  type="button"
                  onClick={() => {
                    const shareUrl = `${window.location.origin}/store/${encodeURIComponent(
                      selectedStore.id
                    )}`;
                    const copyFallback = () => {
                      const ta = document.createElement('textarea');
                      ta.value = shareUrl;
                      ta.style.position = 'fixed';
                      ta.style.opacity = '0';
                      document.body.appendChild(ta);
                      ta.select();
                      try {
                        document.execCommand('copy');
                      } catch {
                        // ignore
                      }
                      document.body.removeChild(ta);
                    };
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                      navigator.clipboard.writeText(shareUrl).catch(copyFallback);
                    } else {
                      copyFallback();
                    }
                    setStoreFeedback(
                      `ຄັດລອກລິ້ງແຊຣ໌ຮ້ານ "${selectedStore.name}" ແລ້ວ: ${shareUrl}`
                    );
                    window.setTimeout(() => setStoreFeedback(null), 4500);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 rotate-45" />
                  <span>ແຊຣ໌ລິ້ງຮ້ານຄ້າ</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setQuickRenameValue(selectedStore.name);
                    setIsQuickRenamingStore((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>ແກ້ໄຂຊື່ຮ້ານ</span>
                </button>

                {isShopOwnerView && onSubmitStoreChangeRequest && (
                  <button
                    type="button"
                    onClick={() => setShowClosureModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <PowerOff className="w-3.5 h-3.5" />
                    <span>ขอปิดร้าน</span>
                  </button>
                )}

                {!isShopOwnerView && onDeleteStore && stores.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetStore = selectedStore;
                      setPasswordModalConfig({
                        title: 'ຢືນຢັນລະຫັດຜ່ານແອັດມິນກ່ອນລຶບຮ້ານຄ້າ',
                        description: `ທ່ານກຳລັງຈະລຶບຮ້ານຄ້າ "${targetStore.name}" ອອກຈາກລະບົບ. ກະລຸນາປ້ອນລະຫັດຜ່ານແອັດມິນເພື່ອຢືນຢັນ.`,
                        confirmLabel: 'ຢືນຢັນລຶບຮ້ານຄ້າ',
                        onConfirmed: () => handleConfirmDeleteStore(targetStore.id),
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>ລຶບຮ້ານຄ້າ</span>
                  </button>
                )}

                <button
                  type="submit"
                  data-save-guard="true"
                  disabled={!isStoreFormDirty || submittingChangeRequest}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {submittingChangeRequest
                      ? 'กำลังส่งคำขอ...'
                      : isShopOwnerView
                      ? 'ส่งคำขอ / บันทึก'
                      : t.saveStoreBtn}
                  </span>
                </button>
              </div>
            </div>

            {isShopOwnerView && (
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-50/90 border border-amber-200 text-[11px] font-semibold text-amber-900 flex items-center justify-between gap-2 flex-wrap">
                <span>
                  หมายเหตุ: การแก้ไขข้อมูลสำคัญ (ชื่อร้าน, เบอร์โทรร้าน, โลโก้ร้าน, แบนเนอร์ร้าน หรือขอปิดร้าน) จะถูกส่งให้แอดมินตรวจสอบอนุมัติก่อนอัปเดตจริง
                </span>
              </div>
            )}

            {/* Quick Inline Store Rename Bar */}
            {isQuickRenamingStore && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center gap-2.5">
                <span className="text-xs font-extrabold text-amber-950 whitespace-nowrap">
                  ແກ້ໄຂຊື່ຮ້ານດ່ວນ:
                </span>
                <input
                  type="text"
                  value={quickRenameValue}
                  onChange={(e) => setQuickRenameValue(e.target.value)}
                  placeholder="ປ້ອນຊື່ຮ້ານຄ້າໃໝ່"
                  className="flex-1 px-3 py-1.5 text-xs sm:text-sm font-bold bg-white border border-amber-300 rounded-xl focus:outline-none focus:border-amber-500"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-save-guard="true"
                    disabled={
                      submittingChangeRequest ||
                      !quickRenameValue.trim() ||
                      quickRenameValue.trim() === (selectedStore?.name || '').trim()
                    }
                    onClick={() => void handleQuickRenameSave()}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl cursor-pointer transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isShopOwnerView ? 'ส่งคำขอเปลี่ยนชื่อ' : 'ບັນທຶກຊື່ຮ້ານ'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsQuickRenamingStore(false)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl cursor-pointer"
                  >
                    ຍົກເລີກ
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  {t.storeNameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={storeDraftName}
                  onChange={(e) => setStoreDraftName(e.target.value)}
                  placeholder={t.storeNamePlaceholder}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-sky-600" />
                  <span>เบอร์โทรศัพท์ร้าน / ເບີໂທຮ້ານ</span>
                </label>
                <input
                  type="tel"
                  value={storeDraftPhone}
                  onChange={(e) => setStoreDraftPhone(e.target.value)}
                  placeholder="020xxxxxxxx"
                  className="w-full px-3.5 py-2 text-sm font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  {t.storeLogoLabel} (ตัดพื้นหลังโปร่งใสอัตโนมัติ)
                </label>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl cursor-pointer whitespace-nowrap shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t.uploadLogoBtn}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleUploadStoreLogo}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={storeDraftLogo.startsWith('data:') ? '' : storeDraftLogo}
                    onChange={(e) => setStoreDraftLogo(e.target.value)}
                    placeholder={
                      storeDraftLogo.startsWith('data:')
                        ? t.logoUploadedPlaceholder
                        : t.logoUrlPlaceholder
                    }
                    className="flex-1 min-w-0 px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                  {storeDraftLogo && (
                    <button
                      type="button"
                      onClick={() => setStoreDraftLogo('')}
                      title={t.removeLogoTitle}
                      className="p-2 text-slate-400 hover:text-rose-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Store Banner Management (1700 × 400 px Full HD - 4K) */}
            <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                    <ImagePlus className="w-4 h-4 text-sky-600" />
                    <span>แบนเนอร์ร้านค้า (Store Banner · 1700 × 400 px)</span>
                  </p>
                  <p className="text-[11px] font-semibold text-sky-800 mt-0.5">
                    {STORE_BANNER_GUIDE_TH}
                  </p>
                  <p className="text-[10px] text-slate-600 mt-0.5">
                    ใช้เป็นภาพพื้นหลังส่วนหัวหน้าร้าน (Cover) และพื้นหลังโฆษณาของร้าน · ไม่อนุญาตให้อัปโหลดรูปความละเอียดต่ำกว่า 1700 × 400 px
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-white bg-sky-600 hover:bg-sky-700 rounded-xl cursor-pointer whitespace-nowrap shrink-0 shadow-xs">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{storeDraftBanner ? 'เปลี่ยนแบนเนอร์ร้าน' : 'อัปโหลดแบนเนอร์ร้าน'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleUploadStoreBanner}
                    className="hidden"
                  />
                </label>
              </div>

              {storeDraftBanner ? (
                <div className="relative rounded-2xl overflow-hidden border border-sky-300 bg-slate-900 aspect-[17/4] min-h-[100px]">
                  <img
                    src={storeDraftBanner}
                    alt={`${selectedStore.name} banner preview`}
                    className="w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent pointer-events-none" />
                  <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-slate-950/65 text-white text-[10px] font-bold">
                      ตัวอย่างปกหน้าร้าน (1700 × 400 px)
                    </span>
                    {!isShopOwnerView && (
                      <button
                        type="button"
                        onClick={() => setStoreDraftBanner('')}
                        className="px-2 py-0.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold cursor-pointer"
                      >
                        ลบแบนเนอร์
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border-2 border-dashed border-sky-300 bg-white/80 py-6 px-4 text-center text-xs text-slate-500">
                  ยังไม่มีแบนเนอร์ร้านค้า — กรุณาอัปโหลดรูปความคมชัดระดับ Full HD ถึง 4K (อย่างน้อย 1700 × 400 px) เพื่อใช้ตกแต่งหน้าร้านและเปิดใช้งานระบบทำโฆษณา
                </div>
              )}
            </div>

            {/* Store Promotion Schedule */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-sky-600" />
                  <span>{t.promoSettingsTitle}</span>
                </p>
                {promoStatus && (
                  <span className={`text-xs font-semibold ${promoStatus.cls}`}>
                    {promoStatus.text}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-medium text-slate-500">
                    {t.promoTitleLabel}
                  </label>
                  <input
                    type="text"
                    value={promoTitle}
                    onChange={(e) => setPromoTitle(e.target.value)}
                    placeholder={t.promoTitlePlaceholder}
                    className="w-full px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-sky-600" />
                    <span>{t.promoStartLabel}</span>
                  </label>
                  <input
                    type="date"
                    value={promoStartDate}
                    onChange={(e) => setPromoStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-rose-500" />
                    <span>{t.promoEndLabel}</span>
                  </label>
                  <input
                    type="date"
                    value={promoEndDate}
                    onChange={(e) => setPromoEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="w-full sm:max-w-[200px] space-y-1">
                  <label className="text-[11px] font-medium text-slate-500">
                    {t.promoDiscountLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="99"
                    value={promoDiscount}
                    onChange={(e) => setPromoDiscount(e.target.value)}
                    placeholder={t.promoDiscountPlaceholder}
                    className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
                <p
                  className={`text-[11px] leading-snug pb-1.5 ${
                    parsedPromoDiscount >= 30
                      ? 'text-emerald-700 font-semibold'
                      : 'text-slate-500'
                  }`}
                >
                  {parsedPromoDiscount >= 30
                    ? `${t.promoSlideActiveTag} (-${parsedPromoDiscount}%)`
                    : t.promoSlideHint}
                </p>
              </div>
            </div>
          </form>

          {/* 2. Store Products Manager (Add Product, Sizes, Price, Stock +/-, Photos, Save) */}
          <div className="bg-white border border-sky-200 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {t.storeProductsTitle(selectedStore.name, storeProducts.length)}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t.storeProductsSubtitle}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowAddProductForm((v) => {
                    const nextOpen = !v;
                    if (nextOpen) {
                      setNewProdSku(generateUniqueProductSku(products));
                    }
                    return nextOpen;
                  });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{t.addNewProductBtn}</span>
              </button>
            </div>

            {/* Add New Product to This Store Form */}
            {showAddProductForm && (
              <form
                onSubmit={handleCreateProductSubmit}
                noValidate
                className="p-5 rounded-2xl bg-[#F6FBFE] border border-sky-200 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-sky-950">
                    {t.addNewProductFormTitle(selectedStore.name)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddProductForm(false)}
                    className="p-1 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Step 0: Select Product Type (Simple / Variable / Grouped) BEFORE product details */}
                <ProductTypeSelectorBar
                  value={newProdType}
                  onChange={(nextMode) => {
                    setNewProdType(nextMode);
                    setNewProdFieldErrors((prev) => ({
                      ...prev,
                      groupedItems: '',
                      newProdPrice: '',
                      newProdStock: '',
                    }));
                  }}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      tabIndex={-1}
                      value={newProdSku}
                      title="ລະຫັດສິນຄ້າສຸ່ມອັດຕະໂນມັດ (ອ່ານໄດ້ຢ່າງດຽວ ບໍ່ສາມາດແກ້ໄຂໄດ້)"
                      className="w-full pl-3 pr-8 py-2 text-xs font-mono-tabular font-bold text-slate-700 bg-slate-100 border border-slate-200 rounded-xl cursor-not-allowed select-all focus:outline-none"
                    />
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <p className="text-[10px] text-slate-500 mt-0.5 px-0.5">
                      ລະຫັດ SKU ສຸ່ມອັດຕະໂນມັດ (ອ່ານໄດ້ຢ່າງດຽວ)
                    </p>
                  </div>
                  <div className="sm:col-span-2 space-y-0.5">
                    <input
                      type="text"
                      value={newProdName}
                      onChange={(e) => {
                        setNewProdName(e.target.value);
                        setNewProdFieldErrors((p) => ({ ...p, newProdName: '' }));
                      }}
                      placeholder={
                        newProdType === 'grouped'
                          ? 'ຊື່ກຸ່ມສິນຄ້າ (ເຊັ່ນ: ຊຸດເສື້ອກິລາ ຫຼາຍສີ/ຫຼາຍຍີ່ຫໍ້) *'
                          : `${t.productNamePlaceholder} *`
                      }
                      className={`w-full px-3 py-2 text-xs bg-white border rounded-xl focus:outline-none ${
                        newProdFieldErrors.newProdName
                          ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40'
                          : 'border-sky-200 focus:border-sky-500'
                      }`}
                    />
                    {newProdFieldErrors.newProdName && (
                      <p className="text-[11px] font-bold text-rose-600">
                        {newProdFieldErrors.newProdName}
                      </p>
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <input
                      type="text"
                      value={newProdCategory}
                      onChange={(e) => {
                        setNewProdCategory(e.target.value);
                        setNewProdFieldErrors((p) => ({ ...p, newProdCategory: '' }));
                      }}
                      placeholder="ພິມໝວດໝູ່ສິນຄ້າ (ເຊັ່ນ: ເສື້ອຜ້າ, ອຸປະກອນມືຖື...) *"
                      aria-label="ໝວດໝູ່ສິນຄ້າ"
                      className={`w-full px-3 py-2 text-xs bg-white border rounded-xl focus:outline-none ${
                        newProdFieldErrors.newProdCategory
                          ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40'
                          : 'border-sky-200 focus:border-sky-500'
                      }`}
                    />
                    {newProdFieldErrors.newProdCategory ? (
                      <p className="text-[11px] font-bold text-rose-600">
                        {newProdFieldErrors.newProdCategory}
                      </p>
                    ) : (
                      <p className="text-[10px] text-sky-700 px-0.5">
                        ພິມຊື່ໝວດໝູ່ສິນຄ້າໄດ້ອິດສະຫຼະ ບໍ່ຈຳກັດໝວດໝູ່
                      </p>
                    )}
                  </div>
                </div>

                {/* Price, Cost, Stock, Discount — Shown for Simple & Variable (Grouped sets per sub-item row) */}
                {newProdType !== 'grouped' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-500">
                        {t.priceKipLabel}
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={newProdPrice}
                        onChange={(e) => {
                          setNewProdPrice(e.target.value);
                          setNewProdFieldErrors((p) => ({ ...p, newProdPrice: '' }));
                        }}
                        className={`w-full px-3 py-2 text-xs font-mono-tabular bg-white border rounded-xl ${
                          newProdFieldErrors.newProdPrice
                            ? 'border-rose-500 ring-2 ring-rose-200'
                            : 'border-sky-200'
                        }`}
                      />
                      {newProdFieldErrors.newProdPrice && (
                        <p className="text-[10px] font-bold text-rose-600">
                          {newProdFieldErrors.newProdPrice}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-amber-800">
                        ລາຄາຕົ້ນທຶນ (ກີບ)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={newProdCostPrice}
                        onChange={(e) => setNewProdCostPrice(e.target.value)}
                        placeholder="0"
                        className="w-full px-3 py-2 text-xs font-mono-tabular bg-amber-50/40 border border-amber-300 rounded-xl"
                      />
                      {Number(newProdPrice) > 0 && Number(newProdCostPrice) > 0 && (
                        <p className="text-[10px] font-bold text-emerald-700 font-mono-tabular">
                          ກຳໄລ/ຊິ້ນ: ₭
                          {Math.max(
                            0,
                            Number(newProdPrice) - Number(newProdCostPrice)
                          ).toLocaleString('en-US')}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-sky-800">
                        ຄ່າຈັດສົ່ງສະເພາະສິນຄ້າ (ກີບ)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={newProdShippingFee}
                        onChange={(e) => setNewProdShippingFee(e.target.value)}
                        placeholder="0 = ສົ່ງຟຣີ / ຫວ່າງ = ຄ່າສົ່ງປົກກະຕິ"
                        className="w-full px-3 py-2 text-xs font-mono-tabular bg-sky-50/40 border border-sky-300 rounded-xl"
                      />
                      {newProdShippingFee.trim() !== '' && (
                        <p className="text-[10px] font-bold text-sky-700 font-mono-tabular">
                          {Number(newProdShippingFee) <= 0
                            ? 'ສົ່ງຟຣີ (₭0)'
                            : `ຄ່າສົ່ງ: ₭${Math.round(Number(newProdShippingFee) || 0).toLocaleString('en-US')}`}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-500">
                        {t.stockQtyLabel}
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={newProdStock}
                        onChange={(e) => {
                          setNewProdStock(e.target.value);
                          setNewProdFieldErrors((p) => ({ ...p, newProdStock: '' }));
                        }}
                        className={`w-full px-3 py-2 text-xs font-mono-tabular bg-white border rounded-xl ${
                          newProdFieldErrors.newProdStock
                            ? 'border-rose-500 ring-2 ring-rose-200'
                            : 'border-sky-200'
                        }`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-500">
                        {t.discountPercentLabel}
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="99"
                        value={newProdDiscount}
                        onChange={(e) => setNewProdDiscount(e.target.value)}
                        placeholder={t.promoDiscountPlaceholder}
                        className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl"
                      />
                      {parsedNewProdDiscount >= 30 && (
                        <p className="text-[10px] font-semibold text-emerald-700">
                          {t.promoSlideActiveTag}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-500">
                        {t.promoTextLabel}
                      </label>
                      <input
                        type="text"
                        value={newProdPromo}
                        onChange={(e) => setNewProdPromo(e.target.value)}
                        placeholder={t.defaultNewProdPromo}
                        className="w-full px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-500">
                        {t.promoTextLabel}
                      </label>
                      <input
                        type="text"
                        value={newProdPromo}
                        onChange={(e) => setNewProdPromo(e.target.value)}
                        placeholder="ຂໍ້ຄວາມໂປຣໂມຊັນກຸ່ມສິນຄ້າ (ຖ້າມີ)"
                        className="w-full px-3 py-2 text-xs bg-white border border-indigo-200 rounded-xl"
                      />
                    </div>
                    <div className="px-3 py-2 rounded-xl bg-indigo-50/70 border border-indigo-200 flex items-center text-[11px] font-semibold text-indigo-900">
                      ລາຄາຂາຍ, ລາຄາຕົ້ນທຶນ, ລາຄາໂປຣໂມຊັນ ແລະ ສະຕັອກ ຈະຖືກກຳນົດແຍກຕາມແຕ່ລະລາຍການໃນຕາຕະລາງສິນຄ້າຍ່ອຍດ້ານລຸ່ມ
                    </div>
                  </div>
                )}

                <input
                  type="text"
                  value={newProdDesc}
                  onChange={(e) => setNewProdDesc(e.target.value)}
                  placeholder={t.productDescPlaceholder}
                  className="w-full px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl"
                />

                {/* Optional Multi-Language Translations (Fallback to Lao if left blank) */}
                <div className="rounded-xl border border-sky-200/80 bg-white/80 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowNewProdI18n((v) => !v)}
                    className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-[11px] font-bold text-sky-900 hover:bg-sky-50/70 transition-colors cursor-pointer"
                  >
                    <span>
                      🌐 ພາສາເພີ່ມເຕີມ / Multi-Language (ไทย · English · 中文)
                    </span>
                    <span className="text-[10px] font-semibold text-sky-600">
                      {showNewProdI18n ? '▲ ເຊື່ອງ' : '▼ ເພີ່ມຄຳແປ (ຖ້າມີ)'}
                    </span>
                  </button>
                  {showNewProdI18n && (
                    <div className="p-3 pt-2 border-t border-sky-100 space-y-2.5 bg-sky-50/30">
                      <p className="text-[10px] text-slate-500">
                        ຖ້າບໍ່ກອກພາສາໃດ ລະບົບຈະດຶງຊື່ ແລະ ລາຍລະອຽດພາສາລາວ (Default) ມາສະແດງແທນອັດຕະໂນມັດ
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={newProdNameTh}
                          onChange={(e) => setNewProdNameTh(e.target.value)}
                          placeholder="ຊື່ສິນຄ້າ (ภาษาไทย)"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                        />
                        <input
                          type="text"
                          value={newProdNameEn}
                          onChange={(e) => setNewProdNameEn(e.target.value)}
                          placeholder="Product Name (English)"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                        />
                        <input
                          type="text"
                          value={newProdNameZh}
                          onChange={(e) => setNewProdNameZh(e.target.value)}
                          placeholder="商品名称 (中文)"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={newProdDescTh}
                          onChange={(e) => setNewProdDescTh(e.target.value)}
                          placeholder="รายละเอียดสินค้า (ภาษาไทย)"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                        />
                        <input
                          type="text"
                          value={newProdDescEn}
                          onChange={(e) => setNewProdDescEn(e.target.value)}
                          placeholder="Product Description (English)"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                        />
                        <input
                          type="text"
                          value={newProdDescZh}
                          onChange={(e) => setNewProdDescZh(e.target.value)}
                          placeholder="商品详情 (中文)"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Upload Product Photos for New Product */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-800">
                    {newProdType === 'grouped'
                      ? 'ຮູບພາບໜ້າປົກຫຼັກຂອງກຸ່ມສິນຄ້າ (ສະແດງຢູ່ໜ້າຮ້ານຄ້າ)'
                      : t.productPhotosTitle}
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative w-16 h-16 rounded-xl border-2 border-sky-300 bg-white overflow-hidden p-1 shrink-0 flex items-center justify-center">
                      {newProdImage?.trim() ? (
                        <img
                          src={newProdImage.trim()}
                          alt={t.mainPhotoAlt}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Package className="w-6 h-6 text-slate-300" />
                      )}
                      {newProdType === 'grouped' && (
                        <span className="absolute bottom-0 inset-x-0 bg-indigo-900/80 text-white text-[9px] text-center py-0.5 font-bold">
                          ໜ້າປົກຫຼັກ
                        </span>
                      )}
                    </div>
                    {newProdExtraImages
                      .filter((img) => typeof img === 'string' && img.trim())
                      .map((img, idx) => (
                      <div
                        key={`new-extra-${idx}`}
                        className="relative w-16 h-16 rounded-xl border border-sky-200 bg-white overflow-hidden p-1 shrink-0"
                      >
                        <img
                          src={img.trim()}
                          alt={`${t.extraPhotoAlt} ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setNewProdExtraImages((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          aria-label={t.removeExtraPhotoAria}
                          className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}

                    <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-900 bg-white hover:bg-sky-50 border border-sky-200 rounded-xl cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {newProdType === 'grouped'
                          ? 'ອັບໂຫຼດຮູບໜ້າປົກຫຼັກ'
                          : t.changeMainPhotoBtn}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={(e) => handleUploadProductPrimaryImage(e, 'create')}
                        className="hidden"
                      />
                    </label>

                    <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-900 bg-white hover:bg-sky-50 border border-sky-200 rounded-xl cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>{t.addExtraPhotosBtn}</span>
                      <input
                        type="file"
                        multiple
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={(e) => handleUploadProductExtraImage(e, 'create')}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Product Video Upload (General Stores Only — 1 to 60s, up to 25MB, 1:1 Square Preview) */}
                  {selectedStore.shopType !== 'game_topup' && (
                    <div className="pt-2 border-t border-sky-100 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Film className="w-4 h-4 text-sky-600" />
                          <span>ອັບໂຫຼດວິດີໂອສິນຄ້າ (ກອບ 1:1 · 1–60 ວິນາທີ · MP4/WebM/MOV · ສູງສຸດ 25MB)</span>
                        </p>
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-bold cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {videoUploading
                              ? 'ກຳລັງອັບໂຫຼດວິດີໂອ...'
                              : newProdVideoUrl
                              ? 'ປ່ຽນວິດີໂອສິນຄ້າ'
                              : 'ເລືອກໄຟລ໌ວິດີໂອ'}
                          </span>
                          <input
                            type="file"
                            accept="video/mp4,video/webm,video/quicktime,video/x-m4v,video/ogg,.mp4,.webm,.mov,.m4v"
                            disabled={videoUploading}
                            onChange={(e) => void handleUploadProductVideo(e, 'create')}
                            className="hidden"
                          />
                        </label>
                      </div>
                      {videoError && (
                        <p className="text-xs font-bold text-rose-600 flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{videoError}</span>
                        </p>
                      )}
                      {videoSuccess && !videoError && (
                        <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>{videoSuccess}</span>
                        </p>
                      )}
                      {newProdVideoUrl && (
                        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-emerald-200">
                          <SquareAutoplayVideo
                            src={newProdVideoUrl}
                            durationSec={newProdVideoDuration}
                            compact
                            defaultUnmuted={false}
                            className="w-28 h-28 shrink-0"
                          />
                          <div className="flex-1 text-xs">
                            <p className="font-bold text-emerald-700">
                              ✓ ອັບໂຫຼດວິດີໂອແລ້ວ ({newProdVideoDuration} ວິນາທີ · ກອບ 1:1 ຫຼິ້ນວົນຊ້ຳອັດຕະໂນມັດ)
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setNewProdVideoUrl('');
                                setNewProdVideoDuration(0);
                                setVideoSuccess(null);
                              }}
                              className="mt-1 text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                            >
                              ລຶບວິດີໂອນີ້
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* MODE 2: Variable Product — Sizes, Brands, Colors & Custom Option Groups */}
                {newProdType === 'variable' && (
                  <>
                    <div className="space-y-2 pt-2 border-t border-sky-100">
                      <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                        <Ruler className="w-3.5 h-3.5 text-sky-600" />
                        <span>
                          {t.sizesTitle} ({newProdSizes.length})
                        </span>
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {newProdSizes.map((sz) => (
                          <div
                            key={sz.id}
                            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-sky-200 text-xs"
                          >
                            <span className="font-bold text-slate-900">{sz.label}</span>
                            <span className="text-slate-500">{sz.dimensionText}</span>
                            {sz.priceDelta > 0 && (
                              <span className="font-mono-tabular text-sky-700">
                                +{formatPrice(sz.priceDelta)}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setNewProdSizes((prev) => prev.filter((s) => s.id !== sz.id))
                              }
                              aria-label={t.removeSizeAria}
                              className="text-slate-400 hover:text-rose-600"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <input
                          type="text"
                          value={createSizeLabel}
                          onChange={(e) => setCreateSizeLabel(e.target.value)}
                          placeholder={t.newSizeLabelPlaceholder}
                          className="px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                        />
                        <input
                          type="text"
                          value={createSizeDim}
                          onChange={(e) => setCreateSizeDim(e.target.value)}
                          placeholder={t.newSizeDimPlaceholder}
                          className="px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                        />
                        <input
                          type="number"
                          min="0"
                          value={createSizeDelta}
                          onChange={(e) => setCreateSizeDelta(e.target.value)}
                          placeholder={t.newSizeDeltaPlaceholder}
                          className="px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!createSizeLabel.trim()) return;
                            setNewProdSizes((prev) => [
                              ...prev,
                              {
                                id: `sz-${Date.now()}`,
                                label: createSizeLabel.trim(),
                                dimensionText: createSizeDim.trim() || t.defaultSizeDim,
                                priceDelta: Math.max(0, Number(createSizeDelta) || 0),
                                scaleFactor: 1,
                              },
                            ]);
                            setCreateSizeLabel('');
                            setCreateSizeDim('');
                            setCreateSizeDelta('0');
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-sky-900 bg-sky-100 hover:bg-sky-200 rounded-lg"
                        >
                          {t.addSizeBtn}
                        </button>
                      </div>
                    </div>

                    <BrandOptionsEditor
                      brands={newProdBrands}
                      onChangeBrands={setNewProdBrands}
                    />

                    <ColorAndCustomOptionsEditor
                      variants={newProdVariants}
                      onChangeVariants={setNewProdVariants}
                      customGroups={newProdCustomGroups}
                      onChangeCustomGroups={setNewProdCustomGroups}
                    />
                  </>
                )}

                {/* MODE 3: Grouped Product — Horizontal Table Builder for Unlimited Sub-Items */}
                {newProdType === 'grouped' && (
                  <GroupedItemsTableEditor
                    items={newProdGroupedItems}
                    onChangeItems={(next) => {
                      setNewProdGroupedItems(next);
                      setNewProdFieldErrors((p) => ({ ...p, groupedItems: '' }));
                    }}
                    errorText={newProdFieldErrors.groupedItems}
                  />
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddProductForm(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl"
                  >
                    {t.cancelBtn}
                  </button>
                  <button
                    type="submit"
                    data-save-guard="true"
                    disabled={!newProdName.trim()}
                    className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{t.saveNewProductBtn}</span>
                  </button>
                </div>
              </form>
            )}

            {/* Products List in Selected Store + Bulk Select All Bar */}
            {storeProducts.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-sky-50/70 border border-sky-200">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-sky-950 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={
                      storeProducts.length > 0 &&
                      storeProducts.every((p) => selectedProductIdsBulk.includes(p.id))
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedProductIdsBulk(storeProducts.map((p) => p.id));
                      } else {
                        setSelectedProductIdsBulk([]);
                      }
                    }}
                    className="w-4 h-4 rounded border-sky-300 text-sky-600 cursor-pointer"
                  />
                  <span>ເລືອກສິນຄ້າທັງໝົດ ({selectedProductIdsBulk.length}/{storeProducts.length})</span>
                </label>

                {selectedProductIdsBulk.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        selectedProductIdsBulk.forEach((pid) => {
                          const prod = storeProducts.find((x) => x.id === pid);
                          if (prod) onSaveProductEdit({ ...prod, paused: true });
                        });
                        setStoreFeedback(`ພັກການຂາຍ ${selectedProductIdsBulk.length} ສິນຄ້າແລ້ວ`);
                        setSelectedProductIdsBulk([]);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <PauseCircle className="w-3.5 h-3.5" />
                      <span>ພັກຂາຍ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        selectedProductIdsBulk.forEach((pid) => {
                          const prod = storeProducts.find((x) => x.id === pid);
                          if (prod) onSaveProductEdit({ ...prod, paused: false });
                        });
                        setStoreFeedback(`ເປີດຂາຍ ${selectedProductIdsBulk.length} ສິນຄ້າແລ້ວ`);
                        setSelectedProductIdsBulk([]);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      <span>ເປີດຂາຍ</span>
                    </button>
                    {onDeleteProduct && (
                      <button
                        type="button"
                        onClick={() => {
                          const idsToDelete = [...selectedProductIdsBulk];
                          setPasswordModalConfig({
                            title: `ຢືນຢັນລຶບສິນຄ້າ ${idsToDelete.length} ລາຍການ`,
                            description: `ທ່ານກຳລັງຈະລຶບສິນຄ້າທີ່ເລືອກ ${idsToDelete.length} ລາຍການອອກຈາກຮ້ານ. ກະລຸນາປ້ອນລະຫັດຜ່ານເພື່ອຢືນຢັນ.`,
                            confirmLabel: `ຢືນຢັນລຶບ ${idsToDelete.length} ລາຍການ`,
                            onConfirmed: () => {
                              idsToDelete.forEach((pid) => onDeleteProduct(pid));
                              setSelectedProductIdsBulk([]);
                              setStoreFeedback(`ລຶບສິນຄ້າ ${idsToDelete.length} ລາຍການສຳເລັດແລ້ວ`);
                            },
                          });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>ລຶບຫຼາຍລາຍການ ({selectedProductIdsBulk.length})</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
              {storeProducts.length === 0 ? (
                <p className="p-6 text-xs text-slate-500 text-center">
                  {t.noProductsInStore}
                </p>
              ) : (
                storeProducts.map((product) => {
                  const isEditing = editingProductId === product.id && productDraft;
                  const wasSaved = productSavedId === product.id;
                  const displayName = getLocalizedProductName(product, language);
                  const isProdChecked = selectedProductIdsBulk.includes(product.id);

                  return (
                    <div key={product.id} className="bg-white">
                      {/* Compact Product Summary Row */}
                      <div className={`p-4 flex flex-wrap items-center justify-between gap-3 ${isProdChecked ? 'bg-sky-50/70' : ''}`}>
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <input
                            type="checkbox"
                            checked={isProdChecked}
                            onChange={(e) => {
                              setSelectedProductIdsBulk((prev) =>
                                e.target.checked
                                  ? Array.from(new Set([...prev, product.id]))
                                  : prev.filter((id) => id !== product.id)
                              );
                            }}
                            className="w-4 h-4 rounded border-sky-300 text-sky-600 shrink-0 cursor-pointer"
                          />
                          <div className="w-14 h-14 rounded-xl border border-slate-200 bg-slate-50 p-1 overflow-hidden shrink-0 flex items-center justify-center">
                            {product.image?.trim() ? (
                              <img
                                src={product.image.trim()}
                                alt={displayName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <Package className="w-5 h-5 text-slate-300" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 flex-wrap">
                              <span className="font-mono-tabular font-bold text-sky-800">
                                {product.sku}
                              </span>
                              <span>·</span>
                              <span className="px-2 py-0.5 rounded-md bg-sky-50 border border-sky-100 text-sky-800 font-semibold">
                                {getLocalizedCategoryLabel(
                                  product.category,
                                  language,
                                  product.categoryLabel
                                )}
                              </span>
                              <span>·</span>
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 font-semibold">
                                {product.productType === 'grouped'
                                  ? `ສິນຄ້າກຸ່ມ (${product.groupedItems?.length || 0} ລາຍການ)`
                                  : product.productType === 'simple'
                                  ? 'ສິນຄ້າທຳມະດາ'
                                  : `${product.sizes?.length || 3} ${t.sizesUnit}`}
                              </span>
                              {product.extraImages && product.extraImages.length > 0 && (
                                <>
                                  <span>·</span>
                                  <span>
                                    {product.extraImages.length + 1} {t.photosUnit}
                                  </span>
                                </>
                              )}
                              {product.discountPercent && product.discountPercent >= 30 && (
                                <>
                                  <span>·</span>
                                  <span className="font-bold text-rose-600 font-mono-tabular">
                                    -{product.discountPercent}%
                                  </span>
                                </>
                              )}
                            </div>
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {displayName}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-0.5">
                              <p className="text-xs font-mono-tabular text-sky-900 font-semibold">
                                {formatPrice(product.price)}
                              </p>
                              {(product.costPrice || 0) > 0 && (
                                <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
                                  ຕົ້ນທຶນ: ₭{(product.costPrice || 0).toLocaleString('en-US')} · ກຳໄລ: ₭
                                  {Math.max(0, product.price - (product.costPrice || 0)).toLocaleString('en-US')}
                                </span>
                              )}
                              {typeof product.shippingFee === 'number' && (
                                <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-sky-800 font-semibold">
                                  {product.shippingFee <= 0
                                    ? 'ຄ່າສົ່ງ: ສົ່ງຟຣີ (₭0)'
                                    : `ຄ່າສົ່ງ: ₭${product.shippingFee.toLocaleString('en-US')}`}
                                </span>
                              )}
                              {product.customOptionGroups && product.customOptionGroups.length > 0 && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-800">
                                  {product.customOptionGroups.length} ກຸ່ມຕົວເລືອກ
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Quick Stock +/- Controls & Edit Toggle */}
                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          <div className="inline-flex items-center border border-slate-200 rounded-xl bg-slate-50 overflow-hidden">
                            <button
                              type="button"
                              onClick={() => handleQuickAdjustStock(product, -1)}
                              aria-label={t.decreaseStockAria}
                              className="px-2.5 py-1.5 text-slate-700 hover:bg-slate-200 transition-colors"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-3 py-1.5 text-xs font-mono-tabular font-bold text-slate-900 bg-white min-w-[60px] text-center">
                              {t.stockPrefix} {product.stock}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuickAdjustStock(product, 1)}
                              aria-label={t.increaseStockAria}
                              className="px-2.5 py-1.5 text-slate-700 hover:bg-slate-200 transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              isEditing
                                ? (setEditingProductId(null), setProductDraft(null))
                                : startEditingProduct(product)
                            }
                            className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                              isEditing
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-sky-50 hover:bg-sky-100 text-sky-900 border-sky-200'
                            }`}
                          >
                            {isEditing ? t.closeEditorBtn : t.editProductBtn}
                          </button>

                          {onDeleteProduct && (
                            <button
                              type="button"
                              onClick={() => {
                                setPasswordModalConfig({
                                  title: 'ຢືນຢັນລະຫັດຜ່ານກ່ອນລຶບສິນຄ້າ',
                                  description: `ທ່ານກຳລັງຈະລຶບສິນຄ້າ "${displayName}" ອອກຈາກຮ້ານ. ກະລຸນາປ້ອນລະຫັດຜ່ານເພື່ອຢືນຢັນ.`,
                                  confirmLabel: 'ຢືນຢັນລຶບສິນຄ້າ',
                                  onConfirmed: () => {
                                    onDeleteProduct(product.id);
                                    setSelectedProductIdsBulk((prev) =>
                                      prev.filter((id) => id !== product.id)
                                    );
                                    if (editingProductId === product.id) {
                                      setEditingProductId(null);
                                      setProductDraft(null);
                                    }
                                  },
                                });
                              }}
                              title="ລົບສິນຄ້າ"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>ລົບສິນຄ້າ</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Expanded Product Editor */}
                      {isEditing && productDraft && (
                        <div className="px-4 pb-5 pt-3 bg-[#F8FCFF] border-t border-sky-100 space-y-4">
                          <ProductTypeSelectorBar
                            value={productDraft.productType || 'variable'}
                            onChange={(nextMode) => {
                              setEditProdError(null);
                              setProductDraft({
                                ...productDraft,
                                productType: nextMode,
                                groupedItems:
                                  nextMode === 'grouped' &&
                                  (!productDraft.groupedItems ||
                                    productDraft.groupedItems.length === 0)
                                    ? [createEmptyGroupedItem()]
                                    : productDraft.groupedItems,
                              });
                            }}
                          />

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                                <span>{t.skuLabel}</span>
                                <Lock className="w-3 h-3 text-slate-400" />
                              </label>
                              <input
                                type="text"
                                readOnly
                                tabIndex={-1}
                                value={productDraft.sku}
                                className="w-full px-3 py-1.5 text-xs font-mono-tabular font-bold text-slate-600 bg-slate-100 border border-slate-200 rounded-lg cursor-not-allowed focus:outline-none"
                              />
                            </div>
                            <div className="sm:col-span-2 space-y-1">
                              <label className="text-[11px] font-medium text-slate-500">
                                {t.productNameLabel}
                              </label>
                              <input
                                type="text"
                                value={productDraft.name}
                                onChange={(e) =>
                                  setProductDraft({
                                    ...productDraft,
                                    name: e.target.value,
                                    nameI18n: {
                                      ...(productDraft.nameI18n || {}),
                                      lo: e.target.value,
                                    },
                                  })
                                }
                                className="w-full px-3 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-semibold text-sky-800">
                                ໝວດໝູ່ສິນຄ້າ (ພິມເອງໄດ້)
                              </label>
                              <input
                                type="text"
                                value={productDraft.categoryLabel || ''}
                                onChange={(e) =>
                                  setProductDraft({
                                    ...productDraft,
                                    categoryLabel: e.target.value,
                                    category: (e.target.value.trim() ||
                                      productDraft.category) as Exclude<
                                      ProductCategory,
                                      'all'
                                    >,
                                  })
                                }
                                placeholder="ພິມຊື່ໝວດໝູ່ສິນຄ້າ..."
                                className="w-full px-3 py-1.5 text-xs bg-white border border-sky-200 rounded-lg focus:outline-none focus:border-sky-500"
                              />
                            </div>
                            {productDraft.productType !== 'grouped' && (
                              <>
                                <div className="space-y-1">
                                  <label className="text-[11px] font-medium text-slate-500">
                                    {t.priceKipLabel}
                                  </label>
                                  <input
                                    type="number"
                                    min="0"
                                    value={productDraft.price}
                                    onChange={(e) =>
                                      setProductDraft({
                                        ...productDraft,
                                        price: Math.max(0, Number(e.target.value) || 0),
                                      })
                                    }
                                    className="w-full px-3 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-lg"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[11px] font-semibold text-amber-800">
                                    ລາຄາຕົ້ນທຶນ (ກີບ)
                                  </label>
                                  <input
                                    type="number"
                                    min="0"
                                    value={productDraft.costPrice ?? 0}
                                    onChange={(e) =>
                                      setProductDraft({
                                        ...productDraft,
                                        costPrice: Math.max(0, Number(e.target.value) || 0),
                                      })
                                    }
                                    className="w-full px-3 py-1.5 text-xs font-mono-tabular bg-amber-50/40 border border-amber-300 rounded-lg"
                                  />
                                </div>
                              </>
                            )}
                            <div className="space-y-1">
                              <label className="text-[11px] font-semibold text-sky-800">
                                ຄ່າຈັດສົ່ງສະເພາະສິນຄ້າ (ກີບ)
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={
                                  typeof productDraft.shippingFee === 'number'
                                    ? productDraft.shippingFee
                                    : ''
                                }
                                placeholder="0 = ສົ່ງຟຣີ / ຫວ່າງ = ປົກກະຕິ"
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  setProductDraft({
                                    ...productDraft,
                                    shippingFee:
                                      raw.trim() === ''
                                        ? undefined
                                        : Math.max(0, Number(raw) || 0),
                                  });
                                }}
                                className="w-full px-3 py-1.5 text-xs font-mono-tabular bg-sky-50/40 border border-sky-300 rounded-lg"
                              />
                            </div>
                          </div>

                          {productDraft.productType !== 'grouped' ? (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div className="space-y-1">
                                <label className="text-[11px] font-medium text-slate-500">
                                  {t.stockQtyLabel}
                                </label>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setProductDraft({
                                        ...productDraft,
                                        stock: Math.max(0, productDraft.stock - 1),
                                      })
                                    }
                                    className="px-2.5 py-1.5 text-xs font-bold bg-white border border-sky-200 rounded-lg hover:bg-sky-50"
                                  >
                                    -1
                                  </button>
                                  <input
                                    type="number"
                                    min="0"
                                    value={productDraft.stock}
                                    onChange={(e) =>
                                      setProductDraft({
                                        ...productDraft,
                                        stock: Math.max(0, Number(e.target.value) || 0),
                                      })
                                    }
                                    className="flex-1 min-w-0 px-3 py-1.5 text-xs font-mono-tabular text-center bg-white border border-sky-200 rounded-lg"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setProductDraft({
                                        ...productDraft,
                                        stock: productDraft.stock + 1,
                                      })
                                    }
                                    className="px-2.5 py-1.5 text-xs font-bold bg-white border border-sky-200 rounded-lg hover:bg-sky-50"
                                  >
                                    +1
                                  </button>
                                </div>
                              </div>

                              <div className="space-y-1">
                                <label className="text-[11px] font-medium text-slate-500">
                                  {t.discountPercentLabel}
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  max="99"
                                  value={productDraft.discountPercent || 0}
                                  onChange={(e) => {
                                    const disc = Math.min(
                                      99,
                                      Math.max(0, Number(e.target.value) || 0)
                                    );
                                    setProductDraft({
                                      ...productDraft,
                                      discountPercent: disc > 0 ? disc : undefined,
                                    });
                                  }}
                                  className="w-full px-3 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-lg"
                                />
                                {(productDraft.discountPercent || 0) >= 30 && (
                                  <p className="text-[10px] font-semibold text-emerald-700">
                                    {t.promoSlideActiveTag}
                                  </p>
                                )}
                              </div>

                              <div className="space-y-1">
                                <label className="text-[11px] font-medium text-slate-500">
                                  {t.promoBadgeLabel}
                                </label>
                                <input
                                  type="text"
                                  value={productDraft.promotion}
                                  onChange={(e) =>
                                    setProductDraft({
                                      ...productDraft,
                                      promotion: e.target.value,
                                    })
                                  }
                                  className="w-full px-3 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-slate-500">
                                {t.promoBadgeLabel}
                              </label>
                              <input
                                type="text"
                                value={productDraft.promotion}
                                onChange={(e) =>
                                  setProductDraft({
                                    ...productDraft,
                                    promotion: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-1.5 text-xs bg-white border border-indigo-200 rounded-lg"
                              />
                            </div>
                          )}

                          {/* Product Description & Multi-Language Fields (TH / EN / ZH) */}
                          <div className="space-y-2 pt-2 border-t border-sky-100">
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-slate-500">
                                ລາຍລະອຽດສິນຄ້າ (ພາສາລາວ / Default)
                              </label>
                              <input
                                type="text"
                                value={productDraft.description || ''}
                                onChange={(e) =>
                                  setProductDraft({
                                    ...productDraft,
                                    description: e.target.value,
                                    descriptionI18n: {
                                      ...(productDraft.descriptionI18n || {}),
                                      lo: e.target.value,
                                    },
                                  })
                                }
                                placeholder={t.productDescPlaceholder}
                                className="w-full px-3 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                              />
                            </div>
                            <details className="rounded-xl border border-sky-200/80 bg-white/80 overflow-hidden">
                              <summary className="px-3 py-2 text-[11px] font-bold text-sky-900 cursor-pointer select-none hover:bg-sky-50/70">
                                🌐 ແກ້ໄຂຊື່ ແລະ ລາຍລະອຽດຫຼາຍພາສາ (ไทย · English · 中文)
                              </summary>
                              <div className="p-3 pt-2 border-t border-sky-100 space-y-2 bg-sky-50/30">
                                <p className="text-[10px] text-slate-500">
                                  ຫາກປ່ອຍວ່າງພາສາໃດ ລະບົບຈະໃຊ້ພາສາລາວ (Default) ແທນອັດຕະໂນມັດ
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <input
                                    type="text"
                                    value={productDraft.nameTh || ''}
                                    onChange={(e) =>
                                      setProductDraft({
                                        ...productDraft,
                                        nameTh: e.target.value,
                                        nameI18n: {
                                          ...(productDraft.nameI18n || {}),
                                          th: e.target.value,
                                        },
                                      })
                                    }
                                    placeholder="ชื่อสินค้า (ภาษาไทย)"
                                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                                  />
                                  <input
                                    type="text"
                                    value={productDraft.nameEn || ''}
                                    onChange={(e) =>
                                      setProductDraft({
                                        ...productDraft,
                                        nameEn: e.target.value,
                                        nameI18n: {
                                          ...(productDraft.nameI18n || {}),
                                          en: e.target.value,
                                        },
                                      })
                                    }
                                    placeholder="Product Name (English)"
                                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                                  />
                                  <input
                                    type="text"
                                    value={productDraft.nameZh || ''}
                                    onChange={(e) =>
                                      setProductDraft({
                                        ...productDraft,
                                        nameZh: e.target.value,
                                        nameI18n: {
                                          ...(productDraft.nameI18n || {}),
                                          zh: e.target.value,
                                        },
                                      })
                                    }
                                    placeholder="商品名称 (中文)"
                                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                                  />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <input
                                    type="text"
                                    value={productDraft.descriptionTh || ''}
                                    onChange={(e) =>
                                      setProductDraft({
                                        ...productDraft,
                                        descriptionTh: e.target.value,
                                        descriptionI18n: {
                                          ...(productDraft.descriptionI18n || {}),
                                          th: e.target.value,
                                        },
                                      })
                                    }
                                    placeholder="รายละเอียดสินค้า (ภาษาไทย)"
                                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                                  />
                                  <input
                                    type="text"
                                    value={productDraft.descriptionEn || ''}
                                    onChange={(e) =>
                                      setProductDraft({
                                        ...productDraft,
                                        descriptionEn: e.target.value,
                                        descriptionI18n: {
                                          ...(productDraft.descriptionI18n || {}),
                                          en: e.target.value,
                                        },
                                      })
                                    }
                                    placeholder="Description (English)"
                                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                                  />
                                  <input
                                    type="text"
                                    value={productDraft.descriptionZh || ''}
                                    onChange={(e) =>
                                      setProductDraft({
                                        ...productDraft,
                                        descriptionZh: e.target.value,
                                        descriptionI18n: {
                                          ...(productDraft.descriptionI18n || {}),
                                          zh: e.target.value,
                                        },
                                      })
                                    }
                                    placeholder="商品详情 (中文)"
                                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                                  />
                                </div>
                              </div>
                            </details>
                          </div>

                          {/* Product Photos Manager */}
                          <div className="space-y-2 pt-2 border-t border-sky-100">
                            <p className="text-xs font-bold text-slate-800">
                              {productDraft.productType === 'grouped'
                                ? 'ຮູບພາບໜ້າປົກຫຼັກຂອງກຸ່ມສິນຄ້າ'
                                : t.managePhotosTitle}
                            </p>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <div className="relative w-16 h-16 rounded-xl border-2 border-sky-400 bg-white p-1 overflow-hidden flex items-center justify-center">
                                {productDraft.image?.trim() ? (
                                  <img
                                    src={productDraft.image.trim()}
                                    alt={t.mainPhotoAlt}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-contain"
                                  />
                                ) : (
                                  <Package className="w-6 h-6 text-slate-300" />
                                )}
                                <span className="absolute bottom-0 inset-x-0 bg-sky-900/80 text-white text-[9px] text-center py-0.5">
                                  {productDraft.productType === 'grouped'
                                    ? 'ໜ້າປົກຫຼັກ'
                                    : t.mainPhotoTag}
                                </span>
                              </div>

                              {(productDraft.extraImages || [])
                                .filter((u) => typeof u === 'string' && u.trim())
                                .map((imgUrl, idx) => (
                                <div
                                  key={`extra-${idx}`}
                                  className="relative w-16 h-16 rounded-xl border border-slate-200 bg-white p-1 overflow-hidden"
                                >
                                  <img
                                    src={imgUrl.trim()}
                                    alt={`${t.extraPhotoAlt} ${idx + 1}`}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-contain"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setProductDraft({
                                        ...productDraft,
                                        extraImages: (productDraft.extraImages || []).filter(
                                          (_, i) => i !== idx
                                        ),
                                      })
                                    }
                                    aria-label={t.removeExtraPhotoAria}
                                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center"
                                  >
                                    <X className="w-2.5 h-2.5" />
                                  </button>
                                </div>
                              ))}

                              <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-900 bg-white hover:bg-sky-50 border border-sky-200 rounded-xl cursor-pointer">
                                <Upload className="w-3.5 h-3.5" />
                                <span>{t.changeMainPhotoBtn}</span>
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp,image/gif"
                                  onChange={(e) => handleUploadProductPrimaryImage(e, 'edit')}
                                  className="hidden"
                                />
                              </label>

                              <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-900 bg-white hover:bg-sky-50 border border-sky-200 rounded-xl cursor-pointer">
                                <ImagePlus className="w-3.5 h-3.5" />
                                <span>{t.addExtraPhotosBtn}</span>
                                <input
                                  type="file"
                                  multiple
                                  accept="image/png,image/jpeg,image/webp,image/gif"
                                  onChange={(e) => handleUploadProductExtraImage(e, 'edit')}
                                  className="hidden"
                                />
                              </label>
                            </div>

                            {/* Edit Product Video Upload (General Stores Only — 1:1 Square Preview) */}
                            {selectedStore.shopType !== 'game_topup' && (
                              <div className="pt-2.5 mt-2 border-t border-sky-100 space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                    <Film className="w-4 h-4 text-sky-600" />
                                    <span>ວິດີໂອສິນຄ້າ (ກອບ 1:1 · 1–60 ວິນາທີ · MP4/WebM/MOV · ສູງສຸດ 25MB)</span>
                                  </p>
                                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-bold cursor-pointer">
                                    <Upload className="w-3.5 h-3.5" />
                                    <span>
                                      {videoUploading
                                        ? 'ກຳລັງອັບໂຫຼດວິດີໂອ...'
                                        : productDraft.videoUrl
                                        ? 'ປ່ຽນວິດີໂອສິນຄ້າ'
                                        : 'ອັບໂຫຼດວິດີໂອ'}
                                    </span>
                                    <input
                                      type="file"
                                      accept="video/mp4,video/webm,video/quicktime,video/x-m4v,video/ogg,.mp4,.webm,.mov,.m4v"
                                      disabled={videoUploading}
                                      onChange={(e) => void handleUploadProductVideo(e, 'edit')}
                                      className="hidden"
                                    />
                                  </label>
                                </div>
                                {videoError && (
                                  <p className="text-xs font-bold text-rose-600 flex items-center gap-1.5">
                                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>{videoError}</span>
                                  </p>
                                )}
                                {videoSuccess && !videoError && (
                                  <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                                    <Check className="w-3.5 h-3.5 shrink-0" />
                                    <span>{videoSuccess}</span>
                                  </p>
                                )}
                                {productDraft.videoUrl && (
                                  <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-emerald-200">
                                    <SquareAutoplayVideo
                                      src={productDraft.videoUrl}
                                      durationSec={productDraft.videoDurationSec}
                                      compact
                                      defaultUnmuted={false}
                                      className="w-28 h-28 shrink-0"
                                    />
                                    <div className="flex-1 text-xs">
                                      <p className="font-bold text-emerald-700">
                                        ✓ ວິດີໂອສິນຄ້າ ({productDraft.videoDurationSec || 15} ວິນາທີ · ກອບ 1:1)
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setProductDraft({
                                            ...productDraft,
                                            videoUrl: undefined,
                                            videoDurationSec: undefined,
                                          });
                                          setVideoSuccess(null);
                                        }}
                                        className="mt-1 text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                                      >
                                        ລຶບວິດີໂອນີ້
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* MODE 2 (Variable): Sizes, Brands, Colors & Custom Option Groups */}
                          {(productDraft.productType || 'variable') === 'variable' && (
                            <>
                              <div className="space-y-2.5 pt-2 border-t border-sky-100">
                                <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                  <Ruler className="w-3.5 h-3.5 text-sky-600" />
                                  <span>
                                    {t.addSizesTitle} ({productDraft.sizes?.length || 0})
                                  </span>
                                </p>

                                <div className="space-y-2">
                                  {(productDraft.sizes || []).map((sz, idx) => (
                                    <div
                                      key={sz.id}
                                      className="grid grid-cols-12 gap-2 items-center bg-white p-2 rounded-xl border border-slate-200"
                                    >
                                      <input
                                        type="text"
                                        value={sz.label}
                                        onChange={(e) => {
                                          const next = [...(productDraft.sizes || [])];
                                          next[idx] = { ...sz, label: e.target.value };
                                          setProductDraft({ ...productDraft, sizes: next });
                                        }}
                                        placeholder={t.sizeShortPlaceholder}
                                        className="col-span-3 px-2 py-1 text-xs font-bold border border-slate-200 rounded-lg"
                                      />
                                      <input
                                        type="text"
                                        value={sz.dimensionText}
                                        onChange={(e) => {
                                          const next = [...(productDraft.sizes || [])];
                                          next[idx] = { ...sz, dimensionText: e.target.value };
                                          setProductDraft({ ...productDraft, sizes: next });
                                        }}
                                        placeholder={t.dimShortPlaceholder}
                                        className="col-span-5 px-2 py-1 text-xs border border-slate-200 rounded-lg"
                                      />
                                      <input
                                        type="number"
                                        min="0"
                                        value={sz.priceDelta}
                                        onChange={(e) => {
                                          const next = [...(productDraft.sizes || [])];
                                          next[idx] = {
                                            ...sz,
                                            priceDelta: Math.max(0, Number(e.target.value) || 0),
                                          };
                                          setProductDraft({ ...productDraft, sizes: next });
                                        }}
                                        placeholder={t.deltaShortPlaceholder}
                                        className="col-span-3 px-2 py-1 text-xs font-mono-tabular border border-slate-200 rounded-lg text-right"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setProductDraft({
                                            ...productDraft,
                                            sizes: (productDraft.sizes || []).filter(
                                              (s) => s.id !== sz.id
                                            ),
                                          })
                                        }
                                        aria-label={t.removeSizeAria}
                                        className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  ))}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                  <input
                                    type="text"
                                    value={newSizeLabel}
                                    onChange={(e) => setNewSizeLabel(e.target.value)}
                                    placeholder={t.editSizeLabelPlaceholder}
                                    className="px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                                  />
                                  <input
                                    type="text"
                                    value={newSizeDim}
                                    onChange={(e) => setNewSizeDim(e.target.value)}
                                    placeholder={t.editSizeDimPlaceholder}
                                    className="px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                                  />
                                  <input
                                    type="number"
                                    min="0"
                                    value={newSizePriceDelta}
                                    onChange={(e) => setNewSizePriceDelta(e.target.value)}
                                    placeholder={t.editSizeDeltaPlaceholder}
                                    className="px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-lg"
                                  />
                                  <button
                                    type="button"
                                    onClick={handleAddSizeToDraft}
                                    className="px-3 py-1.5 text-xs font-semibold text-sky-900 bg-sky-100 hover:bg-sky-200 rounded-lg"
                                  >
                                    {t.addSizeBtn}
                                  </button>
                                </div>
                              </div>

                              <BrandOptionsEditor
                                brands={productDraft.brandOptions || []}
                                onChangeBrands={(nextBrands) =>
                                  setProductDraft({
                                    ...productDraft,
                                    brandOptions: nextBrands,
                                  })
                                }
                              />

                              <ColorAndCustomOptionsEditor
                                variants={productDraft.variants || []}
                                onChangeVariants={(nextVariants) =>
                                  setProductDraft({
                                    ...productDraft,
                                    variants: nextVariants,
                                  })
                                }
                                customGroups={productDraft.customOptionGroups || []}
                                onChangeCustomGroups={(nextGroups) =>
                                  setProductDraft({
                                    ...productDraft,
                                    customOptionGroups: nextGroups,
                                  })
                                }
                              />
                            </>
                          )}

                          {/* MODE 3 (Grouped): Sub-Items Horizontal Table Editor */}
                          {productDraft.productType === 'grouped' && (
                            <GroupedItemsTableEditor
                              items={productDraft.groupedItems || [createEmptyGroupedItem()]}
                              onChangeItems={(nextItems) => {
                                setEditProdError(null);
                                setProductDraft({
                                  ...productDraft,
                                  groupedItems: nextItems,
                                });
                              }}
                              errorText={editProdError || undefined}
                            />
                          )}

                          {/* Save Product Action */}
                          <div className="flex items-center justify-between gap-3 pt-3 border-t border-sky-100">
                            {wasSaved ? (
                              <span className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                                <Check className="w-4 h-4" />
                                {t.productSavedInline}
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-500">
                                {t.productSaveHint}
                              </span>
                            )}

                            <button
                              type="button"
                              data-save-guard="true"
                              disabled={!isProductDraftDirty}
                              onClick={handleSaveProductDraft}
                              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>{t.saveProductEditBtn}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Game Top-Up Shop with Unlimited Custom Games & Packages (Admin Only) */}
      {showCreateGameShopModal && (
        <div
          className="fixed inset-0 z-[90] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-3xl bg-white rounded-3xl border border-indigo-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-5 py-4 bg-gradient-to-r from-[#1E1B4B] via-[#312E81] to-[#0284C7] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Gamepad2 className="w-5 h-5 text-cyan-300" />
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold">
                    ເພີ່ມຮ້ານເຕີມເກມໃໝ່ (ແຍກອອກຈາກບັນຊີລູກຄ້າ)
                  </h3>
                  <p className="text-[11px] text-sky-100">
                    ລະບຸຊື່ຮ້ານ, ໂລໂກ້, ແບນເນີ, ພິມປະເພດເກມໄດ້ບໍ່ຈຳກັດ ແລະ ເພີ່ມແພັກເກັດພ້ອມລາຄາທຶນ-ລາຄາຂາຍ-ໂປຣໂມຊັນ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateGameShopModal(false)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleCreateGameTopUpShopSubmit}
              noValidate
              className="p-5 overflow-y-auto space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ຊື່ຮ້ານເຕີມເກມ *</label>
                  <input
                    type="text"
                    value={gsName}
                    onChange={(e) => {
                      setGsName(e.target.value);
                      setGsFieldErrors((p) => ({ ...p, gsName: '' }));
                    }}
                    placeholder="ເຊັ່ນ: Vientiane Game VIP"
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-white focus:outline-none ${
                      gsFieldErrors.gsName
                        ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40'
                        : 'border-indigo-200 focus:border-indigo-500'
                    }`}
                  />
                  {gsFieldErrors.gsName && (
                    <p className="text-[11px] font-bold text-rose-600">{gsFieldErrors.gsName}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ທີ່ຕັ້ງ / ແຂວງ</label>
                  <input
                    type="text"
                    value={gsCity}
                    onChange={(e) => setGsCity(e.target.value)}
                    placeholder="ນະຄອນຫຼວງວຽງຈັນ"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                    {gsLogoUrl ? (
                      <img src={gsLogoUrl} alt="logo" className="w-full h-full object-cover" />
                    ) : (
                      <Store className="w-5 h-5 text-indigo-400" />
                    )}
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200 font-bold text-indigo-800 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{gsLogoUrl ? 'ປ່ຽນໂລໂກ້ຮ້ານ' : 'ອັບໂຫຼດໂລໂກ້ຮ້ານ'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f) return;
                        try {
                          setGsLogoUrl(await processLogoFileToTransparentDataUrl(f));
                        } catch {
                          // ignore
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                  <div className="w-20 h-12 rounded-xl bg-slate-900 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                    {gsBannerUrl ? (
                      <img src={gsBannerUrl} alt="banner" className="w-full h-full object-cover" />
                    ) : (
                      <Gamepad2 className="w-5 h-5 text-cyan-300" />
                    )}
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200 font-bold text-indigo-800 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{gsBannerUrl ? 'ປ່ຽນພາບແບນເນີ (1700×400)' : 'ອັບໂຫຼດພາບແບນເນີ (1700×400)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f) return;
                        try {
                          const processed = await processStoreBannerFileToDataUrl(f);
                          setGsBannerUrl(processed.dataUrl);
                          setGsFieldErrors((p) => ({ ...p, gsBanner: '' }));
                        } catch (err) {
                          setGsFieldErrors((p) => ({
                            ...p,
                            gsBanner:
                              err instanceof Error
                                ? err.message
                                : 'ขนาดแบนเนอร์ต้องไม่ต่ำกว่า 1700×400 พิกเซล',
                          }));
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Unlimited Custom Game Types + Package Builder */}
              <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-3">
                <p className="font-extrabold text-indigo-950 flex items-center gap-1.5">
                  <Gem className="w-4 h-4 text-indigo-600" />
                  <span>ເພີ່ມປະເພດເກມ (ພິມເພີ່ມເອງໄດ້ບໍ່ຈຳກັດ) & ແພັກເກັດສິນຄ້າ</span>
                </p>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={gsGameNameInput}
                    onChange={(e) => setGsGameNameInput(e.target.value)}
                    placeholder="ພິມຊື່ເກມໃດກໍໄດ້ ເຊັ່ນ: PUBG Mobile, Mobile Legends, Free Fire, Valorant..."
                    className={`flex-1 px-3 py-2 rounded-xl border bg-white focus:outline-none ${
                      gsFieldErrors.gsGames
                        ? 'border-rose-500 ring-2 ring-rose-200'
                        : 'border-indigo-200 focus:border-indigo-500'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = gsGameNameInput.trim();
                      if (!clean) return;
                      const gid = `draft-game-${Date.now()}-${Math.floor(Math.random() * 999)}`;
                      setGsGamesDraft((prev) => [
                        ...prev,
                        { id: gid, gameName: clean, packages: [] },
                      ]);
                      setGsPkgDraftByGame((prev) => ({
                        ...prev,
                        [gid]: {
                          amountLabel: '',
                          costPrice: '',
                          price: '',
                          promoPrice: '',
                          promoDetails: '',
                        },
                      }));
                      setGsGameNameInput('');
                      setGsFieldErrors((p) => ({ ...p, gsGames: '' }));
                    }}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold shrink-0 cursor-pointer"
                  >
                    + ເພີ່ມເກມ
                  </button>
                </div>
                {gsFieldErrors.gsGames && (
                  <p className="text-[11px] font-bold text-rose-600">{gsFieldErrors.gsGames}</p>
                )}

                {gsGamesDraft.map((gameEntry) => {
                  const draft = gsPkgDraftByGame[gameEntry.id] || {
                    amountLabel: '',
                    costPrice: '',
                    price: '',
                    promoPrice: '',
                    promoDetails: '',
                  };
                  return (
                    <div
                      key={gameEntry.id}
                      className="p-3.5 rounded-xl bg-white border border-indigo-200 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-indigo-950 flex items-center gap-1.5">
                          <Gamepad2 className="w-4 h-4 text-indigo-600" />
                          <span>{gameEntry.gameName}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                            {gameEntry.packages.length} ແພັກເກັດ
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setGsGamesDraft((prev) =>
                              prev.filter((g) => g.id !== gameEntry.id)
                            )
                          }
                          className="text-rose-600 hover:underline font-bold text-[11px] cursor-pointer"
                        >
                          ລຶບເກມນີ້
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                        <input
                          type="text"
                          value={draft.amountLabel}
                          onChange={(e) =>
                            setGsPkgDraftByGame((prev) => ({
                              ...prev,
                              [gameEntry.id]: { ...draft, amountLabel: e.target.value },
                            }))
                          }
                          placeholder="ຈຳນວນເພັດ/ຄູປອງ"
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                        />
                        <input
                          type="number"
                          min={0}
                          value={draft.costPrice}
                          onChange={(e) =>
                            setGsPkgDraftByGame((prev) => ({
                              ...prev,
                              [gameEntry.id]: { ...draft, costPrice: e.target.value },
                            }))
                          }
                          placeholder="ລາຄາທຶນ (ກີບ)"
                          className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50/40 font-mono-tabular"
                        />
                        <input
                          type="number"
                          min={0}
                          value={draft.price}
                          onChange={(e) =>
                            setGsPkgDraftByGame((prev) => ({
                              ...prev,
                              [gameEntry.id]: { ...draft, price: e.target.value },
                            }))
                          }
                          placeholder="ລາຄາຂາຍ (ກີບ)"
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono-tabular"
                        />
                        <input
                          type="number"
                          min={0}
                          value={draft.promoPrice}
                          onChange={(e) =>
                            setGsPkgDraftByGame((prev) => ({
                              ...prev,
                              [gameEntry.id]: { ...draft, promoPrice: e.target.value },
                            }))
                          }
                          placeholder="ລາຄາໂປຣ (ຖ້າມີ)"
                          className="px-2.5 py-1.5 rounded-lg border border-rose-200 font-mono-tabular"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!draft.amountLabel.trim() || Number(draft.price) <= 0) return;
                            setGsGamesDraft((prev) =>
                              prev.map((g) =>
                                g.id === gameEntry.id
                                  ? {
                                      ...g,
                                      packages: [
                                        ...g.packages,
                                        {
                                          id: `pkg-${Date.now()}-${Math.floor(Math.random() * 999)}`,
                                          amountLabel: draft.amountLabel.trim(),
                                          costPrice: Math.max(0, Number(draft.costPrice) || 0),
                                          price: Math.max(0, Number(draft.price) || 0),
                                          promoPrice: Math.max(0, Number(draft.promoPrice) || 0),
                                          promoDetails: draft.promoDetails.trim(),
                                        },
                                      ],
                                    }
                                  : g
                              )
                            );
                            setGsPkgDraftByGame((prev) => ({
                              ...prev,
                              [gameEntry.id]: {
                                amountLabel: '',
                                costPrice: '',
                                price: '',
                                promoPrice: '',
                                promoDetails: '',
                              },
                            }));
                          }}
                          className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer"
                        >
                          + ເພີ່ມແພັກ
                        </button>
                      </div>

                      {gameEntry.packages.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {gameEntry.packages.map((p) => (
                            <span
                              key={p.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-[11px] font-bold text-sky-900"
                            >
                              <span>{p.amountLabel}</span>
                              <span className="text-amber-700">ທຶນ {formatPrice(p.costPrice)}</span>
                              <span className="text-emerald-700">
                                ຂາຍ {formatPrice(p.promoPrice > 0 ? p.promoPrice : p.price)}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateGameShopModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  ຍົກເລີກ
                </button>
                <button
                  type="submit"
                  data-save-guard="true"
                  disabled={!gsName.trim()}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold cursor-pointer transition-colors"
                >
                  ບັນທຶກຮ້ານເຕີມເກມ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Shop Owner Pending Change Requests & Store Closure Modals */}
      {selectedStore && (
        <>
          <StoreChangeRequestsModal
            open={showChangeRequestsModal}
            storeName={selectedStore.name}
            requests={selectedStoreRequests}
            onClose={() => setShowChangeRequestsModal(false)}
          />
          <StoreClosureRequestModal
            open={showClosureModal}
            storeName={selectedStore.name}
            busy={submittingChangeRequest}
            onClose={() => setShowClosureModal(false)}
            onConfirm={handleSubmitClosureRequest}
          />
        </>
      )}

      {/* Admin Password Confirmation Modal for ALL Store & Product Deletes */}
      <AdminPasswordConfirmModal
        isOpen={passwordModalConfig !== null}
        title={passwordModalConfig?.title}
        description={passwordModalConfig?.description}
        confirmLabel={passwordModalConfig?.confirmLabel}
        onVerified={() => {
          passwordModalConfig?.onConfirmed();
        }}
        onClose={() => setPasswordModalConfig(null)}
      />
    </div>
  );
};
