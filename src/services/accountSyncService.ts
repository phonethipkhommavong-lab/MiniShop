import {
  AdminExpenseRecord,
  AppLanguage,
  AppNotification,
  BankAccountSettings,
  CartItem,
  CustomerProfile,
  OrderRecord,
  Product,
  PromoAdRecord,
  PromoAdType,
  ShopApplicationFieldRejection,
  ShopApplicationRecord,
  ShopType,
  StoreChangeFieldKey,
  StoreChangeRequestRecord,
  StoreChatMessage,
  StoreCreditTransaction,
  StoreProfile,
} from '../types/shop';

import { getAdminAuthHeaders } from './adminAuthService';
import type { GameTopUpItem } from '../components/GameTopUpBanner';

// In-memory customer session token fallback for mobile browsers / in-app webviews that restrict cookies
// (Never stored in localStorage or sessionStorage)
let inMemoryCustomerToken: string | null = null;
let hasActiveServerCustomerSession = false;

export function hasActiveCustomerServerSession(): boolean {
  return hasActiveServerCustomerSession && Boolean(inMemoryCustomerToken);
}

function getCustomerAuthHeaders(includeJson = true): HeadersInit {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  if (inMemoryCustomerToken) {
    headers['X-Customer-Token'] = inMemoryCustomerToken;
  }
  return headers;
}

export interface SyncedAccountState {
  cart: CartItem[];
  welcomeCouponClaimed: boolean;
  language: AppLanguage;
  notifications: AppNotification[];
}

export interface SharedStorefrontSnapshot {
  stores?: StoreProfile[];
  products?: Product[];
  bankSettings?: BankAccountSettings;
  chats?: Record<string, StoreChatMessage[]>;
  vouchers?: import('../types/shop').DiscountVoucher[];
  gameTopUps?: GameTopUpItem[];
  ads?: PromoAdRecord[];
}

export interface CustomerSessionSnapshot {
  authenticated: boolean;
  blocked?: boolean;
  error?: string;
  token?: string;
  profile?: CustomerProfile;
  accountState?: SyncedAccountState;
  orders?: OrderRecord[];
  shopApplications?: ShopApplicationRecord[];
  shared?: SharedStorefrontSnapshot;
}

export interface AdminFullSyncSnapshot {
  customers: CustomerProfile[];
  orders: OrderRecord[];
  shared: SharedStorefrontSnapshot;
  adminExpenses?: AdminExpenseRecord[];
  shopApplications?: ShopApplicationRecord[];
  storeChangeRequests?: StoreChangeRequestRecord[];
}

async function parseResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    const fallbackMsg =
      res.status === 404
        ? 'ບໍ່ພົບເສັ້ນທາງ API ໃນເຊີບເວີ (404) ກະລຸນາລີເຟຣຊໜ້າເວັບແລ້ວລອງໃໝ່'
        : res.status === 413
        ? 'ຂະໜາດຮູບພາບໃຫຍ່ເກີນໄປ ກະລຸນາເລືອກຮູບພາບຂະໜາດນ້ອຍລົງ'
        : res.status === 401
        ? 'ເຊສຊັນໝົດອາຍຸ ກະລຸນາເຂົ້າສູ່ລະບົບໃໝ່ອີກຄັ້ງ'
        : `ບໍ່ສາມາດບັນທຶກຂໍ້ມູນໄດ້ (${res.status})`;
    throw new Error(data.error || fallbackMsg);
  }
  return data;
}

export const BLOCKED_ACCOUNT_ERROR_LAO =
  'ບັນຊີຂອງທ່ານຖືກບລັອກຊົ່ວຄາວ ບໍ່ສາມາດເຂົ້າສູ່ລະບົບໄດ້. ກະລຸນາຕິດຕໍ່ຫາຜູ້ພັດທະນາ ຫຼື ແອັດມິນ ເພື່ອຂໍປົດບລັອກບັນຊີຂອງທ່ານ. ຂໍຂອບໃຈ.';

export function isBlockedAccountError(err: unknown): boolean {
  if (!err) return false;
  if (typeof err === 'object' && (err as { blocked?: unknown }).blocked === true) {
    return true;
  }
  const msg = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  return msg.includes('ບລັອກ') || msg.includes('ລະງັບ');
}

