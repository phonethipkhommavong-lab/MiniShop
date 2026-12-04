import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  Gamepad2,
  Gem,
  ImagePlus,
  Lock,
  Package,
  Phone,
  Plus,
  PowerOff,
  QrCode,
  RefreshCw,
  Save,
  Sparkles,
  Store,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  GamePaymentCustomField,
  GameTopUpPackage,
  StoreChangeFieldKey,
  StoreChangeRequestRecord,
  StoreProfile,
} from '../../types/shop';
import { GameTopUpItem } from '../GameTopUpBanner';
import { LOGO_GAMING_CATEGORY_URL } from '../../data/brandLogos';
import { useCurrency } from '../../context/CurrencyContext';
import { fetchGeneratedShopCode } from '../../services/adminAuthService';
import { StoreLogoAvatar } from '../StoreLogoAvatar';
import { DEFAULT_GAME_PAYMENT_FIELDS } from '../../data/gameTopUpSamples';
import { AdminPasswordConfirmModal } from './AdminPasswordConfirmModal';
import {
  processLogoFileToTransparentDataUrl,
  processStoreBannerFileToDataUrl,
  STORE_BANNER_GUIDE_TH,
} from '../../utils/safeImage';
import {
  StoreChangeRequestsModal,
  StoreClosureRequestModal,
  StorePendingClockButton,
} from './StoreChangeRequestsModal';

