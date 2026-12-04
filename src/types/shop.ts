export type AppLanguage = 'lo' | 'th' | 'en' | 'zh';

export type AppCurrency = 'LAK' | 'THB' | 'USD' | 'CNY';

export type PresetProductCategory =
  | 'all'
  | 'clothing'
  | 'drinkware'
  | 'audio-tech'
  | 'bags'
  | 'home-living';

export type ProductCategory = PresetProductCategory | (string & {});

export type CollectionFilter =
  | 'all'
  | 'promotion'
  | 'best-seller'
  | 'trending'
  | 'new-arrival';

export type ColorKey = 'sky' | 'black' | 'red' | 'white' | 'mint';

export interface ProductVariant {
  id: string;
  colorKey?: ColorKey;
  label: string;
  colorHex: string;
  image?: string;
  imageFilter?: string;
  tintColor?: string;
}

export interface ProductSize {
  id: string;
  label: string;
  dimensionText: string;
  priceDelta: number;
  scaleFactor: number;
}

export interface ProductReviewVideo {
  durationSec: number;
  reviewerName: string;
  title: string;
  style: 'unboxing' | 'hands-on' | 'lifestyle';
  highlights: string[];
}

export interface ProductOptionChoice {
  id: string;
  label: string;
  priceDelta?: number;
}

export interface ProductOptionGroup {
  id: string;
  name: string;
  options: ProductOptionChoice[];
}

export type ProductTypeMode = 'simple' | 'variable' | 'grouped';

export interface ProductGroupedItem {
  id: string;
  imageUrl?: string;
  color?: string;
  brand?: string;
  size?: string;
  price: number;
  costPrice?: number;
  promoPrice?: number;
  stock: number;
}

export interface Product {
  id: string;
  sku: string;
  productType?: ProductTypeMode;
  groupedItems?: ProductGroupedItem[];
  name: string;
  nameEn: string;
  nameTh?: string;
  nameZh?: string;
  nameI18n?: Partial<Record<AppLanguage, string>>;
  category: Exclude<ProductCategory, 'all'>;
  categoryLabel: string;
  price: number;
  costPrice?: number;
  shippingFee?: number;
  originalPrice?: number;
  discountPercent?: number;
  isBuyOneGetOne?: boolean;
  soldCount?: number;
  collectionTags?: Array<Exclude<CollectionFilter, 'all'>>;
  stock: number;
  promotion: string;
  promotionTh?: string;
  promotionEn?: string;
  promotionZh?: string;
  image: string;
  extraImages?: string[];
  bannerImageUrl?: string;
  videoUrl?: string;
  videoDurationSec?: number;
  paused?: boolean;
  storeId?: string;
  description: string;
  descriptionTh?: string;
  descriptionEn?: string;
  descriptionZh?: string;
  descriptionI18n?: Partial<Record<AppLanguage, string>>;
  specs: string;
  specsTh?: string;
  specsEn?: string;
  specsZh?: string;
  brandOptions?: string[];
  customOptionGroups?: ProductOptionGroup[];
  reviewVideo?: ProductReviewVideo;
  variants: ProductVariant[];
  sizes?: ProductSize[];
  isAdminCreated?: boolean;
}