export async function fetchCustomerSessionSnapshot(): Promise<CustomerSessionSnapshot> {
  const res = await fetch('/api/customer/session', {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      ...getCustomerAuthHeaders(false),
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache',
    },
  });
  const data = await parseResponse<CustomerSessionSnapshot>(res);
  if (data.authenticated) {
    hasActiveServerCustomerSession = true;
    if (typeof data.token === 'string' && data.token) {
      inMemoryCustomerToken = data.token;
    }
  } else {
    hasActiveServerCustomerSession = false;
    inMemoryCustomerToken = null;
  }
  return data;
}

export async function syncFirebaseCustomerSessionOnServer(payload: {
  idToken: string;
  customerId?: string;
  fullName?: string;
  phone?: string;
  avatarUrl?: string;
  language?: AppLanguage;
  termsAccepted?: boolean;
  termsAcceptedAt?: string;
}): Promise<CustomerSessionSnapshot | null> {
  try {
    const res = await fetch('/api/customer/firebase-session', {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers: getCustomerAuthHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => null)) as
      | (CustomerSessionSnapshot & { error?: string })
      | null;
    if (res.status === 403 && (data?.blocked || isBlockedAccountError(data?.error))) {
      hasActiveServerCustomerSession = false;
      inMemoryCustomerToken = null;
      return {
        authenticated: false,
        blocked: true,
        error: data?.error || BLOCKED_ACCOUNT_ERROR_LAO,
      };
    }
    if (!res.ok) return null;
    if (data?.authenticated) {
      hasActiveServerCustomerSession = true;
    }
    if (data && typeof data.token === 'string' && data.token) {
      inMemoryCustomerToken = data.token;
    }
    return data;
  } catch {
    return null;
  }
}

