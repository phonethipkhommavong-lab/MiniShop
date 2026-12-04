import type { GamePaymentCustomField, GameTopUpPackage, StoreProfile } from '../types/shop';

export interface SampleGameTopUpRecord {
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
  logoBgClass: string;
  logoImgClass: string;
  gradient: string;
  accentColor: string;
  isCustom?: boolean;
  storeId: string;
  storeName: string;
  storeLogoUrl?: string;
  paused?: boolean;
  customFields?: GamePaymentCustomField[];
  packages: GameTopUpPackage[];
}

export const DEFAULT_GAME_PAYMENT_FIELDS: GamePaymentCustomField[] = [
  {
    id: 'fld-uid',
    key: 'uid',
    label: 'ID ເກມ (UID / Player ID)',
    placeholder: 'ປ້ອນ ID ຕົວລະຄອນໃນເກມ...',
    required: true,
    fieldType: 'text',
  },
  {
    id: 'fld-server',
    key: 'server',
    label: 'ເຊີບເວີ / Zone ID (ຖ້າມີ)',
    placeholder: 'ເຊັ່ນ: Asia, 2041 ຫຼື Global',
    required: false,
    fieldType: 'text',
  },
  {
    id: 'fld-phone',
    key: 'contactPhone',
    label: 'ເບີໂທຕິດຕໍ່ສຳຮອງ',
    placeholder: '020xxxxxxxx',
    required: true,
    fieldType: 'tel',
  },
];