export interface StorePromotion {
  title: string;
  discountPercent?: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

export type ShopType = 'general' | 'game_topup';

export interface GameTopUpPackage {
  id: string;
  name: string;
  amountLabel: string;
  costPrice?: number;
  price: number;
  promoPrice?: number;
  promoDetails?: string;
  imageUrl?: string;
  stock?: number;
}

export interface GamePaymentCustomField {
  id: string;
  key: string;
  label: string;
  placeholder?: string;
  required: boolean;
  fieldType?: 'text' | 'number' | 'tel';
}

export interface GameTopUpPaymentConfig {
  bankId?: CustomerBankId;
  bankName: string;
  accountName: string;
  accountNumber: string;
  qrCodeImageUrl: string;
  countdownMinutes?: number;
  customFields: GamePaymentCustomField[];
  updatedAt?: string;
}

export interface StoreProfile {
  id: string;
  name: string;
  phone?: string;
  city: Record<AppLanguage, string>;
  logoUrl?: string;
  bannerUrl?: string;
  shopType?: ShopType;
  shopCode?: string;
  ownerEmail?: string;
  promotion?: StorePromotion;
  paused?: boolean;
  gamePaymentConfig?: GameTopUpPaymentConfig;
  isCustom?: boolean;
}

export interface StoreChatMessage {
  id: string;
  sender: 'customer' | 'store';
  senderRole?: 'customer' | 'ai' | 'admin' | 'store' | 'system';
  channel?: 'support' | 'store';
  sessionId?: string;
  storeId?: string;
  text: string;
  timeLabel: string;
  timestamp?: number;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  storeName?: string;
  adminProfileName?: string;
  orderId?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentType?: 'image' | 'file';
  attachmentSizeBytes?: number;
  orderCard?: OrderRecord;
}

export interface SupportChatFeedback {
  rating: number;
  comment: string;
  submittedAt: string;
}

export interface SupportChatSession {
  sessionId: string;
  ownerUid?: string;
  channel: 'support' | 'store';
  storeId?: string;
  storeName?: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  status: 'ai' | 'waiting_agent' | 'agent_active' | 'closed';
  assignedAdminName?: string;
  unreadByAdmin?: number;
  messages: StoreChatMessage[];
  feedback?: SupportChatFeedback;
  createdAt: number;
  updatedAt: number;
}

export interface CartItem {
  product: Product;
  variant: ProductVariant;
  selectedSize?: ProductSize;
  selectedBrand?: string;
  selectedCustomOptions?: Record<string, string>;
  customOptionsPriceDelta?: number;
  quantity: number;
}

export type PaymentMethod = 'bcel_one' | 'ldb' | 'jdb' | 'indochina';

export type OrderTrackingStatus =
  | 'ຮ້ານຄ້າຮັບອໍເດີ້ແລ້ວ'
  | 'ກຳລັງກຽມອໍເດີ້'
  | 'ຝາກອໍເດີ້ແລ້ວ'
  | 'ກຳລັງຢູ່ໃນການຈັດສົ່ງ'
  | 'ອໍເດີ້ເຖິງປາຍທາງແລ້ວ';

export type OrderFulfillmentStage =
  | 'pending_payment'
  | 'paid'
  | 'packing'
  | 'shipping'
  | 'delivered'
  | 'cancelled';

export type CartHubTab =
  | 'cart'
  | 'payment'
  | 'packing'
  | 'shipping'
  | 'history';

export interface OrderReview {
  rating: number;
  comment: string;
  photos?: string[];
  reviewedAt: string;
  reviewerName: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  carrierId?: 'hal' | 'anousith';
  province: string;
  village?: string;
  district?: string;
  branchName?: string;
  addressDetail?: string;
  shippingBranch: string;
}

export type CustomerBankId = 'bcel_one' | 'ldb' | 'jdb' | 'indochina';

export interface SavedBankAccount {
  id: string;
  bankId: CustomerBankId;
  bankName: string;
  accountName: string;
  accountNumber: string;
  createdAt: string;
  lockedByKyc?: boolean;
}

export type KycDocumentType =
  | 'id_card'
  | 'passport'
  | 'family_book'
  | 'driver_license';

export interface CustomerKycData {
  status: 'unverified' | 'pending' | 'verified' | 'rejected';
  fullName: string;
  docType: KycDocumentType;
  docNumber: string;
  docSelfiePhotoUrl: string;
  liveFacePhotoUrl: string;
  bankId: CustomerBankId;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  birthDate: string;
  gender: 'male' | 'female';
  age: number;
  addressVillage: string;
  addressDistrict: string;
  addressProvince: string;
  religion: string;
  countryCode: string;
  countryLabel: string;
  submittedAt?: string;
  verifiedAt: string;
  reviewedAt?: string;
  rejectionReason?: string;
  locked: boolean;
}

export interface StoreCreditTransaction {
  id: string;
  amount: number;
  type: 'refund_credit' | 'order_deduct';
  orderId: string;
  note: string;
  createdAt: string;
  timestamp: number;
}

export interface VoucherClaimRecord {
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAvatarUrl?: string;
  claimedAt: string;
  claimedTimestamp: number;
}

export interface VoucherUsageRecord {
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAvatarUrl?: string;
  orderId: string;
  usedAt: string;
  usedTimestamp: number;
  discountApplied?: number;
}

export interface DiscountVoucher {
  id: string;
  code: string; // #minishopXXXXXXX
  maxUses: number;
  usedCount: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  discountAmount: number;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt?: string;
  claimedBy?: VoucherClaimRecord[];
  usedBy?: VoucherUsageRecord[];
}

export interface CustomerProfile {
  firebaseUid?: string;
  customerId: string;
  fullName: string;
  phone: string;
  password: string;
  avatarUrl?: string;
  avatarFrameColor?: string;
  otpVerified: boolean;
  termsAccepted?: boolean;
  termsAcceptedAt?: string;
  registeredAt: string;
  addresses: SavedAddress[];
  bankAccounts?: SavedBankAccount[];
  storeCreditBalance?: number;
  storeCreditHistory?: StoreCreditTransaction[];
  savedVoucherCodes?: string[];
  usedVoucherCodes?: string[];
  kyc?: CustomerKycData;
  blocked?: boolean;
  blockedAt?: string;
  lastActiveAt?: number;
  lastDevice?: string;
  isOnline?: boolean;
}

export interface OrderRecord {
  orderId: string;
  orderDate: string;
  orderTimestamp?: number;
  customerId: string;
  customerName: string;
  customerPhone: string;
  carrierId?: 'hal' | 'anousith';
  province: string;
  village?: string;
  district?: string;
  branchName?: string;
  addressDetail?: string;
  shippingBranch: string;
  note: string;
  itemsSummary: string;
  items: Array<{
    productId: string;
    sku: string;
    name: string;
    variant: string;
    selectedCustomOptions?: Record<string, string>;
    quantity: number;
    unitPrice: number;
    unitCost?: number;
    image?: string;
    storeId?: string;
    storeName?: string;
  }>;
  subtotal: number;
  totalCost?: number;
  netProfit?: number;
  systemFee?: number;
  shippingFee: number;
  storeCreditUsed?: number;
  voucherCodeUsed?: string;
  voucherDiscountAmount?: number;
  total: number;
  cartItemKeys?: string[];
  paymentMethod: PaymentMethod;
  paymentMethodLabel: string;
  paymentAccountUsed: string;
  paymentStatus: 'ລໍຖ້າຊຳລະ' | 'ຈ່າຍແລ້ວ' | 'ຍົກເລີກແລ້ວ';
  paymentApprovalState?: 'waiting' | 'approved' | 'rejected';
  paymentRejectedAt?: string;
  paymentExpiresAt?: number;
  fulfillmentStage?: OrderFulfillmentStage;
  paidAt?: string;
  deliveredAt?: string;
  cancelledAt?: string;
  adminStatusNote?: string;
  receiptVerifyCode?: string;
  paymentSlipUrl?: string;
  paymentSlipNote?: string;
  shippingBillImageUrl?: string;
  shippingBillUploadedAt?: string;
  packingProofImageUrl?: string;
  packingProofAt?: string;
  deliveryProofImageUrl?: string;
  deliveryProofAt?: string;
  outOfStockRefunded?: boolean;
  outOfStockRefundAmount?: number;
  cancelRefundedToCredit?: boolean;
  cancelRefundAmount?: number;
  cancelReason?: string;
  cancelledFromStage?: OrderFulfillmentStage;
  review?: OrderReview;
  trackingStatus: OrderTrackingStatus;
  syncedToSheet?: boolean;
  gmailAlertSent?: boolean;
  orderType?: 'general' | 'game_topup';
  gameTopUpMeta?: {
    storeId?: string;
    storeName?: string;
    gameId: string;
    gameName: string;
    packageId?: string;
    packageName: string;
    amountLabel?: string;
    customFields: Record<string, string>;
  };
}

export type AppNotificationType =
  | 'payment_success'
  | 'order_status'
  | 'order_cancelled'
  | 'review_comment'
  | 'store_chat'
  | 'daily_promo'
  | 'kyc_status'
  | 'shop_application'
  | 'store_change_request'
  | 'store_credit_refund';

export type AppNotificationTarget =
  | {
      kind: 'cart_tab';
      tab: CartHubTab;
      orderId?: string;
      openReceipt?: boolean;
    }
  | {
      kind: 'product';
      productId: string;
    }
  | {
      kind: 'support_chat';
    }
  | {
      kind: 'promotions';
    }
  | {
      kind: 'kyc';
    }
  | {
      kind: 'shop_registration';
      applicationId?: string;
    }
  | {
      kind: 'store_credit';
      orderId?: string;
    }
  | {
      kind: 'admin_store_requests';
      storeId?: string;
    };

export interface AppNotificationHistoryEntry {
  body: Record<AppLanguage, string>;
  timeLabel: string;
  timestamp: number;
}

export interface AppNotification {
  id: string;
  groupKey: string;
  type: AppNotificationType;
  title: Record<AppLanguage, string>;
  body: Record<AppLanguage, string>;
  count: number;
  unreadCount: number;
  createdAt: number;
  updatedAt: number;
  timeLabel: string;
  read: boolean;
  target: AppNotificationTarget;
  history?: AppNotificationHistoryEntry[];
}

export interface BankAccountSettings {
  bankId: CustomerBankId;
  bankName: string;
  accountName: string;
  accountNumber: string;
  qrCodeImageUrl: string;
  isConfigured?: boolean;
  updatedAt?: string;
  bcelAccountName?: string;
  bcelAccountNumber?: string;
  ldbAccountName?: string;
  ldbAccountNumber?: string;
}

export type AdminExpenseCategory =
  | 'shipping'
  | 'supplier'
  | 'packaging'
  | 'marketing'
  | 'other';

export interface AdminExpenseRecord {
  id: string;
  title: string;
  category: AdminExpenseCategory;
  amount: number;
  note?: string;
  createdAt: string;
  timestamp: number;
  relatedOrderId?: string;
  storeId?: string;
  storeName?: string;
}

export type AdminRole = 'super_admin' | 'admin' | 'shop_owner';
export type AdminLoginMode = 'admin' | 'shop_owner';
export type ManagedAdminStatus = 'pending_approval' | 'active' | 'suspended';

export interface ManagedAdminAccount {
  id: string;
  adminId: string;
  phone: string;
  displayName: string;
  role: AdminRole;
  storeId?: string;
  storeName?: string;
  shopCode?: string;
  shopType?: ShopType;
  shopApplicationId?: string;
  productCategoryText?: string;
  logoUrl?: string;
  bannerUrl?: string;
  province?: string;
  district?: string;
  village?: string;
  email?: string;
  docType?: KycDocumentType;
  docNumber?: string;
  docFrontImageUrl?: string;
  docBackImageUrl?: string;
  docSelfieImageUrl?: string;
  ownerFaceImageUrl?: string;
  bankId?: CustomerBankId;
  bankName?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
  status: ManagedAdminStatus;
  isSuperAdmin?: boolean;
  approvedBy?: string;
  approvedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export type ShopApplicationStatus = 'pending' | 'rejected' | 'approved';

export interface ShopApplicationFieldRejection {
  fieldKey: string;
  fieldLabel: string;
  reason: string;
  updatedAt: string;
}

export interface ShopApplicationRecord {
  id: string;
  customerId: string;
  customerPhone: string;
  storeName: string;
  shopType?: ShopType;
  ownerFullName: string;
  productCategoryText: string;
  phone: string;
  logoUrl?: string;
  bannerUrl?: string;
  province: string;
  district: string;
  village: string;
  docType: KycDocumentType;
  docNumber: string;
  docFrontImageUrl: string;
  docBackImageUrl?: string;
  docSelfieImageUrl: string;
  ownerFaceImageUrl: string;
  bankId: CustomerBankId;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  email: string;
  status: ShopApplicationStatus;
  rejectedFields?: ShopApplicationFieldRejection[];
  adminNote?: string;
  approvedShopCode?: string;
  approvedStoreId?: string;
  approvedAdminAccountId?: string;
  createdAt: string;
  updatedAt: string;
  createdTimestamp: number;
}

export interface WorkspaceConfig {
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  notifyEmail: string;
}

export type PromoAdType = 'banner' | 'popup';

export interface PromoAdRecord {
  id: string;
  adType: PromoAdType;
  shopType: ShopType;
  storeId: string;
  storeName: string;
  storeLogoUrl?: string;
  storeBannerUrl?: string;
  itemId: string;
  itemName: string;
  itemPrice: number;
  originalPrice?: number;
  discountPercent: number;
  stock: number;
  imageUrl: string;
  createdByRole: AdminRole;
  createdByName?: string;
  createdAt: number;
  expiresAt: number;
  lockedUntil: number;
}

export type StoreChangeFieldKey =
  | 'name'
  | 'phone'
  | 'logoUrl'
  | 'bannerUrl'
  | 'close_store';

export type StoreChangeItemStatus = 'pending' | 'approved' | 'rejected';

export interface StoreChangeRequestItem {
  id: string;
  field: StoreChangeFieldKey;
  label: string;
  oldValue?: string;
  newValue?: string;
  status: StoreChangeItemStatus;
  adminComment?: string;
  reviewedAt?: string;
}

export interface StoreChangeRequestRecord {
  id: string;
  storeId: string;
  storeName: string;
  shopType: ShopType;
  shopCode?: string;
  requesterAdminId?: string;
  requesterName?: string;
  requesterPhone?: string;
  customerId?: string;
  items: StoreChangeRequestItem[];
  overallStatus: 'pending' | 'partially_reviewed' | 'completed';
  createdAt: string;
  updatedAt: string;
  createdTimestamp: number;
  reviewedBy?: string;
  reviewedAt?: string;
}