export async function registerCustomerOnServer(payload: {
  fullName: string;
  phone: string;
  password: string;
  avatarUrl?: string;
  language?: AppLanguage;
}): Promise<CustomerSessionSnapshot> {
  const res = await fetch('/api/customer/register', {
    method: 'POST',
    credentials: 'include',
    headers: getCustomerAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const data = await parseResponse<CustomerSessionSnapshot>(res);
  if (data.authenticated) {
    hasActiveServerCustomerSession = true;
  }
  if (typeof data.token === 'string' && data.token) {
    inMemoryCustomerToken = data.token;
  }
  return data;
}

export async function loginCustomerOnServer(payload: {
  phone: string;
  password: string;
  localFallbackProfile?: CustomerProfile;
  localFallbackState?: SyncedAccountState;
  localFallbackOrders?: OrderRecord[];
}): Promise<CustomerSessionSnapshot> {
  const res = await fetch('/api/customer/login', {
    method: 'POST',
    credentials: 'include',
    headers: getCustomerAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const data = await parseResponse<CustomerSessionSnapshot>(res);
  if (data.authenticated) {
    hasActiveServerCustomerSession = true;
  }
  if (typeof data.token === 'string' && data.token) {
    inMemoryCustomerToken = data.token;
  }
  return data;
}

export async function logoutCustomerOnServer(): Promise<void> {
  const headers = getCustomerAuthHeaders(false);
  inMemoryCustomerToken = null;
  hasActiveServerCustomerSession = false;
  await fetch('/api/customer/logout', {
    method: 'POST',
    credentials: 'include',
    headers,
  }).catch(() => {});
}

export async function syncCustomerAccountToServer(payload: {
  profile?: CustomerProfile;
  accountState?: SyncedAccountState;
}): Promise<void> {
  await fetch('/api/customer/sync', {
    method: 'PUT',
    credentials: 'include',
    headers: getCustomerAuthHeaders(true),
    body: JSON.stringify(payload),
  }).catch(() => {});
}

export async function upsertCustomerOrderOnServer(
  order: OrderRecord
): Promise<void> {
  await fetch('/api/customer/orders', {
    method: 'POST',
    credentials: 'include',
    headers: getCustomerAuthHeaders(true),
    body: JSON.stringify({ order }),
  }).catch(() => {});
}

export async function deleteUnpaidOrderOnServer(orderId: string): Promise<void> {
  await fetch(`/api/customer/orders/${encodeURIComponent(orderId)}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: getCustomerAuthHeaders(false),
  }).catch(() => {});
}

export async function fetchAdminFullSyncSnapshot(): Promise<AdminFullSyncSnapshot | null> {
  const res = await fetch('/api/admin/sync', {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers: getAdminAuthHeaders(false),
  });
  if (!res.ok) return null;
  return (await res.json()) as AdminFullSyncSnapshot;
}

export async function syncAdminOrderToServer(order: OrderRecord): Promise<void> {
  await fetch(`/api/admin/orders/${encodeURIComponent(order.orderId)}`, {
    method: 'PUT',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify({ order }),
  }).catch(() => {});
}

export async function syncAdminStorefrontToServer(
  shared: SharedStorefrontSnapshot
): Promise<void> {
  await fetch('/api/admin/storefront', {
    method: 'PUT',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(shared),
  }).catch(() => {});
}

export async function resetCustomerPasswordOnServer(
  customerId: string,
  newPassword: string
): Promise<void> {
  await fetch(
    `/api/admin/customers/${encodeURIComponent(customerId)}/reset-password`,
    {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({ newPassword }),
    }
  ).catch(() => {});
}

export async function addAdminExpenseOnServer(
  expense: AdminExpenseRecord
): Promise<void> {
  await fetch('/api/admin/expenses', {
    method: 'POST',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(expense),
  }).catch(() => {});
}

export async function updateAdminExpenseOnServer(
  expense: AdminExpenseRecord
): Promise<void> {
  await fetch(`/api/admin/expenses/${encodeURIComponent(expense.id)}`, {
    method: 'PUT',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(expense),
  }).catch(() => {});
}

export async function deleteAdminExpenseOnServer(
  expenseId: string
): Promise<void> {
  await fetch(`/api/admin/expenses/${encodeURIComponent(expenseId)}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: getAdminAuthHeaders(false),
  }).catch(() => {});
}

export async function adminCreateCustomerOnServer(payload: {
  fullName: string;
  phone: string;
  password: string;
  avatarUrl?: string;
  addresses?: CustomerProfile['addresses'];
  bankAccounts?: CustomerProfile['bankAccounts'];
  storeCreditBalance?: number;
}): Promise<CustomerProfile> {
  const res = await fetch('/api/admin/customers', {
    method: 'POST',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const data = await parseResponse<{ ok: boolean; profile: CustomerProfile }>(res);
  return data.profile;
}

export async function adminUpdateCustomerOnServer(
  customerId: string,
  payload: {
    fullName?: string;
    phone?: string;
    avatarUrl?: string | null;
    addresses?: CustomerProfile['addresses'];
    bankAccounts?: CustomerProfile['bankAccounts'];
    kyc?: CustomerProfile['kyc'];
    storeCreditBalance?: number;
    newPassword?: string;
    notification?: AppNotification;
  }
): Promise<CustomerProfile> {
  const res = await fetch(
    `/api/admin/customers/${encodeURIComponent(customerId)}`,
    {
      method: 'PUT',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(payload),
    }
  );
  const data = await parseResponse<{ ok: boolean; profile: CustomerProfile }>(res);
  return data.profile;
}

export async function adminToggleCustomerBlockOnServer(
  customerId: string,
  blocked: boolean,
  meta?: { phone?: string; fullName?: string; firebaseUid?: string }
): Promise<CustomerProfile> {
  const res = await fetch(
    `/api/admin/customers/${encodeURIComponent(customerId)}/block`,
    {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({
        blocked,
        ...(meta?.phone ? { phone: meta.phone } : {}),
        ...(meta?.fullName ? { fullName: meta.fullName } : {}),
        ...(meta?.firebaseUid ? { firebaseUid: meta.firebaseUid } : {}),
      }),
    }
  );
  const data = await parseResponse<{ ok: boolean; profile: CustomerProfile }>(res);
  return data.profile;
}

export async function adminDeleteCustomerOnServer(
  customerId: string
): Promise<void> {
  const res = await fetch(
    `/api/admin/customers/${encodeURIComponent(customerId)}`,
    {
      method: 'DELETE',
      credentials: 'include',
      headers: getAdminAuthHeaders(false),
    }
  );
  await parseResponse<{ ok: boolean }>(res);
}

export async function syncCustomerVoucherEventOnServer(payload: {
  action: 'claim' | 'use';
  code: string;
  orderId?: string;
  discountApplied?: number;
}): Promise<import('../types/shop').DiscountVoucher[] | null> {
  const res = await fetch('/api/customer/vouchers/track', {
    method: 'POST',
    credentials: 'include',
    headers: getCustomerAuthHeaders(true),
    body: JSON.stringify(payload),
  }).catch(() => null);
  if (!res || !res.ok) return null;
  const data = (await res.json().catch(() => ({}))) as {
    vouchers?: import('../types/shop').DiscountVoucher[];
  };
  return Array.isArray(data.vouchers) ? data.vouchers : null;
}

// =========================================================================
// SHOP REGISTRATION APPLICATIONS & FULL SHOP OWNER CREATION API
// =========================================================================

export type SubmitShopApplicationPayload = Omit<
  ShopApplicationRecord,
  | 'id'
  | 'customerId'
  | 'customerPhone'
  | 'status'
  | 'rejectedFields'
  | 'adminNote'
  | 'approvedShopCode'
  | 'approvedStoreId'
  | 'approvedAdminAccountId'
  | 'createdAt'
  | 'updatedAt'
  | 'createdTimestamp'
> & {
  applicationId?: string;
};

export async function submitShopApplicationOnServer(
  payload: SubmitShopApplicationPayload
): Promise<ShopApplicationRecord> {
  const res = await fetch('/api/customer/shop-applications', {
    method: 'POST',
    credentials: 'include',
    headers: getCustomerAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  const data = await parseResponse<{
    ok: boolean;
    application: ShopApplicationRecord;
  }>(res);
  return data.application;
}

export async function adminUpdateShopApplicationOnServer(
  applicationId: string,
  payload: Partial<ShopApplicationRecord>
): Promise<ShopApplicationRecord> {
  const res = await fetch(
    `/api/admin/shop-applications/${encodeURIComponent(applicationId)}`,
    {
      method: 'PUT',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(payload),
    }
  );
  const data = await parseResponse<{
    ok: boolean;
    application: ShopApplicationRecord;
  }>(res);
  return data.application;
}

export async function adminRejectShopApplicationOnServer(
  applicationId: string,
  payload: {
    rejectedFields: ShopApplicationFieldRejection[];
    adminNote?: string;
  }
): Promise<ShopApplicationRecord> {
  const res = await fetch(
    `/api/admin/shop-applications/${encodeURIComponent(applicationId)}/reject`,
    {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(payload),
    }
  );
  const data = await parseResponse<{
    ok: boolean;
    application: ShopApplicationRecord;
  }>(res);
  return data.application;
}

export async function adminApproveShopApplicationOnServer(
  applicationId: string,
  payload: {
    shopCode?: string;
    password: string;
  }
): Promise<{
  application: ShopApplicationRecord;
  store: StoreProfile;
  account: import('../types/shop').ManagedAdminAccount;
  stores: StoreProfile[];
}> {
  const res = await fetch(
    `/api/admin/shop-applications/${encodeURIComponent(applicationId)}/approve`,
    {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(payload),
    }
  );
  return parseResponse<{
    ok: boolean;
    application: ShopApplicationRecord;
    store: StoreProfile;
    account: import('../types/shop').ManagedAdminAccount;
    stores: StoreProfile[];
  }>(res);
}

export async function adminCreateFullShopOwnerOnServer(
  payload: SubmitShopApplicationPayload & {
    shopCode: string;
    password: string;
  }
): Promise<{
  application: ShopApplicationRecord;
  store: StoreProfile;
  account: import('../types/shop').ManagedAdminAccount;
  stores: StoreProfile[];
}> {
  const headers = getAdminAuthHeaders(true);
  const bodyStr = JSON.stringify({
    ...payload,
    role: 'shop_owner',
    displayName: payload.ownerFullName,
    adminId: payload.shopCode,
  });

  let res = await fetch('/api/admin/shop-owners/full', {
    method: 'POST',
    credentials: 'include',
    headers,
    body: bodyStr,
  });

  // Resilient fallback if an older/cached proxy only routes /api/admin/accounts
  if (res.status === 404) {
    res = await fetch('/api/admin/accounts', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: bodyStr,
    });
  }

  return parseResponse<{
    ok: boolean;
    application: ShopApplicationRecord;
    store: StoreProfile;
    account: import('../types/shop').ManagedAdminAccount;
    stores: StoreProfile[];
  }>(res);
}

export async function fetchPublicStorefrontSnapshot(): Promise<SharedStorefrontSnapshot | null> {
  try {
    const res = await fetch('/api/storefront/public', {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache',
      },
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as {
      shared?: SharedStorefrontSnapshot;
    } | null;
    return data?.shared || null;
  } catch {
    return null;
  }
}

export async function syncSupportChatSessionToServer(
  session: import('../types/shop').SupportChatSession,
  asAdmin = false
): Promise<void> {
  try {
    await fetch('/api/chat/sessions', {
      method: 'POST',
      credentials: 'include',
      headers: asAdmin ? getAdminAuthHeaders(true) : getCustomerAuthHeaders(true),
      body: JSON.stringify({ session }),
    });
  } catch {
    // non-fatal when offline
  }
}

export async function fetchSupportChatSessionsFromServer(
  mode: 'admin' | 'customer'
): Promise<import('../types/shop').SupportChatSession[] | null> {
  try {
    const res = await fetch(`/api/chat/sessions?mode=${mode}`, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: mode === 'admin' ? getAdminAuthHeaders(false) : getCustomerAuthHeaders(false),
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as {
      sessions?: import('../types/shop').SupportChatSession[];
    } | null;
    return Array.isArray(data?.sessions) ? data.sessions : null;
  } catch {
    return null;
  }
}

// =========================================================================
// CUSTOMER PRESENCE HEARTBEAT, BULK ACTIONS, VIDEO UPLOAD & PROMO ADS API
// =========================================================================

export async function pingCustomerPresenceOnServer(): Promise<{
  ok: boolean;
  status?: number;
  unauthorized?: boolean;
  blocked?: boolean;
  error?: string;
}> {
  if (!hasActiveServerCustomerSession || !inMemoryCustomerToken) {
    return { ok: false, unauthorized: true };
  }
  try {
    const res = await fetch('/api/customer/presence', {
      method: 'POST',
      credentials: 'include',
      headers: getCustomerAuthHeaders(true),
      body: JSON.stringify({}),
    });
    if (res.status === 401 || res.status === 403 || res.status === 404) {
      let blocked = false;
      let errorMsg: string | undefined;
      if (res.status === 403) {
        const data = (await res.json().catch(() => null)) as
          | { blocked?: boolean; error?: string }
          | null;
        if (data?.blocked || isBlockedAccountError(data?.error)) {
          blocked = true;
          errorMsg = data?.error || BLOCKED_ACCOUNT_ERROR_LAO;
        }
      }
      hasActiveServerCustomerSession = false;
      inMemoryCustomerToken = null;
      return { ok: false, status: res.status, unauthorized: true, blocked, error: errorMsg };
    }
    return { ok: res.ok, status: res.status, unauthorized: false };
  } catch {
    // non-fatal when offline
    return { ok: false, unauthorized: false };
  }
}

export async function adminClearAllOrdersOnServer(): Promise<{
  ok: boolean;
  clearedCount: number;
}> {
  const res = await fetch('/api/admin/orders/clear-all', {
    method: 'POST',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify({}),
  });
  return parseResponse<{ ok: boolean; clearedCount: number }>(res);
}

export async function adminBulkCustomersActionOnServer(payload: {
  action: 'block' | 'unblock' | 'delete';
  customerIds: string[];
  password?: string;
}): Promise<{ ok: boolean; affected: number }> {
  const res = await fetch('/api/admin/customers/bulk', {
    method: 'POST',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  return parseResponse<{ ok: boolean; affected: number }>(res);
}

export async function uploadProductVideoOnServer(payload: {
  dataUrl: string;
  durationSec: number;
}): Promise<{ ok: boolean; url: string; durationSec: number }> {
  const res = await fetch('/api/admin/upload-video', {
    method: 'POST',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  if (res.status === 413) {
    throw new Error(
      'ໄຟລ໌ວິດີໂອມີຂະໜາດໃຫຍ່ເກີນຂີດຈຳກັດຂອງເຊີບເວີ (ແນະນຳໃຫ້ບີບອັດໄຟລ໌ໃຫ້ບໍ່ເກີນ 3MB)'
    );
  }
  return parseResponse<{ ok: boolean; url: string; durationSec: number }>(res);
}

/**
 * Automatically uploads a compressed image data URL to Cloudflare R2 / S3 CDN
 * whenever R2 env vars are configured on the server; otherwise returns the data URL as-is.
 */
export async function uploadImageToCloudIfEnabled(
  dataUrl: string,
  folder = 'product-images'
): Promise<string> {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) {
    return dataUrl;
  }
  try {
    const res = await fetch('/api/admin/upload-media', {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({ dataUrl, folder }),
    });
    if (!res.ok) return dataUrl;
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      url?: string;
      storage?: string;
    } | null;
    if (data?.ok && data.storage === 'r2' && data.url) {
      return data.url;
    }
    return dataUrl;
  } catch {
    return dataUrl;
  }
}

/**
 * Requests a short-lived AWS SigV4 presigned PUT URL from /api/admin/r2-presign
 * and uploads the video file directly from the browser to Cloudflare R2 CDN
 * (supports up to 25MB+ videos without hitting Vercel's 4.5MB serverless body limit).
 * Returns null if Cloudflare R2 is not configured yet.
 */
export async function uploadVideoDirectToR2IfEnabled(
  file: File
): Promise<string | null> {
  try {
    const extMatch = (file.name || '').toLowerCase().match(/\.(mp4|webm|mov|m4v|ogg)$/);
    const ext = extMatch ? extMatch[1] : file.type === 'video/webm' ? 'webm' : 'mp4';
    const contentType =
      file.type && file.type.startsWith('video/')
        ? file.type
        : ext === 'webm'
        ? 'video/webm'
        : ext === 'mov'
        ? 'video/quicktime'
        : 'video/mp4';

    const presignRes = await fetch('/api/admin/r2-presign', {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({
        contentType,
        ext,
        folder: 'product-videos',
      }),
    });
    if (!presignRes.ok) return null;
    const presignData = (await presignRes.json().catch(() => null)) as {
      ok?: boolean;
      configured?: boolean;
      putUrl?: string;
      publicUrl?: string;
    } | null;

    if (!presignData?.configured || !presignData.putUrl || !presignData.publicUrl) {
      return null;
    }

    const putRes = await fetch(presignData.putUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': contentType,
      },
      body: file,
    });
    if (!putRes.ok) return null;
    return presignData.publicUrl;
  } catch {
    return null;
  }
}

export async function fetchPromoAdsFromServer(): Promise<PromoAdRecord[]> {
  try {
    const res = await fetch('/api/ads', {
      method: 'GET',
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) return [];
    const data = (await res.json().catch(() => null)) as { ads?: PromoAdRecord[] } | null;
    return Array.isArray(data?.ads) ? data.ads : [];
  } catch {
    return [];
  }
}

export async function createPromoAdOnServer(payload: {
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
  password: string;
}): Promise<{ ok: boolean; ad: PromoAdRecord; ads: PromoAdRecord[] }> {
  const res = await fetch('/api/ads/create', {
    method: 'POST',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  return parseResponse<{ ok: boolean; ad: PromoAdRecord; ads: PromoAdRecord[] }>(res);
}

export async function deletePromoAdOnServer(
  adId: string,
  password: string
): Promise<{ ok: boolean; ads: PromoAdRecord[] }> {
  const res = await fetch(`/api/ads/${encodeURIComponent(adId)}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify({ password }),
  });
  return parseResponse<{ ok: boolean; ads: PromoAdRecord[] }>(res);
}

export async function fetchStoreChangeRequestsFromServer(): Promise<
  StoreChangeRequestRecord[]
> {
  try {
    const res = await fetch('/api/store-change-requests', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: getAdminAuthHeaders(false),
    });
    if (!res.ok) return [];
    const data = (await res.json().catch(() => null)) as {
      requests?: StoreChangeRequestRecord[];
    } | null;
    return Array.isArray(data?.requests) ? data.requests : [];
  } catch {
    return [];
  }
}

export async function submitStoreChangeRequestOnServer(payload: {
  storeId: string;
  changes: Array<{
    field: StoreChangeFieldKey;
    newValue?: string;
    reason?: string;
  }>;
}): Promise<{
  ok: boolean;
  request: StoreChangeRequestRecord;
  requests: StoreChangeRequestRecord[];
}> {
  const res = await fetch('/api/store-change-requests', {
    method: 'POST',
    credentials: 'include',
    headers: getAdminAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  return parseResponse<{
    ok: boolean;
    request: StoreChangeRequestRecord;
    requests: StoreChangeRequestRecord[];
  }>(res);
}

export async function reviewStoreChangeRequestOnServer(
  requestId: string,
  decisions: Record<string, { status: 'approved' | 'rejected'; comment?: string }>
): Promise<{
  ok: boolean;
  request: StoreChangeRequestRecord;
  requests: StoreChangeRequestRecord[];
  closed: boolean;
  summaryTh: string;
  summaryLo: string;
  stores?: StoreProfile[];
}> {
  const res = await fetch(
    `/api/admin/store-change-requests/${encodeURIComponent(requestId)}/review`,
    {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify({ decisions }),
    }
  );
  return parseResponse<{
    ok: boolean;
    request: StoreChangeRequestRecord;
    requests: StoreChangeRequestRecord[];
    closed: boolean;
    summaryTh: string;
    summaryLo: string;
    stores?: StoreProfile[];
  }>(res);
}

export async function adminAdjustCustomerStoreCreditOnServer(
  customerId: string,
  payload: {
    action: 'credit' | 'debit';
    amount: number;
    orderId: string;
    orderItemsSummary?: string;
    reason?: string;
    txId?: string;
    customerName?: string;
    customerPhone?: string;
  }
): Promise<{
  ok: boolean;
  alreadyApplied?: boolean;
  profile: CustomerProfile;
  transaction?: StoreCreditTransaction;
  notification?: AppNotification;
}> {
  const res = await fetch(
    `/api/admin/customers/${encodeURIComponent(customerId)}/store-credit`,
    {
      method: 'POST',
      credentials: 'include',
      headers: getAdminAuthHeaders(true),
      body: JSON.stringify(payload),
    }
  );
  return parseResponse<{
    ok: boolean;
    alreadyApplied?: boolean;
    profile: CustomerProfile;
    transaction?: StoreCreditTransaction;
    notification?: AppNotification;
  }>(res);
}

export interface CustomerShippingNotifyResult {
  ok: boolean;
  sentAutomatically: boolean;
  sentVia: 'whatsapp_cloud' | 'ultramsg' | 'twilio' | 'manual_whatsapp_link' | 'none';
  senderPhone: string;
  recipientPhone: string;
  internationalPhone: string;
  messageText: string;
  whatsappUrl: string;
  error?: string;
}

export async function notifyCustomerShippingOnServer(
  orderId: string,
  payload: { customerId?: string; customerPhone?: string }
): Promise<CustomerShippingNotifyResult | null> {
  try {
    const res = await fetch(
      `/api/admin/orders/${encodeURIComponent(orderId)}/notify-shipping`,
      {
        method: 'POST',
        credentials: 'include',
        headers: getAdminAuthHeaders(true),
        body: JSON.stringify(payload),
      }
    );
    if (!res.ok) return null;
    return (await res.json().catch(() => null)) as CustomerShippingNotifyResult | null;
  } catch {
    return null;
  }
}

// =========================================================================
// SMS OTP & FORGOT PASSWORD CLIENT API (100% LAO)
// =========================================================================

export interface SendSmsOtpResult {
  ok: boolean;
  phone: string;
  challengeToken: string;
  expiresInSec: number;
  smsDelivered: boolean;
  sentVia: string;
  message: string;
  previewOtpCode?: string;
  previewSmsText?: string;
}

export async function sendSmsOtpOnServer(payload: {
  phone: string;
  purpose: 'register' | 'forgot_password';
  clientKnownRegistered?: boolean;
}): Promise<SendSmsOtpResult> {
  const res = await fetch('/api/auth/otp/send', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify(payload),
  });
  return parseResponse<SendSmsOtpResult>(res);
}

export async function verifySmsOtpOnServer(payload: {
  phone: string;
  code: string;
  challengeToken: string;
  purpose: 'register' | 'forgot_password';
}): Promise<{ ok: boolean; phone: string; message: string }> {
  const res = await fetch('/api/auth/otp/verify', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify(payload),
  });
  return parseResponse<{ ok: boolean; phone: string; message: string }>(res);
}

export async function confirmForgotPasswordOnServer(payload: {
  phone: string;
  code: string;
  challengeToken: string;
  newPassword: string;
  localFallbackProfile?: Partial<CustomerProfile> | null;
}): Promise<{
  ok: boolean;
  phone: string;
  profile: CustomerProfile;
  message: string;
}> {
  const res = await fetch('/api/auth/forgot-password/confirm', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify(payload),
  });
  return parseResponse<{
    ok: boolean;
    phone: string;
    profile: CustomerProfile;
    message: string;
  }>(res);
}



