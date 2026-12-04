import React, { useMemo, useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  BellRing,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileSpreadsheet,
  Landmark,
  LogOut,
  Mail,
  Megaphone,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Store,
  UserCog,
  Users,
  XCircle,
} from 'lucide-react';
import {
  AdminExpenseRecord,
  AdminRole,
  AppLanguage,
  BankAccountSettings,
  CustomerKycData,
  CustomerProfile,
  DiscountVoucher,
  ManagedAdminAccount,
  OrderRecord,
  OrderTrackingStatus,
  Product,
  PromoAdRecord,
  SavedBankAccount,
  ShopApplicationFieldRejection,
  ShopApplicationRecord,
  ShopType,
  StoreChangeFieldKey,
  StoreChangeRequestRecord,
  StoreProfile,
  WorkspaceConfig,
} from '../types/shop';
import { ADMIN_I18N } from '../i18n/adminTranslations';
import { GoogleSignInButton } from './GoogleSignInButton';
import { AdminOrderLookupTab } from './admin/AdminOrderLookupTab';
import { AdminStoreManagerTab } from './admin/AdminStoreManagerTab';
import {
  AdminCreateCustomerPayload,
  AdminCustomersTab,
  AdminUpdateCustomerPayload,
} from './admin/AdminCustomersTab';
import { AdminPaymentsTab } from './admin/AdminPaymentsTab';
import { GoogleSheetsExportPayload } from './admin/FinanceReportFullscreenModal';
import { AdminVouchersTab } from './admin/AdminVouchersTab';
import { AdminChatCenterTab } from './admin/AdminChatCenterTab';
import { AdminRolesManagerTab } from './admin/AdminRolesManagerTab';
import { AdminShopApplicationsTab } from './admin/AdminShopApplicationsTab';
import { AdminGameTopUpTab } from './admin/AdminGameTopUpTab';
import { AdminAdsManagerTab } from './admin/AdminAdsManagerTab';
import { GameTopUpItem } from './GameTopUpBanner';
import { getStoreIdForProduct } from '../data/storeReviews';
import { SafeSection } from './ErrorBoundary';
import {
  readSupportSessions,
  startFirestoreChatSync,
  SUPPORT_CHAT_UPDATED_EVENT,
} from '../services/supportChatService';
import { auth } from '../services/firebaseAuth';
import { isAppAdminUser } from '../services/firebaseDb';
import {
  LOGO_GAMING_CATEGORY_URL,
  LOGO_VOUCHER_URL,
} from '../data/brandLogos';
import { useCurrency } from '../context/CurrencyContext';

type AdminTabId =
  | 'orders'
  | 'stores'
  | 'shop_apps'
  | 'customers'
  | 'payments'
  | 'vouchers'
  | 'game_topup'
  | 'ads'
  | 'chats'
  | 'admins'
  | 'workspace';

interface AdminBackendSectionProps {
  language: AppLanguage;
  adminDisplayName?: string;
  adminRole?: AdminRole;
  adminShopType?: ShopType;
  assignedStoreId?: string;
  assignedStoreName?: string;
  // Stores & Products
  stores: StoreProfile[];
  onSaveStore: (store: StoreProfile) => void;
  onDeleteStore?: (storeId: string) => void;
  products: Product[];
  onSaveProductEdit: (product: Product) => void;
  onAddProductToStore: (product: Product) => void;
  onDeleteProduct?: (productId: string) => void;
  // Vouchers
  vouchers: DiscountVoucher[];
  onSaveVoucher: (voucher: DiscountVoucher) => void;
  onDeleteVoucher: (voucherId: string) => void;
  // Game Top-Up
  gameTopUps?: GameTopUpItem[];
  onSaveGameTopUp?: (game: GameTopUpItem) => void;
  onDeleteGameTopUp?: (gameId: string) => void;
  // Ads & Promotions
  promoAds?: PromoAdRecord[];
  onPromoAdsChange?: (ads: PromoAdRecord[]) => void;
  // Customers
  registeredCustomers: CustomerProfile[];
  onCustomersBulkUpdated?: () => void;
  onResetCustomerPassword: (customerId: string, newPassword: string) => void;
  onAdminUpdateCustomerKyc?: (
    customerId: string,
    nextKyc: CustomerKycData,
    nextBankAccounts: SavedBankAccount[]
  ) => void;
  onApproveCustomerKyc?: (customerId: string) => void;
  onRejectCustomerKyc?: (customerId: string, reason: string) => void;
  onAdminCreateCustomer?: (payload: AdminCreateCustomerPayload) => Promise<void>;
  onAdminUpdateCustomer?: (
    customerId: string,
    payload: AdminUpdateCustomerPayload
  ) => Promise<void>;
  onToggleBlockCustomer?: (
    customerId: string,
    blocked: boolean
  ) => Promise<void>;
  onDeleteCustomer?: (customerId: string) => Promise<void>;
  // Orders & Bills
  orders: OrderRecord[];
  onOpenReceipt: (order: OrderRecord) => void;
  onConfirmBankPaymentReceived: (orderId: string) => void;
  onRejectBankPayment: (orderId: string) => void;
  onUpdateOrderTrackingStatus: (orderId: string, status: OrderTrackingStatus) => void;
  onAdminUpdateOrderStage?: (
    orderId: string,
    stage: 'paid' | 'packing' | 'shipping' | 'delivered' | 'cancelled',
    note?: string,
    proofImageUrl?: string,
    options?: import('../utils/orderStageRules').AdminOrderStageOptions
  ) => void;
  // Shop Applications & Full Shop Owner Creation
  shopApplications?: ShopApplicationRecord[];
  onUpdateShopApplication?: (
    applicationId: string,
    updates: Partial<ShopApplicationRecord>
  ) => Promise<void>;
  onRejectShopApplication?: (
    applicationId: string,
    rejectedFields: ShopApplicationFieldRejection[],
    adminNote?: string
  ) => Promise<void>;
  onApproveShopApplication?: (
    applicationId: string,
    payload: { shopCode?: string; password: string; adminNote?: string }
  ) => Promise<{ shopCode: string }>;
  storeChangeRequests?: StoreChangeRequestRecord[];
  onSubmitStoreChangeRequest?: (payload: {
    storeId: string;
    changes: Array<{ field: StoreChangeFieldKey; newValue?: string; reason?: string }>;
  }) => Promise<void>;
  onReviewStoreChangeRequest?: (
    requestId: string,
    decisions: Record<string, { status: 'approved' | 'rejected'; comment?: string }>
  ) => Promise<void>;
  onAdminFullShopOwnerCreated?: (payload: {
    account: ManagedAdminAccount;
    store: StoreProfile;
    application: ShopApplicationRecord;
  }) => void;
  onAdminSetOrderOutcome: (
    orderId: string,
    outcome: 'completed' | 'cancelled',
    note?: string
  ) => void;
  onMarkOrderOutOfStockRefund?: (orderId: string) => void;
  onUploadShippingBill?: (orderId: string, billImageUrl: string) => void;
  onClearAllOrders?: () => Promise<void> | void;
  // Bank, Income/Expense & Payment Monitor
  bankSettings: BankAccountSettings;
  onSaveBankSettings: (settings: BankAccountSettings) => void;
  adminExpenses: AdminExpenseRecord[];
  onAddAdminExpense: (expense: AdminExpenseRecord) => void;
  onUpdateAdminExpense?: (expense: AdminExpenseRecord) => void;
  onDeleteAdminExpense: (expenseId: string) => void;
  onExportFinanceReportToGoogleSheets?: (
    payload: GoogleSheetsExportPayload
  ) => Promise<{ spreadsheetUrl: string }>;
  // Google Workspace
  onRequestSyncProductsToSheet: () => void;
  onPullProductsFromSheet: () => Promise<void>;
  googleUser: User | null;
  needsGoogleAuth: boolean;
  isLoggingInGoogle: boolean;
  onGoogleLogin: () => void;
  onGoogleLogout: () => void;
  workspaceConfig: WorkspaceConfig;
  onUpdateNotifyEmail: (email: string) => void;
  onCreateNewSheet: () => Promise<void>;
  onConnectExistingSheet: (rawInput: string) => Promise<void>;
  isSheetBusy: boolean;
  sheetCustomers: Array<{
    customerId: string;
    registeredAt: string;
    fullName: string;
    phone: string;
    otpStatus: string;
  }>;
  onRefreshSheetData: () => Promise<void>;
  workspaceFeedback: { type: 'success' | 'error'; message: string } | null;
  initialAdminTab?: AdminTabId;
  initialFocusOrderId?: string;
  shippingNotifyByOrder?: Record<
    string,
    import('../services/accountSyncService').CustomerShippingNotifyResult
  >;
}