export const SAMPLE_GAME_TOPUP_STORES: StoreProfile[] = [
  {
    id: 'store_game_vip_01',
    name: 'Vientiane Game VIP Top-Up',
    city: {
      lo: 'ນະຄອນຫຼວງວຽງຈັນ',
      th: 'เวียงจันทน์',
      en: 'Vientiane',
      zh: '万象',
    },
    logoUrl: '/assets/aistudio/pngtree-gaming-logo-design-template-png-image_19916122_1d7240aa.png',
    bannerUrl: '/assets/aistudio/images_2c6022ae.jpg',
    shopType: 'game_topup',
    shopCode: 'GAMESHOP-1001',
    promotion: {
      title: 'ເຕີມເກມ VIP ຫຼຸດສູງສຸດ 55% ເຂົ້າທັນທີ',
      discountPercent: 55,
      startDate: '2026-01-01',
      endDate: '2027-12-31',
    },
    gamePaymentConfig: {
      bankId: 'bcel_one',
      bankName: 'BCEL One (ທະນາຄານການຄ້າຕ່າງປະເທດລາວ)',
      accountName: 'VIENTIANE GAME VIP TOPUP',
      accountNumber: '010120001888999',
      qrCodeImageUrl: '',
      countdownMinutes: 15,
      customFields: [
        {
          id: 'vip-uid',
          key: 'uid',
          label: 'UID / Player ID',
          placeholder: 'ປ້ອນເລກ UID ຂອງທ່ານ...',
          required: true,
          fieldType: 'text',
        },
        {
          id: 'vip-server',
          key: 'server',
          label: 'Server / Zone ID',
          placeholder: 'ເຊັ່ນ: Asia / 3021',
          required: true,
          fieldType: 'text',
        },
        {
          id: 'vip-phone',
          key: 'phone',
          label: 'ເບີໂທຕິດຕໍ່ (WhatsApp/ໂທ)',
          placeholder: '020xxxxxxxx',
          required: true,
          fieldType: 'tel',
        },
      ],
    },
  },
  {
    id: 'store_game_pro_02',
    name: 'Lao Pro Arena Top-Up',
    city: {
      lo: 'ຫຼວງພະບາງ',
      th: 'หลวงพระบาง',
      en: 'Luang Prabang',
      zh: '琅勃拉邦',
    },
    logoUrl: '/assets/aistudio/rov_thumnail_1_a0b46e3b.jpg',
    bannerUrl: '/assets/aistudio/images__1__80be37f6.jpg',
    shopType: 'game_topup',
    shopCode: 'GAMESHOP-1002',
    promotion: {
      title: 'ໂປຣແຮງ Arena ຫຼຸດ 50% ທຸກແພັກເກັດ',
      discountPercent: 50,
      startDate: '2026-01-01',
      endDate: '2027-12-31',
    },
    gamePaymentConfig: {
      bankId: 'ldb',
      bankName: 'LDB Trust (ທະນາຄານພັດທະນາລາວ)',
      accountName: 'LAO PRO ARENA GAMING',
      accountNumber: '030210004567890',
      qrCodeImageUrl: '',
      countdownMinutes: 15,
      customFields: [
        {
          id: 'pro-uid',
          key: 'uid',
          label: 'Open ID / Game ID',
          placeholder: 'ປ້ອນ Open ID ຫຼື ໄອດີເກມ...',
          required: true,
          fieldType: 'text',
        },
        {
          id: 'pro-ign',
          key: 'ign',
          label: 'ຊື່ຕົວລະຄອນໃນເກມ (IGN)',
          placeholder: 'ປ້ອນຊື່ຕົວລະຄອນເພື່ອກວດສອບ...',
          required: true,
          fieldType: 'text',
        },
      ],
    },
  },
  {
    id: 'store_game_hub_03',
    name: 'Mekong Diamond Center',
    city: {
      lo: 'ຈຳປາສັກ (ປາກເຊ)',
      th: 'จำปาสัก',
      en: 'Champasak',
      zh: '占巴塞',
    },
    logoUrl: '/assets/aistudio/images__2__25df44e7.jpg',
    bannerUrl: '/assets/aistudio/rov_thumnail_1_a0b46e3b.jpg',
    shopType: 'game_topup',
    shopCode: 'GAMESHOP-1003',
    promotion: {
      title: 'ສູນເຕີມເພັດແມ່ນ້ຳຂອງ ລາຄາສົ່ງ ຫຼຸດສູງສຸດ 52%',
      discountPercent: 52,
      startDate: '2026-01-01',
      endDate: '2027-12-31',
    },
    gamePaymentConfig: {
      bankId: 'jdb',
      bankName: 'JDB Yes (ທະນາຄານຮ່ວມພັດທະນາ)',
      accountName: 'MEKONG DIAMOND CENTER',
      accountNumber: '050880009911223',
      qrCodeImageUrl: '',
      countdownMinutes: 12,
      customFields: [
        {
          id: 'mk-uid',
          key: 'uid',
          label: 'Player UID / Riot ID',
          placeholder: 'ປ້ອນ UID ຫຼື Riot ID#TAG...',
          required: true,
          fieldType: 'text',
        },
        {
          id: 'mk-zone',
          key: 'zone',
          label: 'Zone / Region',
          placeholder: 'ເຊັ່ນ: SEA / TH / Global',
          required: true,
          fieldType: 'text',
        },
        {
          id: 'mk-note',
          key: 'note',
          label: 'ໝາຍເຫດເພີ່ມເຕີມ (ຖ້າມີ)',
          placeholder: 'ເຊັ່ນ: ຕ້ອງການເຂົ້າດ່ວນ...',
          required: false,
          fieldType: 'text',
        },
      ],
    },
  },
];

interface SeedSpec {
  code: string;
  name: string;
  currencyName: string;
  image: string;
  gradient: string;
  accentColor: string;
  regularPrice: number;
  promoPrice: number;
  costPrice: number;
  stock: number;
  amountLabel: string;
  subtitle: string;
  fields: GamePaymentCustomField[];
}

