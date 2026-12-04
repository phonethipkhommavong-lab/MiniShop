import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  MapPin,
  CheckCircle2,
  Loader2,
  Check,
  QrCode,
  Clock,
  Upload,
  FileImage,
  AlertTriangle,
  RotateCcw,
  Receipt,
  UserRound,
  X,
  XCircle,
  SlidersHorizontal,
} from 'lucide-react';
import { CreditCardCheckIcon } from './ChatAndPayIcons';
import {
  AppLanguage,
  BankAccountSettings,
  CartHubTab,
  CartItem,
  CustomerProfile,
  DiscountVoucher,
  OrderRecord,
  PaymentMethod,
  ProductSize,
  ProductVariant,
  SavedAddress,
  StoreProfile,
} from '../types/shop';
import {
  TRANSLATIONS,
  getLocalizedColorLabel,
  getLocalizedProductName,
} from '../i18n/translations';
import { PageNavBar } from './PageNavBar';
import { AmbientGlassBackground } from './AmbientGlassBackground';
import { getDefaultSizesForCategory } from '../data/products';
import { isVoucherValidNow } from './VouchersView';
import {
  getCarrierInfoByNameOrId,
  ShippingCarrierId,
} from '../data/laoShipping';
import { BankLogo, CUSTOMER_BANK_OPTIONS } from './BankLogos';
import {
  calculateCheckoutTotals,
  getCartItemKey,
  getProductUnitShippingFee,
  getShippingSizeTier,
  SYSTEM_FEE_PER_ITEM,
} from '../data/pricing';
import {
  CartHubTabsBar,
  CartOrderStatusPanels,
  resolveOrderStage,
} from './CartOrderStatusPanels';
import { useCurrency } from '../context/CurrencyContext';
import { DEFAULT_ADMIN_QR_IMAGE } from './admin/AdminPaymentsTab';
import {
  compressImageFileToDataUrl,
  sanitizeImageUrl,
} from '../utils/safeImage';
import { LOGO_STORE_CREDIT_URL, LOGO_VOUCHER_URL } from '../data/brandLogos';
import { notifyQrPaymentOpenedWebhook } from '../services/gmailWebhookService';

export const OFFICIAL_RECEIVING_ACCOUNT_NAME = 'PHONETHIP KHAMMAVONG MR';
export const OFFICIAL_RECEIVING_ACCOUNT_NUMBER = '0191213197000';

export interface CheckoutOrderDraft {
  customerName: string;
  customerPhone: string;
  carrierId?: ShippingCarrierId;
  province: string;
  village: string;
  district: string;
  branchName: string;
  addressDetail: string;
  shippingBranch: string;
  note: string;
  paymentMethod: PaymentMethod;
  saveAddress: boolean;
  addressLabel: string;
  selectedItems: CartItem[];
  selectedKeys: string[];
  storeCreditUsed?: number;
  voucherCodeUsed?: string;
  voucherDiscountAmount?: number;
}