export const AdminBackendSection: React.FC<AdminBackendSectionProps> = ({
  language,
  adminDisplayName,
  adminRole = 'super_admin',
  adminShopType,
  assignedStoreId,
  assignedStoreName,
  stores,
  onSaveStore,
  onDeleteStore,
  products,
  onSaveProductEdit,
  onAddProductToStore,
  onDeleteProduct,
  vouchers,
  onSaveVoucher,
  onDeleteVoucher,
  gameTopUps = [],
  onSaveGameTopUp,
  onDeleteGameTopUp,
  promoAds = [],
  onPromoAdsChange,
  registeredCustomers,
  onCustomersBulkUpdated,
  onResetCustomerPassword,
  onAdminUpdateCustomerKyc,
  onApproveCustomerKyc,
  onRejectCustomerKyc,
  onAdminCreateCustomer,
  onAdminUpdateCustomer,
  onToggleBlockCustomer,
  onDeleteCustomer,
  orders,
  onOpenReceipt,
  onConfirmBankPaymentReceived,
  onRejectBankPayment,
  onUpdateOrderTrackingStatus,
  onAdminUpdateOrderStage,
  shopApplications = [],
  onUpdateShopApplication,
  onRejectShopApplication,
  onApproveShopApplication,
  storeChangeRequests = [],
  onSubmitStoreChangeRequest,
  onReviewStoreChangeRequest,
  onAdminFullShopOwnerCreated,
  onAdminSetOrderOutcome,
  onMarkOrderOutOfStockRefund,
  onUploadShippingBill,
  onClearAllOrders,
  bankSettings,
  onSaveBankSettings,
  adminExpenses,
  onAddAdminExpense,
  onUpdateAdminExpense,
  onDeleteAdminExpense,
  onExportFinanceReportToGoogleSheets,
  onRequestSyncProductsToSheet,
  onPullProductsFromSheet,
  googleUser,
  needsGoogleAuth,
  isLoggingInGoogle,
  onGoogleLogin,
  onGoogleLogout,
  workspaceConfig,
  onUpdateNotifyEmail,
  onCreateNewSheet,
  onConnectExistingSheet,
  isSheetBusy,
  sheetCustomers,
  onRefreshSheetData,
  workspaceFeedback,
  initialAdminTab,
  initialFocusOrderId,
  shippingNotifyByOrder,
}) => {
  const t = ADMIN_I18N[language] || ADMIN_I18N.lo;
  const { formatPrice } = useCurrency();

  // Super Admin Impersonation ("Login as Shop Owner") state
  const [impersonatingOwner, setImpersonatingOwner] =
    useState<ManagedAdminAccount | null>(null);

  const isEffectiveShopOwner =
    adminRole === 'shop_owner' || Boolean(impersonatingOwner);
  const effectiveStoreId = impersonatingOwner
    ? impersonatingOwner.storeId
    : adminRole === 'shop_owner'
    ? assignedStoreId
    : undefined;
  const effectiveStoreName = useMemo(() => {
    if (impersonatingOwner) {
      return (
        impersonatingOwner.storeName ||
        stores.find((s) => s.id === impersonatingOwner.storeId)?.name ||
        impersonatingOwner.storeId
      );
    }
    if (adminRole === 'shop_owner') {
      return (
        assignedStoreName ||
        stores.find((s) => s.id === assignedStoreId)?.name ||
        assignedStoreId
      );
    }
    return undefined;
  }, [impersonatingOwner, adminRole, assignedStoreId, assignedStoreName, stores]);

  const effectiveStoreProfile = useMemo(
    () =>
      effectiveStoreId
        ? stores.find((s) => s.id === effectiveStoreId)
        : undefined,
    [effectiveStoreId, stores]
  );

  const isGameTopUpShopOwner =
    isEffectiveShopOwner &&
    (impersonatingOwner?.shopType === 'game_topup' ||
      effectiveStoreProfile?.shopType === 'game_topup' ||
      (!impersonatingOwner && adminShopType === 'game_topup'));

  const generalStores = useMemo(
    () => stores.filter((s) => s.shopType !== 'game_topup'),
    [stores]
  );

  const visibleGameTopUps = useMemo(() => {
    if (!isEffectiveShopOwner || !effectiveStoreId) return gameTopUps;
    return gameTopUps.filter((g) => g.storeId === effectiveStoreId);
  }, [isEffectiveShopOwner, effectiveStoreId, gameTopUps]);

  // Scoped datasets for Shop Owner (or Super Admin impersonating a Shop Owner)
  const visibleOrders = useMemo(() => {
    if (!isEffectiveShopOwner || !effectiveStoreId) return orders;
    const productById = new Map(products.map((p) => [p.id, p]));
    return orders.filter((o) =>
      (o.items || []).some((item) => {
        if (item.storeId === effectiveStoreId) return true;
        const matchedProduct = productById.get(item.productId);
        return matchedProduct
          ? getStoreIdForProduct(matchedProduct) === effectiveStoreId
          : false;
      })
    );
  }, [isEffectiveShopOwner, effectiveStoreId, orders, products]);

  const visibleStores = useMemo(() => {
    if (!isEffectiveShopOwner || !effectiveStoreId) return stores;
    return stores.filter((s) => s.id === effectiveStoreId);
  }, [isEffectiveShopOwner, effectiveStoreId, stores]);

  const visibleProducts = useMemo(() => {
    if (!isEffectiveShopOwner || !effectiveStoreId) return products;
    return products.filter((p) => getStoreIdForProduct(p) === effectiveStoreId);
  }, [isEffectiveShopOwner, effectiveStoreId, products]);

  const visibleExpenses = useMemo(() => {
    if (!isEffectiveShopOwner || !effectiveStoreId) return adminExpenses;
    return adminExpenses.filter((e) => e.storeId === effectiveStoreId);
  }, [isEffectiveShopOwner, effectiveStoreId, adminExpenses]);

  const pendingOrders = visibleOrders.filter((o) => o.paymentStatus === 'ລໍຖ້າຊຳລະ');
  const awaitingApprovalOrders = pendingOrders.filter(
    (o) => o.paymentApprovalState !== 'rejected'
  );
  const pendingKycCustomers = isEffectiveShopOwner
    ? []
    : registeredCustomers.filter((c) => c.kyc?.status === 'pending');
  const pendingShopApps = isEffectiveShopOwner
    ? []
    : shopApplications.filter((a) => a.status === 'pending');
  const pendingStoreChangeReqs = isEffectiveShopOwner
    ? []
    : storeChangeRequests.filter((r) =>
        r.items.some((i) => i.status === 'pending')
      );
  const totalPendingShopActions =
    pendingShopApps.length + pendingStoreChangeReqs.length;

  const [activeTab, setActiveTab] = useState<AdminTabId>(() => {
    if (initialAdminTab) return initialAdminTab;
    if (initialFocusOrderId) return 'orders';
    return awaitingApprovalOrders.length > 0 ? 'payments' : 'orders';
  });
  const [orderLookupInitialQuery, setOrderLookupInitialQuery] = useState(
    initialFocusOrderId || ''
  );

  useEffect(() => {
    if (initialAdminTab) {
      setActiveTab(initialAdminTab);
    }
  }, [initialAdminTab]);

  useEffect(() => {
    if (initialFocusOrderId) {
      setOrderLookupInitialQuery(initialFocusOrderId);
      setActiveTab('orders');
    }
  }, [initialFocusOrderId]);

  // Ensure Shop Owner never lands on a forbidden tab (and separate general vs game_topup owners)
  useEffect(() => {
    if (!isEffectiveShopOwner) return;
    const allowed: AdminTabId[] = isGameTopUpShopOwner
      ? ['orders', 'game_topup', 'ads', 'payments', 'chats']
      : ['orders', 'stores', 'ads', 'payments', 'chats'];
    if (!allowed.includes(activeTab)) {
      setActiveTab(isGameTopUpShopOwner ? 'game_topup' : 'orders');
    }
  }, [isEffectiveShopOwner, isGameTopUpShopOwner, activeTab]);

  // Google Sheet Form
  const [sheetInput, setSheetInput] = useState('');
  const [notifyInput, setNotifyInput] = useState(workspaceConfig.notifyEmail);

  useEffect(() => {
    setNotifyInput(workspaceConfig.notifyEmail);
  }, [workspaceConfig.notifyEmail]);

  const handleJumpToCustomerOrders = (customerQuery: string) => {
    setOrderLookupInitialQuery(customerQuery);
    setActiveTab('orders');
  };

  const countUrgentChats = (list = readSupportSessions()) => {
    const scoped =
      isEffectiveShopOwner && effectiveStoreId
        ? list.filter((s) => s.channel === 'store' && s.storeId === effectiveStoreId)
        : list;
    return scoped.filter(
      (s) => s.status === 'waiting_agent' || (s.unreadByAdmin || 0) > 0
    ).length;
  };

  const [urgentChatAlerts, setUrgentChatAlerts] = useState<number>(() =>
    countUrgentChats()
  );

  useEffect(() => {
    const syncChatBadges = (list = readSupportSessions()) => {
      const scoped =
        isEffectiveShopOwner && effectiveStoreId
          ? list.filter((s) => s.channel === 'store' && s.storeId === effectiveStoreId)
          : list;
      setUrgentChatAlerts(
        scoped.filter(
          (s) => s.status === 'waiting_agent' || (s.unreadByAdmin || 0) > 0
        ).length
      );
    };
    syncChatBadges();
    const handleEvent = () => syncChatBadges();
    window.addEventListener(SUPPORT_CHAT_UPDATED_EVENT, handleEvent);

    let unsubChats: (() => void) | null = null;
    const currentUser = auth.currentUser;
    if (currentUser && isAppAdminUser(currentUser)) {
      unsubChats = startFirestoreChatSync({
        mode: 'admin',
        uid: currentUser.uid,
        onUpdate: (liveList) => syncChatBadges(liveList),
      });
    }

    return () => {
      window.removeEventListener(SUPPORT_CHAT_UPDATED_EVENT, handleEvent);
      if (unsubChats) unsubChats();
    };
  }, [isEffectiveShopOwner, effectiveStoreId]);

  const allAdminTabs: Array<{
    id: AdminTabId;
    label: string;
    count?: number;
    urgent?: boolean;
    icon: React.ReactNode;
    shopOwnerAllowed?: boolean;
  }> = [
    {
      id: 'orders',
      label: t.tabOrders,
      count: visibleOrders.length,
      icon: <ClipboardList className="w-3.5 h-3.5 shrink-0" />,
      shopOwnerAllowed: true,
    },
    {
      id: 'stores',
      label: isEffectiveShopOwner ? 'ຈັດການຮ້ານຄ້າ & ສິນຄ້າຂອງຂ້ອຍ' : t.tabStores,
      count: isEffectiveShopOwner ? visibleProducts.length : stores.length,
      icon: <Store className="w-3.5 h-3.5 shrink-0" />,
      shopOwnerAllowed: !isGameTopUpShopOwner,
    },
    {
      id: 'shop_apps',
      label: 'ຄຳຂໍເປີດຮ້ານຄ້າ',
      count:
        totalPendingShopActions > 0
          ? totalPendingShopActions
          : shopApplications.length + storeChangeRequests.length,
      urgent: totalPendingShopActions > 0,
      icon: <Store className="w-3.5 h-3.5 shrink-0" />,
      shopOwnerAllowed: false,
    },
    {
      id: 'customers',
      label: t.tabCustomers,
      count:
        pendingKycCustomers.length > 0
          ? pendingKycCustomers.length
          : registeredCustomers.length,
      urgent: pendingKycCustomers.length > 0,
      icon: <Users className="w-3.5 h-3.5 shrink-0" />,
      shopOwnerAllowed: false,
    },
    {
      id: 'payments',
      label: isEffectiveShopOwner ? 'ລາຍຮັບ-ລາຍຈ່າຍຮ້ານ' : t.tabPayments,
      count: pendingOrders.length,
      urgent: awaitingApprovalOrders.length > 0,
      icon: <Landmark className="w-3.5 h-3.5 shrink-0" />,
      shopOwnerAllowed: true,
    },
    {
      id: 'vouchers',
      label: 'ບັດສ່ວນຫຼຸດ',
      count: vouchers.length,
      icon: (
        <img
          src={LOGO_VOUCHER_URL}
          alt="ບັດສ່ວນຫຼຸດ"
          className="w-4 h-4 rounded-sm bg-white p-0.5 object-contain shrink-0"
        />
      ),
      shopOwnerAllowed: false,
    },
    {
      id: 'game_topup',
      label: isGameTopUpShopOwner ? 'ຈັດການຮ້ານເຕີມເກມຂອງຂ້ອຍ' : 'ຮ້ານເຕີມເກມ & ແພັກເກັດ',
      count: visibleGameTopUps.length,
      icon: (
        <img
          src={LOGO_GAMING_CATEGORY_URL}
          alt="ຈັດການເຕີມເກມ"
          className="w-4 h-4 rounded-sm bg-white p-0.5 object-contain shrink-0"
        />
      ),
      shopOwnerAllowed: isGameTopUpShopOwner,
    },
    {
      id: 'ads',
      label: 'ຈັດການໂຄສະນາ & ໂປຣໂມຊັນ',
      count: promoAds.filter((a) => a.expiresAt > Date.now()).length,
      icon: <Megaphone className="w-3.5 h-3.5 shrink-0" />,
      shopOwnerAllowed: true,
    },
    {
      id: 'chats',
      label: isEffectiveShopOwner ? 'ແຊັດລູກຄ້າຂອງຮ້ານ' : 'ແຊັດລູກຄ້າ & ຮ້ານຄ້າ',
      count: urgentChatAlerts,
      urgent: urgentChatAlerts > 0,
      icon: <MessageSquare className="w-3.5 h-3.5 shrink-0" />,
      shopOwnerAllowed: true,
    },
    {
      id: 'admins',
      label: 'ຈັດການແອັດມິນ',
      icon: <UserCog className="w-3.5 h-3.5 shrink-0" />,
      shopOwnerAllowed: false,
    },
    {
      id: 'workspace',
      label: t.tabWorkspace,
      icon: <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />,
      shopOwnerAllowed: false,
    },
  ];

  const adminTabs = isEffectiveShopOwner
    ? allAdminTabs.filter((tab) => tab.shopOwnerAllowed)
    : allAdminTabs;

  return (
    <section
      id="admin"
      className="w-full min-h-screen bg-transparent"
    >
      <div className="w-full max-w-none min-h-screen flex flex-col lg:flex-row">
        {/* Desktop Sticky Left Sidebar Navigation (w-64 / xl:w-72) — 3D Frosted Glass */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 shrink-0 bg-gradient-to-b from-white/84 via-[#EAF5FF]/78 to-[#D8EBFF]/74 backdrop-blur-2xl border-r border-white/90 shadow-[12px_0_36px_-14px_rgba(7,37,79,0.22)] lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] overflow-y-auto">
          <div className="p-5 border-b border-white/40 bg-gradient-to-br from-[#0A2540] via-[#0369A1] to-[#0284C7] text-white space-y-2.5 shadow-[inset_0_-1px_0_rgba(255,255,255,0.2)]">
            <div>
              <p className="text-[11px] font-bold text-sky-200 uppercase tracking-wider">
                {isEffectiveShopOwner
                  ? 'SHOP OWNER MODE'
                  : adminRole === 'super_admin'
                  ? 'SUPER ADMIN'
                  : t.controlCenterLabel}
              </p>
              <h2 className="font-display text-lg font-extrabold tracking-tight leading-snug mt-0.5">
                {isEffectiveShopOwner
                  ? effectiveStoreName || 'ລະບົບຈັດການຮ້ານຄ້າ'
                  : t.controlCenterTitle}
              </h2>
              {(impersonatingOwner?.displayName || adminDisplayName) && (
                <p className="text-xs text-sky-100/90 mt-1 truncate">
                  {impersonatingOwner
                    ? `ຄວບຄຸມໂດຍແອັດມິນ · ${impersonatingOwner.displayName}`
                    : adminDisplayName}
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] font-mono-tabular">
              <div className="px-2.5 py-1.5 rounded-2xl bg-white/16 backdrop-blur-md border border-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]">
                <span className="text-sky-100 block text-[10px]">{t.statOrders}</span>
                <strong className="text-sm font-extrabold">{visibleOrders.length}</strong>
              </div>
              <div className="px-2.5 py-1.5 rounded-2xl bg-white/16 backdrop-blur-md border border-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]">
                <span className="text-sky-100 block text-[10px]">{t.statStores}</span>
                <strong className="text-sm font-extrabold">{visibleStores.length}</strong>
              </div>
              <div className="px-2.5 py-1.5 rounded-2xl bg-white/16 backdrop-blur-md border border-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]">
                <span className="text-sky-100 block text-[10px]">{t.statProducts}</span>
                <strong className="text-sm font-extrabold">{visibleProducts.length}</strong>
              </div>
              {!isEffectiveShopOwner && (
                <div className="px-2.5 py-1.5 rounded-2xl bg-white/16 backdrop-blur-md border border-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]">
                  <span className="text-sky-100 block text-[10px]">{t.statMembers}</span>
                  <strong className="text-sm font-extrabold">
                    {registeredCustomers.length}
                  </strong>
                </div>
              )}
            </div>
          </div>

          <nav className="p-3 space-y-1.5 flex-1" aria-label="Admin sections">
            {adminTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const isUrgent = Boolean(tab.urgent);
              return (
                <button
                  key={`sidebar-${tab.id}`}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-bold rounded-2xl transition-all cursor-pointer text-left ${
                    isActive
                      ? 'btn-3d-blue text-white'
                      : isUrgent
                      ? 'bg-amber-50/90 backdrop-blur-sm text-amber-950 border border-amber-300/90 hover:bg-amber-100/90 shadow-xs'
                      : 'text-[#0B3B68] hover:text-[#0284C7] hover:bg-white/75 border border-transparent hover:border-white/80'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {tab.icon}
                    <span className="truncate">{tab.label}</span>
                  </span>
                  {isUrgent && typeof tab.count === 'number' && tab.count > 0 ? (
                    <span className="font-mono-tabular text-[11px] font-extrabold min-w-[22px] h-[22px] px-1.5 rounded-full badge-3d-red flex items-center justify-center animate-pulse shrink-0">
                      {tab.count}
                    </span>
                  ) : (
                    typeof tab.count === 'number' && (
                      <span
                        className={`font-mono-tabular text-[11px] shrink-0 ${
                          isActive ? 'text-sky-100' : 'text-[#527092]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Full-Width Main Dashboard Content Area */}
        <div className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 xl:px-10 py-6 space-y-6">
          {/* Mobile / Tablet Admin Header Banner & Horizontal Tabs */}
          <div className="lg:hidden space-y-4">
            <div className="rounded-3xl bg-gradient-to-r from-[#0A2540] via-[#0369A1] to-[#0284C7] border border-white/50 p-5 text-white shadow-[0_18px_40px_-14px_rgba(7,37,79,0.4)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-sky-200 uppercase tracking-wider mb-1">
                  {t.controlCenterLabel} {adminDisplayName ? `· ${adminDisplayName}` : ''}
                </p>
                <h2 className="font-display text-2xl font-extrabold tracking-tight">
                  {t.controlCenterTitle}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
                <span className="px-3 py-1.5 rounded-full bg-white/16 backdrop-blur-md border border-white/30 font-bold">
                  {t.statOrders}: {visibleOrders.length}
                </span>
                <span className="px-3 py-1.5 rounded-full bg-white/16 backdrop-blur-md border border-white/30 font-bold">
                  {t.statStores}: {visibleStores.length}
                </span>
                <span className="px-3 py-1.5 rounded-full bg-white/16 backdrop-blur-md border border-white/30 font-bold">
                  {t.statProducts}: {visibleProducts.length}
                </span>
                {!isEffectiveShopOwner && (
                  <span className="px-3 py-1.5 rounded-full bg-white/16 backdrop-blur-md border border-white/30 font-bold">
                    {t.statMembers}: {registeredCustomers.length}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 p-1.5 glass-panel rounded-2xl overflow-x-auto">
              {adminTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                const isUrgent = Boolean(tab.urgent);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'btn-3d-blue text-white'
                        : isUrgent
                        ? 'bg-amber-50/90 text-amber-950 border border-amber-300 hover:bg-amber-100'
                        : 'text-[#0B3B68] hover:text-[#0284C7] hover:bg-white/70'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    {isUrgent && typeof tab.count === 'number' && tab.count > 0 ? (
                      <span className="font-mono-tabular text-[11px] font-extrabold min-w-[20px] h-[20px] px-1.5 rounded-full badge-3d-red flex items-center justify-center animate-pulse">
                        {tab.count}
                      </span>
                    ) : (
                      typeof tab.count === 'number' && (
                        <span
                          className={`font-mono-tabular text-[11px] ${
                            isActive ? 'text-sky-100' : 'text-[#527092]'
                          }`}
                        >
                          ({tab.count})
                        </span>
                      )
                    )}
                  </button>
                );
              })}
            </div>
          </div>

        {/* SUPER ADMIN IMPERSONATION CONTROL BANNER */}
        {impersonatingOwner && (
          <div className="rounded-2xl border-2 border-indigo-400 bg-gradient-to-r from-indigo-600 via-sky-600 to-indigo-700 text-white p-4 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0">
                <UserCog className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-sky-100">
                  ໂໝດເຂົ້າຈັດການຫຼັງບ້ານຮ້ານຄ້າ (ໂດຍສິດແອັດມິນຫຼັກ — ບໍ່ຕ້ອງໃສ່ລະຫັດຜ່ານ)
                </p>
                <p className="text-sm sm:text-base font-extrabold truncate">
                  ກຳລັງເຂົ້າຈັດການຮ້ານ: {effectiveStoreName || impersonatingOwner.storeId}
                  {impersonatingOwner.displayName &&
                  impersonatingOwner.displayName !== effectiveStoreName
                    ? ` · ເຈົ້າຂອງຮ້ານ: ${impersonatingOwner.displayName}`
                    : ''}
                  {impersonatingOwner.phone ? ` (${impersonatingOwner.phone})` : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setImpersonatingOwner(null);
                setActiveTab('admins');
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-indigo-900 hover:bg-sky-50 text-xs font-extrabold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>ກັບຄືນສູ່ໂໝດແອັດມິນຫຼັກ</span>
            </button>
          </div>
        )}

        {/* LIVE REAL-TIME ADMIN APPROVAL ALERT BANNER (Visible across ALL Admin tabs whenever a customer opens QR to pay) */}
        {awaitingApprovalOrders.length > 0 && activeTab !== 'payments' && (
          <div
            role="alert"
            className="glass-panel rounded-3xl border-amber-300/90 p-4 sm:p-5 space-y-3.5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-amber-200/70">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shrink-0 shadow-[0_8px_18px_-4px_rgba(245,158,11,0.55)] animate-pulse">
                  <BellRing className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-sm sm:text-base font-extrabold text-[#0A2540] flex flex-wrap items-center gap-2">
                    <span>{t.approvalAlertBannerTitle}</span>
                    <span className="font-mono-tabular text-xs font-extrabold min-w-[24px] h-[24px] px-2 rounded-full badge-3d-red flex items-center justify-center">
                      {awaitingApprovalOrders.length}
                    </span>
                  </h3>
                  <p className="text-xs text-[#3C5675] mt-0.5 leading-relaxed">
                    {t.approvalAlertBannerSubtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('payments')}
                className="px-4 py-2 text-xs font-bold text-[#0B3B68] glass-capsule rounded-full whitespace-nowrap self-start sm:self-center shrink-0 cursor-pointer"
              >
                {t.openFinanceApprovalTabBtn} →
              </button>
            </div>

            <div className="space-y-2.5">
              {awaitingApprovalOrders.map((order) => (
                <div
                  key={order.orderId}
                  className="glass-card rounded-2xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tabular text-sm font-extrabold text-[#0A2540]">
                        #{order.orderId}
                      </span>
                      <span className="text-sm font-bold text-[#0A2540]">
                        · {order.customerName}
                      </span>
                      <span className="text-xs font-mono-tabular text-[#3C5675]">
                        ({order.customerPhone})
                      </span>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100/90 text-amber-900 border border-amber-300">
                        {order.paymentSlipUrl
                          ? t.slipAttachedBadge
                          : t.waitingAdminApprovalBadge}
                      </span>
                    </div>
                    <p className="text-xs text-[#3C5675] line-clamp-1">
                      {order.itemsSummary}
                    </p>
                    <p className="text-xs text-[#0B3B68]">
                      {order.paymentAccountUsed} · {t.amountLabel}:{' '}
                      <strong className="font-mono-tabular text-base text-[#0369A1]">
                        ₭{order.total.toLocaleString('en-US')}
                      </strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onConfirmBankPaymentReceived(order.orderId)}
                      className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white btn-3d-emerald rounded-full whitespace-nowrap cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{t.approvePaymentBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRejectBankPayment(order.orderId)}
                      className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white btn-3d-red rounded-full whitespace-nowrap cursor-pointer"
                    >
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>{t.rejectPaymentBtn}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* LIVE REAL-TIME PENDING KYC APPROVAL BANNER */}
        {pendingKycCustomers.length > 0 && activeTab !== 'customers' && (
          <div
            role="alert"
            className="glass-panel rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl btn-3d-blue text-white flex items-center justify-center shrink-0 animate-pulse">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-extrabold text-[#0A2540] flex items-center gap-2">
                  <span>
                    {language === 'th'
                      ? 'มีคำขอยืนยันตัวตน (KYC) รออนุมัติ'
                      : language === 'en'
                      ? 'Pending KYC Verification Requests'
                      : language === 'zh'
                      ? '有待审核的实名认证 (KYC) 申请'
                      : 'ມີຄຳຂໍຢືນຢັນຕົວຕົນ (KYC) ລໍຖ້າອະນຸມັດ'}
                  </span>
                  <span className="font-mono-tabular text-xs font-extrabold min-w-[22px] h-[22px] px-1.5 rounded-full badge-3d-red flex items-center justify-center">
                    {pendingKycCustomers.length}
                  </span>
                </p>
                <p className="text-xs text-[#3C5675] truncate">
                  {pendingKycCustomers
                    .map((c) => c.kyc?.fullName || c.fullName)
                    .join(', ')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('customers')}
              className="px-4 py-2.5 text-xs font-bold text-white btn-3d-blue rounded-full whitespace-nowrap shrink-0 cursor-pointer"
            >
              {language === 'th'
                ? 'เปิดตรวจสอบ KYC →'
                : language === 'en'
                ? 'Review KYC →'
                : language === 'zh'
                ? '立即审核 KYC →'
                : 'ເປີດກວດສອບ KYC →'}
            </button>
          </div>
        )}

        {/* LIVE REAL-TIME PENDING SHOP APPLICATION BANNER */}
        {pendingShopApps.length > 0 && activeTab !== 'shop_apps' && (
          <div
            role="alert"
            className="glass-panel rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl btn-3d-emerald text-white flex items-center justify-center shrink-0 animate-pulse">
                <Store className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-extrabold text-[#0A2540] flex items-center gap-2">
                  <span>ມີຄຳຂໍສະໝັກເປີດຮ້ານຄ້າໃໝ່ ລໍຖ້າອະນຸມັດ</span>
                  <span className="font-mono-tabular text-xs font-extrabold min-w-[22px] h-[22px] px-1.5 rounded-full badge-3d-red flex items-center justify-center">
                    {pendingShopApps.length}
                  </span>
                </p>
                <p className="text-xs text-[#3C5675] truncate">
                  {pendingShopApps.map((a) => `${a.storeName} (${a.ownerFullName})`).join(', ')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('shop_apps')}
              className="px-4 py-2.5 text-xs font-bold text-white btn-3d-emerald rounded-full whitespace-nowrap shrink-0 cursor-pointer"
            >
              ເປີດກວດສອບຄຳຂໍຮ້ານຄ້າ →
            </button>
          </div>
        )}

        {workspaceFeedback && (
          <div
            className={`text-xs px-4 py-3 rounded-xl border ${
              workspaceFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {workspaceFeedback.message}
          </div>
        )}

        <div key={`admin-tab-${activeTab}`} className="animate-page-enter">
        <SafeSection name={`AdminTab:${activeTab}`} resetKey={activeTab}>
        {/* TAB 1: Product SKU & Customer Order History + Bills + Shipping Bill + Out-of-Stock Refund */}
        {activeTab === 'orders' && (
          <AdminOrderLookupTab
            language={language}
            orders={visibleOrders}
            products={visibleProducts}
            stores={visibleStores}
            initialSearchQuery={orderLookupInitialQuery}
            initialFocusOrderId={initialFocusOrderId}
            shippingNotifyByOrder={shippingNotifyByOrder}
            onOpenReceipt={onOpenReceipt}
            onUpdateOrderTrackingStatus={onUpdateOrderTrackingStatus}
            onAdminUpdateOrderStage={onAdminUpdateOrderStage}
            onAdminSetOrderOutcome={onAdminSetOrderOutcome}
            onConfirmBankPaymentReceived={onConfirmBankPaymentReceived}
            onMarkOrderOutOfStockRefund={onMarkOrderOutOfStockRefund}
            onUploadShippingBill={onUploadShippingBill}
            isShopOwnerView={isEffectiveShopOwner}
            onClearAllOrders={
              !isEffectiveShopOwner && adminRole === 'super_admin'
                ? onClearAllOrders
                : undefined
            }
          />
        )}

        {/* TAB 2: Store Create/Delete/Search + Products (All Approved & Active Shops) */}
        {activeTab === 'stores' && !isGameTopUpShopOwner && (
          <AdminStoreManagerTab
            language={language}
            stores={stores}
            products={products}
            onSaveStore={onSaveStore}
            onDeleteStore={isEffectiveShopOwner ? undefined : onDeleteStore}
            onSaveProductEdit={onSaveProductEdit}
            onAddProductToStore={onAddProductToStore}
            onDeleteProduct={onDeleteProduct}
            onSaveGameTopUp={onSaveGameTopUp}
            isShopOwnerView={isEffectiveShopOwner}
            scopedStoreId={effectiveStoreId}
            storeChangeRequests={storeChangeRequests}
            onSubmitStoreChangeRequest={onSubmitStoreChangeRequest}
          />
        )}

        {/* TAB 2B: Shop Registration Applications & Store Info Change Requests Review (Admin ONLY) */}
        {activeTab === 'shop_apps' &&
          !isEffectiveShopOwner &&
          onUpdateShopApplication &&
          onRejectShopApplication &&
          onApproveShopApplication && (
            <AdminShopApplicationsTab
              language={language}
              applications={shopApplications}
              onUpdateApplication={onUpdateShopApplication}
              onRejectApplication={onRejectShopApplication}
              onApproveApplication={onApproveShopApplication}
              storeChangeRequests={storeChangeRequests}
              onReviewStoreChangeRequest={onReviewStoreChangeRequest}
            />
          )}

        {/* TAB 3: Registered Customers Directory + Register/Edit Customer + KYC (Admin ONLY) */}
        {activeTab === 'customers' && !isEffectiveShopOwner && (
          <AdminCustomersTab
            language={language}
            customers={registeredCustomers}
            sheetCustomers={sheetCustomers}
            orders={orders}
            onResetCustomerPassword={onResetCustomerPassword}
            onInspectCustomerOrders={handleJumpToCustomerOrders}
            onAdminUpdateCustomerKyc={onAdminUpdateCustomerKyc}
            onApproveCustomerKyc={onApproveCustomerKyc}
            onRejectCustomerKyc={onRejectCustomerKyc}
            onAdminCreateCustomer={onAdminCreateCustomer}
            onAdminUpdateCustomer={onAdminUpdateCustomer}
            onToggleBlockCustomer={onToggleBlockCustomer}
            onDeleteCustomer={onDeleteCustomer}
            onCustomersBulkUpdated={onCustomersBulkUpdated}
          />
        )}

        {/* TAB 4: Income/Expense Summary + Live QR Approval Alerts + Official Bank Account */}
        {activeTab === 'payments' && (
          <AdminPaymentsTab
            language={language}
            bankSettings={bankSettings}
            onSaveBankSettings={onSaveBankSettings}
            orders={visibleOrders}
            adminExpenses={visibleExpenses}
            products={visibleProducts}
            onAddAdminExpense={onAddAdminExpense}
            onUpdateAdminExpense={onUpdateAdminExpense}
            onDeleteAdminExpense={onDeleteAdminExpense}
            onConfirmBankPaymentReceived={onConfirmBankPaymentReceived}
            onRejectBankPayment={onRejectBankPayment}
            onUpdateOrderTrackingStatus={onUpdateOrderTrackingStatus}
            onAdminUpdateOrderStage={onAdminUpdateOrderStage}
            onOpenReceipt={onOpenReceipt}
            onExportFinanceReportToGoogleSheets={
              onExportFinanceReportToGoogleSheets
            }
            isShopOwnerView={isEffectiveShopOwner}
            scopedStoreId={effectiveStoreId}
            scopedStoreName={effectiveStoreName}
          />
        )}

        {/* TAB 5: Discount Vouchers (#minishopXXXXXXX) (Admin ONLY) */}
        {activeTab === 'vouchers' && !isEffectiveShopOwner && (
          <AdminVouchersTab
            language={language}
            vouchers={vouchers}
            customers={registeredCustomers}
            orders={orders}
            onSaveVoucher={onSaveVoucher}
            onDeleteVoucher={onDeleteVoucher}
          />
        )}

        {/* TAB 5B: Dedicated Game Top-Up Shop & Packages Management (Admin + Game Top-Up Shop Owner ONLY) */}
        {activeTab === 'game_topup' &&
          (!isEffectiveShopOwner || isGameTopUpShopOwner) &&
          onSaveGameTopUp &&
          onDeleteGameTopUp && (
            <AdminGameTopUpTab
              language={language}
              gameTopUps={gameTopUps}
              stores={stores}
              onSaveStore={onSaveStore}
              onDeleteStore={isEffectiveShopOwner ? undefined : onDeleteStore}
              onSaveGameTopUp={onSaveGameTopUp}
              onDeleteGameTopUp={onDeleteGameTopUp}
              isShopOwnerView={isEffectiveShopOwner}
              scopedStoreId={effectiveStoreId}
              storeChangeRequests={storeChangeRequests}
              onSubmitStoreChangeRequest={onSubmitStoreChangeRequest}
            />
          )}

        {/* TAB 5C: Real-Time Ads & Promotions Manager (Admin + General & Game Top-Up Shop Owners) */}
        {activeTab === 'ads' && (
          <AdminAdsManagerTab
            stores={stores}
            products={products}
            gameTopUps={gameTopUps}
            promoAds={promoAds}
            onPromoAdsChange={(nextAds) => onPromoAdsChange?.(nextAds)}
            currentRole={isEffectiveShopOwner ? 'shop_owner' : adminRole}
            lockedStoreId={effectiveStoreId}
            lockedShopType={
              isGameTopUpShopOwner
                ? 'game_topup'
                : isEffectiveShopOwner
                ? 'general'
                : undefined
            }
            formatPrice={formatPrice}
            onOpenStoreBannerSetup={(_storeId, shopType) => {
              setActiveTab(shopType === 'game_topup' ? 'game_topup' : 'stores');
            }}
          />
        )}

        {/* TAB 6: Live Support & Store Chat Center (Scoped for Shop Owner) */}
        {activeTab === 'chats' && (
          <AdminChatCenterTab
            language={language}
            adminDisplayName={
              impersonatingOwner
                ? `${impersonatingOwner.displayName} (${effectiveStoreName || 'ຮ້ານຄ້າ'})`
                : adminDisplayName || 'ແອັດມິນ'
            }
            isShopOwnerView={isEffectiveShopOwner}
            scopedStoreId={effectiveStoreId}
            scopedStoreName={effectiveStoreName}
          />
        )}

        {/* TAB 7: Admin & Shop Owner RBAC Management (Admin ONLY) */}
        {activeTab === 'admins' && !isEffectiveShopOwner && (
          <AdminRolesManagerTab
            language={language}
            currentRole={adminRole}
            stores={stores}
            shopApplications={shopApplications}
            onFullShopOwnerCreated={onAdminFullShopOwnerCreated}
            onImpersonateShopOwner={(owner, targetTab) => {
              setImpersonatingOwner(owner);
              const fallbackTab: AdminTabId =
                owner.shopType === 'game_topup' ? 'game_topup' : 'stores';
              setActiveTab(targetTab || fallbackTab);
            }}
          />
        )}

        {/* TAB 8: Google Sheets & Gmail Connection (Admin ONLY) */}
        {activeTab === 'workspace' && !isEffectiveShopOwner && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 bg-white border border-sky-200 rounded-2xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-sky-100">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    {t.workspaceTitle}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {t.workspaceSubtitle}
                  </p>
                </div>
                {!needsGoogleAuth && googleUser && (
                  <button
                    type="button"
                    onClick={onGoogleLogout}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-700 border border-slate-200 rounded-lg"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t.logoutShortBtn}</span>
                  </button>
                )}
              </div>

              {needsGoogleAuth || !googleUser ? (
                <div className="p-5 rounded-2xl bg-[#F6FBFE] border border-sky-100 space-y-4">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {t.workspaceConnectHint}
                  </p>
                  <GoogleSignInButton
                    onClick={onGoogleLogin}
                    disabled={isLoggingInGoogle}
                    label={isLoggingInGoogle ? t.connectingGoogle : t.signInWithGoogle}
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5 p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950">
                    <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                    <span className="truncate">
                      {t.connectedAs} <strong>{googleUser.email}</strong>
                    </span>
                  </div>

                  {workspaceConfig.spreadsheetId && (
                    <div className="p-3.5 rounded-xl bg-[#F8FCFF] border border-sky-200 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {workspaceConfig.spreadsheetTitle}
                        </p>
                        <p className="text-xs text-slate-500 font-mono-tabular truncate">
                          {workspaceConfig.spreadsheetId}
                        </p>
                      </div>
                      {workspaceConfig.spreadsheetUrl && (
                        <a
                          href={workspaceConfig.spreadsheetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:underline whitespace-nowrap shrink-0"
                        >
                          <span>{t.openSheetBtn}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={isSheetBusy || needsGoogleAuth || !workspaceConfig.spreadsheetId}
                      onClick={onPullProductsFromSheet}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-sky-900 bg-white hover:bg-sky-50 border border-sky-200 disabled:opacity-50 rounded-xl"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSheetBusy ? 'animate-spin' : ''}`} />
                      <span>{t.pullProductsBtn}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isSheetBusy}
                      onClick={onRequestSyncProductsToSheet}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 rounded-xl"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>{t.pushProductsBtn}</span>
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={onCreateNewSheet}
                      disabled={isSheetBusy}
                      className="px-4 py-2.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 rounded-xl whitespace-nowrap"
                    >
                      {isSheetBusy ? t.creatingSheet : t.createNewSheetBtn}
                    </button>

                    <div className="flex-1 flex gap-2">
                      <input
                        type="text"
                        value={sheetInput}
                        onChange={(e) => setSheetInput(e.target.value)}
                        placeholder={t.sheetUrlPlaceholder}
                        className="flex-1 min-w-0 px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl"
                      />
                      <button
                        type="button"
                        disabled={isSheetBusy || !sheetInput.trim()}
                        onClick={() => {
                          onConnectExistingSheet(sheetInput);
                          setSheetInput('');
                        }}
                        className="px-3.5 py-2 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 rounded-xl"
                      >
                        {t.connectBtn}
                      </button>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-sky-100 space-y-2">
                    <label className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                      <Mail className="w-4 h-4 text-sky-600" />
                      <span>{t.gmailNotifyLabel}</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        value={notifyInput}
                        onChange={(e) => setNotifyInput(e.target.value)}
                        placeholder={googleUser.email || 'owner@gmail.com'}
                        className="flex-1 px-3 py-2 text-sm bg-white border border-sky-200 rounded-xl"
                      />
                      <button
                        type="button"
                        onClick={() => onUpdateNotifyEmail(notifyInput.trim())}
                        className="px-4 py-2 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 rounded-xl"
                      >
                        {t.saveBtn}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 bg-white border border-sky-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {t.sheetCustomersTitle} ({sheetCustomers.length})
                </h3>
                {workspaceConfig.spreadsheetId && !needsGoogleAuth && (
                  <button
                    type="button"
                    onClick={onRefreshSheetData}
                    disabled={isSheetBusy}
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSheetBusy ? 'animate-spin' : ''}`} />
                    <span>{t.reloadBtn}</span>
                  </button>
                )}
              </div>

              {sheetCustomers.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  {t.noSheetCustomers}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F6FBFE] text-slate-600 border-b border-sky-100">
                      <tr>
                        <th className="px-3 py-2.5">{t.colCode}</th>
                        <th className="px-3 py-2.5">{t.colCustomerName}</th>
                        <th className="px-3 py-2.5">{t.colPhone}</th>
                        <th className="px-3 py-2.5">{t.colStatus}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sky-50">
                      {sheetCustomers.map((c, idx) => (
                        <tr key={`${c.customerId}-${idx}`}>
                          <td className="px-3 py-2.5 font-mono-tabular font-semibold text-sky-800">
                            {c.customerId}
                          </td>
                          <td className="px-3 py-2.5 text-slate-900">{c.fullName}</td>
                          <td className="px-3 py-2.5 font-mono-tabular text-slate-700">
                            {c.phone}
                          </td>
                          <td className="px-3 py-2.5 text-emerald-700">{c.otpStatus}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
        </SafeSection>
        </div>
        </div>
      </div>
    </section>
  );
};
