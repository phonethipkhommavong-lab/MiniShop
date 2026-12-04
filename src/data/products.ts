import {
  CollectionFilter,
  OrderTrackingStatus,
  PresetProductCategory,
  Product,
  ProductCategory,
  ProductSize,
  ProductVariant,
} from '../types/shop';
import { LAO_PROVINCE_DISTRICTS, SHIPPING_CARRIERS } from './laoShipping';
import {
  buildEveryday50Products,
  buildReviewVideoForProduct,
} from './everydayProducts50';
import { buildEverydayExtraProducts } from './everydayProductsExtra';

export const STORE_LOGO_URL = '/assets/clean/logo_minishop_clean.svg';
export const HERO_BANNER_URL = '/src/assets/images/hero_minishop_collection_1795798107284.jpg';
export const TSHIRT_STUDIO_URL = '/src/assets/images/prod_sky_tshirt_1795810684589.jpg';
export const HOODIE_STUDIO_URL = '/src/assets/images/prod_sky_hoodie_1795810684935.jpg';

export const FREE_SHIPPING_THRESHOLD = 900000;
export const STANDARD_SHIPPING_FEE = 35000;

export const LAO_PROVINCES: string[] = LAO_PROVINCE_DISTRICTS.map(
  (entry) => entry.province
);

export const SHIPPING_BRANCHES: string[] = SHIPPING_CARRIERS.map((c) => c.value);

export const ORDER_TRACKING_STEPS: OrderTrackingStatus[] = [
  'ຮ້ານຄ້າຮັບອໍເດີ້ແລ້ວ',
  'ກຳລັງກຽມອໍເດີ້',
  'ຝາກອໍເດີ້ແລ້ວ',
  'ກຳລັງຢູ່ໃນການຈັດສົ່ງ',
  'ອໍເດີ້ເຖິງປາຍທາງແລ້ວ',
];

export const CATEGORIES: Array<{ id: ProductCategory; label: string }> = [
  { id: 'all', label: 'ທັງໝົດ' },
  { id: 'clothing', label: 'ເສື້ອຜ້າ ແລະ ແຟຊັນ' },
  { id: 'drinkware', label: 'ຈອກ ແລະ ກະຕຸກນ້ຳ' },
  { id: 'audio-tech', label: 'ສຽງ ແລະ ໂຕະເຮັດວຽກ' },
  { id: 'bags', label: 'ກະເປົາ ແລະ ຈັດລະບຽບ' },
  { id: 'home-living', label: 'ເຄື່ອງໃຊ້ & ຕົກແຕ່ງເຮືອນ' },
];

export const FEATURED_COLLECTIONS: Array<{ id: CollectionFilter; label: string }> = [
  { id: 'all', label: 'ທັງໝົດ' },
  { id: 'promotion', label: 'ໂປຣໂມຊັນ' },
  { id: 'best-seller', label: 'ສິນຄ້າຍອດຂາຍດີ' },
  { id: 'trending', label: 'ສິນຄ້າຍອດຮິດ' },
  { id: 'new-arrival', label: 'ສິນຄ້າໃໝ່' },
];

export const COLOR_PRESETS: Record<
  'sky' | 'black' | 'red' | 'white' | 'mint',
  ProductVariant
> = {
  sky: {
    id: 'sky-blue',
    colorKey: 'sky',
    label: 'ສີຟ້າອ່ອນ',
    colorHex: '#38BDF8',
    imageFilter: 'saturate(1.06) brightness(1)',
    tintColor: 'rgba(56, 189, 248, 0.08)',
  },
  black: {
    id: 'matte-black',
    colorKey: 'black',
    label: 'ສີດຳ',
    colorHex: '#0F172A',
    imageFilter: 'url(#ms-recolor-black)',
    tintColor: 'rgba(15, 23, 42, 0.14)',
  },
  red: {
    id: 'crimson-red',
    colorKey: 'red',
    label: 'ສີແດງ',
    colorHex: '#E11D48',
    imageFilter: 'url(#ms-recolor-red)',
    tintColor: 'rgba(225, 29, 72, 0.16)',
  },
  white: {
    id: 'pearl-white',
    colorKey: 'white',
    label: 'ສີຂາວ',
    colorHex: '#F8FAFC',
    imageFilter: 'url(#ms-recolor-white)',
    tintColor: 'rgba(248, 250, 252, 0.12)',
  },
  mint: {
    id: 'mint-green',
    colorKey: 'mint',
    label: 'ສີຂຽວມິ້ນ',
    colorHex: '#10B981',
    imageFilter: 'url(#ms-recolor-mint)',
    tintColor: 'rgba(16, 185, 129, 0.12)',
  },
};

const SIZE_PRESETS: Record<Exclude<PresetProductCategory, 'all'>, ProductSize[]> = {
  clothing: [
    {
      id: 'size-s',
      label: 'S',
      dimensionText: 'Chest 38" · Length 26"',
      priceDelta: 0,
      scaleFactor: 0.86,
    },
    {
      id: 'size-m',
      label: 'M',
      dimensionText: 'Chest 41" · Length 27.5"',
      priceDelta: 25000,
      scaleFactor: 1.0,
    },
    {
      id: 'size-l',
      label: 'L / XL',
      dimensionText: 'Chest 45" · Length 29"',
      priceDelta: 55000,
      scaleFactor: 1.14,
    },
  ],
  drinkware: [
    {
      id: 'size-350',
      label: '350 ml (S)',
      dimensionText: '15 cm · Compact',
      priceDelta: 0,
      scaleFactor: 0.86,
    },
    {
      id: 'size-500',
      label: '500 ml (M)',
      dimensionText: '19 cm · Standard',
      priceDelta: 35000,
      scaleFactor: 1.0,
    },
    {
      id: 'size-750',
      label: '750 ml (L)',
      dimensionText: '24 cm · Large',
      priceDelta: 75000,
      scaleFactor: 1.14,
    },
  ],
  'audio-tech': [
    {
      id: 'size-s',
      label: 'S · Mini',
      dimensionText: 'Compact portable',
      priceDelta: 0,
      scaleFactor: 0.86,
    },
    {
      id: 'size-m',
      label: 'M · Standard',
      dimensionText: 'Everyday edition',
      priceDelta: 65000,
      scaleFactor: 1.0,
    },
    {
      id: 'size-l',
      label: 'L · Pro',
      dimensionText: 'Studio / Pro size',
      priceDelta: 145000,
      scaleFactor: 1.14,
    },
  ],
  bags: [
    {
      id: 'size-s-13',
      label: 'S (13")',
      dimensionText: '32 × 24 × 10 cm',
      priceDelta: 0,
      scaleFactor: 0.86,
    },
    {
      id: 'size-m-14',
      label: 'M (14")',
      dimensionText: '38 × 30 × 14 cm',
      priceDelta: 45000,
      scaleFactor: 1.0,
    },
    {
      id: 'size-l-16',
      label: 'L (16")',
      dimensionText: '43 × 34 × 16 cm',
      priceDelta: 95000,
      scaleFactor: 1.14,
    },
  ],
  'home-living': [
    {
      id: 'size-s',
      label: 'S · Mini',
      dimensionText: '12 × 12 × 16 cm',
      priceDelta: 0,
      scaleFactor: 0.86,
    },
    {
      id: 'size-m',
      label: 'M · Standard',
      dimensionText: '16 × 16 × 22 cm',
      priceDelta: 50000,
      scaleFactor: 1.0,
    },
    {
      id: 'size-l',
      label: 'L · Room+',
      dimensionText: '22 × 22 × 28 cm',
      priceDelta: 110000,
      scaleFactor: 1.14,
    },
  ],
};