interface CartCheckoutDrawerProps {
  open: boolean;
  language: AppLanguage;
  activeTab: CartHubTab;
  onChangeTab: (tab: CartHubTab) => void;
  initialStep?: 'cart' | 'checkout';
  focusItemKey?: string | null;
  onClose: () => void;
  onGoHome?: () => void;
  cart: CartItem[];
  orders: OrderRecord[];
  stores?: StoreProfile[];
  vouchers?: DiscountVoucher[];
  onClaimVoucher?: (code: string) => { ok: boolean; message: string; voucher?: DiscountVoucher };
  onUpdateQuantity: (
    productId: string,
    variantId: string,
    sizeId: string | undefined,
    delta: number,
    selectedBrand?: string
  ) => void;
  onUpdateCartItemVariant?: (
    oldKey: string,
    updates: {
      variant?: ProductVariant;
      selectedSize?: ProductSize;
      selectedBrand?: string;
    }
  ) => void;
  onRemoveItem: (
    productId: string,
    variantId: string,
    sizeId?: string,
    selectedBrand?: string
  ) => void;
  currentCustomer: CustomerProfile | null;
  bankSettings: BankAccountSettings;
  pendingOrder: OrderRecord | null;
  onRequireLogin: () => void;
  onCreatePendingOrder: (draft: CheckoutOrderDraft) => void;
  onCancelExpiredOrder: (orderId: string, isAutoExpired?: boolean) => void;
  onResumePendingOrder: (orderId: string) => void;
  onConfirmOrderReceived: (orderId: string) => void;
  onSubmitOrderReview: (
    orderId: string,
    rating: number,
    comment: string,
    photos?: string[]
  ) => void;
  onOpenReceipt: (order: OrderRecord) => void;
  onSubmitPaymentProof: (
    orderId: string,
    proof: { slipUrl: string; slipNote?: string }
  ) => void;
  onReRequestPaymentApproval?: (orderId: string) => void;
  onPaymentCompletedRedirect: (orderId: string) => void;
  onGoToProfileAddress?: () => void;
  discountRate?: number;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  open,
  language,
  activeTab,
  onChangeTab,
  initialStep = 'cart',
  focusItemKey = null,
  onClose,
  onGoHome,
  cart,
  orders,
  stores = [],
  vouchers = [],
  onClaimVoucher,
  onUpdateQuantity,
  onUpdateCartItemVariant,
  onRemoveItem,
  currentCustomer,
  bankSettings,
  pendingOrder,
  onRequireLogin,
  onCreatePendingOrder,
  onCancelExpiredOrder,
  onResumePendingOrder,
  onConfirmOrderReceived,
  onSubmitOrderReview,
  onOpenReceipt,
  onSubmitPaymentProof,
  onReRequestPaymentApproval,
  onPaymentCompletedRedirect,
  onGoToProfileAddress,
  discountRate = 0,
}) => {
  const t = TRANSLATIONS[language];
  const { formatPrice } = useCurrency();
  const [step, setStep] = useState<'checkout' | 'payment-qr'>('checkout');
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [editingCartKey, setEditingCartKey] = useState<string | null>(null);
  const [useStoreCredit, setUseStoreCredit] = useState<boolean>(false);
  const [creditMode, setCreditMode] = useState<'all' | 'custom'>('all');
  const [customCreditInput, setCustomCreditInput] = useState<string>('');
  const [confirmedCreditAmount, setConfirmedCreditAmount] = useState<number>(0);
  const [creditFeedback, setCreditFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [stagedVoucherCode, setStagedVoucherCode] = useState<string>('');
  const [selectedVoucherCode, setSelectedVoucherCode] = useState<string>('');
  const [voucherInput, setVoucherInput] = useState<string>('');
  const [voucherFeedback, setVoucherFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const knownCartKeysRef = useRef<Set<string>>(new Set());

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [carrierId, setCarrierId] = useState<ShippingCarrierId | undefined>(undefined);
  const [province, setProvince] = useState('');
  const [district, setDistrict] = useState('');
  const [branchName, setBranchName] = useState('');
  const [shippingBranch, setShippingBranch] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bcel_one');
  const [formError, setFormError] = useState<string | null>(null);

  // Single-use 5-minute (300s) QR timer & Payment Proof Tab state
  const [paymentTab, setPaymentTab] = useState<'qr' | 'proof'>('qr');
  const [qrSecondsLeft, setQrSecondsLeft] = useState<number>(300);
  const [slipImageUrl, setSlipImageUrl] = useState<string>('');
  const [slipNote, setSlipNote] = useState<string>('');
  const [slipError, setSlipError] = useState<string | null>(null);
  const slipFileInputRef = useRef<HTMLInputElement | null>(null);
  const notifiedQrOrdersRef = useRef<Set<string>>(new Set());

  // Sync selected keys when items are added/removed from cart; newly added items default to checked
  useEffect(() => {
    const currentKeys = cart.map((item) => getCartItemKey(item));
    const currentKeySet = new Set(currentKeys);

    setSelectedKeys((prev) => {
      const stillValid = prev.filter((k) => currentKeySet.has(k));
      const newlyAdded = currentKeys.filter((k) => !knownCartKeysRef.current.has(k));
      const merged = Array.from(new Set([...stillValid, ...newlyAdded]));
      knownCartKeysRef.current = currentKeySet;
      return merged;
    });
  }, [cart]);

  // Reset to single-page checkout & handle Buy Now focused item when opening
  useEffect(() => {
    if (open && !pendingOrder) {
      setStep('checkout');
      setFormError(null);
      if (focusItemKey) {
        setSelectedKeys([focusItemKey]);
      }
    }
  }, [open, initialStep, pendingOrder, focusItemKey]);

  const prevAddressCountRef = useRef<number>(
    currentCustomer?.addresses?.length || 0
  );

  // Sync customer contact & strictly select from saved Profile addresses only
  useEffect(() => {
    if (!currentCustomer) {
      prevAddressCountRef.current = 0;
      setSelectedAddressId('');
      setCarrierId(undefined);
      setProvince('');
      setDistrict('');
      setBranchName('');
      setShippingBranch('');
      return;
    }
    setCustomerName(currentCustomer.fullName);
    setCustomerPhone(currentCustomer.phone);

    const profileAddresses = currentCustomer.addresses || [];
    const prevCount = prevAddressCountRef.current;
    prevAddressCountRef.current = profileAddresses.length;

    if (profileAddresses.length === 0) {
      setSelectedAddressId('');
      setCarrierId(undefined);
      setProvince('');
      setDistrict('');
      setBranchName('');
      setShippingBranch('');
      return;
    }

    // If customer just added a new address (e.g. returned from Profile), select the newest one immediately
    const justAddedNewAddress = profileAddresses.length > prevCount;
    const activeSaved = justAddedNewAddress
      ? profileAddresses[profileAddresses.length - 1]
      : profileAddresses.find((a) => a.id === selectedAddressId) ||
        profileAddresses[0];
    const inferredCarrier = getCarrierInfoByNameOrId(
      activeSaved.carrierId,
      activeSaved.shippingBranch
    );
    setSelectedAddressId(activeSaved.id);
    setCarrierId(inferredCarrier?.id);
    setProvince(activeSaved.province);
    setDistrict(activeSaved.district || '');
    setBranchName(activeSaved.branchName || activeSaved.addressDetail || '');
    setShippingBranch(activeSaved.shippingBranch);
  }, [currentCustomer, selectedAddressId]);

  // Switch to QR screen and sync remaining 5-minute countdown from real expiresAt timestamp
  const pendingOrderId = pendingOrder?.orderId || null;
  const pendingOrderStatus = pendingOrder?.paymentStatus || null;
  const pendingOrderExpiresAt =
    pendingOrder?.paymentExpiresAt ||
    (pendingOrder?.orderTimestamp
      ? pendingOrder.orderTimestamp + 5 * 60 * 1000
      : null);

  useEffect(() => {
    if (pendingOrderId) {
      setStep('payment-qr');
      setPaymentTab('qr');
      const remaining = pendingOrderExpiresAt
        ? Math.max(0, Math.ceil((pendingOrderExpiresAt - Date.now()) / 1000))
        : 300;
      setQrSecondsLeft(remaining);
      setSlipImageUrl('');
      setSlipNote('');
      setSlipError(null);
      onChangeTab('payment');
    }
  }, [pendingOrderId, pendingOrderExpiresAt, onChangeTab]);

  // Automatic Gmail Webhook when QR payment screen is displayed to the customer
  useEffect(() => {
    if (
      !open ||
      step !== 'payment-qr' ||
      !pendingOrder ||
      pendingOrder.paymentStatus === 'ຈ່າຍແລ້ວ' ||
      notifiedQrOrdersRef.current.has(pendingOrder.orderId)
    ) {
      return;
    }
    notifiedQrOrdersRef.current.add(pendingOrder.orderId);
    const storeTargetsMap = new Map<
      string,
      { storeId?: string; storeName?: string; ownerEmail?: string; shopCode?: string }
    >();
    for (const item of pendingOrder.items || []) {
      const matchedStore = stores.find(
        (s) =>
          (item.storeId && s.id === item.storeId) ||
          (item.storeName &&
            s.name.trim().toLowerCase() === item.storeName.trim().toLowerCase())
      );
      const resolvedStoreId = matchedStore?.id || item.storeId || '';
      const resolvedStoreName = matchedStore?.name || item.storeName || '';
      const resolvedOwnerEmail = matchedStore?.ownerEmail || '';
      const resolvedShopCode = matchedStore?.shopCode || '';
      const key =
        resolvedStoreId || resolvedStoreName.toLowerCase() || resolvedOwnerEmail.toLowerCase();
      if (!key) continue;
      if (!storeTargetsMap.has(key)) {
        storeTargetsMap.set(key, {
          storeId: resolvedStoreId || undefined,
          storeName: resolvedStoreName || undefined,
          ownerEmail: resolvedOwnerEmail || undefined,
          shopCode: resolvedShopCode || undefined,
        });
      }
    }
    const storeTargets = Array.from(storeTargetsMap.values());
    const primaryTarget = storeTargets[0];

    void notifyQrPaymentOpenedWebhook({
      orderId: pendingOrder.orderId,
      itemsSummary: pendingOrder.itemsSummary,
      total: pendingOrder.total,
      customerName: pendingOrder.customerName,
      customerId: currentCustomer?.customerId || pendingOrder.customerId,
      customerPhone: pendingOrder.customerPhone,
      shippingBranch: pendingOrder.province
        ? `${pendingOrder.province} · ${pendingOrder.shippingBranch}`
        : pendingOrder.shippingBranch,
      paymentMethodLabel: pendingOrder.paymentMethodLabel,
      paymentAccountUsed: pendingOrder.paymentAccountUsed,
      mode: 'store',
      storeId: primaryTarget?.storeId,
      storeName: primaryTarget?.storeName,
      storeOwnerEmail: primaryTarget?.ownerEmail,
      shopCode: primaryTarget?.shopCode,
      shopType: 'general',
      storeTargets: storeTargets.length > 0 ? storeTargets : undefined,
    });
  }, [open, step, pendingOrder, currentCustomer?.customerId, stores]);

  // 5-minute (300s) single-use QR countdown timer — pauses when paid, slip attached, or rejected by Admin
  useEffect(() => {
    if (
      !pendingOrderId ||
      pendingOrderStatus === 'ຈ່າຍແລ້ວ' ||
      pendingOrder?.paymentSlipUrl ||
      pendingOrder?.paymentApprovalState === 'rejected'
    ) {
      return;
    }

    const expiresAt = pendingOrderExpiresAt || Date.now() + 5 * 60 * 1000;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setQrSecondsLeft(remaining);
      if (remaining <= 0) {
        onCancelExpiredOrder(pendingOrderId, true);
        setStep('checkout');
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [
    pendingOrderId,
    pendingOrderStatus,
    pendingOrder?.paymentSlipUrl,
    pendingOrder?.paymentApprovalState,
    pendingOrderExpiresAt,
    onCancelExpiredOrder,
  ]);

  // Auto-advance immediately to Official Store Receipt when Admin approves payment
  useEffect(() => {
    if (pendingOrder && pendingOrder.paymentStatus === 'ຈ່າຍແລ້ວ') {
      const timer = window.setTimeout(() => {
        onPaymentCompletedRedirect(pendingOrder.orderId);
      }, 650);
      return () => window.clearTimeout(timer);
    }
  }, [pendingOrder, onPaymentCompletedRedirect]);

  const adminReceivingBank = useMemo(() => {
    const opt =
      CUSTOMER_BANK_OPTIONS.find((b) => b.id === bankSettings.bankId) ||
      CUSTOMER_BANK_OPTIONS[0];
    const cleanName = (bankSettings.accountName || '').trim();
    const cleanNumber = (bankSettings.accountNumber || '').replace(/[^0-9]/g, '');
    const isLegacySample =
      !cleanName ||
      cleanName.toUpperCase() === 'MINI SHOP LIFESTYLE' ||
      cleanName.toUpperCase() === 'MINI SHOP' ||
      !cleanNumber ||
      cleanNumber === '010120001234567001';
    // Always display official account PHONETHIP KHAMMAVONG MR / 0191213197000
    const accountName = isLegacySample ? OFFICIAL_RECEIVING_ACCOUNT_NAME : cleanName;
    const accountNumber = isLegacySample
      ? OFFICIAL_RECEIVING_ACCOUNT_NUMBER
      : cleanNumber;
    return {
      bankId: opt.id,
      bankShortName: bankSettings.bankName || opt.shortName,
      bankFullName: opt.fullName[language],
      accountName,
      accountNumber,
      isConfigured: true,
      qrImageUrl: sanitizeImageUrl(
        bankSettings.qrCodeImageUrl,
        DEFAULT_ADMIN_QR_IMAGE
      ),
    };
  }, [bankSettings, language]);

  const selectedItems = useMemo(
    () => cart.filter((item) => selectedKeys.includes(getCartItemKey(item))),
    [cart, selectedKeys]
  );

  const totals = useMemo(
    () => calculateCheckoutTotals(selectedItems, discountRate),
    [selectedItems, discountRate]
  );

  // Store Credit & Discount Voucher calculations
  const availableStoreCredit = Math.max(
    0,
    currentCustomer?.storeCreditBalance || 0
  );
  const usedVoucherSet = useMemo(
    () =>
      new Set(
        (currentCustomer?.usedVoucherCodes || []).map((c) => c.toLowerCase())
      ),
    [currentCustomer]
  );
  const savedValidVouchers = useMemo(() => {
    const savedSet = new Set(
      (currentCustomer?.savedVoucherCodes || []).map((c) => c.toLowerCase())
    );
    return vouchers.filter(
      (v) =>
        savedSet.has(v.code.toLowerCase()) &&
        !usedVoucherSet.has(v.code.toLowerCase()) &&
        isVoucherValidNow(v)
    );
  }, [vouchers, currentCustomer, usedVoucherSet]);

  const activeVoucher = useMemo(() => {
    if (!selectedVoucherCode) return null;
    if (usedVoucherSet.has(selectedVoucherCode.toLowerCase())) return null;
    const found = vouchers.find(
      (v) =>
        v.code.toLowerCase() === selectedVoucherCode.toLowerCase() &&
        isVoucherValidNow(v)
    );
    return found || null;
  }, [vouchers, selectedVoucherCode, usedVoucherSet]);

  const voucherDeduction = activeVoucher
    ? Math.min(totals.total, Math.max(0, activeVoucher.discountAmount))
    : 0;
  const totalAfterVoucher = Math.max(0, totals.total - voucherDeduction);
  const maxUsableCredit = Math.min(availableStoreCredit, totalAfterVoucher);
  const storeCreditDeduction =
    useStoreCredit && availableStoreCredit > 0 && confirmedCreditAmount > 0
      ? Math.min(confirmedCreditAmount, maxUsableCredit)
      : 0;
  const finalPayableTotal = Math.max(0, totalAfterVoucher - storeCreditDeduction);
  const remainingCreditAfterOrder = Math.max(
    0,
    availableStoreCredit - storeCreditDeduction
  );

  const tabCounts = useMemo<Record<CartHubTab, number>>(() => {
    const cartTotalUnits = cart.reduce((sum, item) => sum + item.quantity, 0);
    let payment = 0;
    let packing = 0;
    let shipping = 0;
    let history = 0;
    orders.forEach((order) => {
      const st = resolveOrderStage(order);
      if (st === 'pending_payment' || st === 'paid') payment += 1;
      else if (st === 'packing') packing += 1;
      else if (st === 'shipping') shipping += 1;
      else if (st === 'delivered') history += 1;
    });
    return {
      cart: cartTotalUnits,
      payment,
      packing,
      shipping,
      history,
    };
  }, [cart, orders]);

  if (!open) return null;

  const allSelected = cart.length > 0 && selectedItems.length === cart.length;
  const savedAddresses = currentCustomer?.addresses || [];
  const selectedSavedAddress =
    savedAddresses.find((a) => a.id === selectedAddressId) || null;

  const hasConfirmedShipping = Boolean(
    selectedSavedAddress && province && shippingBranch
  );
  const activeCarrierInfo = getCarrierInfoByNameOrId(carrierId, shippingBranch);

  const toggleSelectItem = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
    setFormError(null);
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedKeys([]);
    } else {
      setSelectedKeys(cart.map((item) => getCartItemKey(item)));
    }
    setFormError(null);
  };

  const handleSelectSavedAddress = (addr: SavedAddress) => {
    const inferredCarrier = getCarrierInfoByNameOrId(
      addr.carrierId,
      addr.shippingBranch
    );
    setSelectedAddressId(addr.id);
    setCarrierId(inferredCarrier?.id);
    setProvince(addr.province);
    setDistrict(addr.district || '');
    setBranchName(addr.branchName || addr.addressDetail || '');
    setShippingBranch(addr.shippingBranch);
    setFormError(null);
  };

  const handleConfirmSinglePageCheckout = () => {
    setFormError(null);

    if (selectedItems.length === 0) {
      setFormError(t.selectItemToPayHint);
      return;
    }

    if (!hasConfirmedShipping) {
      setFormError(
        language === 'th'
          ? 'กรุณาเลือกที่ตั้งจัดส่งที่บันทึกไว้ในโปรไฟล์ก่อนดำเนินการต่อ (ไม่สามารถเพิ่มที่ตั้งในหน้าชำระเงินได้)'
          : language === 'en'
          ? 'Please select a shipping address saved in your Profile before continuing.'
          : language === 'zh'
          ? '请先选择您在个人资料中保存的收货地址后再继续。'
          : 'ກະລຸນາເລືອກທີ່ຕັ້ງຈັດສົ່ງທີ່ບັນທຶກໄວ້ໃນໂປຣໄຟລ໌ກ່ອນດຳເນີນການຕໍ່ (ບໍ່ສາມາດເພີ່ມທີ່ຕັ້ງໃນໜ້າຊຳລະເງິນໄດ້)'
      );
      return;
    }

    if (!customerName.trim() || !customerPhone.trim()) {
      setFormError(
        language === 'th'
          ? 'กรุณากรอกชื่อผู้รับและเบอร์โทรศัพท์ให้ครบถ้วน'
          : language === 'en'
          ? 'Please enter recipient name and phone number.'
          : language === 'zh'
          ? '请填写收件人姓名和手机号码。'
          : 'ກະລຸນາປ້ອນຊື່ຜູ້ຮັບ ແລະ ເບີໂທລະສັບໃຫ້ຄົບຖ້ວນ'
      );
      return;
    }

    onCreatePendingOrder({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      carrierId,
      province,
      village: '',
      district,
      branchName: branchName.trim(),
      addressDetail: branchName.trim(),
      shippingBranch,
      note: note.trim(),
      paymentMethod,
      saveAddress: false,
      addressLabel: `${province}${district ? ` · ${district}` : ''}`,
      selectedItems,
      selectedKeys: selectedItems.map((i) => getCartItemKey(i)),
      storeCreditUsed: storeCreditDeduction,
      voucherCodeUsed: activeVoucher?.code,
      voucherDiscountAmount: voucherDeduction,
    });
    setUseStoreCredit(false);
    setCreditMode('all');
    setCustomCreditInput('');
    setConfirmedCreditAmount(0);
    setCreditFeedback(null);
    setStagedVoucherCode('');
    setSelectedVoucherCode('');
    setVoucherInput('');
    setVoucherFeedback(null);
  };

  const getHeaderTitle = () => {
    if (activeTab === 'payment') {
      return step === 'payment-qr' && pendingOrder ? t.scanQrTitle : t.tabPayment;
    }
    if (activeTab === 'packing') return t.tabPacking;
    if (activeTab === 'shipping') return t.tabShipping;
    if (activeTab === 'history') return t.tabHistory;
    if (step === 'payment-qr') return t.scanQrTitle;
    return t.myCartTitle;
  };

  const handleTabChange = (nextTab: CartHubTab) => {
    onChangeTab(nextTab);
    if (nextTab === 'cart' && step === 'payment-qr') {
      setStep('checkout');
    }
  };

  const handleBackNavigation = () => {
    onClose();
  };

  const renderFeeSummary = () => (
    <div className="space-y-2 text-sm">
      <div className="flex items-center justify-between text-slate-600">
        <span>
          {t.subtotalLabel} ({totals.totalUnits} {t.itemsUnit})
        </span>
        <span className="font-mono-tabular font-medium text-slate-900">
          {formatPrice(totals.subtotal)}
        </span>
      </div>

      {totals.discountAmount > 0 && (
        <div className="flex items-center justify-between text-emerald-700 font-medium">
          <span>{t.discount15Label}</span>
          <span className="font-mono-tabular">
            -{formatPrice(totals.discountAmount)}
          </span>
        </div>
      )}

      <div className="flex items-start justify-between gap-2 text-slate-600">
        <div>
          <p className="leading-snug">{t.systemFeeLabel}</p>
          <p className="text-[11px] text-slate-400 font-mono-tabular">
            {formatPrice(SYSTEM_FEE_PER_ITEM)} / {t.itemsUnit}
            {totals.totalUnits > 0 ? ` × ${totals.totalUnits}` : ''}
          </p>
        </div>
        <span className="font-mono-tabular font-medium text-slate-900 shrink-0">
          {formatPrice(totals.systemFee)}
        </span>
      </div>

      <div className="flex items-start justify-between gap-2 text-slate-600">
        <div>
          <p className="leading-snug">{t.shippingSizeFeeLabel}</p>
          <p className="text-[11px] text-slate-400 font-mono-tabular">
            S {formatPrice(7000)} · M {formatPrice(10000)} · L+ {formatPrice(15000)}
          </p>
        </div>
        <span className="font-mono-tabular font-medium text-slate-900 shrink-0">
          {formatPrice(totals.shippingFee)}
        </span>
      </div>

      {voucherDeduction > 0 && activeVoucher && (
        <div className="flex items-center justify-between text-rose-600 font-semibold">
          <span>ບັດສ່ວນຫຼຸດ ({activeVoucher.code})</span>
          <span className="font-mono-tabular">-{formatPrice(voucherDeduction)}</span>
        </div>
      )}

      {storeCreditDeduction > 0 && (
        <div className="flex items-center justify-between text-emerald-700 font-semibold">
          <span>ຫັກຍອດສະສົມ (ເຫຼືອ {formatPrice(remainingCreditAfterOrder)})</span>
          <span className="font-mono-tabular">
            -{formatPrice(storeCreditDeduction)}
          </span>
        </div>
      )}

      <div className="flex items-center justify-between text-base font-bold text-sky-950 pt-2.5 border-t border-sky-200">
        <span>{t.grandTotalLabel}</span>
        <span className="font-mono-tabular text-lg text-sky-700">
          {formatPrice(finalPayableTotal)}
        </span>
      </div>
    </div>
  );

  return (
    <div
      data-fullscreen-dialog="true"
      className="fixed inset-0 z-40 w-full h-[100dvh] overflow-y-auto overscroll-contain touch-pan-y bg-transparent"
      role="dialog"
      aria-modal="true"
      aria-label={t.myCartTitle}
    >
      <AmbientGlassBackground />
      <div className="relative z-10 w-full min-h-full flex flex-col glass-surface-scope">
        {/* Top Header — Frosted Translucent Glass */}
        <header className="w-full bg-white/74 backdrop-blur-2xl border-b border-white/85 shadow-[0_6px_24px_-12px_rgba(7,37,79,0.2)]">
          <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-12 py-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0A2540] truncate">
                {getHeaderTitle()}
              </h2>
              {activeTab === 'cart' && step !== 'payment-qr' && cart.length > 0 && (
                <p className="text-xs text-[#3C5675] mt-0.5">
                  {language === 'th'
                    ? 'ตรวจสอบรายการสินค้า เลือกที่ตั้งจัดส่ง ใช้โค้ดส่วนลด/พอยต์ และสรุปยอดชำระในหน้าเดียว'
                    : language === 'en'
                    ? 'Review items, select delivery address, apply vouchers/credits & pay all in one scrollable page'
                    : language === 'zh'
                    ? '单页顺畅结算：核对商品、选择收货地址、使用优惠券/积分并完成支付'
                    : 'ກວດສອບລາຍການສິນຄ້າ ເລືອກທີ່ຕັ້ງຈັດສົ່ງ ໃຊ້ສ່ວນຫຼຸດ/ຍອດສະສົມ ແລະ ສະຫຼຸບຍອດຊຳລະໃນໜ້າດຽວ'}
                </p>
              )}
            </div>

            <PageNavBar
              compact
              language={language}
              onBack={handleBackNavigation}
              onGoHome={() => {
                onClose();
                onGoHome?.();
              }}
            />
          </div>
        </header>

        {/* 5-Menu Order Tracking Hub Bar — Frosted Glass */}
        <div className="w-full bg-white/62 backdrop-blur-xl border-b border-white/80">
          <div className="w-full max-w-none px-1 sm:px-4 lg:px-6 xl:px-10">
            <CartHubTabsBar
              activeTab={activeTab}
              onChangeTab={handleTabChange}
              language={language}
              counts={tabCounts}
              orders={orders}
            />
          </div>
        </div>

        {/* Full-Screen Scrollable Main Content */}
        <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-12 py-6 sm:py-8 pb-20">
          {activeTab !== 'cart' && !(activeTab === 'payment' && step === 'payment-qr' && pendingOrder) ? (
            <CartOrderStatusPanels
              activeTab={activeTab}
              orders={orders}
              stores={stores}
              language={language}
              onResumePendingOrder={(orderId) => {
                onResumePendingOrder(orderId);
              }}
              onCancelPendingOrder={onCancelExpiredOrder}
              onConfirmOrderReceived={onConfirmOrderReceived}
              onSubmitOrderReview={onSubmitOrderReview}
              onOpenReceipt={onOpenReceipt}
              onGoToCart={() => {
                onChangeTab('cart');
                setStep('checkout');
              }}
            />
          ) : step === 'payment-qr' && pendingOrder ? (
            (() => {
              const pendingSystemFee =
                pendingOrder.systemFee ??
                pendingOrder.items.reduce((sum, i) => sum + i.quantity, 0) *
                  SYSTEM_FEE_PER_ITEM;
              const isPaid = pendingOrder.paymentStatus === 'ຈ່າຍແລ້ວ';
              const isRejected =
                !isPaid && pendingOrder.paymentApprovalState === 'rejected';
              const isExpired = !isPaid && !isRejected && qrSecondsLeft <= 0;
              const mins = String(Math.floor(qrSecondsLeft / 60)).padStart(2, '0');
              const secs = String(qrSecondsLeft % 60).padStart(2, '0');
              const isUrgent = qrSecondsLeft > 0 && qrSecondsLeft <= 60;

              const handleSlipFileChange = async (
                e: React.ChangeEvent<HTMLInputElement>
              ) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                try {
                  const dataUrl = await compressImageFileToDataUrl(file, 900, 0.85);
                  setSlipImageUrl(dataUrl);
                  setSlipError(null);
                } catch (err) {
                  setSlipError(
                    err instanceof Error ? err.message : t.slipRequiredError
                  );
                }
              };

              const handleSubmitProof = (e: React.FormEvent) => {
                e.preventDefault();
                if (!slipImageUrl) {
                  setSlipError(t.slipRequiredError);
                  return;
                }
                setSlipError(null);
                onSubmitPaymentProof(pendingOrder.orderId, {
                  slipUrl: slipImageUrl,
                  slipNote: slipNote.trim(),
                });
                setStep('checkout');
              };

              const paidHeadline =
                language === 'th'
                  ? 'อนุมัติแล้ว · ได้รับยอดเงินเรียบร้อย!'
                  : language === 'en'
                  ? 'Approved · Payment Received!'
                  : language === 'zh'
                  ? '已批准 · 收款成功！'
                  : 'ອະນຸມັດແລ້ວ · ໄດ້ຮັບຍອດເງິນຮຽບຮ້ອຍ!';

              const paidSubtext =
                language === 'th'
                  ? 'แอดมินอนุมัติยอดโอนเรียบร้อยแล้ว กำลังเปิดบิลใบเสร็จ...'
                  : language === 'en'
                  ? 'Admin approved your transfer. Opening your official receipt...'
                  : language === 'zh'
                  ? '管理员已批准收款，正在打开正式电子账单...'
                  : 'ແອັດມິນອະນຸມັດຍອດໂອນຮຽບຮ້ອຍແລ້ວ ກຳລັງເປີດບິນໃບເສັດ...';

              const openBillBtnLabel =
                language === 'th'
                  ? 'เปิดดูบิลใบเสร็จทันที'
                  : language === 'en'
                  ? 'Open Official Receipt'
                  : language === 'zh'
                  ? '立即查看电子账单'
                  : 'ເປີດເບິ່ງບິນໃບເສັດທັນທີ';

              return (
                <div className="max-w-2xl mx-auto space-y-4">
                  {/* Paid Success Banner — Appears Immediately When Admin Approves */}
                  {isPaid ? (
                    <div className="rounded-3xl p-6 border-2 border-emerald-300 bg-emerald-50/80 text-center space-y-4">
                      <div className="w-16 h-16 rounded-2xl bg-emerald-600 text-white mx-auto flex items-center justify-center shadow-sm">
                        <CheckCircle2 className="w-9 h-9" />
                      </div>
                      <div className="space-y-1.5">
                        <p className="text-lg font-bold text-emerald-950">
                          {paidHeadline}
                        </p>
                        <p className="font-mono-tabular text-sm font-bold text-emerald-800">
                          #{pendingOrder.orderId} · {formatPrice(pendingOrder.total)}
                        </p>
                        <p className="text-xs text-emerald-700">{paidSubtext}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onPaymentCompletedRedirect(pendingOrder.orderId)
                        }
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
                      >
                        <Receipt className="w-4 h-4 shrink-0" />
                        <span>{openBillBtnLabel}</span>
                      </button>
                    </div>
                  ) : isExpired ? (
                    /* Expired after 5 minutes — QR Code removed, must pay again */
                    <div className="rounded-3xl p-6 border-2 border-rose-200 bg-rose-50/60 text-center space-y-4">
                      <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 mx-auto flex items-center justify-center">
                        <AlertTriangle className="w-7 h-7" />
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="text-base font-bold text-rose-950">
                          {t.qrExpiredTitle}
                        </h3>
                        <p className="text-xs text-rose-800 leading-relaxed max-w-sm mx-auto">
                          {t.qrExpiredDesc}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onCancelExpiredOrder(pendingOrder.orderId);
                          setStep('checkout');
                        }}
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors"
                      >
                        <RotateCcw className="w-4 h-4 shrink-0" />
                        <span>{t.retryPaymentBtn}</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Prominent Admin Rejection Notice: Payment Not Received Yet */}
                      {isRejected ? (
                        <div
                          role="alert"
                          className="rounded-2xl p-4 border-2 border-rose-400 bg-rose-50 space-y-3"
                        >
                          <div className="flex items-start gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                              <XCircle className="w-5 h-5" />
                            </div>
                            <div className="min-w-0 space-y-1">
                              <p className="text-sm font-extrabold text-rose-950">
                                {language === 'th'
                                  ? 'ยังไม่ได้รับยอดเงิน'
                                  : language === 'en'
                                  ? 'Payment Not Received Yet'
                                  : language === 'zh'
                                  ? '尚未收到款项'
                                  : 'ຍັງບໍ່ໄດ້ຮັບຍອດເງິນ'}
                              </p>
                              <p className="text-xs text-rose-800 leading-relaxed">
                                {language === 'th'
                                  ? `แอดมินตรวจสอบแล้วพบว่ายังไม่ได้รับยอดโอนสำหรับบิล #${pendingOrder.orderId} (${formatPrice(pendingOrder.total)}) กรุณาโอนเงินผ่าน QR ด้านล่าง หรือแนบสลิปโอนเงินเพื่อยืนยันอีกครั้ง`
                                  : language === 'en'
                                  ? `Admin checked and has not received payment for #${pendingOrder.orderId} (${formatPrice(pendingOrder.total)}) yet. Please transfer via the QR below or attach your payment slip.`
                                  : language === 'zh'
                                  ? `管理员核对后暂未收到订单 #${pendingOrder.orderId}（${formatPrice(pendingOrder.total)}）的转账，请扫码支付或上传转账凭证重新提交。`
                                  : `ແອັດມິນກວດສອບແລ້ວພົບວ່າຍັງບໍ່ໄດ້ຮັບຍອດໂອນສຳລັບບິນ #${pendingOrder.orderId} (${formatPrice(pendingOrder.total)}) ກະລຸນາໂອນເງິນຜ່ານ QR ດ້ານລຸ່ມ ຫຼື ແນບສະລິບໂອນເງິນເພື່ອຢືນຢັນອີກຄັ້ງ`}
                              </p>
                              {pendingOrder.paymentRejectedAt && (
                                <p className="text-[11px] font-mono-tabular text-rose-700">
                                  {pendingOrder.paymentRejectedAt}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setPaymentTab('proof')}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors"
                            >
                              <Upload className="w-3.5 h-3.5 shrink-0" />
                              <span>{t.attachProofTabLabel}</span>
                            </button>
                            {onReRequestPaymentApproval && (
                              <button
                                type="button"
                                onClick={() =>
                                  onReRequestPaymentApproval(pendingOrder.orderId)
                                }
                                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-800 bg-white hover:bg-rose-100 border border-rose-300 rounded-xl transition-colors"
                              >
                                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {language === 'th'
                                    ? 'แจ้งแอดมินตรวจสอบอีกครั้ง'
                                    : language === 'en'
                                    ? 'Notify Admin Again'
                                    : language === 'zh'
                                    ? '重新通知管理员核对'
                                    : 'ແຈ້ງແອັດມິນກວດສອບອີກຄັ້ງ'}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        /* 5-Minute Single-Use Countdown Banner */
                        <div
                          className={`px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-2 text-xs ${
                            isUrgent
                              ? 'bg-rose-50 border-rose-300 text-rose-900'
                              : 'bg-amber-50 border-amber-200 text-amber-900'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5 font-semibold min-w-0">
                            <Clock className="w-4 h-4 shrink-0" />
                            <span className="break-words">{t.oneTimeScanBadge}</span>
                          </span>
                          <span
                            className={`font-mono-tabular text-sm font-bold px-2.5 py-1 rounded-lg shrink-0 ${
                              isUrgent
                                ? 'bg-rose-600 text-white animate-pulse'
                                : 'bg-amber-500 text-white'
                            }`}
                          >
                            {mins}:{secs}
                          </span>
                        </div>
                      )}

                      {/* 2-Tab Bar: QR Code | Attach Payment Proof */}
                      <div
                        className="grid grid-cols-2 gap-1.5 p-1 bg-sky-50 border border-sky-200 rounded-xl"
                        role="tablist"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={paymentTab === 'qr'}
                          onClick={() => setPaymentTab('qr')}
                          className={`py-2 px-2.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                            paymentTab === 'qr'
                              ? 'bg-sky-600 text-white shadow-xs'
                              : 'text-sky-900 hover:bg-white/70'
                          }`}
                        >
                          <QrCode className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.qrTabLabel}</span>
                        </button>

                        <button
                          type="button"
                          role="tab"
                          aria-selected={paymentTab === 'proof'}
                          onClick={() => setPaymentTab('proof')}
                          className={`py-2 px-2.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                            paymentTab === 'proof'
                              ? 'bg-sky-600 text-white shadow-xs'
                              : 'text-sky-900 hover:bg-white/70'
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.attachProofTabLabel}</span>
                          {slipImageUrl && (
                            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                          )}
                        </button>
                      </div>

                      {paymentTab === 'qr' ? (
                        <div className="rounded-3xl p-5 border border-sky-200 bg-gradient-to-b from-[#EFF7FF] to-white text-center space-y-4">
                          {/* Store's Official Linked Bank Header */}
                          <div className="flex flex-col items-center gap-1.5">
                            <BankLogo
                              bankId={adminReceivingBank.bankId}
                              className="w-12 h-12 shadow-xs"
                            />
                            <p className="text-sm font-bold text-slate-900">
                              {adminReceivingBank.bankFullName}
                            </p>
                            <p className="font-mono-tabular text-xs font-semibold text-sky-700">
                              #{pendingOrder.orderId} · {t.qrTimeRemainingLabel}: {mins}:{secs}
                            </p>
                          </div>

                          {/* Universal Admin-Bound Official LAO QR Code Image */}
                          <div className="mx-auto w-56 h-56 bg-white p-3 rounded-2xl border-2 border-sky-200 shadow-sm flex items-center justify-center">
                            {adminReceivingBank.qrImageUrl?.trim() ? (
                              <img
                                src={adminReceivingBank.qrImageUrl.trim()}
                                alt="Official Store Payment QR Code"
                                className="w-full h-full object-contain rounded-lg"
                              />
                            ) : (
                              <QrCode className="w-16 h-16 text-sky-400" />
                            )}
                          </div>

                          {/* Exact Amount & Admin Linked Receiving Account Details */}
                          <div className="space-y-2.5 bg-white rounded-2xl p-4 border border-sky-100 text-left">
                            <div className="text-center pb-2.5 border-b border-sky-100">
                              <p className="text-xs font-semibold text-slate-500">
                                {t.grandTotalLabel}
                              </p>
                              <p className="font-mono-tabular text-2xl sm:text-3xl font-bold text-sky-700 mt-0.5">
                                {formatPrice(pendingOrder.total)}
                              </p>
                            </div>

                            {/* Linked Admin Bank Account Card (Strictly Admin-Bound Only — Zero Sample Fallbacks) */}
                            {adminReceivingBank.isConfigured ? (
                              <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-100 text-xs text-slate-700 space-y-1 text-center">
                                <p className="font-bold text-sky-950">
                                  {adminReceivingBank.bankShortName}
                                </p>
                                <p className="break-words">
                                  {t.bankAccountNameLabel.split('(')[0].trim()}:{' '}
                                  <strong className="text-slate-950">
                                    {adminReceivingBank.accountName}
                                  </strong>
                                </p>
                                <p className="font-mono-tabular">
                                  {t.bankAccountNumberLabel.split('(')[0].trim()}:{' '}
                                  <strong className="text-slate-950 text-sm">
                                    {adminReceivingBank.accountNumber}
                                  </strong>
                                </p>
                              </div>
                            ) : (
                              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 text-center space-y-1">
                                <p className="font-bold">
                                  {language === 'th'
                                    ? 'แอดมินยังไม่ได้ผูกบัญชีธนาคารรับยอด'
                                    : language === 'en'
                                    ? 'Admin Receiving Bank Account Not Bound Yet'
                                    : language === 'zh'
                                    ? '管理员尚未绑定收款银行账户'
                                    : 'ແອັດມິນຍັງບໍ່ໄດ້ຜູກບັນຊີທະນາຄານຮັບຍອດ'}
                                </p>
                                <p className="text-[11px] text-amber-800">
                                  {language === 'th'
                                    ? 'กรุณาให้แอดมินผูกชื่อบัญชีและเลขบัญชีจริงในเมนู รายรับ-รายจ่าย & อนุมัติยอด หลังบ้านก่อน'
                                    : language === 'en'
                                    ? 'Admin needs to bind the real receiving account name & number in Admin Mode first.'
                                    : language === 'zh'
                                    ? '请先在管理员后台的“收支与审批”页面绑定真实收款账户。'
                                    : 'ກະລຸນາໃຫ້ແອັດມິນຜູກຊື່ບັນຊີ ແລະ ເລກບັນຊີຈິງໃນເມນູ ລາຍຮັບ-ລາຍຈ່າຍ ຫຼັງບ້ານກ່ອນ'}
                                </p>
                              </div>
                            )}

                            <div className="space-y-1 text-xs text-slate-600 pt-1">
                              <div className="flex justify-between gap-2">
                                <span>{t.subtotalLabel}</span>
                                <span className="font-mono-tabular font-semibold text-slate-900">
                                  {formatPrice(pendingOrder.subtotal)}
                                </span>
                              </div>
                              <div className="flex justify-between gap-2">
                                <span>{t.systemFeeLabel}</span>
                                <span className="font-mono-tabular font-semibold text-slate-900">
                                  {formatPrice(pendingSystemFee)}
                                </span>
                              </div>
                              <div className="flex justify-between gap-2">
                                <span>{t.shippingFeeLabel}</span>
                                <span className="font-mono-tabular font-semibold text-slate-900">
                                  {formatPrice(pendingOrder.shippingFee)}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Actions: Switch to Proof Tab & Awaiting Admin Verification */}
                          <div className="space-y-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setPaymentTab('proof')}
                              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors"
                            >
                              <Upload className="w-4 h-4 shrink-0" />
                              <span>{t.attachProofTabLabel}</span>
                              <ArrowRight className="w-4 h-4 shrink-0" />
                            </button>

                            <div className="p-3 rounded-xl bg-sky-50 border border-sky-100">
                              <div className="flex items-center justify-center gap-2 text-[11px] font-semibold text-sky-900">
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600 shrink-0" />
                                <span>
                                  {language === 'th'
                                    ? 'แจ้งเตือนแอดมินแล้ว — รอแอดมินกดอนุมัติยอดเงินเข้า'
                                    : language === 'lo'
                                    ? 'ແຈ້ງເຕືອນແອັດມິນແລ້ວ — ລໍຖ້າແອັດມິນກົດອະນຸມັດຍອດເງິນເຂົ້າ'
                                    : language === 'zh'
                                    ? '已通知管理员 — 等待管理员确认收款并开具账单'
                                    : 'Admin notified — awaiting payment confirmation'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* Tab 2: Attach Payment Proof / Transfer Slip */
                        <form
                          onSubmit={handleSubmitProof}
                          className="rounded-3xl p-5 border border-sky-200 bg-white space-y-4"
                        >
                          <div className="flex items-center justify-between gap-3 pb-3 border-b border-sky-100">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <BankLogo
                                bankId={adminReceivingBank.bankId}
                                className="w-10 h-10"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 truncate">
                                  {adminReceivingBank.isConfigured
                                    ? `${adminReceivingBank.bankShortName} · ${adminReceivingBank.accountName}`
                                    : adminReceivingBank.bankShortName}
                                </p>
                                <p className="text-[11px] font-mono-tabular text-slate-500">
                                  #{pendingOrder.orderId}
                                  {adminReceivingBank.isConfigured
                                    ? ` · ${adminReceivingBank.accountNumber}`
                                    : ''}
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-[10px] text-slate-500">
                                {t.grandTotalLabel}
                              </p>
                              <p className="font-mono-tabular text-base font-bold text-sky-700">
                                {formatPrice(pendingOrder.total)}
                              </p>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <label className="block text-xs font-bold text-slate-900">
                              {t.uploadSlipTitle} *
                            </label>

                            <input
                              ref={slipFileInputRef}
                              type="file"
                              accept="image/*"
                              onChange={handleSlipFileChange}
                              className="hidden"
                            />

                            {slipImageUrl ? (
                              <div className="relative rounded-2xl border-2 border-emerald-400 bg-slate-50 p-2.5">
                                <img
                                  src={slipImageUrl}
                                  alt={t.attachedProofLabel}
                                  className="w-full max-h-60 object-contain rounded-xl bg-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSlipImageUrl('');
                                    if (slipFileInputRef.current) {
                                      slipFileInputRef.current.value = '';
                                    }
                                  }}
                                  aria-label="Remove slip"
                                  className="absolute top-3 right-3 w-7 h-7 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-sm"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => slipFileInputRef.current?.click()}
                                className="w-full py-8 px-4 rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50/50 hover:bg-sky-50 hover:border-sky-500 transition-colors flex flex-col items-center justify-center gap-2 text-center"
                              >
                                <div className="w-11 h-11 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
                                  <FileImage className="w-5 h-5" />
                                </div>
                                <p className="text-xs font-bold text-sky-950">
                                  {t.uploadSlipTitle}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {t.uploadSlipHint}
                                </p>
                              </button>
                            )}
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              {t.slipNoteLabel}
                            </label>
                            <input
                              type="text"
                              value={slipNote}
                              onChange={(e) => setSlipNote(e.target.value)}
                              placeholder="Ref / 123456789"
                              className="w-full px-3.5 py-2 text-xs sm:text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                            />
                          </div>

                          {slipError && (
                            <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                              {slipError}
                            </p>
                          )}

                          <button
                            type="submit"
                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
                          >
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>{t.submitSlipBtn}</span>
                          </button>
                        </form>
                      )}

                      {/* Cancel Payment Button (Available anytime while scanning QR or attaching proof) */}
                      <button
                        type="button"
                        onClick={() => {
                          onCancelExpiredOrder(pendingOrder.orderId);
                          onChangeTab('cart');
                          setStep('checkout');
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors"
                      >
                        <X className="w-4 h-4 shrink-0" />
                        <span>{t.cancelPaymentBtn}</span>
                      </button>
                    </>
                  )}
                </div>
              );
            })()
          ) : cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <div className="w-16 h-16 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-400 mb-4">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <p className="text-base font-semibold text-slate-900">
                {t.emptyCartTitle}
              </p>
              <p className="text-sm text-slate-500 mt-1 mb-5">
                {t.emptyCartSubtitle}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors"
              >
                {t.browseProductsBtn}
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* SECTION 1: Ordered Items List */}
              <section className="bg-white border border-sky-100 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sky-100">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-xl bg-sky-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <h3 className="font-display text-sm sm:text-base font-bold text-slate-900">
                      {language === 'th'
                        ? 'รายการสินค้าที่สั่งซื้อ'
                        : language === 'en'
                        ? 'Ordered Items'
                        : language === 'zh'
                        ? '订购商品清单'
                        : 'ລາຍການສິນຄ້າທີ່ສັ່ງຊື້'}
                    </h3>
                  </div>
                  <span className="text-xs font-semibold text-sky-800 font-mono-tabular">
                    {t.selectedItemsLabel}: {selectedItems.length}/{cart.length} ({totals.totalUnits} {t.itemsUnit})
                  </span>
                </div>

                {/* Compact Select All Row */}
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-sky-50/80 border border-sky-100">
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="inline-flex items-center gap-2 text-xs font-bold text-slate-900"
                >
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                      allSelected
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'bg-white border-slate-300 text-transparent'
                    }`}
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                  <span>{t.selectAllItems}</span>
                </button>
                <span className="text-[11px] font-semibold text-sky-800 font-mono-tabular">
                  {t.selectedItemsLabel}: {selectedItems.length}/{cart.length}
                </span>
              </div>

              {/* Compact, Full-Visibility Vertical Rows (No Cropped Images / No Cut-Off Text) */}
              <div className="flex flex-col space-y-2">
                {cart.map((item) => {
                  const key = getCartItemKey(item);
                  const isChecked = selectedKeys.includes(key);
                  const unitPrice =
                    item.product.price +
                    (item.selectedSize?.priceDelta || 0) +
                    (item.customOptionsPriceDelta || 0);
                  const sizeId = item.selectedSize?.id;
                  const sizeTier = getShippingSizeTier(item.selectedSize);
                  const sizeShippingUnit = getProductUnitShippingFee(
                    item.product,
                    item.selectedSize
                  );

                  return (
                    <div
                      key={key}
                      className={`p-2.5 sm:p-3 rounded-xl border transition-colors ${
                        isChecked
                          ? 'bg-sky-50/45 border-sky-500'
                          : 'bg-white border-slate-200 hover:border-sky-200'
                      }`}
                    >
                      {/* Top Row: Checkbox + Uncropped Thumbnail + Full Title & Specs */}
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => toggleSelectItem(key)}
                          aria-pressed={isChecked}
                          aria-label={getLocalizedProductName(item.product, language)}
                          className={`mt-1 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            isChecked
                              ? 'bg-sky-600 border-sky-600 text-white'
                              : 'bg-white border-slate-300 text-transparent hover:border-sky-400'
                          }`}
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </button>

                        {/* Uncropped Product Thumbnail */}
                        <div
                          onClick={() => toggleSelectItem(key)}
                          className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-[#F4F9FD] border border-sky-100 p-1 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          {item.product.image?.trim() ? (
                            <img
                              src={item.product.image.trim()}
                              alt={getLocalizedProductName(item.product, language)}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain"
                            />
                          ) : null}
                        </div>

                        {/* Full Product Title & Metadata (No Truncation) */}
                        <div className="flex-1 min-w-0 space-y-1">
                          <button
                            type="button"
                            onClick={() => toggleSelectItem(key)}
                            className="text-left block w-full"
                          >
                            <h3 className="text-xs font-bold text-slate-900 leading-snug break-words">
                              {getLocalizedProductName(item.product, language)}
                            </h3>
                          </button>

                          <div className="flex flex-wrap items-center gap-1 text-[11px] text-slate-600">
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-slate-200">
                              <span
                                className="w-2 h-2 rounded-full border border-slate-300 shrink-0"
                                style={{ backgroundColor: item.variant.colorHex }}
                              />
                              <span>{getLocalizedColorLabel(item.variant, language)}</span>
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-white border border-sky-200 text-sky-900 font-semibold">
                              {t.sizeLabel}: {item.selectedSize?.label || 'M'}
                            </span>
                            {item.selectedBrand && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-800 font-semibold">
                                {item.selectedBrand}
                              </span>
                            )}
                            {item.selectedCustomOptions &&
                              Object.entries(item.selectedCustomOptions).map(
                                ([groupName, choiceLabel]) => (
                                  <span
                                    key={`${groupName}-${choiceLabel}`}
                                    className="px-1.5 py-0.5 rounded bg-violet-50 border border-violet-200 text-violet-800 font-semibold"
                                  >
                                    {groupName}: {choiceLabel}
                                  </span>
                                )
                              )}
                            <span className="text-[10px] text-slate-500 font-mono-tabular">
                              ({sizeTier} {formatPrice(sizeShippingUnit)})
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Inline Edit Variant (Color / Size / Brand) inside Cart */}
                      {editingCartKey === key && onUpdateCartItemVariant && (
                        <div className="mt-2.5 p-3 rounded-xl bg-white border border-sky-200 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <p className="text-[11px] font-bold text-sky-950">
                              ແກ້ໄຂສີ / ຂະໜາດ / ແບຣນກ່ອນຊຳລະເງິນ
                            </p>
                            <button
                              type="button"
                              onClick={() => setEditingCartKey(null)}
                              className="text-[11px] font-bold text-sky-700 hover:underline"
                            >
                              ສຳເລັດ
                            </button>
                          </div>

                          {/* Color */}
                          <div className="space-y-1">
                            <p className="text-[10px] font-semibold text-slate-500">ສີສິນຄ້າ:</p>
                            <div className="flex flex-wrap gap-1.5">
                              {item.product.variants.map((v) => {
                                const isActive = v.id === item.variant.id;
                                return (
                                  <button
                                    key={v.id}
                                    type="button"
                                    onClick={() => {
                                      onUpdateCartItemVariant(key, { variant: v });
                                      const nextKey = getCartItemKey({ ...item, variant: v });
                                      setEditingCartKey(nextKey);
                                      setSelectedKeys((prev) =>
                                        prev.map((k) => (k === key ? nextKey : k))
                                      );
                                    }}
                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border ${
                                      isActive
                                        ? 'border-sky-600 bg-sky-50 text-sky-900'
                                        : 'border-slate-200 bg-white text-slate-700'
                                    }`}
                                  >
                                    <span
                                      className="w-2.5 h-2.5 rounded-full border border-slate-300"
                                      style={{ backgroundColor: v.colorHex }}
                                    />
                                    <span>{getLocalizedColorLabel(v, language)}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Size */}
                          <div className="space-y-1">
                            <p className="text-[10px] font-semibold text-slate-500">ຂະໜາດ:</p>
                            <div className="flex flex-wrap gap-1.5">
                              {(item.product.sizes?.length
                                ? item.product.sizes
                                : getDefaultSizesForCategory(item.product.category)
                              ).map((sz) => {
                                const isActive = sz.id === item.selectedSize?.id;
                                return (
                                  <button
                                    key={sz.id}
                                    type="button"
                                    onClick={() => {
                                      onUpdateCartItemVariant(key, { selectedSize: sz });
                                      const nextKey = getCartItemKey({ ...item, selectedSize: sz });
                                      setEditingCartKey(nextKey);
                                      setSelectedKeys((prev) =>
                                        prev.map((k) => (k === key ? nextKey : k))
                                      );
                                    }}
                                    className={`px-2 py-1 rounded-lg text-[11px] font-semibold border ${
                                      isActive
                                        ? 'border-sky-600 bg-sky-50 text-sky-900'
                                        : 'border-slate-200 bg-white text-slate-700'
                                    }`}
                                  >
                                    {sz.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Brand */}
                          {item.product.brandOptions && item.product.brandOptions.length > 0 && (
                            <div className="space-y-1">
                              <p className="text-[10px] font-semibold text-slate-500">ແບຣນ:</p>
                              <div className="flex flex-wrap gap-1.5">
                                {item.product.brandOptions.map((br) => {
                                  const isActive =
                                    (item.selectedBrand || item.product.brandOptions?.[0]) === br;
                                  return (
                                    <button
                                      key={br}
                                      type="button"
                                      onClick={() => {
                                        onUpdateCartItemVariant(key, { selectedBrand: br });
                                        const nextKey = getCartItemKey({ ...item, selectedBrand: br });
                                        setEditingCartKey(nextKey);
                                        setSelectedKeys((prev) =>
                                          prev.map((k) => (k === key ? nextKey : k))
                                        );
                                      }}
                                      className={`px-2 py-1 rounded-lg text-[11px] font-semibold border ${
                                        isActive
                                          ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                                          : 'border-slate-200 bg-white text-slate-700'
                                      }`}
                                    >
                                      {br}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Bottom Row: Quantity Stepper + Edit Variant + Delete Button + Price */}
                      <div className="mt-2 pt-2 border-t border-sky-100/80 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <div className="inline-flex items-center border border-sky-200 rounded-lg bg-white h-7">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQuantity(
                                  item.product.id,
                                  item.variant.id,
                                  sizeId,
                                  -1,
                                  item.selectedBrand
                                )
                              }
                              className="px-2 h-full text-slate-600 hover:bg-sky-50 rounded-l-lg flex items-center justify-center"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-bold font-mono-tabular text-slate-900">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQuantity(
                                  item.product.id,
                                  item.variant.id,
                                  sizeId,
                                  1,
                                  item.selectedBrand
                                )
                              }
                              className="px-2 h-full text-slate-600 hover:bg-sky-50 rounded-r-lg flex items-center justify-center"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          {onUpdateCartItemVariant && (
                            <button
                              type="button"
                              onClick={() =>
                                setEditingCartKey((prev) => (prev === key ? null : key))
                              }
                              className="inline-flex items-center gap-1 px-2 h-7 text-[11px] font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors whitespace-nowrap"
                            >
                              <SlidersHorizontal className="w-3 h-3 shrink-0" />
                              <span>ແກ້ໄຂຕົວເລືອກ</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              onRemoveItem(
                                item.product.id,
                                item.variant.id,
                                sizeId,
                                item.selectedBrand
                              )
                            }
                            className="inline-flex items-center gap-1 px-2 h-7 text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors whitespace-nowrap"
                            aria-label={`${t.deleteItemBtn} ${getLocalizedProductName(item.product, language)}`}
                          >
                            <Trash2 className="w-3 h-3 shrink-0" />
                            <span>{t.deleteItemBtn}</span>
                          </button>
                        </div>

                        <div className="text-right ml-auto">
                          <p className="font-mono-tabular text-xs sm:text-sm font-bold text-sky-900 whitespace-nowrap">
                            {formatPrice(unitPrice * item.quantity)}
                          </p>
                          <p className="text-[10px] text-slate-400 font-mono-tabular whitespace-nowrap">
                            {formatPrice(unitPrice)} × {item.quantity}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedItems.length === 0 && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 text-center font-medium">
                  {t.selectItemToPayHint}
                </p>
              )}
              </section>

              {/* SECTION 2: Shipping Location Selector & Recipient Contact */}
              <section className="bg-white border border-sky-100 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sky-100">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-xl bg-red-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <h3 className="font-display text-sm sm:text-base font-bold text-slate-900">
                      {t.confirmAddressStepTitle} ({savedAddresses.length}/3)
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {language === 'th'
                      ? 'เลือกจากโปรไฟล์เท่านั้น'
                      : language === 'en'
                      ? 'Saved in Profile only'
                      : language === 'zh'
                      ? '仅限个人资料已存地址'
                      : 'ເລືອກຈາກໂປຣໄຟລ໌ເທົ່ານັ້ນ'}
                  </span>
                </div>

                {!currentCustomer && (
                  <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-between gap-3 text-xs">
                    <span className="text-sky-900">
                      ເຂົ້າສູ່ລະບົບເພື່ອໃຊ້ທີ່ຢູ່ທີ່ບັນທຶກໄວ້
                    </span>
                    <button
                      type="button"
                      onClick={onRequireLogin}
                      className="px-3 py-1.5 font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg whitespace-nowrap shrink-0"
                    >
                      ເຂົ້າສູ່ລະບົບ
                    </button>
                  </div>
                )}

                {/* Strictly Select Only From Saved Profile Shipping Addresses */}
                <div className="space-y-3">
                  {currentCustomer && savedAddresses.length > 0 ? (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {savedAddresses.map((addr) => {
                        const isSelected = selectedAddressId === addr.id;
                        const cInfo = getCarrierInfoByNameOrId(
                          addr.carrierId,
                          addr.shippingBranch
                        );
                        const branchDisplay =
                          addr.branchName || addr.addressDetail || '';
                        return (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => handleSelectSavedAddress(addr)}
                            className={`w-full p-3.5 rounded-2xl border-2 text-left text-xs transition-colors flex items-center justify-between gap-3 ${
                              isSelected
                                ? 'border-red-600 bg-red-50/80 text-red-950'
                                : 'border-red-100 bg-white text-slate-700 hover:border-red-300'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {cInfo && (
                                <img
                                  src={cInfo.logoUrl}
                                  alt={cInfo.labels[language]}
                                  className="w-10 h-10 rounded-xl bg-white p-1 border border-red-100 object-contain shrink-0"
                                />
                              )}
                              <div className="min-w-0">
                                <p className="font-bold text-sm truncate">
                                  {cInfo
                                    ? cInfo.labels[language]
                                    : addr.shippingBranch}
                                </p>
                                <p className="text-slate-700 truncate mt-0.5">
                                  {addr.province}
                                  {addr.district ? ` · ${addr.district}` : ''}
                                </p>
                                {branchDisplay && (
                                  <p className="text-red-700 font-semibold truncate mt-0.5">
                                    {t.branchNameLabel}: {branchDisplay}
                                  </p>
                                )}
                              </div>
                            </div>

                            <span
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? 'border-red-600 bg-red-600 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {isSelected && (
                                <Check className="w-3 h-3 stroke-[3]" />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 leading-relaxed">
                      <p className="flex-1 min-w-[200px]">
                        {language === 'th'
                          ? 'เลือกได้เฉพาะที่ตั้งจัดส่งที่บันทึกไว้ในโปรไฟล์เท่านั้น หากเพิ่มที่อยู่ใหม่แล้วระบบจะพากลับหน้าชำระเงินอัตโนมัติ'
                          : language === 'en'
                          ? 'Select a saved Profile shipping address. Adding a new address will automatically return you to Checkout.'
                          : language === 'zh'
                          ? '请选择个人资料中保存的收货地址，新增并保存后将自动返回结算页面。'
                          : 'ເລືອກໄດ້ສະເພາະທີ່ຕັ້ງຈັດສົ່ງທີ່ບັນທຶກໄວ້ໃນໂປຣໄຟລ໌ ຫາກເພີ່ມທີ່ຢູ່ໃໝ່ແລ້ວລະບົບຈະພາກັບມາໜ້າຊຳລະເງິນອັດຕະໂນມັດ'}
                      </p>
                      {onGoToProfileAddress && savedAddresses.length < 3 && (
                        <button
                          type="button"
                          onClick={onGoToProfileAddress}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold shrink-0 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>
                            {language === 'th'
                              ? 'เพิ่มที่อยู่ใหม่'
                              : language === 'en'
                              ? 'Add Address'
                              : language === 'zh'
                              ? '新增地址'
                              : 'ເພີ່ມທີ່ຢູ່ໃໝ່'}
                          </span>
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="p-5 rounded-2xl bg-amber-50/80 border-2 border-amber-200 text-center space-y-3">
                    <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 mx-auto flex items-center justify-center">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-amber-950">
                        {language === 'th'
                          ? 'ยังไม่มีที่ตั้งจัดส่งที่บันทึกไว้ในโปรไฟล์'
                          : language === 'en'
                          ? 'No Saved Shipping Address in Profile'
                          : language === 'zh'
                          ? '个人资料中尚未保存收货地址'
                          : 'ຍັງບໍ່ມີທີ່ຕັ້ງຈັດສົ່ງທີ່ບັນທຶກໄວ້ໃນໂປຣໄຟລ໌'}
                      </p>
                      <p className="text-xs text-amber-900 leading-relaxed">
                        {language === 'th'
                          ? 'ไม่สามารถเพิ่มที่ตั้งจัดส่งในหน้าชำระเงินได้ กรุณาไปเพิ่มสถานที่จัดส่งในหน้าโปรไฟล์ก่อนทำการชำระเงิน'
                          : language === 'en'
                          ? 'New shipping locations cannot be added during checkout. Please save a shipping address in your Profile first.'
                          : language === 'zh'
                          ? '结算页面无法直接新增收货地址，请先前往个人资料页面添加收货地址后再付款。'
                          : 'ບໍ່ສາມາດເພີ່ມທີ່ຕັ້ງຈັດສົ່ງໃນໜ້າຊຳລະເງິນໄດ້ ກະລຸນາໄປເພີ່ມສະຖານທີ່ຈັດສົ່ງໃນໜ້າໂປຣໄຟລ໌ກ່ອນຊຳລະເງິນ'}
                      </p>
                    </div>
                    {onGoToProfileAddress && (
                      <button
                        type="button"
                        onClick={onGoToProfileAddress}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors shadow-xs"
                      >
                        <UserRound className="w-4 h-4 shrink-0" />
                        <span>
                          {language === 'th'
                            ? 'ไปเพิ่มที่ตั้งจัดส่งในโปรไฟล์'
                            : language === 'en'
                            ? 'Go to Profile to Add Address'
                            : language === 'zh'
                            ? '前往个人资料添加收货地址'
                            : 'ໄປເພີ່ມທີ່ຕັ້ງຈັດສົ່ງໃນໂປຣໄຟລ໌'}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Customer Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-red-100">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.recipientLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={t.recipientLabel}
                    className="w-full px-3.5 py-2 text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.newPhoneLabel
                      .replace('ໃໝ່ ', '')
                      .replace('ใหม่ ', '')
                      .replace('New ', '')
                      .replace('新', '')}
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="020xxxxxxxx"
                    className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ລາຍລະອຽດການຈັດສົ່ງ
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="ເຊັ່ນ ໂທແຈ້ງກ່ອນສົ່ງ ຫຼື ລາຍລະອຽດເພີ່ມເຕີມສຳລັບການຈັດສົ່ງ"
                  className="w-full px-3.5 py-2 text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>

              </section>

              {/* SECTION 3: Points / Accumulated Balance & Discount Voucher Code */}
              <section className="bg-white border border-sky-100 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-sky-100">
                  <span className="w-7 h-7 rounded-xl bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <h3 className="font-display text-sm sm:text-base font-bold text-slate-900">
                    {language === 'th'
                      ? 'โค้ดส่วนลดและพอยต์ / ยอดเงินสะสม'
                      : language === 'en'
                      ? 'Discount Voucher & Points / Accumulated Balance'
                      : language === 'zh'
                      ? '优惠券与积分 / 累计余额抵扣'
                      : 'ບັດສ່ວນຫຼຸດ ແລະ ພອຍ / ຍອດເງິນສະສົມ'}
                  </h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
              {/* 1. Points / Accumulated Store Credit Deduction Section */}
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white border border-emerald-200 p-1 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden">
                      <img
                        src={LOGO_STORE_CREDIT_URL}
                        alt="ຍອດສະສົມ"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-emerald-950">
                        {language === 'th'
                          ? 'พอยต์ / ยอดเงินสะสมคงเหลือ'
                          : language === 'en'
                          ? 'Points / Accumulated Balance'
                          : language === 'zh'
                          ? '积分 / 累计余额'
                          : 'ພອຍ / ຍອດເງິນສະສົມຄົງເຫຼືອ'}
                      </p>
                      <p className="font-mono-tabular text-sm font-extrabold text-emerald-700">
                        {formatPrice(availableStoreCredit)}
                      </p>
                    </div>
                  </div>

                  {/* Use / Don't Use Choice */}
                  <div className="inline-flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setUseStoreCredit(false);
                        setConfirmedCreditAmount(0);
                        setCreditFeedback(null);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                        !useStoreCredit
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {language === 'th'
                        ? 'ไม่ใช้'
                        : language === 'en'
                        ? 'Do not use'
                        : language === 'zh'
                        ? '不使用'
                        : 'ບໍ່ໃຊ້'}
                    </button>
                    <button
                      type="button"
                      disabled={availableStoreCredit <= 0}
                      onClick={() => {
                        setUseStoreCredit(true);
                        setCreditMode('all');
                        setCustomCreditInput(String(maxUsableCredit));
                        setCreditFeedback(null);
                      }}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                        useStoreCredit
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-white text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                      }`}
                    >
                      {language === 'th'
                        ? 'ใช้'
                        : language === 'en'
                        ? 'Use'
                        : language === 'zh'
                        ? '使用'
                        : 'ໃຊ້'}
                    </button>
                  </div>
                </div>

                {availableStoreCredit <= 0 ? (
                  <p className="text-[11px] text-emerald-800/80">
                    {language === 'th'
                      ? 'ยังไม่มีพอยต์หรือยอดเงินสะสมสำหรับหักส่วนลดในขณะนี้'
                      : language === 'en'
                      ? 'You currently have no accumulated balance available to redeem.'
                      : language === 'zh'
                      ? '当前暂无可抵扣的积分或累计余额。'
                      : 'ຍັງບໍ່ມີພອຍ ຫຼື ຍອດເງິນສະສົມສຳລັບຫັກສ່ວນຫຼຸດໃນຂະນະນີ້'}
                  </p>
                ) : (
                  useStoreCredit && (
                    <div className="pt-2.5 border-t border-emerald-200/80 space-y-2.5">
                      {/* Sub-options: Use All vs Custom Amount */}
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setCreditMode('all');
                            setCustomCreditInput(String(maxUsableCredit));
                            setCreditFeedback(null);
                          }}
                          className={`px-3 py-2 rounded-xl text-xs font-bold border text-left transition-all ${
                            creditMode === 'all'
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                              : 'bg-white text-emerald-900 border-emerald-200 hover:bg-emerald-100/60'
                          }`}
                        >
                          <p className="leading-tight">
                            {language === 'th'
                              ? 'ใช้ทั้งหมด'
                              : language === 'en'
                              ? 'Use All'
                              : language === 'zh'
                              ? '全部使用'
                              : 'ໃຊ້ທັງໝົດ'}
                          </p>
                          <p
                            className={`font-mono-tabular text-[11px] mt-0.5 ${
                              creditMode === 'all'
                                ? 'text-emerald-100'
                                : 'text-emerald-700'
                            }`}
                          >
                            {formatPrice(maxUsableCredit)}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setCreditMode('custom');
                            if (!customCreditInput) {
                              setCustomCreditInput(String(maxUsableCredit));
                            }
                            setCreditFeedback(null);
                          }}
                          className={`px-3 py-2 rounded-xl text-xs font-bold border text-left transition-all ${
                            creditMode === 'custom'
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                              : 'bg-white text-emerald-900 border-emerald-200 hover:bg-emerald-100/60'
                          }`}
                        >
                          <p className="leading-tight">
                            {language === 'th'
                              ? 'ระบุจำนวนเอง'
                              : language === 'en'
                              ? 'Custom Amount'
                              : language === 'zh'
                              ? '自定义金额'
                              : 'ລະບຸຈຳນວນເອງ'}
                          </p>
                          <p
                            className={`text-[11px] mt-0.5 ${
                              creditMode === 'custom'
                                ? 'text-emerald-100'
                                : 'text-emerald-700'
                            }`}
                          >
                            {language === 'th'
                              ? 'พิมพ์จำนวน (กีบ)'
                              : language === 'en'
                              ? 'Enter amount (LAK)'
                              : language === 'zh'
                              ? '输入金额 (基普)'
                              : 'ພິມຈຳນວນ (ກີບ)'}
                          </p>
                        </button>
                      </div>

                      {/* Custom input + Confirm Button */}
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-700 font-mono-tabular">
                            ₭
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={maxUsableCredit}
                            step={1000}
                            disabled={creditMode === 'all'}
                            value={
                              creditMode === 'all'
                                ? String(maxUsableCredit)
                                : customCreditInput
                            }
                            onChange={(e) => {
                              setCreditMode('custom');
                              setCustomCreditInput(e.target.value);
                              setCreditFeedback(null);
                            }}
                            placeholder={String(maxUsableCredit)}
                            className="w-full pl-7 pr-3 py-2 text-xs font-mono-tabular font-bold bg-white border border-emerald-300 rounded-xl focus:outline-none focus:border-emerald-600 disabled:bg-emerald-100/50 disabled:text-emerald-900"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const requested =
                              creditMode === 'all'
                                ? maxUsableCredit
                                : Math.round(Number(customCreditInput) || 0);
                            if (requested <= 0) {
                              setConfirmedCreditAmount(0);
                              setCreditFeedback({
                                ok: false,
                                text:
                                  language === 'th'
                                    ? 'กรุณาระบุจำนวนยอดสะสมมากกว่า 0'
                                    : language === 'en'
                                    ? 'Please enter an amount greater than 0.'
                                    : language === 'zh'
                                    ? '请输入大于 0 的抵扣金额。'
                                    : 'ກະລຸນາລະບຸຈຳນວນຍອດສະສົມຫຼາຍກວ່າ 0',
                              });
                              return;
                            }
                            if (requested > availableStoreCredit) {
                              setCreditFeedback({
                                ok: false,
                                text:
                                  language === 'th'
                                    ? `ยอดที่ระบุเกินยอดสะสมที่มีอยู่ (สูงสุด ${formatPrice(availableStoreCredit)})`
                                    : language === 'en'
                                    ? `Amount exceeds your available balance (max ${formatPrice(availableStoreCredit)}).`
                                    : language === 'zh'
                                    ? `输入金额超过可用余额（最高 ${formatPrice(availableStoreCredit)}）。`
                                    : `ຍອດທີ່ລະບຸເກີນຍອດສະສົມທີ່ມີຢູ່ (ສູງສຸດ ${formatPrice(availableStoreCredit)})`,
                              });
                              return;
                            }
                            const applied = Math.min(requested, maxUsableCredit);
                            setConfirmedCreditAmount(applied);
                            setCustomCreditInput(String(applied));
                            const remainAfter = Math.max(
                              0,
                              availableStoreCredit - applied
                            );
                            setCreditFeedback({
                              ok: true,
                              text:
                                language === 'th'
                                  ? `ยืนยันหักยอดสะสม -${formatPrice(applied)} แล้ว · คงเหลือหลังสั่งซื้อ ${formatPrice(remainAfter)}`
                                  : language === 'en'
                                  ? `Confirmed -${formatPrice(applied)} deduction · Remaining: ${formatPrice(remainAfter)}`
                                  : language === 'zh'
                                  ? `已确认抵扣 -${formatPrice(applied)} · 下单后余额 ${formatPrice(remainAfter)}`
                                  : `ຢືນຢັນຫັກຍອດສະສົມ -${formatPrice(applied)} ແລ້ວ · ຄົງເຫຼືອຫຼັງສັ່ງຊື້ ${formatPrice(remainAfter)}`,
                            });
                          }}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap shrink-0 shadow-xs transition-colors"
                        >
                          {language === 'th'
                            ? 'ยืนยัน'
                            : language === 'en'
                            ? 'Confirm'
                            : language === 'zh'
                            ? '确认'
                            : 'ຢືນຢັນ'}
                        </button>
                      </div>

                      {creditFeedback && (
                        <p
                          className={`text-[11px] font-bold ${
                            creditFeedback.ok ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {creditFeedback.text}
                        </p>
                      )}
                    </div>
                  )
                )}
              </div>

              {/* 2. Discount Voucher / Promo Code Section (Saved Picker + Direct Input + Max 1 per Order + Confirm) */}
              <div className="p-4 rounded-2xl bg-rose-50/45 border border-rose-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-white border border-rose-200 p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
                      <img
                        src={LOGO_VOUCHER_URL}
                        alt="ບັດສ່ວນຫຼຸດ"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-rose-950">
                        {language === 'th'
                          ? 'บัตรส่วนลด / คูปอง'
                          : language === 'en'
                          ? 'Discount Voucher / Promo Code'
                          : language === 'zh'
                          ? '优惠券 / 折扣码'
                          : 'ບັດສ່ວນຫຼຸດ / ຄູປອງ'}
                      </p>
                      <p className="text-[10px] text-rose-700/80 font-semibold">
                        {language === 'th'
                          ? 'เลือกใช้ได้สูงสุด 1 ใบ (1 รหัส) ต่อ 1 รายการสั่งซื้อ'
                          : language === 'en'
                          ? 'Maximum 1 voucher (1 code) per order'
                          : language === 'zh'
                          ? '每笔订单最多使用 1 张优惠券（1 个折扣码）'
                          : 'ເລືອກໃຊ້ໄດ້ສູງສຸດ 1 ໃບ (1 ລະຫັດ) ຕໍ່ 1 ລາຍການສັ່ງຊື້'}
                      </p>
                    </div>
                  </div>
                  {activeVoucher && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedVoucherCode('');
                        setStagedVoucherCode('');
                        setVoucherFeedback(null);
                      }}
                      className="text-[11px] font-bold text-rose-700 hover:underline shrink-0"
                    >
                      {language === 'th'
                        ? 'ยกเลิกบัตร'
                        : language === 'en'
                        ? 'Remove'
                        : language === 'zh'
                        ? '取消使用'
                        : 'ຍົກເລີກບັດ'}
                    </button>
                  )}
                </div>

                {/* Saved Vouchers from Profile (Single Select) */}
                {savedValidVouchers.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-600">
                      {language === 'th'
                        ? `บัตรส่วนลดที่บันทึกไว้ในโปรไฟล์ (${savedValidVouchers.length} ใบ) — เลือก 1 ใบแล้วกดยืนยัน:`
                        : language === 'en'
                        ? `Saved vouchers from Profile (${savedValidVouchers.length}) — pick 1 & confirm:`
                        : language === 'zh'
                        ? `个人资料已保存优惠券 (${savedValidVouchers.length} 张) — 选择 1 张并确认：`
                        : `ບັດສ່ວນຫຼຸດທີ່ບັນທຶກໄວ້ໃນໂປຣໄຟລ໌ (${savedValidVouchers.length} ໃບ) — ເລືອກ 1 ໃບແລ້ວກົດຢືນຢັນ:`}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {savedValidVouchers.map((v) => {
                        const isConfirmed =
                          activeVoucher?.code.toLowerCase() === v.code.toLowerCase();
                        const isStaged =
                          !isConfirmed &&
                          stagedVoucherCode.toLowerCase() === v.code.toLowerCase();
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setStagedVoucherCode(v.code);
                              setVoucherInput('');
                              setVoucherFeedback(null);
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all font-mono-tabular ${
                              isConfirmed
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                : isStaged
                                ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                                : 'bg-white text-rose-800 border-rose-200 hover:bg-rose-50'
                            }`}
                          >
                            {isConfirmed ? '✓ ' : ''}
                            {v.code} (-{formatPrice(v.discountAmount)})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    {language === 'th'
                      ? 'ยังไม่มีบัตรส่วนลดที่บันทึกไว้ในโปรไฟล์ สามารถกรอกรหัสส่วนลดใหม่ด้านล่างได้เลย'
                      : language === 'en'
                      ? 'No saved vouchers in Profile yet. Enter a promo code directly below.'
                      : language === 'zh'
                      ? '个人资料中暂无已保存优惠券，可直接在下方输入折扣码。'
                      : 'ຍັງບໍ່ມີບັດສ່ວນຫຼຸດທີ່ບັນທຶກໄວ້ໃນໂປຣໄຟລ໌ ສາມາດປ້ອນລະຫັດສ່ວນຫຼຸດໃໝ່ດ້ານລຸ່ມໄດ້ເລີຍ'}
                  </p>
                )}

                {/* Direct Voucher Code Input + Confirm Button (Confirms either typed code OR selected saved voucher) */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={voucherInput}
                    onChange={(e) => {
                      setVoucherInput(e.target.value);
                      if (e.target.value.trim()) {
                        setStagedVoucherCode('');
                      }
                      setVoucherFeedback(null);
                    }}
                    placeholder={
                      language === 'th'
                        ? 'พิมพ์รหัสส่วนลดใหม่ เช่น #minishop1234567'
                        : language === 'en'
                        ? 'Enter promo code e.g. #minishop1234567'
                        : language === 'zh'
                        ? '输入新折扣码，如 #minishop1234567'
                        : 'ພິມລະຫັດບັດສ່ວນຫຼຸດໃໝ່ ເຊັ່ນ #minishop1234567'
                    }
                    className="flex-1 px-3 py-2 text-xs font-mono-tabular bg-white border border-rose-200 rounded-xl focus:outline-none focus:border-rose-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const candidate = (
                        voucherInput.trim() || stagedVoucherCode.trim()
                      ).trim();
                      if (!candidate) {
                        setVoucherFeedback({
                          ok: false,
                          text:
                            language === 'th'
                              ? 'กรุณาเลือกบัตรส่วนลดหรือพิมพ์รหัสส่วนลดก่อนกดยืนยัน'
                              : language === 'en'
                              ? 'Please select a voucher or enter a code before confirming.'
                              : language === 'zh'
                              ? '请先选择优惠券或输入折扣码后再确认。'
                              : 'ກະລຸນາເລືອກບັດສ່ວນຫຼຸດ ຫຼື ພິມລະຫັດກ່ອນກົດຢືນຢັນ',
                        });
                        return;
                      }
                      const normalizedWithHash = candidate.startsWith('#')
                        ? candidate
                        : `#${candidate}`;
                      const matchedAny = vouchers.find(
                        (v) =>
                          v.code.toLowerCase() === candidate.toLowerCase() ||
                          v.code.toLowerCase() === normalizedWithHash.toLowerCase()
                      );
                      if (!matchedAny) {
                        setVoucherFeedback({
                          ok: false,
                          text:
                            language === 'th'
                              ? 'ไม่พบรหัสบัตรส่วนลดนี้ในระบบ กรุณาตรวจสอบรหัสอีกครั้ง'
                              : language === 'en'
                              ? 'Voucher code not found. Please check and try again.'
                              : language === 'zh'
                              ? '未找到该折扣码，请核对后重试。'
                              : 'ລົ້ມເຫຼວ — ບໍ່ພົບລະຫັດບັດສ່ວນຫຼຸດນີ້ໃນລະບົບ',
                        });
                        return;
                      }
                      if (usedVoucherSet.has(matchedAny.code.toLowerCase())) {
                        setVoucherFeedback({
                          ok: false,
                          text:
                            language === 'th'
                              ? `คุณใช้บัตรส่วนลด ${matchedAny.code} ไปแล้ว ไม่สามารถใช้ซ้ำได้`
                              : language === 'en'
                              ? `You have already redeemed ${matchedAny.code}.`
                              : language === 'zh'
                              ? `您已使用过优惠券 ${matchedAny.code}，无法重复使用。`
                              : `ທ່ານໃຊ້ບັດສ່ວນຫຼຸດ ${matchedAny.code} ໄປແລ້ວ ບໍ່ສາມາດໃຊ້ຊ້ຳໄດ້`,
                        });
                        return;
                      }
                      if (!isVoucherValidNow(matchedAny)) {
                        setVoucherFeedback({
                          ok: false,
                          text:
                            language === 'th'
                              ? 'บัตรส่วนลดนี้หมดอายุ ปิดใช้งาน หรือสิทธิ์เต็มแล้ว'
                              : language === 'en'
                              ? 'This voucher is expired, inactive, or fully redeemed.'
                              : language === 'zh'
                              ? '该优惠券已过期、停用或已领完。'
                              : 'ລົ້ມເຫຼວ — ບັດສ່ວນຫຼຸດນີ້ໝົດອາຍຸ ຫຼື ສິດເຕັມແລ້ວ',
                        });
                        return;
                      }
                      setSelectedVoucherCode(matchedAny.code);
                      setStagedVoucherCode(matchedAny.code);
                      setVoucherInput('');
                      setVoucherFeedback({
                        ok: true,
                        text:
                          language === 'th'
                            ? `ยืนยันใช้บัตรส่วนลด ${matchedAny.code} แล้ว · ลดทันที -${formatPrice(matchedAny.discountAmount)}`
                            : language === 'en'
                            ? `Applied ${matchedAny.code} · Instant discount -${formatPrice(matchedAny.discountAmount)}`
                            : language === 'zh'
                            ? `已确认使用 ${matchedAny.code} · 立减 -${formatPrice(matchedAny.discountAmount)}`
                            : `ສຳເລັດ — ຢືນຢັນໃຊ້ບັດ ${matchedAny.code} ຫຼຸດທັນທີ -${formatPrice(matchedAny.discountAmount)}`,
                      });
                    }}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold whitespace-nowrap shrink-0 shadow-xs transition-colors"
                  >
                    {language === 'th'
                      ? 'ยืนยัน'
                      : language === 'en'
                      ? 'Confirm'
                      : language === 'zh'
                      ? '确认'
                      : 'ຢືນຢັນ'}
                  </button>
                </div>

                {voucherFeedback && (
                  <p
                    className={`text-[11px] font-bold ${
                      voucherFeedback.ok ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {voucherFeedback.text}
                  </p>
                )}
              </div>

                </div>
              </section>

              {/* SECTION 4: Payment Bank Selection & Grand Total Summary (Bottom of Scrollable Page — Unfixed) */}
              <section className="bg-white border border-sky-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5">
                <div className="flex items-center gap-2.5 pb-3 border-b border-sky-100">
                  <span className="w-7 h-7 rounded-xl bg-sky-700 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    4
                  </span>
                  <div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-slate-900">
                      {t.selectBankStepTitle}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {t.selectBankStepSubtitle}
                    </p>
                  </div>
                </div>

                {/* 4 Customer Banks Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                  {CUSTOMER_BANK_OPTIONS.map((bank) => {
                    const isSelected = paymentMethod === bank.id;
                    const linkedAcc = currentCustomer?.bankAccounts?.find(
                      (b) => b.bankId === bank.id
                    );

                    return (
                      <button
                        key={bank.id}
                        type="button"
                        onClick={() => setPaymentMethod(bank.id)}
                        className={`w-full p-3.5 rounded-2xl border-2 text-left transition-colors flex items-center justify-between gap-3 ${
                          isSelected
                            ? `${bank.accentBorder} ${bank.accentBg}`
                            : 'border-slate-200 bg-white hover:border-sky-300'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <BankLogo bankId={bank.id} className="w-11 h-11 shrink-0" />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="text-sm font-bold text-slate-900">
                                {bank.shortName}
                              </p>
                              {linkedAcc && (
                                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-md">
                                  {t.linkedAccountBadge}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-600 truncate mt-0.5">
                              {bank.fullName[language]}
                            </p>
                            {linkedAcc && (
                              <p className="text-[10px] text-slate-500 font-mono-tabular truncate mt-0.5">
                                {linkedAcc.accountName} · {linkedAcc.accountNumber}
                              </p>
                            )}
                          </div>
                        </div>

                        <span
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'border-sky-600 bg-sky-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Official Store Receiving Bank Account + Selected Shipping Recap */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-50 to-cyan-50 border border-sky-200 space-y-1 text-xs">
                    <p className="font-bold text-sky-950">ບັນຊີທະນາຄານຫຼັກສຳລັບຮັບໂອນເງິນ</p>
                    <p className="text-slate-700">
                      ຊື່ບັນຊີ:{' '}
                      <strong className="text-slate-950">{adminReceivingBank.accountName}</strong>
                    </p>
                    <p className="text-slate-700 font-mono-tabular">
                      ເລກບັນຊີ:{' '}
                      <strong className="text-sky-800 text-sm">
                        {adminReceivingBank.accountNumber}
                      </strong>
                    </p>
                  </div>

                  {hasConfirmedShipping && (
                    <div className="p-4 rounded-2xl bg-red-50/70 border border-red-200 flex items-center gap-3">
                      {activeCarrierInfo ? (
                        <img
                          src={activeCarrierInfo.logoUrl}
                          alt={activeCarrierInfo.labels[language]}
                          className="w-10 h-10 rounded-xl bg-white p-1 border border-red-100 object-contain shrink-0"
                        />
                      ) : (
                        <MapPin className="w-5 h-5 text-red-600 shrink-0" />
                      )}
                      <div className="text-xs min-w-0">
                        <p className="font-bold text-red-950 truncate">
                          {customerName} · {customerPhone}
                        </p>
                        <p className="text-slate-700 truncate mt-0.5">
                          {activeCarrierInfo
                            ? activeCarrierInfo.labels[language]
                            : shippingBranch}{' '}
                          · {province}
                          {district ? ` · ${district}` : ''}
                          {branchName ? ` (${branchName})` : ''}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Grand Total Summary Box (Naturally at the very bottom of the scrollable page) */}
                <div className="p-5 sm:p-6 rounded-2xl bg-[#F8FCFF] border border-sky-200 space-y-4">
                  {renderFeeSummary()}

                  {formError && (
                    <p
                      role="alert"
                      className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5"
                    >
                      {formError}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={selectedItems.length === 0}
                    onClick={handleConfirmSinglePageCheckout}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 text-sm sm:text-base font-bold text-white bg-gradient-to-r from-sky-600 to-cyan-500 hover:from-sky-700 hover:to-cyan-600 disabled:bg-slate-300 disabled:from-slate-300 disabled:to-slate-300 disabled:cursor-not-allowed rounded-2xl transition-all shadow-sm cursor-pointer"
                  >
                    <CreditCardCheckIcon className="w-5 h-5 shrink-0" />
                    <span>ຢືນຢັນການຊຳລະ</span>
                  </button>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