function buildShopItems(
  store: StoreProfile,
  specs: SeedSpec[]
): SampleGameTopUpRecord[] {
  return specs.map((spec, idx) => {
    const discountPct =
      spec.regularPrice > spec.promoPrice
        ? Math.round(((spec.regularPrice - spec.promoPrice) / spec.regularPrice) * 100)
        : 0;
    const midReg = Math.round(spec.regularPrice * 2.4);
    const midPromo = Math.round(spec.promoPrice * 2.3);
    const midCost = Math.round(spec.costPrice * 2.25);
    const bigReg = Math.round(spec.regularPrice * 5);
    const bigPromo = Math.round(spec.promoPrice * 4.7);
    const bigCost = Math.round(spec.costPrice * 4.5);

    return {
      id: `${store.id}-game-${spec.code}-${idx + 1}`,
      name: spec.name,
      currencyName: spec.currencyName,
      discountBadge: discountPct > 0 ? `ຫຼຸດສູງສຸດ ${discountPct}%` : 'ລາຄາພິເສດ',
      headline: `ເຕີມ ${spec.name} · ${spec.amountLabel}`,
      subtitle: spec.subtitle,
      description: `ບໍລິການເຕີມ ${spec.name} ໂດຍຮ້ານ ${store.name} ລະບົບອັດຕະໂນມັດ ປອດໄພ 100% ເຂົ້າໄວພາຍໃນ 1-3 ນາທີ`,
      regularPrice: spec.regularPrice,
      promoPrice: spec.promoPrice,
      stock: spec.stock,
      image: spec.image,
      logoUrl: store.logoUrl,
      logoBgClass: 'bg-slate-900',
      logoImgClass: 'object-cover',
      gradient: spec.gradient,
      accentColor: spec.accentColor,
      storeId: store.id,
      storeName: store.name,
      storeLogoUrl: store.logoUrl,
      customFields: spec.fields,
      packages: [
        {
          id: `${store.id}-${spec.code}-p1`,
          name: `${spec.name} ແພັກເລີ່ມຕົ້ນ`,
          amountLabel: spec.amountLabel,
          costPrice: spec.costPrice,
          price: spec.regularPrice,
          promoPrice: spec.promoPrice,
          promoDetails: discountPct > 0 ? `ຫຼຸດພິເສດ ${discountPct}%` : 'ເຂົ້າທັນທີ',
          stock: spec.stock,
        },
        {
          id: `${store.id}-${spec.code}-p2`,
          name: `${spec.name} ແພັກສຸດຄຸ້ມ`,
          amountLabel: `2.5x ${spec.amountLabel}`,
          costPrice: midCost,
          price: midReg,
          promoPrice: midPromo,
          promoDetails: 'ແຖມໂບນັດ +15%',
          stock: Math.max(25, Math.floor(spec.stock * 0.8)),
        },
        {
          id: `${store.id}-${spec.code}-p3`,
          name: `${spec.name} ແພັກ VIP ໃຫຍ່`,
          amountLabel: `5x ${spec.amountLabel}`,
          costPrice: bigCost,
          price: bigReg,
          promoPrice: bigPromo,
          promoDetails: 'ແຖມໂບນັດ +30% + ບັດ VIP',
          stock: Math.max(20, Math.floor(spec.stock * 0.6)),
        },
      ],
    };
  });
}

const IMG_PUBG = '/assets/aistudio/images_2c6022ae.jpg';
const IMG_MLBB = '/assets/aistudio/images__1__80be37f6.jpg';
const IMG_ROV = '/assets/aistudio/rov_thumnail_1_a0b46e3b.jpg';
const IMG_FF = '/assets/aistudio/images__2__25df44e7.jpg';

const UID_ZONE_FIELDS: GamePaymentCustomField[] = [
  { id: 'f-uid', key: 'uid', label: 'User ID (UID)', placeholder: 'ເຊັ່ນ: 123456789', required: true, fieldType: 'number' },
  { id: 'f-zone', key: 'zoneId', label: 'Zone ID / Server', placeholder: 'ເຊັ່ນ: 2041', required: true, fieldType: 'text' },
  { id: 'f-phone', key: 'phone', label: 'ເບີໂທຕິດຕໍ່', placeholder: '020xxxxxxxx', required: true, fieldType: 'tel' },
];

const UID_ONLY_FIELDS: GamePaymentCustomField[] = [
  { id: 'f-uid', key: 'uid', label: 'Player ID / Open ID', placeholder: 'ປ້ອນ ID ຕົວລະຄອນ...', required: true, fieldType: 'text' },
  { id: 'f-phone', key: 'phone', label: 'ເບີໂທຕິດຕໍ່', placeholder: '020xxxxxxxx', required: true, fieldType: 'tel' },
];