export function getDefaultSizesForCategory(
  category: Exclude<ProductCategory, 'all'>
): ProductSize[] {
  const presetKey = category as Exclude<PresetProductCategory, 'all'>;
  return (SIZE_PRESETS[presetKey] || SIZE_PRESETS['home-living']).map((s) => ({ ...s }));
}

export function getDefaultVariants(): ProductVariant[] {
  return [
    { ...COLOR_PRESETS.sky },
    { ...COLOR_PRESETS.black },
    { ...COLOR_PRESETS.red },
    { ...COLOR_PRESETS.white },
  ];
}

interface ItemSeed {
  name: string;
  nameTh: string;
  nameEn: string;
  nameZh: string;
  basePrice: number;
  discountPercent?: number;
  isBuyOneGetOne?: boolean;
  soldCount: number;
  stock: number;
  promotion: string;
  description: string;
  specs: string;
  collectionTags: Array<Exclude<CollectionFilter, 'all'>>;
  colors?: Array<'sky' | 'black' | 'red' | 'white' | 'mint'>;
  useAltImg?: boolean;
}

interface CatalogSeedTemplate {
  codePrefix: string;
  category: Exclude<ProductCategory, 'all'>;
  categoryLabel: string;
  images: [string, string];
  items: ItemSeed[];
}