interface AdminGameTopUpTabProps {
  language: AppLanguage;
  gameTopUps: GameTopUpItem[];
  stores?: StoreProfile[];
  onSaveStore?: (store: StoreProfile) => void;
  onDeleteStore?: (storeId: string) => void;
  onSaveGameTopUp: (game: GameTopUpItem) => void;
  onDeleteGameTopUp: (gameId: string) => void;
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

const GRADIENT_PRESETS = [
  {
    label: 'ຟ້ານ້ຳເງິນ',
    value: 'from-[#0F172A] via-[#1E3A8A] to-[#0284C7]',
    accent: 'text-cyan-200',
  },
  {
    label: 'ຟ້າຂຽວ',
    value: 'from-[#1E293B] via-[#0F766E] to-[#0284C7]',
    accent: 'text-emerald-200',
  },
  {
    label: 'ມ່ວງນ້ຳເງິນ',
    value: 'from-[#0C4A6E] via-[#1D4ED8] to-[#4F46E5]',
    accent: 'text-sky-200',
  },
  {
    label: 'ສົ້ມໄຟ',
    value: 'from-[#311042] via-[#7C2D12] to-[#EA580C]',
    accent: 'text-amber-200',
  },
];

function compressImageFile(
  file: File,
  maxWidth: number,
  maxHeight: number,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ບໍ່ສາມາດອ່ານໄຟລ໌ຮູບພາບໄດ້'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('ຮູບພາບບໍ່ຖືກຕ້ອງ'));
      img.onload = () => {
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const compressed = canvas.toDataURL(outputType, quality);
        resolve(compressed);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function generateLocalGameShopCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `GAMESHOP-${num}`;
}

export const AdminGameTopUpTab: React.FC<AdminGameTopUpTabProps> = ({
  gameTopUps,
  stores = [],
  onSaveStore,
  onDeleteStore,
  onSaveGameTopUp,
  onDeleteGameTopUp,
  storeChangeRequests = [],
  onSubmitStoreChangeRequest,
  isShopOwnerView = false,
  scopedStoreId,
}) => {
  const { formatPrice } = useCurrency();

  // Dedicated Game Top-Up Stores (strictly separated from general stores)
  const gameTopUpStores = useMemo(() => {
    const filtered = stores.filter((s) => s.shopType === 'game_topup');
    if (isShopOwnerView && scopedStoreId) {
      return filtered.filter((s) => s.id === scopedStoreId);
    }
    return filtered;
  }, [stores, isShopOwnerView, scopedStoreId]);

  const visibleGameTopUps = useMemo(() => {
    if (isShopOwnerView && scopedStoreId) {
      return gameTopUps.filter((g) => g.storeId === scopedStoreId);
    }
    return gameTopUps;
  }, [gameTopUps, isShopOwnerView, scopedStoreId]);

  // =========================================================================
  // SECTION 1: Dedicated Game Top-Up Shop Creation & Management
  // =========================================================================
  const [editingShopId, setEditingShopId] = useState<string | null>(null);
  const [shopCode, setShopCode] = useState<string>('');
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [shopName, setShopName] = useState('');
  const [shopPhone, setShopPhone] = useState('');
  const [shopCity, setShopCity] = useState('ນະຄອນຫຼວງວຽງຈັນ');
  const [shopLogoUrl, setShopLogoUrl] = useState('');
  const [shopBannerUrl, setShopBannerUrl] = useState('');
  const [showChangeRequestsModal, setShowChangeRequestsModal] = useState(false);
  const [showClosureModal, setShowClosureModal] = useState(false);
  const [submittingChangeRequest, setSubmittingChangeRequest] = useState(false);
  const [shopFeedback, setShopFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const shopLogoInputRef = useRef<HTMLInputElement | null>(null);
  const shopBannerInputRef = useRef<HTMLInputElement | null>(null);

  const ownShopRequests = useMemo(() => {
    const targetId = isShopOwnerView ? scopedStoreId : editingShopId;
    return targetId
      ? storeChangeRequests.filter((r) => r.storeId === targetId)
      : [];
  }, [storeChangeRequests, isShopOwnerView, scopedStoreId, editingShopId]);

  const loadAutoShopCode = async () => {
    setIsGeneratingCode(true);
    try {
      const code = await fetchGeneratedShopCode('game_topup');
      setShopCode(code);
    } catch {
      setShopCode(generateLocalGameShopCode());
    } finally {
      setIsGeneratingCode(false);
    }
  };

  // Auto-generate GAMESHOP-XXXX on mount (Admin) or load owner's shop profile
  useEffect(() => {
    if (isShopOwnerView && scopedStoreId) {
      const ownShop = stores.find((s) => s.id === scopedStoreId);
      if (ownShop) {
        setEditingShopId(ownShop.id);
        setShopCode(ownShop.shopCode || generateLocalGameShopCode());
        setShopName(ownShop.name);
        setShopPhone(ownShop.phone || '');
        setShopCity(ownShop.city?.lo || 'ນະຄອນຫຼວງວຽງຈັນ');
        setShopLogoUrl(ownShop.logoUrl || '');
        setShopBannerUrl(ownShop.bannerUrl || '');
      }
      return;
    }
    if (!editingShopId && !shopCode) {
      void loadAutoShopCode();
    }
  }, [isShopOwnerView, scopedStoreId, stores]);

  // Dedicated Game Top-Up Payment & Custom Fields Configurator per Game Shop
  const [payBankName, setPayBankName] = useState('BCEL One');
  const [payAccountName, setPayAccountName] = useState('');
  const [payAccountNumber, setPayAccountNumber] = useState('');
  const [payQrUrl, setPayQrUrl] = useState('');
  const [payCountdownMinutes, setPayCountdownMinutes] = useState('15');
  const [payCustomFields, setPayCustomFields] = useState<GamePaymentCustomField[]>(
    DEFAULT_GAME_PAYMENT_FIELDS
  );
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldPlaceholder, setNewFieldPlaceholder] = useState('');
  const [newFieldRequired, setNewFieldRequired] = useState(true);
  const [selectedGameIdsBulk, setSelectedGameIdsBulk] = useState<string[]>([]);
  const [passwordModalConfig, setPasswordModalConfig] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirmed: () => void;
  } | null>(null);
  const [shopFieldErrors, setShopFieldErrors] = useState<Record<string, string>>({});
  const [gameFieldErrors, setGameFieldErrors] = useState<Record<string, string>>({});
  const payQrInputRef = useRef<HTMLInputElement | null>(null);

  const resetShopForm = () => {
    if (isShopOwnerView) return;
    setEditingShopId(null);
    setShopName('');
    setShopPhone('');
    setShopCity('ນະຄອນຫຼວງວຽງຈັນ');
    setShopLogoUrl('');
    setShopBannerUrl('');
    setPayBankName('BCEL One');
    setPayAccountName('');
    setPayAccountNumber('');
    setPayQrUrl('');
    setPayCountdownMinutes('15');
    setPayCustomFields(DEFAULT_GAME_PAYMENT_FIELDS);
    setShopFieldErrors({});
    setShopFeedback(null);
    void loadAutoShopCode();
  };

  const handleLoadShopForEdit = (shop: StoreProfile) => {
    setEditingShopId(shop.id);
    setShopCode(shop.shopCode || generateLocalGameShopCode());
    setShopName(shop.name);
    setShopPhone(shop.phone || '');
    setShopCity(shop.city?.lo || 'ນະຄອນຫຼວງວຽງຈັນ');
    setShopLogoUrl(shop.logoUrl || '');
    setShopBannerUrl(shop.bannerUrl || '');
    const cfg = shop.gamePaymentConfig;
    setPayBankName(cfg?.bankName || 'BCEL One');
    setPayAccountName(cfg?.accountName || '');
    setPayAccountNumber(cfg?.accountNumber || '');
    setPayQrUrl(cfg?.qrCodeImageUrl || '');
    setPayCountdownMinutes(String(cfg?.countdownMinutes || 15));
    setPayCustomFields(
      cfg?.customFields && cfg.customFields.length > 0
        ? cfg.customFields
        : DEFAULT_GAME_PAYMENT_FIELDS
    );
    setShopFieldErrors({});
    setShopFeedback(null);
  };

  const handleUploadShopMedia = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'logo' | 'banner'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setShopFeedback({
        type: 'error',
        message: 'ກະລຸນາເລືອກໄຟລ໌ຮູບພາບເທົ່ານັ້ນ',
      });
      return;
    }
    setIsProcessingImg(true);
    setShopFeedback(null);
    try {
      if (target === 'logo') {
        const transparentLogo = await processLogoFileToTransparentDataUrl(file, 420);
        setShopLogoUrl(transparentLogo);
      } else {
        const processed = await processStoreBannerFileToDataUrl(file);
        setShopBannerUrl(processed.dataUrl);
      }
    } catch (err) {
      setShopFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'ອັບໂຫຼດຮູບພາບບໍ່ສຳເລັດ ກະລຸນາລອງໃໝ່',
      });
    } finally {
      setIsProcessingImg(false);
      if (target === 'logo' && shopLogoInputRef.current)
        shopLogoInputRef.current.value = '';
      if (target === 'banner' && shopBannerInputRef.current)
        shopBannerInputRef.current.value = '';
    }
  };

  const handleSaveGameShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveStore) return;
    setShopFeedback(null);

    const trimmedName = shopName.trim();
    if (!trimmedName) {
      setShopFieldErrors({ shopName: 'ກະລຸນາປ້ອນຊື່ຮ້ານເຕີມເກມ' });
      setShopFeedback({
        type: 'error',
        message: 'ກະລຸນາປ້ອນຊື່ຮ້ານເຕີມເກມ',
      });
      return;
    }
    setShopFieldErrors({});

    const existing = editingShopId
      ? stores.find((s) => s.id === editingShopId)
      : undefined;
    const finalShopCode =
      existing?.shopCode || shopCode || generateLocalGameShopCode();
    const cityLabel = shopCity.trim() || 'ນະຄອນຫຼວງວຽງຈັນ';
    const nextPaymentConfig = {
      bankId: existing?.gamePaymentConfig?.bankId || ('bcel_one' as const),
      bankName: payBankName.trim() || 'BCEL One',
      accountName: payAccountName.trim() || trimmedName.toUpperCase(),
      accountNumber: payAccountNumber.replace(/[^0-9\s-]/g, '').trim(),
      qrCodeImageUrl: payQrUrl.trim(),
      countdownMinutes: Math.max(3, Math.min(60, Number(payCountdownMinutes) || 15)),
      customFields:
        payCustomFields.length > 0 ? payCustomFields : DEFAULT_GAME_PAYMENT_FIELDS,
      updatedAt: new Date().toLocaleString('lo-LA'),
    };

    // Shop Owner: submit critical fields (name, phone, logoUrl, bannerUrl) for Admin approval
    if (isShopOwnerView && existing && onSubmitStoreChangeRequest) {
      const criticalChanges: Array<{
        field: StoreChangeFieldKey;
        newValue?: string;
      }> = [];
      if (trimmedName !== existing.name.trim()) {
        criticalChanges.push({ field: 'name', newValue: trimmedName });
      }
      if (shopPhone.trim() !== (existing.phone || '').trim() && shopPhone.trim()) {
        criticalChanges.push({ field: 'phone', newValue: shopPhone.trim() });
      }
      if (shopLogoUrl.trim() !== (existing.logoUrl || '').trim() && shopLogoUrl.trim()) {
        criticalChanges.push({ field: 'logoUrl', newValue: shopLogoUrl.trim() });
      }
      if (shopBannerUrl.trim() !== (existing.bannerUrl || '').trim() && shopBannerUrl.trim()) {
        criticalChanges.push({ field: 'bannerUrl', newValue: shopBannerUrl.trim() });
      }

      // Always save non-critical payment/city settings immediately
      onSaveStore({
        ...existing,
        city: {
          lo: cityLabel,
          th: cityLabel,
          en: cityLabel,
          zh: cityLabel,
        },
        gamePaymentConfig: nextPaymentConfig,
      });

      if (criticalChanges.length > 0) {
        setSubmittingChangeRequest(true);
        try {
          await onSubmitStoreChangeRequest({
            storeId: existing.id,
            changes: criticalChanges,
          });
          setShopName(existing.name);
          setShopPhone(existing.phone || '');
          setShopLogoUrl(existing.logoUrl || '');
          setShopBannerUrl(existing.bannerUrl || '');
          setShopFeedback({
            type: 'success',
            message: `ส่งคำขอแก้ไขข้อมูลสำคัญ ${criticalChanges.length} รายการให้แอดมินตรวจสอบแล้ว (คลิกไอคอนนาฬิกาด้านบนขวาเพื่อดูสถานะ)`,
          });
        } catch (err) {
          setShopFeedback({
            type: 'error',
            message:
              err instanceof Error
                ? err.message
                : 'ไม่สามารถส่งคำขอเปลี่ยนแปลงข้อมูลได้ กรุณาลองใหม่',
          });
        } finally {
          setSubmittingChangeRequest(false);
        }
        return;
      }

      setShopFeedback({
        type: 'success',
        message: `บันทึกการตั้งค่าการชำระเงินร้าน "${existing.name}" เรียบร้อยแล้ว`,
      });
      return;
    }

    const record: StoreProfile = {
      id: existing?.id || `store_game_${Date.now().toString(36)}`,
      name: trimmedName,
      phone: shopPhone.trim() || undefined,
      shopType: 'game_topup',
      shopCode: finalShopCode,
      logoUrl: shopLogoUrl.trim() || undefined,
      bannerUrl: shopBannerUrl.trim() || undefined,
      city: {
        lo: cityLabel,
        th: cityLabel,
        en: cityLabel,
        zh: cityLabel,
      },
      promotion: existing?.promotion,
      gamePaymentConfig: nextPaymentConfig,
      isCustom: true,
    };

    onSaveStore(record);
    setSelectedStoreId(record.id);
    setShopFeedback({
      type: 'success',
      message: existing
        ? `ອັບເດດຮ້ານເຕີມເກມ & ການຕັ້ງຄ່າຊຳລະເງິນ "${trimmedName}" (${finalShopCode}) ຮຽບຮ້ອຍແລ້ວ`
        : `ສ້າງຮ້ານເຕີມເກມ "${trimmedName}" (${finalShopCode}) ສຳເລັດແລ້ວ`,
    });
    if (!isShopOwnerView) {
      resetShopForm();
    }
  };

  const handleSubmitGameShopClosure = async (reason: string) => {
    const targetId = isShopOwnerView ? scopedStoreId : editingShopId;
    if (!targetId || !onSubmitStoreChangeRequest) return;
    setSubmittingChangeRequest(true);
    try {
      await onSubmitStoreChangeRequest({
        storeId: targetId,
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
      setShopFeedback({
        type: 'success',
        message:
          'ส่งคำขอยกเลิกการเปิดร้านให้แอดมินตรวจสอบแล้ว (คลิกไอคอนนาฬิกาด้านบนขวาเพื่อติดตามสถานะ)',
      });
    } catch (err) {
      setShopFeedback({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'ไม่สามารถส่งคำขอปิดร้านได้',
      });
    } finally {
      setSubmittingChangeRequest(false);
    }
  };

  // =========================================================================
  // SECTION 2: Game Top-Up Products & Multi-Package Builder (Isolated)
  // =========================================================================
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedStoreId, setSelectedStoreId] = useState<string>(
    scopedStoreId || ''
  );
  const [name, setName] = useState('');
  const [currencyName, setCurrencyName] = useState('ເພັດ (Diamonds)');
  const [logoUrl, setLogoUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [description, setDescription] = useState('');
  const [regularPrice, setRegularPrice] = useState('');
  const [promoPrice, setPromoPrice] = useState('');
  const [stock, setStock] = useState('100');
  const [gradientIndex, setGradientIndex] = useState(0);
  const [packages, setPackages] = useState<GameTopUpPackage[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isProcessingImg, setIsProcessingImg] = useState(false);

  // New Package inline inputs
  const [pkgName, setPkgName] = useState('');
  const [pkgAmount, setPkgAmount] = useState('');
  const [pkgCostPrice, setPkgCostPrice] = useState('');
  const [pkgPrice, setPkgPrice] = useState('');
  const [pkgPromoPrice, setPkgPromoPrice] = useState('');
  const [pkgPromoDetails, setPkgPromoDetails] = useState('');
  const [pkgImageUrl, setPkgImageUrl] = useState('');

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const bannerInputRef = useRef<HTMLInputElement | null>(null);
  const pkgImageInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isShopOwnerView && scopedStoreId) {
      setSelectedStoreId(scopedStoreId);
    } else if (!selectedStoreId && gameTopUpStores.length > 0) {
      setSelectedStoreId(gameTopUpStores[0].id);
    }
  }, [isShopOwnerView, scopedStoreId, gameTopUpStores, selectedStoreId]);

  const resetForm = () => {
    setEditingId(null);
    setSelectedStoreId(
      isShopOwnerView && scopedStoreId
        ? scopedStoreId
        : gameTopUpStores[0]?.id || ''
    );
    setName('');
    setCurrencyName('ເພັດ (Diamonds)');
    setLogoUrl('');
    setBannerUrl('');
    setDescription('');
    setRegularPrice('');
    setPromoPrice('');
    setStock('100');
    setGradientIndex(0);
    setPackages([]);
    setPkgName('');
    setPkgAmount('');
    setPkgCostPrice('');
    setPkgPrice('');
    setPkgPromoPrice('');
    setPkgPromoDetails('');
    setPkgImageUrl('');
    setGameFieldErrors({});
    setErrorMsg(null);
  };

  const handleLoadForEdit = (game: GameTopUpItem) => {
    setEditingId(game.id);
    setSelectedStoreId(
      isShopOwnerView && scopedStoreId ? scopedStoreId : game.storeId || ''
    );
    setName(game.name);
    setCurrencyName(game.currencyName || 'ເພັດ / ຄູປອງ');
    setLogoUrl(game.logoUrl || '');
    setBannerUrl(game.image || '');
    setDescription(game.description || game.subtitle || '');
    setRegularPrice(
      typeof game.regularPrice === 'number' && game.regularPrice > 0
        ? String(game.regularPrice)
        : ''
    );
    setPromoPrice(
      typeof game.promoPrice === 'number' && game.promoPrice > 0
        ? String(game.promoPrice)
        : ''
    );
    setStock(typeof game.stock === 'number' ? String(game.stock) : '100');
    const matchedIdx = GRADIENT_PRESETS.findIndex(
      (p) => p.value === game.gradient
    );
    setGradientIndex(matchedIdx >= 0 ? matchedIdx : 0);
    setPackages(Array.isArray(game.packages) ? game.packages : []);
    setErrorMsg(null);
    setSuccessMsg(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('ກະລຸນາເລືອກໄຟລ໌ຮູບພາບສຳລັບໂລໂກ້ເກມ');
      return;
    }
    setIsProcessingImg(true);
    setErrorMsg(null);
    try {
      const transparentLogo = await processLogoFileToTransparentDataUrl(file, 420);
      setLogoUrl(transparentLogo);
    } catch {
      setErrorMsg('ອັບໂຫຼດໂລໂກ້ບໍ່ສຳເລັດ ກະລຸນາລອງໃໝ່');
    } finally {
      setIsProcessingImg(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleUploadBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('ກະລຸນາເລືອກໄຟລ໌ຮູບພາບສຳລັບຮູບສິນຄ້າ/ແບນເນີ');
      return;
    }
    setIsProcessingImg(true);
    setErrorMsg(null);
    try {
      const compressed = await compressImageFile(file, 1280, 720, 0.82);
      setBannerUrl(compressed);
    } catch {
      setErrorMsg('ອັບໂຫຼດຮູບພາບບໍ່ສຳເລັດ ກະລຸນາລອງໃໝ່');
    } finally {
      setIsProcessingImg(false);
      if (bannerInputRef.current) bannerInputRef.current.value = '';
    }
  };

  const handleUploadPackageImage = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('ກະລຸນາເລືອກໄຟລ໌ຮູບພາບສຳລັບແພັກເກັດ');
      return;
    }
    setIsProcessingImg(true);
    setErrorMsg(null);
    try {
      const compressed = await compressImageFile(file, 480, 480, 0.85);
      setPkgImageUrl(compressed);
    } catch {
      setErrorMsg('ອັບໂຫຼດຮູບແພັກເກັດບໍ່ສຳເລັດ ກະລຸນາລອງໃໝ່');
    } finally {
      setIsProcessingImg(false);
      if (pkgImageInputRef.current) pkgImageInputRef.current.value = '';
    }
  };

  const handleAddPackage = () => {
    setErrorMsg(null);
    const trimmedPkgName = pkgName.trim();
    const trimmedAmount = pkgAmount.trim();
    const costNum = Math.max(0, Math.round(Number(pkgCostPrice) || 0));
    const priceNum = Math.max(0, Math.round(Number(pkgPrice) || 0));
    const promoNum = Math.max(0, Math.round(Number(pkgPromoPrice) || 0));

    if (!trimmedPkgName && !trimmedAmount) {
      setErrorMsg('ກະລຸນາປ້ອນຊື່ແພັກເກັດ ຫຼື ຈຳນວນເພັດ/ຄູປອງ');
      return;
    }
    if (priceNum <= 0 && promoNum <= 0) {
      setErrorMsg('ກະລຸນາປ້ອນລາຄາແພັກເກັດ (ກີບ)');
      return;
    }

    const newPkg: GameTopUpPackage = {
      id: `pkg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedPkgName || trimmedAmount,
      amountLabel: trimmedAmount || trimmedPkgName,
      costPrice: costNum > 0 ? costNum : undefined,
      price: priceNum > 0 ? priceNum : promoNum,
      promoPrice:
        promoNum > 0 && promoNum < (priceNum > 0 ? priceNum : promoNum)
          ? promoNum
          : undefined,
      promoDetails: pkgPromoDetails.trim() || undefined,
      imageUrl: pkgImageUrl.trim() || logoUrl.trim() || undefined,
    };

    setPackages((prev) => [...prev, newPkg]);
    setPkgName('');
    setPkgAmount('');
    setPkgCostPrice('');
    setPkgPrice('');
    setPkgPromoPrice('');
    setPkgPromoDetails('');
    setPkgImageUrl('');
  };

  const handleRemovePackage = (pkgId: string) => {
    setPackages((prev) => prev.filter((p) => p.id !== pkgId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedName = name.trim();
    const trimmedDesc = description.trim();
    const linkedStoreId =
      isShopOwnerView && scopedStoreId ? scopedStoreId : selectedStoreId || undefined;
    const linkedStore = linkedStoreId
      ? stores.find((s) => s.id === linkedStoreId)
      : undefined;

    // Derive price automatically from cheapest package if main price fields are left empty
    const lowestPkgPrice =
      packages.length > 0
        ? Math.min(
            ...packages.map((p) =>
              p.promoPrice && p.promoPrice > 0 ? p.promoPrice : p.price
            )
          )
        : 0;
    const regPriceNum = Math.max(
      0,
      Math.round(Number(regularPrice) || lowestPkgPrice || 0)
    );
    const promoPriceNum = Math.max(0, Math.round(Number(promoPrice) || 0));
    const stockNum = Math.max(0, Math.round(Number(stock) || 0));

    const nextErrors: Record<string, string> = {};
    if (!trimmedName) {
      nextErrors.name = 'ກະລຸນາປ້ອນຊື່ເກມ ຫຼື ຊື່ສິນຄ້າເຕີມເກມ';
    }

    const effectiveBanner =
      bannerUrl.trim() || linkedStore?.bannerUrl || logoUrl.trim();
    if (!effectiveBanner) {
      nextErrors.bannerUrl = 'ກະລຸນາອັບໂຫຼດຮູບພາບສິນຄ້າ ຫຼື ພາບພື້ນຫຼັງແບນເນີ';
    }
    if (regPriceNum <= 0 && promoPriceNum <= 0) {
      nextErrors.regularPrice = 'ກະລຸນາປ້ອນລາຄາ ຫຼື ເພີ່ມຢ່າງໜ້ອຍ 1 ແພັກເກັດ';
    }

    if (Object.keys(nextErrors).length > 0) {
      setGameFieldErrors(nextErrors);
      setErrorMsg('ກະລຸນາກວດສອບຂໍ້ມູນທີ່ຂອບສີແດງໃຫ້ຄົບຖ້ວນ');
      return;
    }
    setGameFieldErrors({});

    const effectiveReg = regPriceNum > 0 ? regPriceNum : promoPriceNum;
    const effectivePromo =
      promoPriceNum > 0 && promoPriceNum <= effectiveReg
        ? promoPriceNum
        : effectiveReg;

    const discountPct =
      effectiveReg > effectivePromo
        ? Math.max(
            1,
            Math.round(((effectiveReg - effectivePromo) / effectiveReg) * 100)
          )
        : 0;

    const preset = GRADIENT_PRESETS[gradientIndex] || GRADIENT_PRESETS[0];
    const existing = editingId
      ? gameTopUps.find((g) => g.id === editingId)
      : undefined;

    const gameRecord: GameTopUpItem = {
      id:
        editingId ||
        `game_${trimmedName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'custom'}_${Date.now().toString(36)}`,
      name: trimmedName,
      currencyName: currencyName.trim() || 'ເພັດ / ຄູປອງ',
      discountBadge:
        discountPct > 0
          ? `ຫຼຸດ ${discountPct}%`
          : existing?.discountBadge || 'ລາຄາພິເສດ',
      headline: `ເຕີມເກມ ${trimmedName} ລາຄາພິເສດ`,
      subtitle:
        trimmedDesc ||
        `ເຕີມ ${currencyName.trim() || 'ເກມ'} ໄວທັນໃຈ ປອດໄພ 100%`,
      description:
        trimmedDesc ||
        `ແພັກເກັດເຕີມເກມ ${trimmedName} ເຂົ້າໄວທັນທີ ປອດໄພ 100%`,
      regularPrice: effectiveReg,
      promoPrice: effectivePromo,
      stock: stockNum,
      image: effectiveBanner,
      logoUrl: logoUrl.trim() || linkedStore?.logoUrl || effectiveBanner,
      logoBgClass: existing?.logoBgClass || 'bg-slate-900',
      logoImgClass: existing?.logoImgClass || 'object-cover',
      gradient: preset.value,
      accentColor: preset.accent,
      isCustom: existing ? existing.isCustom : true,
      storeId: linkedStore?.id,
      storeName: linkedStore?.name,
      storeLogoUrl: linkedStore?.logoUrl,
      packages: packages.length > 0 ? packages : undefined,
    };

    onSaveGameTopUp(gameRecord);
    setSuccessMsg(
      editingId
        ? `ອັບເດດລາຍການເຕີມເກມ "${trimmedName}" ຮຽບຮ້ອຍແລ້ວ (ສະແດງຜົນສະເພາະໝວດເຕີມເກມ)`
        : `ເພີ່ມເກມ "${trimmedName}" ເຂົ້າໝວດເຕີມເກມຮຽບຮ້ອຍແລ້ວ`
    );
    resetForm();
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-white border border-sky-200 p-1 flex items-center justify-center shadow-sm shrink-0">
            <img
              src={LOGO_GAMING_CATEGORY_URL}
              alt="ຈັດການຮ້ານເຕີມເກມ"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#0A2540]">
              {isShopOwnerView
                ? 'ຈັດການຮ້ານເຕີມເກມ & ແພັກເກັດຂອງຂ້ອຍ'
                : 'ສ້າງ & ຈັດການ "ຮ້ານເຕີມເກມ" (Game Top-Up Shop)'}
            </h3>
            <p className="text-xs text-[#3C5675]">
              ແຍກອອກຈາກຮ້ານຄ້າທົ່ວໄປໂດຍສະເພາະ · ສິນຄ້າ ແລະ ແພັກເກັດທັງໝົດຈະສະແດງສະເພາະໃນໝວດເຕີມເກມເທົ່ານັ້ນ
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="glass-capsule px-3 py-1.5 rounded-full text-xs font-extrabold text-indigo-800 font-mono-tabular">
            {gameTopUpStores.length} ຮ້ານເຕີມເກມ
          </span>
          <span className="glass-capsule px-3 py-1.5 rounded-full text-xs font-extrabold text-[#0369A1] font-mono-tabular">
            {visibleGameTopUps.length} ລາຍການເກມ
          </span>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SECTION 1: CREATE / EDIT DEDICATED GAME TOP-UP SHOP               */}
      {/* ================================================================= */}
      {onSaveStore && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5 border border-indigo-200/80">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sky-100">
            <h4 className="font-display text-base font-extrabold text-[#0A2540] flex items-center gap-2">
              <Store className="w-4 h-4 text-indigo-600" />
              <span>
                {isShopOwnerView
                  ? 'ຂໍ້ມູນຮ້ານເຕີມເກມຂອງຂ້ອຍ (ໂລໂກ້ & ແບນເນີ)'
                  : editingShopId
                  ? 'ແກ້ໄຂຂໍ້ມູນຮ້ານເຕີມເກມ'
                  : 'ສ້າງຮ້ານເຕີມເກມໃໝ່ (Game Top-Up Shop)'}
              </span>
            </h4>
            <div className="flex items-center gap-2 flex-wrap">
              {isShopOwnerView && (
                <>
                  <StorePendingClockButton
                    requests={ownShopRequests}
                    onClick={() => setShowChangeRequestsModal(true)}
                  />
                  {onSubmitStoreChangeRequest && (
                    <button
                      type="button"
                      onClick={() => setShowClosureModal(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer"
                    >
                      <PowerOff className="w-3.5 h-3.5" />
                      <span>ขอปิดร้าน</span>
                    </button>
                  )}
                </>
              )}
              {!isShopOwnerView && editingShopId && (
                <button
                  type="button"
                  onClick={resetShopForm}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>ຍົກເລີກການແກ້ໄຂ</span>
                </button>
              )}
            </div>
          </div>

          {isShopOwnerView && (
            <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-900">
              หมายเหตุ: การแก้ไขข้อมูลสำคัญ (ชื่อร้าน, เบอร์โทรร้าน, โลโก้ร้าน, แบนเนอร์ร้าน หรือขอปิดร้าน) จะถูกส่งให้แอดมินตรวจสอบอนุมัติก่อนอัปเดตจริง
            </div>
          )}

          {shopFeedback && (
            <div
              className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 ${
                shopFeedback.type === 'success'
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                  : 'bg-rose-50 border border-rose-200 text-rose-700'
              }`}
            >
              {shopFeedback.type === 'success' && (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{shopFeedback.message}</span>
            </div>
          )}

          <form onSubmit={handleSaveGameShop} noValidate className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Auto-generated Read-Only Shop ID */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#0A2540] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-indigo-600" />
                  <span>ລະຫັດຮ້ານເຕີມເກມ</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={shopCode}
                    readOnly
                    className="flex-1 px-3.5 py-2.5 text-sm font-mono-tabular font-extrabold text-indigo-900 bg-indigo-50/80 border border-indigo-200 rounded-2xl cursor-not-allowed"
                  />
                  {!isShopOwnerView && !editingShopId && (
                    <button
                      type="button"
                      disabled={isGeneratingCode}
                      onClick={() => void loadAutoShopCode()}
                      title="ສຸ່ມລະຫັດໃໝ່"
                      className="p-2.5 rounded-2xl bg-white hover:bg-indigo-50 border border-indigo-200 text-indigo-700 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-4 h-4 ${isGeneratingCode ? 'animate-spin' : ''}`}
                      />
                    </button>
                  )}
                </div>
              </div>

              {/* Shop Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#0A2540] block">
                  ຊື່ຮ້ານເຕີມເກມ *
                </label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => {
                    setShopName(e.target.value);
                    if (shopFieldErrors.shopName) {
                      setShopFieldErrors((prev) => ({ ...prev, shopName: '' }));
                    }
                  }}
                  placeholder="ເຊັ່ນ: Vientiane Game Top-Up VIP"
                  className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-2xl focus:outline-none ${
                    shopFieldErrors.shopName
                      ? 'border-rose-500 ring-2 ring-rose-200'
                      : 'border-sky-200 focus:border-sky-500'
                  }`}
                />
                {shopFieldErrors.shopName && (
                  <p className="text-[11px] font-bold text-rose-600">
                    {shopFieldErrors.shopName}
                  </p>
                )}
              </div>

              {/* Shop Phone */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#0A2540] flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-indigo-600" />
                  <span>เบอร์โทรศัพท์ร้าน / ເບີໂທຮ້ານ</span>
                </label>
                <input
                  type="tel"
                  value={shopPhone}
                  onChange={(e) => setShopPhone(e.target.value)}
                  placeholder="020xxxxxxxx"
                  className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* Shop City */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#0A2540] block">
                  ແຂວງ / ທີ່ຕັ້ງຮ້ານ
                </label>
                <input
                  type="text"
                  value={shopCity}
                  onChange={(e) => setShopCity(e.target.value)}
                  placeholder="ເຊັ່ນ: ນະຄອນຫຼວງວຽງຈັນ"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {/* Shop Logo (Transparent) & Shop Banner (1700×400 Full HD-4K) Uploads */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Shop Logo (Storefront & Shop Chat) */}
              <div className="space-y-2 p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-100">
                <label className="text-xs font-bold text-[#0A2540] flex items-center gap-1.5">
                  <ImagePlus className="w-4 h-4 text-indigo-600" />
                  <span>ໂລໂກ້ຮ້ານເຕີມເກມ (ตัดพื้นหลังโปร่งใสอัตโนมัติ)</span>
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl ms-logo-box ms-logo-box-store p-1.5 overflow-hidden flex items-center justify-center shrink-0">
                    {shopLogoUrl ? (
                      <img
                        src={shopLogoUrl}
                        alt="ໂລໂກ້ຮ້ານ"
                        className="w-full h-full object-contain ms-transparent-logo"
                      />
                    ) : (
                      <Store className="w-6 h-6 text-indigo-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <input
                      ref={shopLogoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleUploadShopMedia(e, 'logo')}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={isProcessingImg}
                      onClick={() => shopLogoInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-900 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-indigo-600" />
                      <span>ອັບໂຫຼດໂລໂກ້ຮ້ານ</span>
                    </button>
                    <input
                      type="text"
                      value={shopLogoUrl.startsWith('data:') ? '' : shopLogoUrl}
                      onChange={(e) => setShopLogoUrl(e.target.value)}
                      placeholder={
                        shopLogoUrl.startsWith('data:')
                          ? 'อัปโหลดโลโก้โปร่งใสแล้ว'
                          : 'ຫຼື ວາງລິ້ງໂລໂກ້ URL...'
                      }
                      className="w-full px-3 py-1.5 text-xs bg-white border border-sky-200 rounded-xl"
                    />
                  </div>
                </div>
              </div>

              {/* Shop Banner (1700 × 400 px Store Cover & Ad Background) */}
              <div className="space-y-2 p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-100">
                <label className="text-xs font-bold text-[#0A2540] flex items-center gap-1.5">
                  <ImagePlus className="w-4 h-4 text-indigo-600" />
                  <span>แบนเนอร์ร้านเติมเกม (1700 × 400 px · ปกหน้าร้าน &amp; พื้นหลังโฆษณา)</span>
                </label>
                <p className="text-[11px] font-semibold text-indigo-800 leading-snug">
                  {STORE_BANNER_GUIDE_TH}
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-32 h-12 rounded-xl bg-slate-900 border-2 border-white shadow-sm overflow-hidden flex items-center justify-center shrink-0">
                    {shopBannerUrl ? (
                      <img
                        src={shopBannerUrl}
                        alt="ແບນເນີຮ້ານ"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[10px] text-indigo-200 font-semibold">
                        1700 × 400
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <input
                      ref={shopBannerInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => void handleUploadShopMedia(e, 'banner')}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={isProcessingImg}
                      onClick={() => shopBannerInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-900 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{shopBannerUrl ? 'เปลี่ยนแบนเนอร์ร้าน' : 'อัปโหลดแบนเนอร์ร้าน'}</span>
                    </button>
                    <p className="text-[10px] text-slate-600">
                      ไม่อนุญาตให้ใช้รูปขนาดเล็กกว่า 1700 × 400 px (ป้องกันภาพแตก)
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Dedicated Game Top-Up Payment & Custom Required Fields Configurator */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/80 to-sky-50/70 border border-indigo-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs sm:text-sm font-extrabold text-indigo-950 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-indigo-600" />
                  <span>ລະບົບຊຳລະເງິນ & ຊ່ອງຂໍ້ມູນບັງຄັບກ່ອນຊຳລະ (ສະເພາະຮ້ານເຕີມເກມ)</span>
                </p>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-white px-2.5 py-0.5 rounded-full border border-indigo-200">
                  <Clock className="w-3 h-3" />
                  <span>ນັບຖອຍຫຼັງ QR {payCountdownMinutes || 15} ນາທີ</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ຊື່ທະນາຄານຮັບເງິນ</label>
                  <input
                    type="text"
                    value={payBankName}
                    onChange={(e) => setPayBankName(e.target.value)}
                    placeholder="BCEL One / LDB / JDB"
                    className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ຊື່ບັນຊີຮັບເງິນ</label>
                  <input
                    type="text"
                    value={payAccountName}
                    onChange={(e) => setPayAccountName(e.target.value)}
                    placeholder="ຊື່ບັນຊີຮ້ານເຕີມເກມ..."
                    className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ເລກບັນຊີ</label>
                  <input
                    type="text"
                    value={payAccountNumber}
                    onChange={(e) => setPayAccountNumber(e.target.value)}
                    placeholder="01012000..."
                    className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl font-mono-tabular"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ເວລານັບຖອຍຫຼັງ QR (ນາທີ)</label>
                  <input
                    type="number"
                    min={3}
                    max={60}
                    value={payCountdownMinutes}
                    onChange={(e) => setPayCountdownMinutes(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl font-mono-tabular"
                  />
                </div>
              </div>

              {/* Dedicated QR Code Upload */}
              <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-white border border-indigo-100">
                <div className="w-16 h-16 rounded-xl bg-slate-100 border border-indigo-200 overflow-hidden flex items-center justify-center shrink-0">
                  {payQrUrl ? (
                    <img src={payQrUrl} alt="QR Code" className="w-full h-full object-contain" />
                  ) : (
                    <QrCode className="w-7 h-7 text-indigo-400" />
                  )}
                </div>
                <div className="flex-1 min-w-[200px] space-y-1.5">
                  <p className="text-xs font-bold text-slate-800">
                    ຮູບ QR Code ຮັບເງິນສະເພາະຮ້ານເຕີມເກມນີ້ (ສະແດງຫຼັງລູກຄ້າກອກຂໍ້ມູນຄົບ)
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={payQrInputRef}
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f) return;
                        try {
                          setPayQrUrl(await compressImageFile(f, 700, 700, 0.88));
                        } catch {
                          // ignore
                        }
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => payQrInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-xs font-bold text-indigo-800 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{payQrUrl ? 'ປ່ຽນຮູບ QR Code' : 'ອັບໂຫຼດຮູບ QR Code'}</span>
                    </button>
                    {payQrUrl && (
                      <button
                        type="button"
                        onClick={() => setPayQrUrl('')}
                        className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        ລຶບ QR
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Custom Required Fields Builder */}
              <div className="space-y-2.5 pt-2 border-t border-indigo-100">
                <p className="text-xs font-extrabold text-indigo-950">
                  ຕັ້ງຄ່າຊ່ອງຂໍ້ມູນທີ່ລູກຄ້າຕ້ອງກອກກ່ອນຊຳລະເງິນ (ເຊັ່ນ: UID, Server, Zone ID, ເບີໂທ)
                </p>
                <div className="flex flex-wrap gap-2">
                  {payCustomFields.map((fld) => (
                    <div
                      key={fld.id}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-xs"
                    >
                      <span className="font-bold text-slate-900">{fld.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                          fld.required
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {fld.required ? 'ບັງຄັບ' : 'ບໍ່ບັງຄັບ'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPayCustomFields((prev) => prev.filter((x) => x.id !== fld.id))
                        }
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                  <input
                    type="text"
                    value={newFieldLabel}
                    onChange={(e) => setNewFieldLabel(e.target.value)}
                    placeholder="ຊື່ຊ່ອງຂໍ້ມູນ ເຊັ່ນ: Zone ID, Server..."
                    className="px-3 py-2 bg-white border border-indigo-200 rounded-xl"
                  />
                  <input
                    type="text"
                    value={newFieldPlaceholder}
                    onChange={(e) => setNewFieldPlaceholder(e.target.value)}
                    placeholder="ຕົວຢ່າງການປ້ອນ..."
                    className="px-3 py-2 bg-white border border-indigo-200 rounded-xl"
                  />
                  <label className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-indigo-200 rounded-xl font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newFieldRequired}
                      onChange={(e) => setNewFieldRequired(e.target.checked)}
                      className="w-4 h-4 rounded text-indigo-600"
                    />
                    <span>ບັງຄັບໃຫ້ກອກ</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newFieldLabel.trim()) return;
                      const key = `f_${Date.now().toString(36)}`;
                      setPayCustomFields((prev) => [
                        ...prev,
                        {
                          id: `cf-${Date.now()}`,
                          key,
                          label: newFieldLabel.trim(),
                          placeholder: newFieldPlaceholder.trim() || `ປ້ອນ ${newFieldLabel.trim()}...`,
                          required: newFieldRequired,
                          fieldType: 'text',
                        },
                      ]);
                      setNewFieldLabel('');
                      setNewFieldPlaceholder('');
                    }}
                    className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold cursor-pointer"
                  >
                    + ເພີ່ມຊ່ອງຂໍ້ມູນ
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              {(() => {
                const existingShop = editingShopId
                  ? stores.find((s) => s.id === editingShopId)
                  : undefined;
                const isShopDirty = !existingShop
                  ? Boolean(shopName.trim())
                  : shopName.trim() !== existingShop.name.trim() ||
                    shopPhone.trim() !== (existingShop.phone || '').trim() ||
                    shopCity.trim() !==
                      (existingShop.city?.lo || 'ນະຄອນຫຼວງວຽງຈັນ').trim() ||
                    shopLogoUrl.trim() !== (existingShop.logoUrl || '').trim() ||
                    shopBannerUrl.trim() !== (existingShop.bannerUrl || '').trim() ||
                    payBankName.trim() !==
                      (existingShop.gamePaymentConfig?.bankName || 'BCEL One').trim() ||
                    payAccountName.trim() !==
                      (existingShop.gamePaymentConfig?.accountName || '').trim() ||
                    payAccountNumber.trim() !==
                      (existingShop.gamePaymentConfig?.accountNumber || '').trim() ||
                    payQrUrl.trim() !==
                      (existingShop.gamePaymentConfig?.qrCodeImageUrl || '').trim() ||
                    String(payCountdownMinutes).trim() !==
                      String(existingShop.gamePaymentConfig?.countdownMinutes || 15) ||
                    JSON.stringify(payCustomFields) !==
                      JSON.stringify(
                        existingShop.gamePaymentConfig?.customFields &&
                          existingShop.gamePaymentConfig.customFields.length > 0
                          ? existingShop.gamePaymentConfig.customFields
                          : DEFAULT_GAME_PAYMENT_FIELDS
                      );
                return (
                  <button
                    type="submit"
                    data-save-guard="true"
                    disabled={isProcessingImg || submittingChangeRequest || !isShopDirty}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-3d-blue text-white text-xs sm:text-sm font-extrabold cursor-pointer transition-colors"
                  >
                    <Save className="w-4 h-4" />
                    <span>
                      {submittingChangeRequest
                        ? 'กำลังส่งคำขอ...'
                        : isShopOwnerView
                        ? 'ส่งคำขอแก้ไข / บันทึกการชำระเงิน'
                        : editingShopId
                        ? 'ບັນທຶກຂໍ້ມູນຮ້ານເຕີມເກມ & ການຊຳລະ'
                        : 'ສ້າງຮ້ານເຕີມເກມໃໝ່'}
                    </span>
                  </button>
                );
              })()}
            </div>
          </form>

          {/* Existing Game Top-Up Shops List (Admin View) */}
          {!isShopOwnerView && gameTopUpStores.length > 0 && (
            <div className="pt-3 border-t border-sky-100 space-y-2.5">
              <p className="text-xs font-extrabold text-[#0A2540]">
                ລາຍຊື່ຮ້ານເຕີມເກມໃນລະບົບ ({gameTopUpStores.length} ຮ້ານ)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {gameTopUpStores.map((shop) => (
                  <div
                    key={shop.id}
                    className="rounded-2xl border border-indigo-200/80 bg-white/85 overflow-hidden flex flex-col justify-between"
                  >
                    <div className="relative h-20 bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#0284C7]">
                      {shop.bannerUrl && (
                        <img
                          src={shop.bannerUrl}
                          alt={shop.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent" />
                      <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center gap-2">
                        <StoreLogoAvatar store={shop} size="sm" />
                        <div className="min-w-0 text-white">
                          <p className="text-xs font-extrabold truncate">
                            {shop.name}
                          </p>
                          <p className="text-[10px] text-cyan-200 font-mono-tabular">
                            {shop.shopCode || shop.id}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleLoadShopForEdit(shop)}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>ແກ້ໄຂຮ້ານ</span>
                      </button>

                      {onDeleteStore && (
                        <button
                          type="button"
                          onClick={() => {
                            setPasswordModalConfig({
                              title: 'ຢືນຢັນລະຫັດຜ່ານແອັດມິນກ່ອນລຶບຮ້ານເຕີມເກມ',
                              description: `ທ່ານກຳລັງຈະລຶບຮ້ານເຕີມເກມ "${shop.name}" (${shop.shopCode || shop.id}) ອອກຈາກລະບົບ. ກະລຸນາປ້ອນລະຫັດຜ່ານແອັດມິນເພື່ອຢືນຢັນ.`,
                              confirmLabel: 'ຢືນຢັນລຶບຮ້ານເຕີມເກມ',
                              onConfirmed: () => {
                                onDeleteStore(shop.id);
                                if (editingShopId === shop.id) resetShopForm();
                              },
                            });
                          }}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>ລຶບ</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SECTION 2: ADD / EDIT GAME TOP-UP PRODUCTS & MULTI-PACKAGES       */}
      {/* ================================================================= */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sky-100">
          <h4 className="font-display text-base font-extrabold text-[#0A2540] flex items-center gap-2">
            {editingId ? (
              <>
                <Edit3 className="w-4 h-4 text-sky-600" />
                <span>ແກ້ໄຂສິນຄ້າ / ແພັກເກັດເຕີມເກມ</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 text-sky-600" />
                <span>ເພີ່ມສິນຄ້າ & ແພັກເກັດເຕີມເກມໃໝ່ (ສະເພາະໝວດເຕີມເກມ)</span>
              </>
            )}
          </h4>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>ຍົກເລີກການແກ້ໄຂ</span>
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Linked Game Top-Up Shop Selector */}
        {!isShopOwnerView && gameTopUpStores.length > 0 && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0A2540] block">
              ເລືອກຮ້ານເຕີມເກມເຈົ້າຂອງສິນຄ້າ
            </label>
            <select
              value={selectedStoreId}
              onChange={(e) => setSelectedStoreId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500"
            >
              <option value="">-- ຮ້ານເຕີມເກມຫຼັກຂອງລະບົບ --</option>
              {gameTopUpStores.map((shop) => (
                <option key={shop.id} value={shop.id}>
                  {shop.name} ({shop.shopCode || shop.id})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Game Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0A2540] block">
              ຊື່ເກມ (Game Name) *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (gameFieldErrors.name) {
                  setGameFieldErrors((prev) => ({ ...prev, name: '' }));
                }
              }}
              placeholder="ເຊັ່ນ: PUBG Mobile, Free Fire, RoV, MLBB..."
              className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-2xl focus:outline-none ${
                gameFieldErrors.name
                  ? 'border-rose-500 ring-2 ring-rose-200'
                  : 'border-sky-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-200'
              }`}
            />
            {gameFieldErrors.name && (
              <p className="text-[11px] font-bold text-rose-600">
                {gameFieldErrors.name}
              </p>
            )}
          </div>

          {/* Field 1: Diamonds / Vouchers per price */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0A2540] block">
              ຈຳນວນເພັດ / ຄູປອງຕໍ່ລາຄາ (Diamonds / Vouchers) *
            </label>
            <input
              type="text"
              value={currencyName}
              onChange={(e) => setCurrencyName(e.target.value)}
              placeholder="ເຊັ່ນ: 660 UC, 520 ເພັດ (Diamonds), 350 ຄູປອງ"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
            />
          </div>

          {/* Field 3A: Game Logo */}
          <div className="space-y-2 p-3.5 rounded-2xl bg-sky-50/70 border border-sky-100">
            <label className="text-xs font-bold text-[#0A2540] flex items-center gap-1.5">
              <ImagePlus className="w-4 h-4 text-sky-600" />
              <span>ຮູບໂລໂກ້ເກມ (Game Icon)</span>
            </label>
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-2xl bg-slate-900 border-2 border-white shadow-sm overflow-hidden flex items-center justify-center shrink-0">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="ຕົວຢ່າງໂລໂກ້"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Gamepad2 className="w-6 h-6 text-sky-300" />
                )}
              </div>
              <div className="flex-1 min-w-0 space-y-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadLogo}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isProcessingImg}
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-sky-100 border border-sky-200 text-xs font-bold text-[#0B3B68] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-sky-600" />
                  <span>ເລືອກໄຟລ໌ໂລໂກ້</span>
                </button>
                <input
                  type="text"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="ຫຼື ວາງລິ້ງຮູບໂລໂກ້ URL..."
                  className="w-full px-3 py-1.5 text-xs bg-white border border-sky-200 rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* Field 3B: Item Image / Banner */}
          <div className="space-y-2 p-3.5 rounded-2xl bg-sky-50/70 border border-sky-100">
            <label className="text-xs font-bold text-[#0A2540] flex items-center gap-1.5">
              <ImagePlus className="w-4 h-4 text-sky-600" />
              <span>ຮູບພາບສິນຄ້າ / ແບນເນີເກມ (Item Image) *</span>
            </label>
            <div className="flex items-center gap-3">
              <div className="w-28 h-16 rounded-2xl bg-slate-900 border-2 border-white shadow-sm overflow-hidden flex items-center justify-center shrink-0">
                {bannerUrl ? (
                  <img
                    src={bannerUrl}
                    alt="ຕົວຢ່າງຮູບສິນຄ້າ"
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <span className="text-[10px] text-sky-200 font-semibold">
                    16:9 Cover
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0 space-y-2">
                <input
                  ref={bannerInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadBanner}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isProcessingImg}
                  onClick={() => bannerInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-sky-100 border border-sky-200 text-xs font-bold text-[#0B3B68] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-sky-600" />
                  <span>ເລືອກຮູບພາບສິນຄ້າ</span>
                </button>
                <input
                  type="text"
                  value={bannerUrl}
                  onChange={(e) => setBannerUrl(e.target.value)}
                  placeholder="ຫຼື ວາງລິ້ງຮູບພາບ URL..."
                  className="w-full px-3 py-1.5 text-xs bg-white border border-sky-200 rounded-xl"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Field 2: Promotion Details */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#0A2540] block">
            ລາຍລະອຽດໂປຣໂມຊັນ (Promotion Details)
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="ເຊັ່ນ: ແພັກເກັດເຕີມ 660 UC + ໂບນັດພິເສດ ໃຊ້ແຄ່ Player ID ເຂົ້າທັນທີພາຍໃນ 5 ວິນາທີ..."
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
          />
        </div>

        {/* Base Prices & Stock */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0A2540] block">
              ລາຄາເລີ່ມຕົ້ນ / ປົກກະຕິ (ກີບ LAK)
            </label>
            <input
              type="number"
              min={0}
              step={1000}
              value={regularPrice}
              onChange={(e) => {
                setRegularPrice(e.target.value);
                if (gameFieldErrors.regularPrice) {
                  setGameFieldErrors((prev) => ({ ...prev, regularPrice: '' }));
                }
              }}
              placeholder="ເຊັ່ນ: 220000"
              className={`w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border rounded-2xl focus:outline-none ${
                gameFieldErrors.regularPrice
                  ? 'border-rose-500 ring-2 ring-rose-200'
                  : 'border-sky-200 focus:border-sky-500'
              }`}
            />
            {gameFieldErrors.regularPrice && (
              <p className="text-[11px] font-bold text-rose-600">
                {gameFieldErrors.regularPrice}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0A2540] block">
              ລາຄາໂປຣໂມຊັນ (ກີບ LAK)
            </label>
            <input
              type="number"
              min={0}
              step={1000}
              value={promoPrice}
              onChange={(e) => setPromoPrice(e.target.value)}
              placeholder="ເຊັ່ນ: 180000"
              className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0A2540] block">
              ຈຳນວນສະຕັອກ (Stock)
            </label>
            <input
              type="number"
              min={0}
              step={1}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="ເຊັ່ນ: 100"
              className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        {/* =============================================================== */}
        {/* DYNAMIC MULTI-PACKAGE BUILDER (ແພັກເກັດເພັດ / ຄູປອງ ຫຼາຍແພັກເກັດ) */}
        {/* =============================================================== */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-50/90 to-indigo-50/70 border border-sky-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gem className="w-4 h-4 text-sky-600" />
              <h5 className="text-sm font-extrabold text-[#0A2540]">
                ເພີ່ມຫຼາຍແພັກເກັດເພັດ / ຄູປອງ (Multi-Package Builder)
              </h5>
            </div>
            <span className="text-xs font-bold text-sky-800 bg-white px-2.5 py-0.5 rounded-full border border-sky-200">
              {packages.length} ແພັກເກັດ
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              value={pkgName}
              onChange={(e) => setPkgName(e.target.value)}
              placeholder="ຊື່ແພັກເກັດ (ເຊັ່ນ: ແພັກເກັດສຸດຄຸ້ມ A)"
              className="px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl"
            />
            <input
              type="text"
              value={pkgAmount}
              onChange={(e) => setPkgAmount(e.target.value)}
              placeholder="ຈຳນວນເພັດ/ຄູປອງ (ເຊັ່ນ: 500 ເພັດ + 50 ໂບນັດ)"
              className="px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl"
            />
            <input
              type="number"
              min={0}
              step={1000}
              value={pkgCostPrice}
              onChange={(e) => setPkgCostPrice(e.target.value)}
              placeholder="ລາຄາທຶນ (ກີບ)"
              className="px-3 py-2 text-xs font-mono-tabular bg-amber-50/40 border border-amber-300 rounded-xl"
            />
            <input
              type="number"
              min={0}
              step={1000}
              value={pkgPrice}
              onChange={(e) => setPkgPrice(e.target.value)}
              placeholder="ລາຄາຂາຍປົກກະຕິ (ກີບ)"
              className="px-3 py-2 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl"
            />
            <input
              type="number"
              min={0}
              step={1000}
              value={pkgPromoPrice}
              onChange={(e) => setPkgPromoPrice(e.target.value)}
              placeholder="ລາຄາໂປຣ (ຖ້າມີ)"
              className="px-3 py-2 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl"
            />
            <input
              type="text"
              value={pkgPromoDetails}
              onChange={(e) => setPkgPromoDetails(e.target.value)}
              placeholder="ລາຍລະອຽດໂປຣໂມຊັນຂອງແພັກເກັດນີ້..."
              className="px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl"
            />
            <div className="flex items-center gap-2">
              <input
                ref={pkgImageInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadPackageImage}
                className="hidden"
              />
              <button
                type="button"
                disabled={isProcessingImg}
                onClick={() => pkgImageInputRef.current?.click()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-sky-100 border border-sky-200 text-xs font-bold text-[#0B3B68] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-sky-600" />
                <span>{pkgImageUrl ? 'ປ່ຽນຮູບແພັກເກັດ' : 'ອັບໂຫຼດຮູບແພັກເກັດ'}</span>
              </button>
              <button
                type="button"
                onClick={handleAddPackage}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ເພີ່ມແພັກເກັດ</span>
              </button>
            </div>
          </div>

          {packages.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-white border border-sky-200 shadow-2xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-11 h-11 rounded-lg bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center">
                      {pkg.imageUrl ? (
                        <img
                          src={pkg.imageUrl}
                          alt={pkg.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Gem className="w-5 h-5 text-cyan-300" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#0A2540] truncate">
                        {pkg.name}
                      </p>
                      <p className="text-[11px] font-bold text-sky-700 truncate">
                        {pkg.amountLabel}
                      </p>
                      <p className="text-[11px] font-mono-tabular font-extrabold text-emerald-700">
                        {formatPrice(
                          pkg.promoPrice && pkg.promoPrice > 0
                            ? pkg.promoPrice
                            : pkg.price
                        )}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemovePackage(pkg.id)}
                    aria-label="ລຶບແພັກເກັດ"
                    className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Theme Tone Selector + Submit */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-sky-100">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-[#3C5675]">ໂທນສີແບນເນີ:</span>
            {GRADIENT_PRESETS.map((preset, idx) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setGradientIndex(idx)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                  gradientIndex === idx
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-slate-700 border-sky-200 hover:border-sky-400'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {(() => {
            const origGame = editingId
              ? gameTopUps.find((g) => g.id === editingId)
              : undefined;
            const origGradIdx = origGame
              ? Math.max(
                  0,
                  GRADIENT_PRESETS.findIndex((p) => p.value === origGame.gradient)
                )
              : 0;
            const isGameDirty = !origGame
              ? Boolean(name.trim())
              : name.trim() !== origGame.name.trim() ||
                selectedStoreId !==
                  (isShopOwnerView && scopedStoreId
                    ? scopedStoreId
                    : origGame.storeId || '') ||
                currencyName.trim() !==
                  (origGame.currencyName || 'ເພັດ / ຄູປອງ').trim() ||
                logoUrl.trim() !== (origGame.logoUrl || '').trim() ||
                bannerUrl.trim() !== (origGame.image || '').trim() ||
                description.trim() !==
                  (origGame.description || origGame.subtitle || '').trim() ||
                regularPrice.trim() !==
                  (typeof origGame.regularPrice === 'number' &&
                  origGame.regularPrice > 0
                    ? String(origGame.regularPrice)
                    : '') ||
                promoPrice.trim() !==
                  (typeof origGame.promoPrice === 'number' &&
                  origGame.promoPrice > 0
                    ? String(origGame.promoPrice)
                    : '') ||
                stock.trim() !==
                  (typeof origGame.stock === 'number'
                    ? String(origGame.stock)
                    : '100') ||
                gradientIndex !== origGradIdx ||
                JSON.stringify(packages) !==
                  JSON.stringify(
                    Array.isArray(origGame.packages) ? origGame.packages : []
                  );
            return (
              <button
                type="submit"
                data-save-guard="true"
                disabled={isProcessingImg || !isGameDirty}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full btn-3d-blue text-white text-xs sm:text-sm font-extrabold cursor-pointer transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{editingId ? 'ບັນທຶກການແກ້ໄຂ' : 'ເພີ່ມລາຍການເຕີມເກມ'}</span>
              </button>
            );
          })()}
        </div>
      </form>

      {/* Existing Game Top-Up Items List with Bulk Select All & Password-Protected Delete */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display text-base font-extrabold text-[#0A2540]">
            ລາຍການເກມ & ແພັກເກັດເຕີມເງິນທັງໝົດ ({visibleGameTopUps.length})
          </h4>
          {visibleGameTopUps.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-bold text-sky-900 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={
                    visibleGameTopUps.length > 0 &&
                    visibleGameTopUps.every((g) => selectedGameIdsBulk.includes(g.id))
                  }
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedGameIdsBulk(visibleGameTopUps.map((g) => g.id));
                    } else {
                      setSelectedGameIdsBulk([]);
                    }
                  }}
                  className="w-4 h-4 rounded border-sky-300 text-sky-600 cursor-pointer"
                />
                <span>ເລືອກທັງໝົດ ({selectedGameIdsBulk.length})</span>
              </label>
              {selectedGameIdsBulk.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const ids = [...selectedGameIdsBulk];
                    setPasswordModalConfig({
                      title: `ຢືນຢັນລຶບລາຍການເຕີມເກມ ${ids.length} ລາຍການ`,
                      description: `ທ່ານກຳລັງຈະລຶບລາຍການເຕີມເກມທີ່ເລືອກ ${ids.length} ລາຍການ. ກະລຸນາປ້ອນລະຫັດຜ່ານເພື່ອຢືນຢັນ.`,
                      confirmLabel: `ຢືນຢັນລຶບ ${ids.length} ລາຍການ`,
                      onConfirmed: () => {
                        ids.forEach((id) => onDeleteGameTopUp(id));
                        setSelectedGameIdsBulk([]);
                        setSuccessMsg(`ລຶບລາຍການເຕີມເກມ ${ids.length} ລາຍການແລ້ວ`);
                      },
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ລຶບຫຼາຍລາຍການ ({selectedGameIdsBulk.length})</span>
                </button>
              )}
            </div>
          )}
        </div>

        {visibleGameTopUps.length === 0 ? (
          <div className="glass-card rounded-3xl p-8 text-center text-xs text-[#3C5675]">
            ຍັງບໍ່ມີລາຍການເຕີມເກມໃນຮ້ານນີ້ — ກະລຸນາເພີ່ມລາຍການເກມ ແລະ ແພັກເກັດດ້ານເທິງ
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleGameTopUps.map((game) => {
              const hasPromo =
                typeof game.promoPrice === 'number' &&
                game.promoPrice > 0 &&
                typeof game.regularPrice === 'number' &&
                game.regularPrice > game.promoPrice;
              const displayPrice =
                typeof game.promoPrice === 'number' && game.promoPrice > 0
                  ? game.promoPrice
                  : game.regularPrice || 0;
              const isBulkChecked = selectedGameIdsBulk.includes(game.id);

              return (
                <div
                  key={game.id}
                  className={`glass-card rounded-3xl overflow-hidden flex flex-col justify-between ${
                    isBulkChecked ? 'ring-2 ring-sky-500' : ''
                  }`}
                >
                  <div>
                    <div
                      className={`relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-r ${game.gradient}`}
                    >
                      {game.image?.trim() && (
                        <img
                          src={game.image.trim()}
                          alt={game.name}
                          className="w-full h-full object-cover object-center"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={isBulkChecked}
                            onChange={(e) => {
                              setSelectedGameIdsBulk((prev) =>
                                e.target.checked
                                  ? Array.from(new Set([...prev, game.id]))
                                  : prev.filter((id) => id !== game.id)
                              );
                            }}
                            className="w-4 h-4 rounded border-white/80 text-sky-600 bg-white cursor-pointer"
                          />
                          {game.discountBadge && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 text-slate-950 px-2.5 py-0.5 text-[10px] font-extrabold">
                              <Sparkles className="w-3 h-3" />
                              <span>{game.discountBadge}</span>
                            </span>
                          )}
                        </div>
                        {game.packages && game.packages.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/75 text-cyan-200 px-2.5 py-0.5 text-[10px] font-bold">
                            <Gem className="w-3 h-3" />
                            <span>{game.packages.length} ແພັກເກັດ</span>
                          </span>
                        )}
                      </div>
                      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center gap-2.5">
                        <div
                          className={`w-11 h-11 rounded-xl overflow-hidden border-2 border-white/80 shrink-0 ${
                            game.logoBgClass || 'bg-slate-900'
                          }`}
                        >
                          {game.logoUrl ? (
                            <img
                              src={game.logoUrl}
                              alt={game.name}
                              className={`w-full h-full ${game.logoImgClass || 'object-cover'}`}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-cyan-300">
                              <Gamepad2 className="w-5 h-5" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 text-white">
                          <p className="text-sm font-extrabold truncate drop-shadow">
                            {game.name}
                          </p>
                          <p className="text-[11px] text-cyan-200 font-semibold truncate">
                            {game.currencyName}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 space-y-2">
                      {game.storeName && (
                        <p className="text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg px-2.5 py-1 truncate">
                          ຮ້ານ: {game.storeName}
                        </p>
                      )}
                      <p className="text-xs text-[#3C5675] line-clamp-2 min-h-[32px]">
                        {game.description || game.subtitle}
                      </p>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-baseline gap-1.5 flex-wrap">
                          {displayPrice > 0 && (
                            <span className="font-mono-tabular font-extrabold text-sm text-[#0369A1]">
                              {formatPrice(displayPrice)}
                            </span>
                          )}
                          {hasPromo && game.regularPrice && (
                            <span className="font-mono-tabular text-[11px] text-slate-400 line-through">
                              {formatPrice(game.regularPrice)}
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-[11px] font-bold font-mono-tabular">
                          <Package className="w-3 h-3" />
                          <span>ສະຕັອກ {game.stock ?? 0}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-2 border-t border-sky-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleLoadForEdit(game)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 text-xs font-bold cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>ແກ້ໄຂ</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPasswordModalConfig({
                          title: 'ຢືນຢັນລະຫັດຜ່ານກ່ອນລຶບລາຍການເຕີມເກມ',
                          description: `ທ່ານກຳລັງຈະລຶບລາຍການເຕີມເກມ "${game.name}" ອອກຈາກລະບົບ. ກະລຸນາປ້ອນລະຫັດຜ່ານເພື່ອຢືນຢັນ.`,
                          confirmLabel: 'ຢືນຢັນລຶບລາຍການ',
                          onConfirmed: () => {
                            onDeleteGameTopUp(game.id);
                            setSelectedGameIdsBulk((prev) =>
                              prev.filter((id) => id !== game.id)
                            );
                            if (editingId === game.id) resetForm();
                          },
                        });
                      }}
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>ລຶບ</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Shop Owner Pending Change Requests & Store Closure Modals */}
      <StoreChangeRequestsModal
        open={showChangeRequestsModal}
        storeName={shopName || 'ຮ້ານເຕີມເກມ'}
        requests={ownShopRequests}
        onClose={() => setShowChangeRequestsModal(false)}
      />
      <StoreClosureRequestModal
        open={showClosureModal}
        storeName={shopName || 'ຮ້ານເຕີມເກມ'}
        busy={submittingChangeRequest}
        onClose={() => setShowClosureModal(false)}
        onConfirm={handleSubmitGameShopClosure}
      />

      {/* Admin Password Confirmation Modal */}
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