const RIOT_FIELDS: GamePaymentCustomField[] = [
  { id: 'f-riot', key: 'riotId', label: 'Riot ID (ຊື່#TAG)', placeholder: 'ເຊັ່ນ: PlayerLA#8888', required: true, fieldType: 'text' },
  { id: 'f-region', key: 'region', label: 'Server / Region', placeholder: 'ເຊັ່ນ: AP / SEA', required: true, fieldType: 'text' },
];

const SHOP_1_SPECS: SeedSpec[] = [
  { code: 'mlbb-1', name: 'Mobile Legends: Bang Bang', currencyName: 'Diamonds', image: IMG_MLBB, gradient: 'from-[#1E1B4B] via-[#312E81] to-[#0284C7]', accentColor: 'text-cyan-200', regularPrice: 120000, promoPrice: 54000, costPrice: 42000, stock: 80, amountLabel: '257 Diamonds + 28 Bonus', subtitle: 'ເຕີມເພັດ MLBB ໃຊ້ແຕ່ User ID + Zone ID', fields: UID_ZONE_FIELDS },
  { code: 'ff-1', name: 'Garena Free Fire', currencyName: 'Diamonds', image: IMG_FF, gradient: 'from-[#431407] via-[#9A3412] to-[#EA580C]', accentColor: 'text-amber-200', regularPrice: 100000, promoPrice: 48000, costPrice: 38000, stock: 95, amountLabel: '310 Diamonds', subtitle: 'ເຕີມເພັດ Free Fire ເຂົ້າທັນທີພາຍໃນ 30 ວິນາທີ', fields: UID_ONLY_FIELDS },
  { code: 'rov-1', name: 'RoV: Arena of Valor', currencyName: 'Coupons', image: IMG_ROV, gradient: 'from-[#0F172A] via-[#1E3A8A] to-[#0369A1]', accentColor: 'text-sky-200', regularPrice: 140000, promoPrice: 68000, costPrice: 55000, stock: 65, amountLabel: '360 ຄູປອງ', subtitle: 'ເຕີມຄູປອງ RoV ໃຊ້ Open ID ປອດໄພ', fields: UID_ONLY_FIELDS },
  { code: 'pubg-1', name: 'PUBG Mobile', currencyName: 'UC', image: IMG_PUBG, gradient: 'from-[#1C1917] via-[#78350F] to-[#D97706]', accentColor: 'text-amber-200', regularPrice: 150000, promoPrice: 95000, costPrice: 80000, stock: 55, amountLabel: '325 UC + Bonus', subtitle: 'ເຕີມ UC PUBG Mobile ຮອງຮັບ Global & KR', fields: UID_ONLY_FIELDS },
  { code: 'genshin-1', name: 'Genshin Impact', currencyName: 'Genesis Crystals', image: IMG_MLBB, gradient: 'from-[#1E1B4B] via-[#4C1D95] to-[#7C3AED]', accentColor: 'text-violet-200', regularPrice: 220000, promoPrice: 105000, costPrice: 88000, stock: 45, amountLabel: '980 + 110 Crystals', subtitle: 'ເຕີມ Genesis Crystals ຮັບໂບນັດ x2', fields: UID_ZONE_FIELDS },
  { code: 'val-1', name: 'Valorant PC', currencyName: 'VP Points', image: IMG_FF, gradient: 'from-[#450A0A] via-[#991B1B] to-[#DC2626]', accentColor: 'text-rose-200', regularPrice: 180000, promoPrice: 118000, costPrice: 98000, stock: 42, amountLabel: '1,000 VP', subtitle: 'ເຕີມ VP ດ້ວຍ Riot ID ບໍ່ຕ້ອງໃຊ້ລະຫັດຜ່ານ', fields: RIOT_FIELDS },
  { code: 'roblox-1', name: 'Roblox Robux', currencyName: 'Robux', image: IMG_ROV, gradient: 'from-[#0F172A] via-[#0F766E] to-[#14B8A6]', accentColor: 'text-teal-200', regularPrice: 110000, promoPrice: 68000, costPrice: 54000, stock: 70, amountLabel: '400 Robux', subtitle: 'ບັດເຕີມ Robux ແທ້ 100%', fields: UID_ONLY_FIELDS },
  { code: 'codm-1', name: 'Call of Duty: Mobile', currencyName: 'CP', image: IMG_PUBG, gradient: 'from-[#111827] via-[#374151] to-[#0284C7]', accentColor: 'text-sky-200', regularPrice: 130000, promoPrice: 82000, costPrice: 69000, stock: 50, amountLabel: '420 CP', subtitle: 'ເຕີມ CP ໄວ ຮອງຮັບ Garena SEA', fields: UID_ONLY_FIELDS },
  { code: 'hok-1', name: 'Honor of Kings', currencyName: 'Tokens', image: IMG_ROV, gradient: 'from-[#1E293B] via-[#1D4ED8] to-[#3B82F6]', accentColor: 'text-blue-200', regularPrice: 95000, promoPrice: 45000, costPrice: 36000, stock: 60, amountLabel: '240 Tokens', subtitle: 'ເຕີມ Tokens ລາຄາຖືກສຸດໃນລາວ', fields: UID_ONLY_FIELDS },
  { code: 'hsr-1', name: 'Honkai: Star Rail', currencyName: 'Oneiric Shards', image: IMG_MLBB, gradient: 'from-[#172554] via-[#4338CA] to-[#6366F1]', accentColor: 'text-indigo-200', regularPrice: 160000, promoPrice: 104000, costPrice: 89000, stock: 38, amountLabel: '300 Shards + Pass', subtitle: 'ເຕີມ Express Supply Pass & Shards', fields: UID_ZONE_FIELDS },
  { code: 'wr-1', name: 'LoL: Wild Rift', currencyName: 'Wild Cores', image: IMG_ROV, gradient: 'from-[#0C4A6E] via-[#0369A1] to-[#06B6D4]', accentColor: 'text-cyan-200', regularPrice: 145000, promoPrice: 92000, costPrice: 77000, stock: 44, amountLabel: '525 Wild Cores', subtitle: 'ເຕີມ Wild Cores ຜ່ານ Riot ID', fields: RIOT_FIELDS },
  { code: 'coc-1', name: 'Clash of Clans', currencyName: 'Gems', image: IMG_PUBG, gradient: 'from-[#14532D] via-[#15803D] to-[#22C55E]', accentColor: 'text-emerald-200', regularPrice: 115000, promoPrice: 74000, costPrice: 61000, stock: 48, amountLabel: '500 Gems + Gold Pass', subtitle: 'ເຕີມ Gems & Gold Pass ດ້ວຍ Player Tag', fields: UID_ONLY_FIELDS },
  { code: 'steam-1', name: 'Steam Wallet Code', currencyName: 'USD Code', image: IMG_FF, gradient: 'from-[#0F172A] via-[#1E293B] to-[#334155]', accentColor: 'text-slate-200', regularPrice: 240000, promoPrice: 158000, costPrice: 140000, stock: 40, amountLabel: '$10 Steam Wallet', subtitle: 'ຮັບໂຄ້ດ Steam Wallet ທັນທີຫຼັງຊຳລະ', fields: UID_ONLY_FIELDS },
];