const CATALOG_TEMPLATES: CatalogSeedTemplate[] = [
  {
    codePrefix: 'CLT',
    category: 'clothing',
    categoryLabel: 'ເສື້ອຜ້າ ແລະ ແຟຊັນ',
    images: [TSHIRT_STUDIO_URL, HOODIE_STUDIO_URL],
    items: [
      {
        name: 'ເສື້ອຢືດຜ້າຝ້າຍຄອດຕອນ 100% Cloud Soft Tee',
        nameTh: 'เสื้อยืดผ้าฝ้ายคอตตอน 100% Cloud Soft Tee',
        nameEn: 'Cloud Soft 100% Cotton Crew Tee',
        nameZh: 'Cloud Soft 纯棉圆领T恤',
        basePrice: 185000,
        isBuyOneGetOne: true,
        discountPercent: 20,
        soldCount: 1890,
        stock: 48,
        promotion: 'ຊື້ 1 ແຖມ 1 · ຮັບເສື້ອ 2 ໂຕທັນທີ',
        description:
          'ເສື້ອຢືດຜ້າຝ້າຍ Combed Cotton ລະບາຍອາກາດດີ ນຸ່ມສະບາຍຜິວ ບໍ່ຫົດຕົວຫຼັງຊັກ ໃສ່ໄດ້ທັງຍິງ ແລະ ຊາຍ',
        specs: '100% Combed Cotton 220gsm · Unisex Fit',
        collectionTags: ['promotion', 'best-seller', 'trending'],
      },
      {
        name: 'ເສື້ອຮູດແຂນຍາວຜ້າໜານຸ່ມ AirCloud Hoodie',
        nameTh: 'เสื้อฮู้ดแขนยาวผ้านุ่ม AirCloud Hoodie',
        nameEn: 'AirCloud Heavyweight Pullover Hoodie',
        nameZh: 'AirCloud 重磅连帽卫衣',
        basePrice: 360000,
        discountPercent: 15,
        soldCount: 1320,
        stock: 30,
        promotion: 'ຫຼຸດ 15% · ຜ້ານຸ່ມອຸ່ນສະບາຍ',
        description:
          'ເສື້ອຮູດແຂນຍາວຊົງ Oversize ມິນິມອລ ດ້ານໃນບຸສຳລີນຸ່ມ ພ້ອມຖົງກະເປົາໜ້າ ແລະ ໝວກປັບສາຍ',
        specs: 'French Terry 380gsm · ຕັດຫຍິບປານີດ',
        collectionTags: ['promotion', 'best-seller'],
        useAltImg: true,
      },
      {
        name: 'ເສື້ອຢືດຊົງ Oversize ສະໄຕລ໌ມິນິມອລ',
        nameTh: 'เสื้อยืดทรง Oversize สไตล์มินิมอล',
        nameEn: 'Minimal Drop-Shoulder Oversize Tee',
        nameZh: '极简落肩宽松T恤',
        basePrice: 210000,
        isBuyOneGetOne: true,
        soldCount: 1450,
        stock: 40,
        promotion: 'ຊື້ 1 ແຖມ 1 · ຄຸ້ມສຸດໆ',
        description:
          'ເສື້ອຢືດບ່າຕົກຊົງຫຼວມສະບາຍ ຜ້າຢູ່ຊົງງາມ ບໍ່ຕ້ອງລີດ ໃສ່ຄູ່ກັບໂສ້ງຢີນ ຫຼື ໂສ້ງຂາສັ້ນກໍເຂົ້າກັນ',
        specs: 'Heavy Cotton 240gsm · ບໍ່ຍືດຍ້ວຍ',
        collectionTags: ['promotion', 'trending', 'new-arrival'],
      },
      {
        name: 'ເສື້ອກັນໜາວສະເວັດເຕີ້ Nordic Fleece Sweatshirt',
        nameTh: 'เสื้อกันหนาวสเวตเตอร์ Nordic Fleece',
        nameEn: 'Nordic Cozy Fleece Pullover',
        nameZh: '北欧保暖抓绒套头衫',
        basePrice: 325000,
        discountPercent: 10,
        soldCount: 840,
        stock: 25,
        promotion: 'ມາໃໝ່ · ຫຼຸດ 10%',
        description:
          'ເສື້ອສະເວັດເຕີ້ອຸ່ນເບົາ ລະບາຍອາກາດດີ ເໝາະສຳລັບຫ້ອງແອ ຫຼື ໃສ່ເດີນທາງ',
        specs: 'Soft Brushed Fleece · ຂະໜາດ S–XL',
        collectionTags: ['new-arrival', 'promotion'],
        useAltImg: true,
      },
      {
        name: 'ເສື້ອໂປໂລຜ້າປິເກ້ລະບາຍອາກາດ Daily Polo',
        nameTh: 'เสื้อโปโลผ้าปิเก้ระบายอากาศ Daily Polo',
        nameEn: 'Daily Breathable Pique Polo Shirt',
        nameZh: '透气珠地棉Polo衫',
        basePrice: 255000,
        soldCount: 720,
        stock: 34,
        promotion: 'ຂາຍດີ · ໃສ່ເຮັດວຽກຫຼືທ່ຽວກໍງາມ',
        description:
          'ເສື້ອຄໍປົກຊົງສຸພາບ ຜ້າຝ້າຍປິເກ້ລະບາຍຄວາມຮ້ອນໄດ້ໄວ ບໍ່ເໝັນອັບ',
        specs: 'Cotton Pique 210gsm · ກະດຸມມຸກ',
        collectionTags: ['best-seller'],
      },
      {
        name: 'ເສື້ອແຈັກເກັດມີຮູດກັນລົມ Urban Wind Hoodie',
        nameTh: 'เสื้อแจ็คเก็ตมีฮู้ดกันลม Urban Wind Hoodie',
        nameEn: 'Urban Light Windbreaker Hoodie',
        nameZh: '城市防风连帽外套',
        basePrice: 410000,
        discountPercent: 25,
        soldCount: 960,
        stock: 22,
        promotion: 'ໂປຣຫຼຸດແຮງ 25%',
        description:
          'ເສື້ອແຈັກເກັດກັນລົມ ແລະ ລະອອງຝົນເບົາໆ ພັບເກັບງ່າຍ ໃສ່ຂີ່ລົດ ຫຼື ອອກກຳລັງກາຍ',
        specs: 'Water-Resistant Shell · ນ້ຳໜັກເບົາ',
        collectionTags: ['promotion', 'trending'],
        useAltImg: true,
      },
      {
        name: 'ເສື້ອຢືດຄໍກົມແພັກຄູ່ Twin Pack Everyday Tee',
        nameTh: 'เสื้อยืดคอกลมแพ็กคู่ Twin Pack Tee',
        nameEn: 'Everyday Soft Twin Pack T-Shirt',
        nameZh: '日常双件装纯棉T恤',
        basePrice: 230000,
        isBuyOneGetOne: true,
        soldCount: 1510,
        stock: 52,
        promotion: 'ຊື້ 1 ແຖມ 1 · ໄດ້ 2 ໂຕໃນກ່ອງດຽວ',
        description:
          'ເສື້ອຢືດໃສ່ປະຈຳວັນຄຸນນະພາບສູງ ນຸ່ມລະມຸນ ຊັກເຄື່ອງໄດ້ບໍ່ເສຍຊົງ',
        specs: 'Combed Cotton Blend · ແພັກ 2 ໂຕ',
        collectionTags: ['promotion', 'best-seller'],
      },
      {
        name: 'ເສື້ອຮູດຜ້າຝ້າຍອໍແກນິກ Pastel Relaxed Hoodie',
        nameTh: 'เสื้อฮู้ดผ้าฝ้ายออร์แกนิก Pastel Hoodie',
        nameEn: 'Organic Cotton Relaxed Hoodie',
        nameZh: '有机棉休闲连帽衫',
        basePrice: 380000,
        soldCount: 610,
        stock: 27,
        promotion: 'ສິນຄ້າມາໃໝ່ · ຜ້າອໍແກນິກ',
        description:
          'ເສື້ອຮູດຜ້າຝ້າຍອໍແກນິກເປັນມິດຕໍ່ຜິວ ຕັດຫຍິບປານີດ ປາຍແຂນຈ້ຳກະຊັບ',
        specs: 'Organic Cotton 360gsm · Pre-shrunk',
        collectionTags: ['new-arrival', 'trending'],
        useAltImg: true,
      },
    ],
  },
  {
    codePrefix: 'DRK',
    category: 'drinkware',
    categoryLabel: 'ຈອກ ແລະ ກະຕຸກນ້ຳ',
    images: [
      '/src/assets/images/prod_ceramic_tumbler_1795798107046.jpg',
      '/src/assets/images/prod_aroma_diffuser_1795798106522.jpg',
    ],
    items: [
      {
        name: 'ກະຕຸກນ້ຳເກັບອຸນຫະພູມເຊຣາມິກ Sky Insulated',
        nameTh: 'กระติกน้ำเก็บอุณหภูมิเซรามิก Sky Insulated',
        nameEn: 'Sky Ceramic Insulated Tumbler',
        nameZh: 'Sky 陶瓷内胆保温杯',
        basePrice: 280000,
        isBuyOneGetOne: true,
        discountPercent: 15,
        soldCount: 1640,
        stock: 36,
        promotion: 'ຊື້ 1 ແຖມ 1 + ຫຼຸດ 15%',
        description:
          'ກະຕຸກນ້ຳສະແຕນເລດເຄືອບເຊຣາມິກດ້ານໃນ ບໍ່ຖິ້ມກິ່ນໂລຫະ ເກັບຄວາມເຢັນໄດ້ດົນ 18 ຊົ່ວໂມງ',
        specs: 'ສະແຕນເລດ 304 · ຝາກັນຮົ່ວ 360°',
        collectionTags: ['promotion', 'best-seller', 'trending'],
      },
      {
        name: 'ຈອກກາເຟເກັບຄວາມເຢັນ Minimal Matte Cup',
        nameTh: 'แก้วกาแฟเก็บความเย็น Minimal Matte Cup',
        nameEn: 'Minimal Matte Coffee Tumbler',
        nameZh: '极简磨砂冰咖啡杯',
        basePrice: 245000,
        discountPercent: 10,
        soldCount: 980,
        stock: 42,
        promotion: 'ສິນຄ້າຂາຍດີ · ຫຼຸດ 10%',
        description:
          'ຈອກກາເຟດີໄຊນ໌ມິນິມອລ ຈັບຖະໜັດມື ພໍດີຊ່ອງວາງແກ້ວໃນລົດຍົນ ບໍ່ມີຢອດນ້ຳເກາະດ້ານນອກ',
        specs: 'ສອງຊັ້ນສູນຍາກາດ · BPA Free',
        collectionTags: ['promotion', 'best-seller'],
      },
      {
        name: 'ຂວດນ້ຳກິລາຝາລັອກ Aero Sport Bottle',
        nameTh: 'ขวดน้ำกีฬาฝาล็อก Aero Sport Bottle',
        nameEn: 'Aero Sport Lock Bottle',
        nameZh: 'Aero 运动锁扣水壶',
        basePrice: 215000,
        soldCount: 740,
        stock: 28,
        promotion: 'ມາໃໝ່ · ສາຍຫິ້ວຊິລິໂຄນນຸ່ມ',
        description:
          'ຂວດນ້ຳສຳລັບອອກກຳລັງກາຍ ຝາເປີດມືດຽວພ້ອມຕົວລັອກກັນຮົ່ວຊຶມ ທົນແຮງກະແທກ',
        specs: 'Tritan + 304 · ນ້ຳໜັກເບົາ',
        collectionTags: ['new-arrival', 'trending'],
      },
      {
        name: 'ກະຕຸກນ້ຳສະແຕນເລດພົກພາ Nordic Frost',
        nameTh: 'กระติกน้ำสแตนเลสพกพา Nordic Frost',
        nameEn: 'Nordic Frost Slim Flask',
        nameZh: '北欧便携不锈钢保温瓶',
        basePrice: 260000,
        discountPercent: 20,
        soldCount: 860,
        stock: 19,
        promotion: 'ໂປຣໂມຊັນແຮງຫຼຸດ 20%',
        description:
          'ຂວດເກັບອຸນຫະພູມຊົງສູງກະທັດຮັດ ໃສ່ກະເປົາສາຍໄດ້ງ່າຍ ຮັກສາຄວາມເຢັນໄດ້ຍາວນານ',
        specs: 'ຝາໄມ້ໄຜ່ແທ້ · ເກັບເຢັນ 20 ຊມ.',
        collectionTags: ['promotion', 'trending'],
      },
      {
        name: 'ແກ້ວຊົງຊາພ້ອມຕະແກງກອງ Pure Brew Mug',
        nameTh: 'แก้วชงชาพร้อมตะแกรงกรอง Pure Brew Mug',
        nameEn: 'Pure Brew Tea Infuser Mug',
        nameZh: 'Pure Brew 过滤泡茶保温杯',
        basePrice: 295000,
        soldCount: 510,
        stock: 24,
        promotion: 'ຮຸ່ນໃໝ່ຫຼ້າສຸດ · ກອງໃບຊາໃນຕົວ',
        description:
          'ແກ້ວເກັບຄວາມຮ້ອນພ້ອມຕະແກງສະແຕນເລດລະອຽດສຳລັບຊົງຊາ ຫຼື ກາເຟສົດໄດ້ທຸກທີ່',
        specs: 'ຕະແກງກອງ 304 · ຝາປິດແໜ້ນ',
        collectionTags: ['new-arrival'],
      },
      {
        name: 'ເຊັດກະຕຸກນ້ຳຄູ່ຮັກ Duo Pastel Flask',
        nameTh: 'เซตกระติกน้ำคู่รัก Duo Pastel Flask',
        nameEn: 'Duo Pastel Vacuum Flask',
        nameZh: '马卡龙情侣保温杯套装',
        basePrice: 390000,
        isBuyOneGetOne: true,
        discountPercent: 25,
        soldCount: 1120,
        stock: 20,
        promotion: 'ຊື້ 1 ແຖມ 1 · ໄດ້ຄົບຄູ່ 2 ໃບ',
        description:
          'ຊຸດກະຕຸກນ້ຳເກັບຄວາມເຢັນ-ຮ້ອນ ມາພ້ອມປອກຊິລິໂຄນກັນຮອຍຂີດຂ່ວນ',
        specs: 'ຊຸດ 2 ໃບຄຸ້ມສຸດ · ຖົງຜ້າພົກພາ',
        collectionTags: ['promotion', 'best-seller'],
      },
      {
        name: 'ຈອກດື່ມນ້ຳພ້ອມຫຼອດສະແຕນເລດ Chill Straw',
        nameTh: 'แก้วน้ำพร้อมหลอดสแตนเลส Chill Straw',
        nameEn: 'Chill Straw Cold Tumbler',
        nameZh: 'Chill 不锈钢吸管冷饮杯',
        basePrice: 230000,
        soldCount: 890,
        stock: 35,
        promotion: 'ສິນຄ້າຍອດຮິດປະຈຳເດືອນ',
        description:
          'ຈອກນ້ຳເຢັນພ້ອມຫຼອດສະແຕນເລດ ແລະ ຝາປິດຊິລິໂຄນ ເໝາະກັບຊານົມ ຫຼື ນ້ຳໝາກໄມ້',
        specs: 'ຫຼອດສຸຂະພາບ · ລ້າງງ່າຍ',
        collectionTags: ['trending', 'best-seller'],
      },
    ],
  },
  {
    codePrefix: 'AUD',
    category: 'audio-tech',
    categoryLabel: 'ສຽງ ແລະ ໂຕະເຮັດວຽກ',
    images: [
      '/src/assets/images/prod_sky_headphones_1795798106738.jpg',
      '/src/assets/images/prod_desk_lamp_1795798107649.jpg',
    ],
    items: [
      {
        name: 'ຫູຟັງໄຮ້ສາຍຕັດສຽງລົບກວນ AirCloud Studio',
        nameTh: 'หูฟังไร้สายตัดเสียงรบกวน AirCloud Studio',
        nameEn: 'AirCloud Wireless ANC Headphones',
        nameZh: 'AirCloud 主动降噪无线耳机',
        basePrice: 780000,
        discountPercent: 20,
        soldCount: 1580,
        stock: 22,
        promotion: 'ສິນຄ້າຂາຍດີອັນດັບ 1 · ຫຼຸດ 20%',
        description:
          'ຫູຟັງຄອບຫູໄຮ້ສາຍ Bluetooth 5.3 ນ້ຳໜັກເບົາ ແບັດເຕີຣີໃຊ້ງານຕໍ່ເນື່ອງ 40 ຊົ່ວໂມງ',
        specs: 'Bluetooth 5.3 · ANC 38dB · ແບັດ 40 ຊມ.',
        collectionTags: ['promotion', 'best-seller', 'trending'],
      },
      {
        name: 'ລຳໂພງບູລທູດມິນິມອລ Wave Pod Speaker',
        nameTh: 'ลำโพงบลูทูธมินิมอล Wave Pod Speaker',
        nameEn: 'Wave Pod Bluetooth Speaker',
        nameZh: 'Wave Pod 迷你无线音箱',
        basePrice: 540000,
        discountPercent: 15,
        soldCount: 920,
        stock: 18,
        promotion: 'ຫຼຸດ 15% · ສຽງເບສແໜ້ນ 360°',
        description:
          'ລຳໂພງໄຮ້ສາຍຂະໜາດກະທັດຮັດ ສຽງໃສຄົມຊັດ ກັນລະອອງນ້ຳ IPX5 ເຊື່ອມຕໍ່ຄູ່ Stereo ໄດ້',
        specs: 'ກຳລັງຂັບ 15W · ແບັດ 18 ຊມ.',
        collectionTags: ['promotion', 'trending'],
      },
      {
        name: 'ຫູຟັງອິນເອຍໄຮ້ສາຍ CloudBuds Pro',
        nameTh: 'หูฟังอินเอียร์ไร้สาย CloudBuds Pro',
        nameEn: 'CloudBuds Pro TWS Earbuds',
        nameZh: 'CloudBuds Pro 真无线耳机',
        basePrice: 490000,
        isBuyOneGetOne: true,
        soldCount: 1340,
        stock: 40,
        promotion: 'ຊື້ 1 ແຖມ 1 · ຄຸ້ມເກີນຄາດ',
        description:
          'ຫູຟັງ True Wireless ນ້ຳໜັກເບົາໃສ່ສະບາຍຫູ ຕັດສຽງລົມໃນລະຫວ່າງສົນທະນາ',
        specs: 'USB-C Fast Charge · ແບັດລວມ 30 ຊມ.',
        collectionTags: ['promotion', 'best-seller', 'trending'],
      },
      {
        name: 'ແທ່ນສາກໄຮ້ສາຍແມ່ເຫຼັກ 3-in-1 AeroCharge',
        nameTh: 'แท่นชาร์จไร้สายแม่เหล็ก 3-in-1 AeroCharge',
        nameEn: 'AeroCharge 3-in-1 Magnetic Dock',
        nameZh: 'AeroCharge 三合一磁吸无线充',
        basePrice: 460000,
        discountPercent: 10,
        soldCount: 680,
        stock: 25,
        promotion: 'ມາໃໝ່ · ສາກມືຖື ໂມງ ແລະ ຫູຟັງພ້ອມກັນ',
        description:
          'ແທ່ນສາກໄຮ້ສາຍແບບພັບໄດ້ ຮອງຮັບ Fast Charge 15W ຊ່ວຍຈັດໂຕະເຮັດວຽກໃຫ້ເປັນລະບຽບ',
        specs: '15W Qi2 Magnetic · ພັບພົກພາໄດ້',
        collectionTags: ['promotion', 'new-arrival'],
        useAltImg: true,
      },
      {
        name: 'ຄີບອດໄຮ້ສາຍປຸ່ມກົມ SoftKey Compact',
        nameTh: 'คีย์บอร์ดไร้สายปุ่มกลม SoftKey Compact',
        nameEn: 'SoftKey Wireless Compact Keyboard',
        nameZh: 'SoftKey 紧凑无线蓝牙键盘',
        basePrice: 520000,
        soldCount: 790,
        stock: 20,
        promotion: 'ສິນຄ້າແນະນຳ · ເຊື່ອມຕໍ່ໄດ້ 3 ອຸປະກອນ',
        description:
          'ຄີບອດ Bluetooth ສຽງກົດນຸ່ມເບົາ ຮອງຮັບທັງ Mac, Windows, iPad ແລະ ມືຖື',
        specs: 'Bluetooth 5.0 + 2.4G · Type-C',
        collectionTags: ['trending', 'new-arrival'],
      },
      {
        name: 'ເມົາສ໌ໄຮ້ສາຍສຽງງຽບ Silent Breeze Mouse',
        nameTh: 'เมาส์ไร้สายเสียงเงียบ Silent Breeze Mouse',
        nameEn: 'Silent Breeze Wireless Mouse',
        nameZh: 'Silent Breeze 静音无线鼠标',
        basePrice: 265000,
        isBuyOneGetOne: true,
        discountPercent: 15,
        soldCount: 1050,
        stock: 50,
        promotion: 'ຊື້ 1 ແຖມ 1 · ຄລິກງຽບບໍ່ລົບກວນ',
        description:
          'ເມົາສ໌ດີໄຊນ໌ໂຄ້ງມົນຮັບກັບອຸ້ງມື ປັບ DPI ໄດ້ 3 ລະດັບ ເຊື່ອມຕໍ່ Bluetooth ແລະ USB',
        specs: '800/1200/1600 DPI · ສຽງຄລິກ < 20dB',
        collectionTags: ['promotion', 'best-seller'],
      },
      {
        name: 'ໂຄມໄຟຕັ້ງໂຕະມິນິມອລ Azure Desk Lamp',
        nameTh: 'โคมไฟตั้งโต๊ะมินิมอล Azure Desk Lamp',
        nameEn: 'Minimalist Cordless Desk Lamp',
        nameZh: 'Azure 极简无线护眼台灯',
        basePrice: 410000,
        discountPercent: 20,
        soldCount: 940,
        stock: 21,
        promotion: 'ໂປຣຫຼຸດ 20% · ຖະໜອມສາຍຕາ CRI≥95',
        description:
          'ໂຄມໄຟ LED ອະລູມິນຽມປັບອົງສາໄດ້ 180 ອົງສາ ໃຫ້ແສງນຸ່ມນວນບໍ່ກະພິບ',
        specs: 'CRI ≥ 95 · 3000K–4500K · ແບັດ 2400mAh',
        collectionTags: ['promotion', 'best-seller'],
        useAltImg: true,
      },
    ],
  },
  {
    codePrefix: 'BAG',
    category: 'bags',
    categoryLabel: 'ກະເປົາ ແລະ ຈັດລະບຽບ',
    images: [
      '/src/assets/images/prod_canvas_tote_1795798107013.jpg',
      '/src/assets/images/prod_linen_pouch_1795798108767.jpg',
    ],
    items: [
      {
        name: 'ກະເປົາຜ້າແຄນວາສອໍແກນິກ Daily Tote',
        nameTh: 'กระเป๋าผ้าแคนวาสออร์แกนิก Daily Tote',
        nameEn: 'Structured Organic Canvas Tote',
        nameZh: 'Daily 有机帆布托特包',
        basePrice: 340000,
        discountPercent: 15,
        soldCount: 1420,
        stock: 32,
        promotion: 'ຂາຍດີສຸດໆ · ຫຼຸດ 15%',
        description:
          'ກະເປົາຜ້າຝ້າຍແຄນວາສທໍໜາ 16 ອອນຊ໌ ຕັ້ງຊົງງາມ ມີຊ່ອງໃສ່ Laptop ແລະ ຊ່ອງແຍກກະຕຸກນ້ຳ',
        specs: 'ຜ້າແຄນວາສ 16 oz · ຊິບປິດປາກກະເປົາ',
        collectionTags: ['promotion', 'best-seller', 'trending'],
      },
      {
        name: 'ກະເປົາສະພາຍຂ້າງກັນນ້ຳ Urban Crossbody',
        nameTh: 'กระเป๋าสะพายข้างกันน้ำ Urban Crossbody',
        nameEn: 'Urban Water-Repellent Crossbody',
        nameZh: 'Urban 防泼水斜挎包',
        basePrice: 380000,
        discountPercent: 10,
        soldCount: 870,
        stock: 26,
        promotion: 'ຫຼຸດ 10% · ໃສ່ iPad & ກະຕຸກນ້ຳໄດ້',
        description:
          'ກະເປົາສະພາຍຂ້າງຜ້າໄນລອນກັນລະອອງນ້ຳ ມີຊ່ອງລັບດ້ານຫຼັງໃສ່ມືຖື ແລະ ພາສປອດ',
        specs: 'ສາຍປັບຄວາມຍາວໄວ · ຊິບ YKK',
        collectionTags: ['promotion', 'trending'],
      },
      {
        name: 'ກະເປົາເປ້ມິນິມອລໄປຮຽນ-ເຮັດວຽກ Cloud Backpack',
        nameTh: 'กระเป๋าเป้มินิมอล Cloud Backpack',
        nameEn: 'Cloud Minimalist Laptop Backpack',
        nameZh: 'Cloud 极简电脑双肩包',
        basePrice: 560000,
        discountPercent: 20,
        soldCount: 1100,
        stock: 17,
        promotion: 'ໂປຣຫຼຸດ 20% · ບຸກັນກະແທກ Laptop',
        description:
          'ກະເປົາເປ້ຊົງມົນມິນິມອລ ບຸຟອງນ້ຳຫຼັງລະບາຍອາກາດ ຊ່ອງຫຼັກກວ້າງ',
        specs: 'ກັນລະອອງນ້ຳ · ນ້ຳໜັກເບົາ 580g',
        collectionTags: ['promotion', 'best-seller'],
      },
      {
        name: 'ເຊັດກະເປົາຈັດລະບຽບ ແລະ ຊອງບັດ Quilted Sky',
        nameTh: 'เซตกระเป๋าจัดระเบียบ Quilted Sky',
        nameEn: 'Quilted Travel Pouch & Cardholder Set',
        nameZh: 'Quilted 旅行收纳袋卡包套装',
        basePrice: 240000,
        isBuyOneGetOne: true,
        discountPercent: 15,
        soldCount: 990,
        stock: 44,
        promotion: 'ຊື້ 1 ແຖມ 1 · ໄດ້ຄົບ 2 ເຊັດ',
        description:
          'ເຊັດຄູ່ກະເປົາຈັດລະບຽບແບບບຸນວມນຸ່ມພ້ອມຊອງໃສ່ບັດ ຜິວກັນນ້ຳ',
        specs: 'ບຸນວມກັນກະແທກ · ຊິບທອງເຫຼືອງ',
        collectionTags: ['promotion', 'trending', 'best-seller'],
        useAltImg: true,
      },
      {
        name: 'ຊອງໃສ່ Laptop ບຸຂົນນຸ່ມ Soft Sleeve',
        nameTh: 'ซองใส่แล็ปท็อปบุขนนุ่ม Soft Sleeve',
        nameEn: 'Soft Fleece Laptop Sleeve',
        nameZh: 'Soft 毛绒防震电脑内胆包',
        basePrice: 220000,
        soldCount: 720,
        stock: 38,
        promotion: 'ມາໃໝ່ · ບຸຂົນນຸ່ມປ້ອງກັນຮອຍຂີດຂ່ວນ',
        description:
          'ຊອງໃສ່ໂນດບຸກ ແລະ ແທັບເລັດ ດ້ານນອກກັນລະອອງນ້ຳ ດ້ານໃນບຸຜ້ານຸ່ມ',
        specs: 'ຊ່ອງໜ້າໃສ່ Mouse & Adapter',
        collectionTags: ['new-arrival'],
        useAltImg: true,
      },
      {
        name: 'ກະເປົາຜ້າພັບໄດ້ພົກພາ Eco Fold Shopper',
        nameTh: 'กระเป๋าผ้าพับได้พกพา Eco Fold Shopper',
        nameEn: 'Eco Fold Pocket Shopper Bag',
        nameZh: 'Eco 便携折叠环保购物袋',
        basePrice: 125000,
        isBuyOneGetOne: true,
        soldCount: 1650,
        stock: 60,
        promotion: 'ຊື້ 1 ແຖມ 1 · ພັບເກັບເທົ່າຝ່າມື',
        description:
          'ຖົງຜ້າຊັອບປິ້ງນ້ຳໜັກເບົາແຕ່ຮັບນ້ຳໜັກໄດ້ເຖິງ 15kg ຊັກໄດ້ແຫ້ງໄວ',
        specs: 'Ripstop Nylon · ຮັບນ້ຳໜັກ 15 kg',
        collectionTags: ['promotion', 'best-seller'],
      },
    ],
  },
  {
    codePrefix: 'HOM',
    category: 'home-living',
    categoryLabel: 'ເຄື່ອງໃຊ້ & ຕົກແຕ່ງເຮືອນ',
    images: [
      '/src/assets/images/prod_aroma_diffuser_1795798106522.jpg',
      '/src/assets/images/prod_desk_lamp_1795798107649.jpg',
    ],
    items: [
      {
        name: 'ເຄື່ອງພົ່ນອະໂຣມ່າແກ້ວຝ້າເຊຣາມິກ Pure Mist',
        nameTh: 'เครื่องพ่นอโรม่าแก้วฝ้าเซรามิก Pure Mist',
        nameEn: 'Frosted Ceramic Aroma Diffuser',
        nameZh: 'Pure Mist 磨砂陶瓷香薰机',
        basePrice: 430000,
        discountPercent: 20,
        soldCount: 1310,
        stock: 25,
        promotion: 'ຫຼຸດ 20% + ແຖມນ້ຳມັນຫອມລະເຫີຍ',
        description:
          'ເຄື່ອງພົ່ນໄອນ້ຳອະໂຣມ່າລະບົບອັລຕຣາໂຊນິກສຽງງຽບພິເສດ ຕັ້ງເວລາປິດອັດຕະໂນມັດໄດ້',
        specs: 'ສຽງງຽບ < 25dB · ຕັດໄຟເມື່ອນ້ຳໝົດ',
        collectionTags: ['promotion', 'best-seller', 'trending'],
      },
      {
        name: 'ທຽນຫອມໄຂຖົ່ວເຫຼືອງກິ່ນ Sea Breeze',
        nameTh: 'เทียนหอมไขถั่วเหลืองกลิ่น Sea Breeze',
        nameEn: 'Soy Wax Scented Candle Jar',
        nameZh: '海风天然大豆蜡香薰蜡烛',
        basePrice: 185000,
        isBuyOneGetOne: true,
        soldCount: 950,
        stock: 40,
        promotion: 'ຊື້ 1 ແຖມ 1 · ກິ່ນຫອມຜ່ອນຄາຍ',
        description:
          'ທຽນຫອມທຳມະຊາດ 100% ຈາກໄຂຖົ່ວເຫຼືອງ ປອດຄວັນດຳ ຊ່ວຍໃຫ້ຜ່ອນຄາຍ ແລະ ຫຼັບສະບາຍ',
        specs: 'ຈູດໄດ້ດົນ 35 ຊົ່ວໂມງ · ແກ້ວຝາໄມ້',
        collectionTags: ['promotion', 'trending', 'best-seller'],
      },
      {
        name: 'ກ້ານໄມ້ຫອມປັບອາກາດ Nordic Reed Diffuser',
        nameTh: 'ก้านไม้หอมปรับอากาศ Nordic Reed Diffuser',
        nameEn: 'Nordic Reed Aroma Diffuser',
        nameZh: '北欧无火藤条香薰瓶',
        basePrice: 225000,
        discountPercent: 15,
        soldCount: 780,
        stock: 30,
        promotion: 'ຫຼຸດ 15% · ກິ່ນຫອມທົນ 60 ວັນ',
        description:
          'ຂວດນ້ຳຫອມກະຈາຍກິ່ນພ້ອມກ້ານໄມ້ໄຟເບີ ຕັ້ງປະດັບຫ້ອງນອນໃຫ້ຫອມສົດຊື່ນ',
        specs: 'ປະລິມານສຸດທິ 150 ml · ກ້ານໄມ້ 6 ກ້ານ',
        collectionTags: ['promotion', 'new-arrival'],
      },
      {
        name: 'ກ່ອງໃສ່ເຈ້ຍທິສຊູ່ເຊຣາມິກ Cloud Tissue Box',
        nameTh: 'กล่องใส่ทิชชู่เซรามิก Cloud Tissue Box',
        nameEn: 'Cloud Ceramic Tissue Holder',
        nameZh: '云朵陶瓷极简纸巾盒',
        basePrice: 195000,
        soldCount: 640,
        stock: 22,
        promotion: 'ມາໃໝ່ · ຕົກແຕ່ງໂຕະຮັບແຂກ',
        description:
          'ກ່ອງໃສ່ທິສຊູ່ດີໄຊນ໌ໂຄ້ງມົນສີພາສເທລ ຜິວເຊຣາມິກເນື້ອດ້ານ ເຊັດລ້າງງ່າຍ',
        specs: 'ໃສ່ທິສຊູ່ກ່ອງມາດຕະຖານໄດ້ທຸກຍີ່ຫໍ້',
        collectionTags: ['new-arrival'],
      },
      {
        name: 'ໂຄມໄຟຫົວຕຽງສຳຜັດປັບແສງ Soft Glow Lamp',
        nameTh: 'โคมไฟหัวเตียงสัมผัสปรับแสง Soft Glow Lamp',
        nameEn: 'Soft Glow Touch Bedside Lamp',
        nameZh: '柔光触控床头小夜灯',
        basePrice: 315000,
        discountPercent: 15,
        soldCount: 1020,
        stock: 34,
        promotion: 'ຂາຍດີ · ແສງອຸ່ນຊ່ວຍໃຫ້ຫຼັບສະບາຍ',
        description:
          'ໂຄມໄຟຫົວຕຽງສຳຜັດປັບຄວາມສະຫວ່າງໄດ້ 3 ລະດັບ ແບັດສາກ Type-C ພົກພາໄດ້',
        specs: 'ແສງ 3000K ອ່ອນໂຍນ · ແບັດ 20 ຊມ.',
        collectionTags: ['promotion', 'best-seller', 'trending'],
        useAltImg: true,
      },
      {
        name: 'ຖາດຈັດລະບຽບເຄື່ອງປະດັບ Linen Valet Tray',
        nameTh: 'ถาดจัดระเบียบเครื่องประดับ Linen Valet Tray',
        nameEn: 'Nordic Valet Organizer Tray',
        nameZh: '北欧首饰钥匙收纳托盘',
        basePrice: 155000,
        isBuyOneGetOne: true,
        discountPercent: 20,
        soldCount: 890,
        stock: 45,
        promotion: 'ຊື້ 1 ແຖມ 1 · ເກັບກະແຈ & ໂມງ',
        description:
          'ຖາດວາງກະແຈ ແຫວນ ໂມງ ແລະ ນ້ຳຫອມ ໜ້າໂຕະແຕ່ງຕົວໃຫ້ເປັນລະບຽບ',
        specs: 'ໜັງ PU ເກຣດພຣີມຽມ · ກັນຮອຍ',
        collectionTags: ['promotion', 'best-seller'],
      },
    ],
  },
];

