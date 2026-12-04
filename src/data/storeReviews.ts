import { AppLanguage, Product, StoreProfile } from '../types/shop';
import { SAMPLE_GAME_TOPUP_STORES } from './gameTopUpSamples';

export type SampleStore = StoreProfile;

export const STORES_STORAGE_KEY = 'minishop_stores_v1';
export const STORES_UPDATED_EVENT = 'minishop-stores-updated';

export interface ProductReview {
  id: string;
  reviewerName: string;
  rating: number;
  dateLabel: string;
  variantBought: string;
  comment: string;
  verified: boolean;
}

export interface ProductStoreMeta {
  store: StoreProfile;
  storeName: string;
  rating: number;
  soldCount: number;
  reviewCount: number;
  reviews: ProductReview[];
}

// All built-in sample general stores (st-01..st-36) are removed so only real user/admin-created
// stores and Game Top-Up stores (SAMPLE_GAME_TOPUP_STORES) remain active.
export const SAMPLE_STORES: SampleStore[] = [];

const FALLBACK_VIRTUAL_STORE: StoreProfile = {
  id: 'minishop-official',
  name: 'Mini Shop',
  city: {
    lo: 'ນະຄອນຫຼວງວຽງຈັນ',
    th: 'เวียงจันทน์',
    en: 'Vientiane',
    zh: '万象',
  },
};

export const REMOVED_SAMPLE_STORE_IDS: ReadonlySet<string> = new Set(
  Array.from({ length: 36 }, (_, i) => `st-${String(i + 1).padStart(2, '0')}`)
);

const REVIEWER_NAMES: Record<AppLanguage, string[]> = {
  lo: [
    'ນາງ ມະນີວັນ ພ.',
    'ທ້າວ ສົມພອນ ກ.',
    'ນາງ ດາລາວັນ ສ.',
    'ທ້າວ ຄຳຫຼ້າ ວ.',
    'ນາງ ສຸກັນຍາ ຈ.',
    'ທ້າວ ບຸນມີ ທ.',
    'ນາງ ແກ້ວຕາ ນ.',
    'ທ້າວ ພອນໄຊ ລ.',
    'ນາງ ວິໄລພອນ ມ.',
    'ທ້າວ ອານຸສອນ ຂ.',
  ],
  th: [
    'คุณพลอยใส พ.',
    'คุณสมพร ก.',
    'คุณดาราวัน ส.',
    'คุณธนากร ว.',
    'คุณสุกัญญา จ.',
    'คุณณัฐพงษ์ ท.',
    'คุณแก้วตา น.',
    'คุณพรชัย ล.',
    'คุณวิไลพร ม.',
    'คุณอนุสรณ์ ข.',
  ],
  en: [
    'Manivanh P.',
    'Somphone K.',
    'Dalavanh S.',
    'Khamla V.',
    'Soukanya C.',
    'Bounmy T.',
    'Keota N.',
    'Phonesay L.',
    'Vilaiphone M.',
    'Anousone K.',
  ],
  zh: [
    '玛尼万 P.',
    '颂蓬 K.',
    '达拉万 S.',
    '坎拉 V.',
    '苏甘雅 C.',
    '本米 T.',
    '乔塔 N.',
    '蓬赛 L.',
    '维莱蓬 M.',
    '阿努颂 K.',
  ],
};