const SHOP_2_SPECS: SeedSpec[] = [
  { code: 'rov-2', name: 'RoV Pro Pass & Coupons', currencyName: 'Coupons', image: IMG_ROV, gradient: 'from-[#0F172A] via-[#1E40AF] to-[#0284C7]', accentColor: 'text-sky-200', regularPrice: 200000, promoPrice: 96000, costPrice: 78000, stock: 75, amountLabel: '550 ຄູປອງ VIP', subtitle: 'ໂປຣ Arena ຫຼຸດ 52% ສຳລັບສະມາຊິກໃໝ່', fields: UID_ONLY_FIELDS },
  { code: 'mlbb-2', name: 'MLBB Weekly Diamond Pass', currencyName: 'Diamonds', image: IMG_MLBB, gradient: 'from-[#312E81] via-[#6D28D9] to-[#0284C7]', accentColor: 'text-indigo-200', regularPrice: 90000, promoPrice: 44000, costPrice: 35000, stock: 120, amountLabel: 'Weekly Pass x2', subtitle: 'ບັດເພັດລາຍອາທິດ ຄຸ້ມສຸດໆ', fields: UID_ZONE_FIELDS },
  { code: 'ff-2', name: 'Free Fire Booyah Pass', currencyName: 'Diamonds', image: IMG_FF, gradient: 'from-[#7C2D12] via-[#C2410C] to-[#F97316]', accentColor: 'text-orange-200', regularPrice: 160000, promoPrice: 78000, costPrice: 64000, stock: 68, amountLabel: '520 Diamonds + Pass', subtitle: 'ແພັກ Booyah Pass ຫຼຸດເຄິ່ງລາຄາ', fields: UID_ONLY_FIELDS },
  { code: 'pubg-2', name: 'PUBG Mobile Royale Pass', currencyName: 'UC', image: IMG_PUBG, gradient: 'from-[#292524] via-[#854D0E] to-[#EAB308]', accentColor: 'text-yellow-200', regularPrice: 250000, promoPrice: 160000, costPrice: 138000, stock: 52, amountLabel: '660 UC Royale Pass', subtitle: 'ເຕີມ Royale Pass ທັນໃຈ 24 ຊົ່ວໂມງ', fields: UID_ONLY_FIELDS },
  { code: 'fc-2', name: 'EA Sports FC Mobile', currencyName: 'FC Points', image: IMG_ROV, gradient: 'from-[#064E3B] via-[#047857] to-[#10B981]', accentColor: 'text-emerald-200', regularPrice: 135000, promoPrice: 88000, costPrice: 74000, stock: 46, amountLabel: '500 FC Points', subtitle: 'ເຕີມ FC Points & Star Pass', fields: UID_ONLY_FIELDS },
  { code: 'efootball-2', name: 'eFootball 2026 Coins', currencyName: 'eFootball Coins', image: IMG_MLBB, gradient: 'from-[#1E3A8A] via-[#2563EB] to-[#38BDF8]', accentColor: 'text-sky-200', regularPrice: 170000, promoPrice: 112000, costPrice: 95000, stock: 40, amountLabel: '1,040 Coins', subtitle: 'ເຕີມຫຼຽນ eFootball ປອດໄພ 100%', fields: UID_ONLY_FIELDS },
  { code: 'brawl-2', name: 'Brawl Stars Gems', currencyName: 'Gems', image: IMG_FF, gradient: 'from-[#581C87] via-[#7E22CE] to-[#EC4899]', accentColor: 'text-pink-200', regularPrice: 125000, promoPrice: 79000, costPrice: 66000, stock: 54, amountLabel: '170 Gems + Brawl Pass', subtitle: 'ໃຊ້ Player Tag ເຕີມເຂົ້າທັນທີ', fields: UID_ONLY_FIELDS },
  { code: 'hok-2', name: 'Honor of Kings Star Pack', currencyName: 'Tokens', image: IMG_ROV, gradient: 'from-[#0F172A] via-[#0284C7] to-[#2563EB]', accentColor: 'text-cyan-200', regularPrice: 190000, promoPrice: 92000, costPrice: 76000, stock: 58, amountLabel: '580 Tokens', subtitle: 'ໂປຣຫຼຸດ 51% ພ້ອມໂບນັດ Tokens', fields: UID_ONLY_FIELDS },
  { code: 'val-2', name: 'Valorant Night Market VP', currencyName: 'VP Points', image: IMG_PUBG, gradient: 'from-[#450A0A] via-[#B91C1C] to-[#EF4444]', accentColor: 'text-rose-200', regularPrice: 320000, promoPrice: 205000, costPrice: 180000, stock: 36, amountLabel: '2,050 VP', subtitle: 'ແພັກ Night Market ລາຄາພິເສດ', fields: RIOT_FIELDS },
  { code: 'genshin-2', name: 'Genshin Welkin Moon Pack', currencyName: 'Blessing + Crystals', image: IMG_MLBB, gradient: 'from-[#1E1B4B] via-[#3730A3] to-[#818CF8]', accentColor: 'text-indigo-200', regularPrice: 110000, promoPrice: 72000, costPrice: 60000, stock: 64, amountLabel: 'Welkin Moon + 300 Crystals', subtitle: 'ພອນດວງຈັນ 30 ມື້ ເຂົ້າທັນທີ', fields: UID_ZONE_FIELDS },
  { code: 'codm-2', name: 'CODM Battle Pass CP', currencyName: 'CP', image: IMG_PUBG, gradient: 'from-[#1F2937] via-[#4B5563] to-[#0EA5E9]', accentColor: 'text-sky-200', regularPrice: 185000, promoPrice: 120000, costPrice: 102000, stock: 42, amountLabel: '880 CP', subtitle: 'ແພັກ Battle Pass ຄົບຊຸດ', fields: UID_ONLY_FIELDS },
  { code: 'zzz-2', name: 'Zenless Zone Zero', currencyName: 'Monochromes', image: IMG_FF, gradient: 'from-[#18181B] via-[#3F3F46] to-[#F59E0B]', accentColor: 'text-amber-200', regularPrice: 155000, promoPrice: 99000, costPrice: 84000, stock: 35, amountLabel: '300 Monochromes', subtitle: 'ເຕີມ ZZZ ໃຊ້ UID + Server', fields: UID_ZONE_FIELDS },
];