const EDITION_MODIFIERS = [
  {
    suffixLo: '',
    suffixTh: '',
    suffixEn: '',
    suffixZh: '',
    priceFactor: 1.0,
    extraTags: [] as Array<Exclude<CollectionFilter, 'all'>>,
    colors: ['sky', 'black', 'red', 'white'] as Array<'sky' | 'black' | 'red' | 'white' | 'mint'>,
  },
  {
    suffixLo: ' ຮຸ່ນ Classic',
    suffixTh: ' รุ่น Classic',
    suffixEn: ' Classic Edition',
    suffixZh: ' 经典款',
    priceFactor: 0.9,
    extraTags: ['best-seller'] as Array<Exclude<CollectionFilter, 'all'>>,
    colors: ['black', 'sky', 'red', 'white'] as Array<'sky' | 'black' | 'red' | 'white' | 'mint'>,
  },
  {
    suffixLo: ' ຮຸ່ນ Pro Max',
    suffixTh: ' รุ่น Pro Max',
    suffixEn: ' Pro Max Series',
    suffixZh: ' 升级款',
    priceFactor: 1.2,
    extraTags: ['new-arrival', 'trending'] as Array<Exclude<CollectionFilter, 'all'>>,
    colors: ['red', 'black', 'sky', 'mint'] as Array<'sky' | 'black' | 'red' | 'white' | 'mint'>,
  },
  {
    suffixLo: ' ຊຸດພິເສດ Studio',
    suffixTh: ' ชุดพิเศษ Studio',
    suffixEn: ' Studio Special',
    suffixZh: ' 定制款',
    priceFactor: 1.08,
    extraTags: ['promotion'] as Array<Exclude<CollectionFilter, 'all'>>,
    colors: ['white', 'black', 'red', 'sky'] as Array<'sky' | 'black' | 'red' | 'white' | 'mint'>,
  },
];