const REVIEW_COMMENTS: Record<AppLanguage, string[]> = {
  lo: [
    'ສິນຄ້າງາມກົງປົກ ຄຸນນະພາບດີຫຼາຍ ແພັກມາຢ່າງດີ ສົ່ງໄວຜ່ານຂົນສົ່ງຮອດປາຍທາງປອດໄພ ແນະນຳຮ້ານນີ້ເລີຍ!',
    'ໃຊ້ງານດີແທ້ໆ ວັດສະດຸແຂງແຮງ ສີສັນສວຍງາມຄືໃນຮູບ ຄຸ້ມຄ່າກັບລາຄາ ຈະກັບມາຊື້ຊ້ຳແນ່ນອນ.',
    'ສັ່ງມື້ວານ ມື້ນີ້ໄດ້ຮັບແລ້ວ ຮ້ານຄ້າຕອບໄວ ບໍລິການດີຫຼາຍ ຂະໜາດພໍດີເລີຍ ໃຫ້ 5 ດາວເຕັມ.',
    'ຄຸນນະພາບເກີນລາຄາ ງານລະອຽດບໍ່ມີຕຳໜິ ເໝາະສຳລັບໃຊ້ເອງ ຫຼື ຊື້ເປັນຂອງຂວັນ ປະທັບໃຈຫຼາຍ.',
    'ຫໍ່ກັນກະແທກມາແໜ້ນໜາດີ ໄດ້ຮັບສິນຄ້າຄົບຖ້ວນຕາມສີ ແລະ ຂະໜາດທີ່ເລືອກ ຊື້ກັບຮ້ານນີ້ບໍ່ຜິດຫວັງ.',
    'ລອງໃຊ້ແລ້ວມັກຫຼາຍ ເນື້ອງານດີ ທົນທານ ຄ່າສົ່ງກໍບໍ່ແພງ ໂດຍລວມພໍໃຈຫຼາຍຄັບ.',
  ],
  th: [
    'สินค้าตรงปกมาก คุณภาพดีเกินราคา แพ็คมาแน่นหนา ส่งไวถึงสาขาปลอดภัย แนะนำร้านนี้เลยครับ!',
    'ใช้งานดีมาก วัสดุดี สีสวยเหมือนในรูปทุกอย่าง คุ้มค่าสุดๆ ไว้จะกลับมาอุดหนุนร้านนี้อีกแน่นอน',
    'สั่งเมื่อวาน วันนี้ของถึงแล้ว ร้านค้าจัดส่งรวดเร็วมาก ไซซ์พอดีเป๊ะ ประทับใจให้ 5 ดาวเต็มครับ',
    'งานละเอียด ไม่มีตำหนิเลย เหมาะทั้งใช้เองและซื้อเป็นของขวัญ คุ้มราคามากๆ แนะนำเลยค่ะ',
    'ห่อกันกระแทกมาอย่างดี ได้สินค้าครบตามสีและขนาดที่กดสั่ง ร้านนี้บริการดีไม่ผิดหวังครับ',
    'ลองใช้จริงแล้วชอบมาก แข็งแรงทนทาน คิดค่าจัดส่งตามขนาดชัดเจน โดยรวมถูกใจมากค่ะ',
  ],
  en: [
    'Exactly as pictured! Great build quality, well-packed, and fast delivery to my branch. Highly recommend this store!',
    'Really impressed with the material and finish. Color matches the preview accurately—definitely worth the price.',
    'Super fast dispatch and friendly shop service. The size fits right as expected. Easy 5 stars!',
    'Clean craftsmanship with zero defects. Great for daily use or as a gift—will order again from this shop.',
    'Carefully bubble-wrapped and arrived in perfect condition with the exact color and size I selected.',
    'Using it every day now and love it. Solid quality and transparent shipping rates.',
  ],
  zh: [
    '实物和图片完全一致！做工精致、包装结实，快递很快送到网点，非常推荐这家店！',
    '材质和质感超出预期，颜色很正，性价比超高，以后还会继续回购。',
    '发货速度非常快，尺码标准刚好合适，客服也很耐心，必须给五星好评！',
    '细节处理得很好，没有任何瑕疵，自用或者送人都很合适，非常满意。',
    '防震包装很用心，收到的颜色和尺码完全正确，购物体验很棒。',
    '实际使用起来很顺手，质量扎实耐用，整体非常满意！',
  ],
};

const DATE_LABELS: Record<AppLanguage, string[]> = {
  lo: ['2 ມື້ກ່ອນ', '4 ມື້ກ່ອນ', '1 ອາທິດກ່ອນ', '2 ອາທິດກ່ອນ', '3 ອາທິດກ່ອນ'],
  th: ['2 วันที่แล้ว', '4 วันที่แล้ว', '1 สัปดาห์ที่แล้ว', '2 สัปดาห์ที่แล้ว', '3 สัปดาห์ที่แล้ว'],
  en: ['2 days ago', '4 days ago', '1 week ago', '2 weeks ago', '3 weeks ago'],
  zh: ['2天前', '4天前', '1周前', '2周前', '3周前'],
};

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

function readStoreOverridesMap(): Record<string, StoreProfile> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StoreProfile[] | Record<string, StoreProfile>;
    if (Array.isArray(parsed)) {
      const map: Record<string, StoreProfile> = {};
      parsed.forEach((s) => {
        if (s && typeof s.id === 'string') map[s.id] = s;
      });
      return map;
    }
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

const DELETED_STORES_KEY = 'minishop_deleted_stores_v1';

function readDeletedStoreIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(DELETED_STORES_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function writeDeletedStoreIds(ids: Set<string>): void {
  try {
    localStorage.setItem(DELETED_STORES_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage quota errors
  }
}

export function getAllStores(): StoreProfile[] {
  const overrides = readStoreOverridesMap();
  const deletedIds = readDeletedStoreIds();
  const baseStores = [...SAMPLE_GAME_TOPUP_STORES, ...SAMPLE_STORES];
  const baseIds = new Set(baseStores.map((s) => s.id));
  const mergedBase = baseStores.filter((b) => !deletedIds.has(b.id)).map((base) => {
    const custom = overrides[base.id];
    return custom
      ? {
          ...base,
          ...custom,
          city: { ...base.city, ...(custom.city || {}) },
        }
      : base;
  });
  const extraStores = Object.values(overrides).filter(
    (s) =>
      !baseIds.has(s.id) &&
      !deletedIds.has(s.id) &&
      (s.shopType === 'game_topup' || !REMOVED_SAMPLE_STORE_IDS.has(s.id))
  );
  return [...extraStores, ...mergedBase];
}

export function saveStoreProfile(updated: StoreProfile): StoreProfile[] {
  const overrides = readStoreOverridesMap();
  const deletedIds = readDeletedStoreIds();
  if (deletedIds.has(updated.id)) {
    deletedIds.delete(updated.id);
    writeDeletedStoreIds(deletedIds);
  }
  overrides[updated.id] = updated;
  try {
    localStorage.setItem(STORES_STORAGE_KEY, JSON.stringify(overrides));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(STORES_UPDATED_EVENT));
    }
  } catch {
    // ignore storage quota errors
  }
  return getAllStores();
}

export function deleteStoreProfile(storeId: string): StoreProfile[] {
  const overrides = readStoreOverridesMap();
  delete overrides[storeId];
  const deletedIds = readDeletedStoreIds();
  deletedIds.add(storeId);
  writeDeletedStoreIds(deletedIds);
  try {
    localStorage.setItem(STORES_STORAGE_KEY, JSON.stringify(overrides));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(STORES_UPDATED_EVENT));
    }
  } catch {
    // ignore storage quota errors
  }
  return getAllStores();
}

export function applyRemoteStores(remoteStores: StoreProfile[]): StoreProfile[] {
  if (!Array.isArray(remoteStores) || remoteStores.length === 0) {
    return getAllStores();
  }
  const overrides = readStoreOverridesMap();
  remoteStores.forEach((store) => {
    if (
      store &&
      typeof store.id === 'string' &&
      store.id &&
      (store.shopType === 'game_topup' || !REMOVED_SAMPLE_STORE_IDS.has(store.id))
    ) {
      overrides[store.id] = store;
    }
  });
  try {
    localStorage.setItem(STORES_STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    // ignore storage quota errors
  }
  return getAllStores();
}

export function getStoreIdForProduct(product: Product): string {
  if (product.storeId && !REMOVED_SAMPLE_STORE_IDS.has(product.storeId)) {
    return product.storeId;
  }
  const generalStores = getAllStores().filter((s) => s.shopType !== 'game_topup');
  if (generalStores.length > 0) {
    const seed = hashString(`${product.id}|${product.sku}`);
    return generalStores[seed % generalStores.length].id;
  }
  return FALLBACK_VIRTUAL_STORE.id;
}

export function getProductStoreMeta(
  product: Product,
  language: AppLanguage,
  storesOverride?: StoreProfile[]
): ProductStoreMeta {
  const stores = storesOverride && storesOverride.length > 0 ? storesOverride : getAllStores();
  const seed = hashString(`${product.id}|${product.sku}`);
  const explicitStore =
    product.storeId && !REMOVED_SAMPLE_STORE_IDS.has(product.storeId)
      ? stores.find((s) => s.id === product.storeId)
      : undefined;
  const generalStores = stores.filter((s) => s.shopType !== 'game_topup');
  const store =
    explicitStore ||
    (generalStores.length > 0
      ? generalStores[seed % generalStores.length]
      : FALLBACK_VIRTUAL_STORE);

  // Deterministic rating between 4.6 and 5.0
  const ratingPool = [4.7, 4.8, 4.9, 4.9, 5.0, 4.8, 4.6, 4.9];
  const rating = ratingPool[seed % ratingPool.length];

  const soldCount =
    product.soldCount && product.soldCount > 0
      ? product.soldCount
      : 140 + (seed % 1850);

  const reviewCount = Math.max(18, Math.round(soldCount * (0.14 + ((seed % 12) / 100))));

  const names = REVIEWER_NAMES[language];
  const comments = REVIEW_COMMENTS[language];
  const dates = DATE_LABELS[language];

  const reviewTotalToShow = 4;
  const reviews: ProductReview[] = Array.from({ length: reviewTotalToShow }, (_, idx) => {
    const rSeed = seed + idx * 17;
    const variant = product.variants[rSeed % product.variants.length];
    const size = product.sizes?.[rSeed % (product.sizes?.length || 1)];
    const stars = idx === 3 && rating < 4.9 ? 4 : 5;

    return {
      id: `${product.id}-rev-${idx}`,
      reviewerName: names[rSeed % names.length],
      rating: stars,
      dateLabel: dates[idx % dates.length],
      variantBought: `${variant?.label || ''}${size ? ` · ${size.label}` : ''}`,
      comment: comments[(seed + idx) % comments.length],
      verified: true,
    };
  });

  return {
    store,
    storeName: store.name,
    rating,
    soldCount,
    reviewCount,
    reviews,
  };
}