const SHOP_3_SPECS: SeedSpec[] = [
  { code: 'mlbb-3', name: 'MLBB Mega Diamond Box', currencyName: 'Diamonds', image: IMG_MLBB, gradient: 'from-[#0F172A] via-[#1D4ED8] to-[#06B6D4]', accentColor: 'text-cyan-200', regularPrice: 280000, promoPrice: 132000, costPrice: 110000, stock: 90, amountLabel: '706 Diamonds', subtitle: 'ເພັດລາຄາສົ່ງແມ່ນ້ຳຂອງ ຫຼຸດ 53%', fields: UID_ZONE_FIELDS },
  { code: 'ff-3', name: 'Free Fire Super Diamond', currencyName: 'Diamonds', image: IMG_FF, gradient: 'from-[#7C2D12] via-[#B45309] to-[#F59E0B]', accentColor: 'text-amber-200', regularPrice: 220000, promoPrice: 105000, costPrice: 88000, stock: 85, amountLabel: '1,060 Diamonds', subtitle: 'ແພັກໃຫຍ່ສຸດຄຸ້ມ ຫຼຸດ 52%', fields: UID_ONLY_FIELDS },
  { code: 'pubg-3', name: 'PUBG Mobile UC Pro', currencyName: 'UC', image: IMG_PUBG, gradient: 'from-[#1C1917] via-[#92400E] to-[#F59E0B]', accentColor: 'text-amber-200', regularPrice: 400000, promoPrice: 255000, costPrice: 220000, stock: 48, amountLabel: '1,800 UC', subtitle: 'ເຕີມ UC ຈຳນວນຫຼາຍ ລາຄາພິເສດ', fields: UID_ONLY_FIELDS },
  { code: 'rov-3', name: 'RoV Skin Collector Pack', currencyName: 'Coupons', image: IMG_ROV, gradient: 'from-[#0C4A6E] via-[#1E3A8A] to-[#6366F1]', accentColor: 'text-sky-200', regularPrice: 310000, promoPrice: 148000, costPrice: 125000, stock: 62, amountLabel: '900 ຄູປອງ', subtitle: 'ສຳລັບຊື້ Skin Evo & Supreme', fields: UID_ONLY_FIELDS },
  { code: 'roblox-3', name: 'Roblox Gift Pack 800', currencyName: 'Robux', image: IMG_MLBB, gradient: 'from-[#064E3B] via-[#0F766E] to-[#0EA5E9]', accentColor: 'text-teal-200', regularPrice: 210000, promoPrice: 135000, costPrice: 112000, stock: 55, amountLabel: '800 Robux', subtitle: 'ແພັກ Robux ຍອດນິຍົມ', fields: UID_ONLY_FIELDS },
  { code: 'genshin-3', name: 'Genshin Crystal Vault', currencyName: 'Genesis Crystals', image: IMG_ROV, gradient: 'from-[#1E1B4B] via-[#5B21B6] to-[#A855F7]', accentColor: 'text-purple-200', regularPrice: 460000, promoPrice: 295000, costPrice: 255000, stock: 34, amountLabel: '1,980 + 260 Crystals', subtitle: 'ເຕີມເພື່ອກົດຕູ້ 5 ດາວ', fields: UID_ZONE_FIELDS },
  { code: 'val-3', name: 'Valorant Bundle VP', currencyName: 'VP Points', image: IMG_FF, gradient: 'from-[#450A0A] via-[#991B1B] to-[#F43F5E]', accentColor: 'text-rose-200', regularPrice: 520000, promoPrice: 335000, costPrice: 290000, stock: 32, amountLabel: '3,650 VP', subtitle: 'ແພັກຊື້ Bundle ປືນໃໝ່', fields: RIOT_FIELDS },
  { code: 'hsr-3', name: 'Honkai Star Rail Mega', currencyName: 'Oneiric Shards', image: IMG_MLBB, gradient: 'from-[#0F172A] via-[#312E81] to-[#3B82F6]', accentColor: 'text-indigo-200', regularPrice: 340000, promoPrice: 220000, costPrice: 188000, stock: 38, amountLabel: '980 Shards', subtitle: 'ເຕີມໄວ ປອດໄພ ບໍ່ມີຣີຟັນ', fields: UID_ZONE_FIELDS },
  { code: 'hok-3', name: 'Honor of Kings VIP Tokens', currencyName: 'Tokens', image: IMG_ROV, gradient: 'from-[#172554] via-[#1D4ED8] to-[#0EA5E9]', accentColor: 'text-sky-200', regularPrice: 260000, promoPrice: 125000, costPrice: 102000, stock: 66, amountLabel: '1,245 Tokens', subtitle: 'ຫຼຸດສູງສຸດ 52% ຈາກ Mekong Center', fields: UID_ONLY_FIELDS },
  { code: 'wr-3', name: 'Wild Rift Skin Cores', currencyName: 'Wild Cores', image: IMG_PUBG, gradient: 'from-[#0C4A6E] via-[#0284C7] to-[#22D3EE]', accentColor: 'text-cyan-200', regularPrice: 245000, promoPrice: 158000, costPrice: 135000, stock: 45, amountLabel: '1,000 Wild Cores', subtitle: 'ເຕີມ Wild Cores ເຂົ້າທັນທີ', fields: RIOT_FIELDS },
  { code: 'bloodstrike-3', name: 'Blood Strike Gold', currencyName: 'Gold', image: IMG_FF, gradient: 'from-[#450A0A] via-[#7F1D1D] to-[#EA580C]', accentColor: 'text-orange-200', regularPrice: 120000, promoPrice: 76000, costPrice: 63000, stock: 50, amountLabel: '520 Gold', subtitle: 'ເຕີມທອງ Blood Strike ໃຊ້ UID', fields: UID_ONLY_FIELDS },
  { code: 'wuthering-3', name: 'Wuthering Waves Lunites', currencyName: 'Lunites', image: IMG_MLBB, gradient: 'from-[#0F172A] via-[#0369A1] to-[#14B8A6]', accentColor: 'text-teal-200', regularPrice: 195000, promoPrice: 126000, costPrice: 105000, stock: 40, amountLabel: '980 Lunites', subtitle: 'ເຕີມ Lunites & Lunite Subscription', fields: UID_ZONE_FIELDS },
];

export const SAMPLE_GAME_TOPUP_ITEMS: SampleGameTopUpRecord[] = [
  ...buildShopItems(SAMPLE_GAME_TOPUP_STORES[0], SHOP_1_SPECS),
  ...buildShopItems(SAMPLE_GAME_TOPUP_STORES[1], SHOP_2_SPECS),
  ...buildShopItems(SAMPLE_GAME_TOPUP_STORES[2], SHOP_3_SPECS),
];