function roundKipPrice(val: number): number {
  return Math.max(20000, Math.round(val / 5000) * 5000);
}

const DEFAULT_BRANDS_BY_CATEGORY: Record<Exclude<PresetProductCategory, 'all'>, string[]> = {
  clothing: ['Mini Studio', 'Uniqlo Style', 'MUJI Basic', 'Urban Lao'],
  drinkware: ['Mini Craft', 'LocknLock', 'Stanley Style', 'Kinto'],
  'audio-tech': ['Mini Tech', 'Sony', 'Anker', 'Baseus'],
  bags: ['Mini Carry', 'Herschel Style', 'MUJI', 'Samsonite'],
  'home-living': ['Mini Home', 'MUJI Living', 'IKEA Style', 'Xiaomi Home'],
};

function buildMixedCatalogProducts(): {
  products: Product[];
  removedIds: Set<string>;
} {
  const originalUnique: Product[] = [];
  let serialNum = 1;

  // Single unique pass over original templates (NO duplicate editions!)
  // Base price of every original sample product is halved by 50% cleanly without adding extra promo badges
  const maxItemsInAnyCat = Math.max(...CATALOG_TEMPLATES.map((t) => t.items.length));

  for (let itemIdx = 0; itemIdx < maxItemsInAnyCat; itemIdx++) {
    for (const template of CATALOG_TEMPLATES) {
      const item = template.items[itemIdx];
      if (!item) continue;

      const serial = String(serialNum).padStart(3, '0');
      const sku = `MS-${template.codePrefix}-${serial}`;
      const id = `ms-${template.codePrefix.toLowerCase()}-${serial}`;

      // Halve original sample price by 50% without forcing new promo badges
      const halvedBasePrice = roundKipPrice(item.basePrice * 0.5);
      // Preserve ONLY promotions that already existed explicitly on the product
      const isBuyOneGetOne = Boolean(item.isBuyOneGetOne);
      const discountPercent =
        item.discountPercent && item.discountPercent > 0
          ? item.discountPercent
          : undefined;
      const originalPrice =
        discountPercent && discountPercent > 0
          ? roundKipPrice(halvedBasePrice / (1 - discountPercent / 100))
          : undefined;

      const tagsSet = new Set<Exclude<CollectionFilter, 'all'>>([
        ...item.collectionTags,
      ]);
      if (discountPercent && discountPercent > 0) {
        tagsSet.add('promotion');
      }
      if (isBuyOneGetOne) {
        tagsSet.add('promotion');
      }

      const image = item.useAltImg ? template.images[1] : template.images[0];
      const colorKeys = item.colors || ['sky', 'black', 'red', 'white'];
      const variants: ProductVariant[] = colorKeys.map((key) => ({
        ...COLOR_PRESETS[key],
      }));

      const sizes = getDefaultSizesForCategory(template.category).map((sz) => ({
        ...sz,
        priceDelta: Math.round((sz.priceDelta * 0.5) / 5000) * 5000,
      }));

      const promotionText = isBuyOneGetOne
        ? `ຊື້ 1 ແຖມ 1 · ${item.promotion}`
        : discountPercent && discountPercent > 0
        ? `ຫຼຸດທັນທີ ${discountPercent}% · ${item.promotion}`
        : item.promotion;

      originalUnique.push({
        id,
        sku,
        name: item.name,
        nameTh: item.nameTh,
        nameEn: item.nameEn,
        nameZh: item.nameZh,
        category: template.category,
        categoryLabel: template.categoryLabel,
        price: halvedBasePrice,
        originalPrice,
        discountPercent,
        isBuyOneGetOne,
        soldCount: Math.max(95, item.soldCount),
        collectionTags: Array.from(tagsSet),
        stock: Math.max(8, item.stock),
        promotion: promotionText,
        image,
        storeId: `st-${String(((serialNum - 1) % 36) + 1).padStart(2, '0')}`,
        description: item.description,
        specs: item.specs,
        brandOptions:
          DEFAULT_BRANDS_BY_CATEGORY[
            template.category as Exclude<PresetProductCategory, 'all'>
          ] || DEFAULT_BRANDS_BY_CATEGORY['home-living'],
        variants,
        sizes,
      });

      serialNum++;
    }
  }

  // 50 everyday & electronics products + 57 additional everyday essentials (TV, Phones, Computers, Clothing, Shoes, Jackets, Bedding, Bottles, Kitchen)
  const everyday50 = buildEveryday50Products(
    COLOR_PRESETS,
    getDefaultSizesForCategory
  );
  const everydayExtra57 = buildEverydayExtraProducts(
    COLOR_PRESETS,
    getDefaultSizesForCategory
  );

  // Interleave all 3 catalogs evenly so home feed & store shelves have rich variety across categories without clustering
  const interleaved: Product[] = [];
  const maxLen = Math.max(
    everydayExtra57.length,
    everyday50.length,
    originalUnique.length
  );
  for (let i = 0; i < maxLen; i++) {
    if (everydayExtra57[i]) interleaved.push(everydayExtra57[i]);
    if (everyday50[i]) interleaved.push(everyday50[i]);
    if (originalUnique[i]) interleaved.push(originalUnique[i]);
  }

  // All built-in sample/mock products are removed so only real Admin/User-added products appear.
  // Keeping every sample ID in removedIds automatically filters legacy cached sample items out
  // while preserving 100% of custom/admin-added products.
  return {
    products: [],
    removedIds: new Set(interleaved.map((p) => p.id)),
  };
}

const CATALOG_BUILD = buildMixedCatalogProducts();
export const DEFAULT_PRODUCTS: Product[] = CATALOG_BUILD.products;
export const REMOVED_SAMPLE_PRODUCT_IDS: ReadonlySet<string> = CATALOG_BUILD.removedIds;
