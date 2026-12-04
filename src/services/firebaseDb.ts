import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  initializeFirestore,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  auth,
  firebaseApp,
  generateRandomNumericMemberId,
  isAdminPhoneNumber,
  isEligibleFirebaseCustomer,
  isPhoneAdminUser,
  PRIMARY_ADMIN_MEMBER_ID,
} from './firebaseAuth';
import {
  AppLanguage,
  AppNotification,
  BankAccountSettings,
  CartItem,
  CustomerKycData,
  CustomerProfile,
  DiscountVoucher,
  OrderRecord,
  Product,
  SavedBankAccount,
  StoreChatMessage,
  StoreCreditTransaction,
  StoreProfile,
  SupportChatFeedback,
  SupportChatSession,
} from '../types/shop';

// Connects directly to the default Cloud Firestore database of minishop-real-project.
// experimentalAutoDetectLongPolling allows Firestore to connect smoothly across restrictive mobile carriers/firewalls without VPN.
function createResilientFirestore(): Firestore {
  try {
    return initializeFirestore(firebaseApp, {
      experimentalAutoDetectLongPolling: true,
    });
  } catch {
    return getFirestore(firebaseApp);
  }
}

export const db = createResilientFirestore();

export const BOOTSTRAPPED_ADMIN_EMAIL = 'phonethipkhommavong@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
        })) || [],
    },
    operationType,
    path,
  };
  throw new Error(JSON.stringify(errInfo));
}

// Non-throwing error handler for Firestore onSnapshot listeners so transient
// permission/offline/auth-race rejections never produce uncaught console errors.
function handleFirestoreSnapshotError(
  _error: unknown,
  _operationType: OperationType,
  _path: string | null
): void {
  // Intentionally silent in production/browser console; Express server sync remains active as primary/fallback.
}

export function isVerifiedBootstrappedAdmin(user: User | null | undefined): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL
  );
}

/**
 * Returns true if the signed-in Firebase Auth user is an authorized App Admin:
 * either the primary Phone Admin (02097315462) or the bootstrapped email admin.
 */
export function isAppAdminUser(user: User | null | undefined): boolean {
  return isVerifiedBootstrappedAdmin(user) || isPhoneAdminUser(user);
}

// Defensive payload sanitizers strictly aligned with firebase-blueprint.json boundaries
function trimMax(value: unknown, maxLen: number, fallback = ''): string {
  const str = typeof value === 'string' ? value : fallback;
  return str.length > maxLen ? str.slice(0, maxLen) : str;
}

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned.length >= 3 ? cleaned : `${fallbackPrefix}-${Date.now()}`;
}

function sanitizeChatId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  return cleaned.length >= 3 ? cleaned : `chat-${Date.now()}`;
}

function stripUndefinedDeep<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (input && typeof input === 'object' && !(input instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return input;
}

export interface CloudWorkspaceState {
  cart: CartItem[];
  welcomeCouponClaimed: boolean;
  language: AppLanguage;
  notifications: AppNotification[];
}

export interface HydratedCloudAccount {
  profile: CustomerProfile;
  workspace: CloudWorkspaceState;
}

export async function ensureAndLoadUserCloudAccount(
  user: User,
  fallbackProfile: CustomerProfile,
  fallbackWorkspace: CloudWorkspaceState
): Promise<HydratedCloudAccount> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/profile`;
  const statePath = `users/${uid}/state/workspace`;

  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'profile');
  const stateRef = doc(db, 'users', uid, 'state', 'workspace');

  const isPhoneAdmin =
    isPhoneAdminUser(user) || isAdminPhoneNumber(fallbackProfile.phone);

  let existingUserSnap;
  try {
    existingUserSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const existingPublicData = existingUserSnap.exists() ? existingUserSnap.data() : null;

  // CRITICAL: Preserve any existing Firestore customerId so Member ID is NEVER regenerated on login.
  // Only generate a brand-new ID on first-ever account creation!
  let resolvedInitialCustomerId: string;
  if (typeof existingPublicData?.customerId === 'string' && existingPublicData.customerId.length >= 3) {
    resolvedInitialCustomerId = existingPublicData.customerId;
  } else if (isPhoneAdmin) {
    resolvedInitialCustomerId = PRIMARY_ADMIN_MEMBER_ID;
  } else if (/^\d{6,8}$/.test(fallbackProfile.customerId || '')) {
    resolvedInitialCustomerId = fallbackProfile.customerId;
  } else {
    resolvedInitialCustomerId = generateRandomNumericMemberId();
  }

  const safeCustomerId = sanitizeId(resolvedInitialCustomerId, '100');
  const defaultNameForRole = isPhoneAdmin ? 'Admin' : 'Mini Shop Member';
  const safeDisplayName = trimMax(
    (typeof existingPublicData?.displayName === 'string' && existingPublicData.displayName.trim()) ||
      fallbackProfile.fullName ||
      user.displayName ||
      defaultNameForRole,
    120,
    defaultNameForRole
  );
  const safePhone = trimMax(
    fallbackProfile.phone && fallbackProfile.phone.length >= 6
      ? fallbackProfile.phone
      : '0200000000',
    32,
    '0200000000'
  );
  const safeAvatar = trimMax(fallbackProfile.avatarUrl || user.photoURL || '', 200000);

  if (!existingUserSnap.exists()) {
    const publicPayload: Record<string, unknown> = {
      uid,
      customerId: safeCustomerId,
      displayName: safeDisplayName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (safeAvatar) publicPayload.avatarUrl = safeAvatar;
    if (fallbackProfile.avatarFrameColor) {
      publicPayload.avatarFrameColor = trimMax(fallbackProfile.avatarFrameColor, 64);
    }
    try {
      await setDoc(userRef, publicPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  }

  let existingPrivateSnap;
  try {
    existingPrivateSnap = await getDoc(privateRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, privatePath);
  }

  let hydratedProfile: CustomerProfile = {
    ...fallbackProfile,
    firebaseUid: uid,
    customerId: safeCustomerId,
    fullName: safeDisplayName,
    phone: safePhone,
    avatarUrl: safeAvatar || fallbackProfile.avatarUrl,
  };

  if (existingPrivateSnap.exists()) {
    const d = existingPrivateSnap.data();
    hydratedProfile = {
      firebaseUid: uid,
      customerId:
        typeof d.customerId === 'string' && d.customerId.length >= 3
          ? d.customerId
          : safeCustomerId,
      fullName:
        typeof d.fullName === 'string' && d.fullName.trim()
          ? d.fullName
          : safeDisplayName,
      phone: typeof d.phone === 'string' ? d.phone : safePhone,
      password: fallbackProfile.password || '',
      avatarUrl: typeof d.avatarUrl === 'string' ? d.avatarUrl : safeAvatar || undefined,
      avatarFrameColor:
        typeof d.avatarFrameColor === 'string' ? d.avatarFrameColor : undefined,
      otpVerified: typeof d.otpVerified === 'boolean' ? d.otpVerified : true,
      termsAccepted:
        typeof d.termsAccepted === 'boolean' ? d.termsAccepted : true,
      termsAcceptedAt:
        typeof d.termsAcceptedAt === 'string' ? d.termsAcceptedAt : undefined,
      registeredAt:
        typeof d.registeredAt === 'string'
          ? d.registeredAt
          : fallbackProfile.registeredAt,
      addresses: Array.isArray(d.addresses) ? d.addresses.slice(0, 3) : [],
      bankAccounts: Array.isArray(d.bankAccounts) ? d.bankAccounts.slice(0, 1) : [],
      storeCreditBalance:
        typeof d.storeCreditBalance === 'number' ? d.storeCreditBalance : undefined,
      storeCreditHistory: Array.isArray(d.storeCreditHistory)
        ? (d.storeCreditHistory.slice(0, 50) as StoreCreditTransaction[])
        : undefined,
      savedVoucherCodes: Array.isArray(d.savedVoucherCodes)
        ? (d.savedVoucherCodes.slice(0, 500) as string[])
        : undefined,
      usedVoucherCodes: Array.isArray(d.usedVoucherCodes)
        ? (d.usedVoucherCodes.slice(0, 200) as string[])
        : undefined,
      ...extractCloudKycAndBlock(d),
    };
  } else {
    const privatePayload: Record<string, unknown> = {
      ownerUid: uid,
      customerId: hydratedProfile.customerId,
      fullName: hydratedProfile.fullName,
      phone: hydratedProfile.phone,
      otpVerified: true,
      termsAccepted: hydratedProfile.termsAccepted !== false,
      registeredAt: trimMax(
        hydratedProfile.registeredAt || new Date().toLocaleString('lo-LA'),
        64
      ),
      addresses: stripUndefinedDeep((hydratedProfile.addresses || []).slice(0, 3)),
      bankAccounts: stripUndefinedDeep(
        (hydratedProfile.bankAccounts || []).slice(0, 1)
      ),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (safeAvatar) privatePayload.avatarUrl = safeAvatar;
    if (hydratedProfile.avatarFrameColor) {
      privatePayload.avatarFrameColor = trimMax(
        hydratedProfile.avatarFrameColor,
        64
      );
    }
    if (hydratedProfile.termsAcceptedAt) {
      privatePayload.termsAcceptedAt = trimMax(hydratedProfile.termsAcceptedAt, 64);
    }
    try {
      await setDoc(privateRef, privatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, privatePath);
    }
  }

  let existingStateSnap;
  try {
    existingStateSnap = await getDoc(stateRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, statePath);
  }

  let hydratedWorkspace: CloudWorkspaceState = fallbackWorkspace;

  if (existingStateSnap.exists()) {
    const s = existingStateSnap.data();
    hydratedWorkspace = {
      cart: Array.isArray(s.cart) ? (s.cart.slice(0, 50) as CartItem[]) : [],
      welcomeCouponClaimed: Boolean(s.welcomeCouponClaimed),
      language:
        s.language === 'lo' ||
        s.language === 'th' ||
        s.language === 'en' ||
        s.language === 'zh'
          ? s.language
          : fallbackWorkspace.language,
      notifications: Array.isArray(s.notifications)
        ? (s.notifications.slice(0, 50) as AppNotification[])
        : [],
    };
  } else {
    const statePayload = {
      ownerUid: uid,
      customerId: hydratedProfile.customerId,
      cart: stripUndefinedDeep((fallbackWorkspace.cart || []).slice(0, 50)),
      welcomeCouponClaimed: Boolean(fallbackWorkspace.welcomeCouponClaimed),
      language: fallbackWorkspace.language,
      notifications: stripUndefinedDeep(
        (fallbackWorkspace.notifications || []).slice(0, 50)
      ),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(stateRef, statePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, statePath);
    }
  }

  return { profile: hydratedProfile, workspace: hydratedWorkspace };
}

export async function saveUserProfileToCloud(
  uid: string,
  profile: CustomerProfile
): Promise<void> {
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/profile`;
  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'profile');

  const safeDisplayName = trimMax(profile.fullName || 'Mini Shop Member', 120, 'Member');
  const safePhone = trimMax(
    profile.phone && profile.phone.length >= 6 ? profile.phone : '0200000000',
    32,
    '0200000000'
  );
  const safeAvatar = trimMax(profile.avatarUrl || '', 200000);

  try {
    const userSnap = await getDoc(userRef);
    const existingPublic = userSnap.exists() ? userSnap.data() : null;
    const publicPayload: Record<string, unknown> = {
      uid,
      customerId: existingPublic?.customerId || sanitizeId(profile.customerId, '100'),
      displayName: safeDisplayName,
      createdAt: existingPublic?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (safeAvatar) publicPayload.avatarUrl = safeAvatar;
    if (profile.avatarFrameColor) {
      publicPayload.avatarFrameColor = trimMax(profile.avatarFrameColor, 64);
    }
    await setDoc(userRef, publicPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  try {
    const privSnap = await getDoc(privateRef);
    const existingPriv = privSnap.exists() ? privSnap.data() : null;
    const isCurrentAdmin = isAppAdminUser(auth.currentUser);
    const privPayload: Record<string, unknown> = {
      ownerUid: uid,
      customerId: existingPriv?.customerId || sanitizeId(profile.customerId, '100'),
      fullName: safeDisplayName,
      phone: safePhone,
      otpVerified: true,
      termsAccepted:
        existingPriv?.termsAccepted === true || profile.termsAccepted === true,
      registeredAt:
        existingPriv?.registeredAt ||
        trimMax(profile.registeredAt || new Date().toLocaleString('lo-LA'), 64),
      addresses: stripUndefinedDeep((profile.addresses || []).slice(0, 3)),
      bankAccounts: stripUndefinedDeep((profile.bankAccounts || []).slice(0, 1)),
      createdAt: existingPriv?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (safeAvatar) privPayload.avatarUrl = safeAvatar;
    if (profile.avatarFrameColor) {
      privPayload.avatarFrameColor = trimMax(profile.avatarFrameColor, 64);
    }
    const resolvedTermsAcceptedAt =
      profile.termsAcceptedAt ||
      (typeof existingPriv?.termsAcceptedAt === 'string'
        ? existingPriv.termsAcceptedAt
        : '');
    if (resolvedTermsAcceptedAt) {
      privPayload.termsAcceptedAt = trimMax(resolvedTermsAcceptedAt, 64);
    }
    if (Array.isArray(profile.savedVoucherCodes)) {
      privPayload.savedVoucherCodes = profile.savedVoucherCodes
        .slice(0, 500)
        .map((code) => trimMax(code, 64));
    }
    if (Array.isArray(profile.usedVoucherCodes)) {
      privPayload.usedVoucherCodes = profile.usedVoucherCodes
        .slice(0, 200)
        .map((code) => trimMax(code, 64));
    }
    if (profile.kyc) {
      privPayload.kyc = stripUndefinedDeep(profile.kyc);
    }
    // Preserve/write storeCredit fields cleanly:
    // Admin can set any non-negative balance; non-admin customers preserve existing balance during standard profile edits
    // (checkout deductions use deductCustomerCheckoutBenefitsInCloud for exact monotonic affectedKeys matching)
    if (isCurrentAdmin) {
      if (typeof profile.storeCreditBalance === 'number') {
        privPayload.storeCreditBalance = Math.max(0, profile.storeCreditBalance);
      }
      if (Array.isArray(profile.storeCreditHistory)) {
        privPayload.storeCreditHistory = stripUndefinedDeep(
          profile.storeCreditHistory.slice(0, 50)
        );
      }
    } else {
      if (existingPriv && typeof existingPriv.storeCreditBalance === 'number') {
        privPayload.storeCreditBalance = existingPriv.storeCreditBalance;
      }
      if (existingPriv && Array.isArray(existingPriv.storeCreditHistory)) {
        privPayload.storeCreditHistory = existingPriv.storeCreditHistory;
      }
    }

    await setDoc(privateRef, privPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }
}

// Targeted atomic update for checkout auto-deductions (strictly matches Firestore Action A/B allowlists)
export async function deductCustomerCheckoutBenefitsInCloud(
  uid: string,
  params: {
    storeCreditDeducted: number;
    nextStoreCreditBalance?: number;
    nextStoreCreditHistory?: StoreCreditTransaction[];
    nextSavedVoucherCodes?: string[];
    nextUsedVoucherCodes?: string[];
  }
): Promise<void> {
  const privatePath = `users/${uid}/private/profile`;
  const privateRef = doc(db, 'users', uid, 'private', 'profile');
  try {
    const patch: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (
      params.storeCreditDeducted > 0 &&
      typeof params.nextStoreCreditBalance === 'number'
    ) {
      patch.storeCreditBalance = Math.max(0, params.nextStoreCreditBalance);
      if (Array.isArray(params.nextStoreCreditHistory)) {
        patch.storeCreditHistory = stripUndefinedDeep(
          params.nextStoreCreditHistory.slice(0, 50)
        );
      }
    }
    if (Array.isArray(params.nextSavedVoucherCodes)) {
      patch.savedVoucherCodes = params.nextSavedVoucherCodes
        .slice(0, 500)
        .map((c) => trimMax(c, 64));
    }
    if (Array.isArray(params.nextUsedVoucherCodes)) {
      patch.usedVoucherCodes = params.nextUsedVoucherCodes
        .slice(0, 200)
        .map((c) => trimMax(c, 64));
    }
    await updateDoc(privateRef, patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, privatePath);
  }
}

export async function saveUserWorkspaceToCloud(
  uid: string,
  customerId: string,
  workspace: CloudWorkspaceState
): Promise<void> {
  const statePath = `users/${uid}/state/workspace`;
  const stateRef = doc(db, 'users', uid, 'state', 'workspace');
  try {
    const snap = await getDoc(stateRef);
    const existing = snap.exists() ? snap.data() : null;
    await setDoc(stateRef, {
      ownerUid: uid,
      customerId: existing?.customerId || sanitizeId(customerId, '100'),
      cart: stripUndefinedDeep((workspace.cart || []).slice(0, 50)),
      welcomeCouponClaimed: Boolean(workspace.welcomeCouponClaimed),
      language: workspace.language,
      notifications: stripUndefinedDeep(
        (workspace.notifications || []).slice(0, 50)
      ),
      createdAt: existing?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, statePath);
  }
}

export async function resolveCustomerUidByCustomerId(
  customerId: string
): Promise<string | null> {
  const safeId = sanitizeId(customerId, '');
  if (!safeId) return null;
  try {
    const q = query(collection(db, 'users'), where('customerId', '==', safeId));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].id;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
  return null;
}

export async function pushNotificationToCustomerCloud(
  targetUidInput: string | undefined,
  customerId: string,
  notification: AppNotification
): Promise<void> {
  const uid = targetUidInput || (await resolveCustomerUidByCustomerId(customerId));
  if (!uid) return;
  const statePath = `users/${uid}/state/workspace`;
  const stateRef = doc(db, 'users', uid, 'state', 'workspace');
  try {
    const snap = await getDoc(stateRef);
    if (!snap.exists()) return;
    const data = snap.data();
    const existingList: AppNotification[] = Array.isArray(data.notifications)
      ? (data.notifications as AppNotification[])
      : [];
    const nextList = [
      notification,
      ...existingList.filter((item) => item.id !== notification.id),
    ].slice(0, 50);
    await updateDoc(stateRef, {
      notifications: stripUndefinedDeep(nextList),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, statePath);
  }
}

export async function adminUpdateCustomerKycInCloud(
  targetUidInput: string | undefined,
  customerId: string,
  nextKyc: CustomerKycData,
  nextBankAccounts?: SavedBankAccount[],
  notification?: AppNotification
): Promise<void> {
  const uid = targetUidInput || (await resolveCustomerUidByCustomerId(customerId));
  if (!uid) return;
  const privatePath = `users/${uid}/private/profile`;
  const privateRef = doc(db, 'users', uid, 'private', 'profile');
  const publicRef = doc(db, 'users', uid);
  try {
    const patch: Record<string, unknown> = {
      kyc: stripUndefinedDeep(nextKyc),
      updatedAt: serverTimestamp(),
    };
    if (nextKyc.fullName?.trim()) {
      patch.fullName = trimMax(nextKyc.fullName, 120);
    }
    if (Array.isArray(nextBankAccounts)) {
      patch.bankAccounts = stripUndefinedDeep(nextBankAccounts.slice(0, 1));
    }
    await updateDoc(privateRef, patch);
    // Touch public user anchor updatedAt so Admin's realtime users list re-hydrates immediately
    await updateDoc(publicRef, {
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, privatePath);
  }

  if (notification) {
    await pushNotificationToCustomerCloud(uid, customerId, notification);
  }
}

export async function adminUpdateCustomerStoreCreditInCloud(
  targetUidInput: string | undefined,
  customerId: string,
  nextBalance: number,
  nextHistory: StoreCreditTransaction[],
  notification?: AppNotification
): Promise<void> {
  const uid = targetUidInput || (await resolveCustomerUidByCustomerId(customerId));
  if (!uid) return;
  const privatePath = `users/${uid}/private/profile`;
  const privateRef = doc(db, 'users', uid, 'private', 'profile');
  const publicRef = doc(db, 'users', uid);
  try {
    await updateDoc(privateRef, {
      storeCreditBalance: Math.max(0, Math.round(nextBalance)),
      storeCreditHistory: stripUndefinedDeep(nextHistory.slice(0, 50)),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(publicRef, {
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, privatePath);
  }

  if (notification) {
    await pushNotificationToCustomerCloud(uid, customerId, notification);
  }
}

function extractCloudKycAndBlock(d: Record<string, unknown>): {
  kyc?: CustomerKycData;
  blocked?: boolean;
  blockedAt?: string;
} {
  const rawKyc =
    d.kyc && typeof d.kyc === 'object' ? (d.kyc as Record<string, unknown>) : null;
  const blocked = Boolean(d.blocked === true || rawKyc?.accountBlocked === true);
  const blockedAt =
    typeof d.blockedAt === 'string' && d.blockedAt
      ? d.blockedAt
      : typeof rawKyc?.accountBlockedAt === 'string' && rawKyc.accountBlockedAt
      ? rawKyc.accountBlockedAt
      : undefined;

  let cleanKyc: CustomerKycData | undefined;
  if (rawKyc) {
    const hasRealKycData = Boolean(
      (typeof rawKyc.docNumber === 'string' && rawKyc.docNumber.trim()) ||
        (typeof rawKyc.submittedAt === 'string' && rawKyc.submittedAt.trim()) ||
        (typeof rawKyc.verifiedAt === 'string' && rawKyc.verifiedAt.trim()) ||
        rawKyc.status === 'pending' ||
        rawKyc.status === 'verified' ||
        rawKyc.status === 'rejected'
    );
    if (hasRealKycData) {
      const { accountBlocked: _ab, accountBlockedAt: _aba, ...rest } = rawKyc;
      void _ab;
      void _aba;
      cleanKyc = rest as unknown as CustomerKycData;
    }
  }

  return {
    kyc: cleanKyc,
    blocked,
    blockedAt: blocked ? blockedAt : undefined,
  };
}

/**
 * Admin-only: Persist customer blocked status in Cloud Firestore `users/{uid}/private/profile`
 * using the live-rules-compatible `kyc` map (`accountBlocked` + `locked: true`),
 * ensuring instant cross-device force-logout via Firestore `onSnapshot` and preventing
 * re-login even on cold Vercel serverless containers.
 */
export async function adminSetCustomerBlockedInCloud(
  targetUidInput: string | undefined,
  customerId: string,
  blocked: boolean,
  existingKyc?: CustomerKycData
): Promise<boolean> {
  const uid = targetUidInput || (await resolveCustomerUidByCustomerId(customerId));
  if (!uid) return false;
  const privatePath = `users/${uid}/private/profile`;
  const privateRef = doc(db, 'users', uid, 'private', 'profile');
  const publicRef = doc(db, 'users', uid);
  try {
    const existingSnap = await getDoc(privateRef).catch(() => null);
    const existingRaw = existingSnap?.exists()
      ? (existingSnap.data()?.kyc as Record<string, unknown> | undefined)
      : undefined;
    const baseKyc: Record<string, unknown> = existingKyc
      ? {
          ...(stripUndefinedDeep(existingKyc) as unknown as Record<
            string,
            unknown
          >),
        }
      : existingRaw && typeof existingRaw === 'object'
      ? { ...existingRaw }
      : {};

    const nextKyc: Record<string, unknown> = {
      ...baseKyc,
      status:
        typeof baseKyc.status === 'string' && baseKyc.status
          ? baseKyc.status
          : 'unverified',
      locked: blocked ? true : Boolean(existingKyc?.locked),
      accountBlocked: blocked,
      accountBlockedAt: blocked ? new Date().toLocaleString('lo-LA') : '',
    };

    await updateDoc(privateRef, {
      kyc: stripUndefinedDeep(nextKyc),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(publicRef, {
      updatedAt: serverTimestamp(),
    }).catch(() => {});
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, privatePath);
    return false;
  }
}

export async function saveOrderToCloud(
  ownerUid: string,
  order: OrderRecord
): Promise<string | null> {
  const orderId = sanitizeId(order.orderId, 'MS');
  const orderPath = `orders/${orderId}`;
  const orderRef = doc(db, 'orders', orderId);
  try {
    const snap = await getDoc(orderRef);
    const existing = snap.exists() ? snap.data() : null;
    const resolvedOwnerUid: string =
      typeof existing?.ownerUid === 'string' && existing.ownerUid
        ? existing.ownerUid
        : ownerUid;
    const payload = stripUndefinedDeep({
      orderId,
      ownerUid: resolvedOwnerUid,
      customerId: existing?.customerId || sanitizeId(order.customerId, '100'),
      customerName: trimMax(order.customerName, 120, 'Customer'),
      customerPhone: trimMax(order.customerPhone, 32, '0200000000'),
      orderDate: trimMax(order.orderDate, 64),
      orderTimestamp: order.orderTimestamp,
      carrierId: order.carrierId ? trimMax(order.carrierId, 32) : undefined,
      province: trimMax(order.province, 120),
      village: order.village ? trimMax(order.village, 120) : undefined,
      district: order.district ? trimMax(order.district, 120) : undefined,
      branchName: order.branchName ? trimMax(order.branchName, 200) : undefined,
      addressDetail: order.addressDetail ? trimMax(order.addressDetail, 300) : undefined,
      shippingBranch: trimMax(order.shippingBranch, 240),
      note: order.note ? trimMax(order.note, 400) : undefined,
      itemsSummary: trimMax(order.itemsSummary, 1000),
      items: (order.items || []).slice(0, 50),
      subtotal: Math.max(0, Number(order.subtotal) || 0),
      systemFee:
        typeof order.systemFee === 'number' ? Math.max(0, order.systemFee) : undefined,
      shippingFee: Math.max(0, Number(order.shippingFee) || 0),
      storeCreditUsed:
        typeof order.storeCreditUsed === 'number'
          ? Math.max(0, order.storeCreditUsed)
          : undefined,
      voucherCodeUsed: order.voucherCodeUsed
        ? trimMax(order.voucherCodeUsed, 64)
        : undefined,
      voucherDiscountAmount:
        typeof order.voucherDiscountAmount === 'number'
          ? Math.max(0, order.voucherDiscountAmount)
          : undefined,
      total: Math.max(0, Number(order.total) || 0),
      cartItemKeys: order.cartItemKeys ? order.cartItemKeys.slice(0, 50) : undefined,
      paymentMethod: order.paymentMethod,
      paymentMethodLabel: trimMax(order.paymentMethodLabel, 120),
      paymentAccountUsed: trimMax(order.paymentAccountUsed, 240),
      paymentStatus: order.paymentStatus,
      paymentApprovalState: order.paymentApprovalState || 'waiting',
      paymentRejectedAt: order.paymentRejectedAt
        ? trimMax(order.paymentRejectedAt, 64)
        : undefined,
      paymentExpiresAt: order.paymentExpiresAt,
      fulfillmentStage: order.fulfillmentStage || 'pending_payment',
      paidAt: order.paidAt ? trimMax(order.paidAt, 64) : undefined,
      deliveredAt: order.deliveredAt ? trimMax(order.deliveredAt, 64) : undefined,
      cancelledAt: order.cancelledAt ? trimMax(order.cancelledAt, 64) : undefined,
      adminStatusNote: order.adminStatusNote
        ? trimMax(order.adminStatusNote, 400)
        : undefined,
      receiptVerifyCode: order.receiptVerifyCode
        ? trimMax(order.receiptVerifyCode, 128)
        : undefined,
      paymentSlipUrl: order.paymentSlipUrl
        ? trimMax(order.paymentSlipUrl, 350000)
        : undefined,
      paymentSlipNote: order.paymentSlipNote
        ? trimMax(order.paymentSlipNote, 200)
        : undefined,
      shippingBillImageUrl: order.shippingBillImageUrl
        ? trimMax(order.shippingBillImageUrl, 350000)
        : undefined,
      shippingBillUploadedAt: order.shippingBillUploadedAt
        ? trimMax(order.shippingBillUploadedAt, 64)
        : undefined,
      packingProofImageUrl: order.packingProofImageUrl
        ? trimMax(order.packingProofImageUrl, 350000)
        : undefined,
      packingProofAt: order.packingProofAt
        ? trimMax(order.packingProofAt, 64)
        : undefined,
      deliveryProofImageUrl: order.deliveryProofImageUrl
        ? trimMax(order.deliveryProofImageUrl, 350000)
        : undefined,
      deliveryProofAt: order.deliveryProofAt
        ? trimMax(order.deliveryProofAt, 64)
        : undefined,
      outOfStockRefunded:
        typeof order.outOfStockRefunded === 'boolean'
          ? order.outOfStockRefunded
          : undefined,
      outOfStockRefundAmount:
        typeof order.outOfStockRefundAmount === 'number'
          ? Math.max(0, order.outOfStockRefundAmount)
          : undefined,
      cancelRefundedToCredit:
        typeof order.cancelRefundedToCredit === 'boolean'
          ? order.cancelRefundedToCredit
          : undefined,
      cancelRefundAmount:
        typeof order.cancelRefundAmount === 'number'
          ? Math.max(0, order.cancelRefundAmount)
          : undefined,
      cancelReason: order.cancelReason
        ? trimMax(order.cancelReason, 400)
        : undefined,
      cancelledFromStage: order.cancelledFromStage,
      review: order.review,
      trackingStatus: order.trackingStatus,
      syncedToSheet: order.syncedToSheet,
      gmailAlertSent: order.gmailAlertSent,
      createdAt: existing?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    try {
      await setDoc(orderRef, payload);
    } catch (writeErr) {
      // Fallback for deployments whose live Firestore rules haven't yet added extended keys
      const hasExtendedKeys =
        Boolean(payload.packingProofImageUrl) ||
        Boolean(payload.deliveryProofImageUrl) ||
        payload.cancelRefundedToCredit !== undefined ||
        payload.cancelRefundAmount !== undefined ||
        Boolean(payload.cancelReason) ||
        Boolean(payload.cancelledFromStage);
      if (hasExtendedKeys) {
        const legacyPayload = stripUndefinedDeep({
          ...payload,
          shippingBillImageUrl:
            payload.shippingBillImageUrl ||
            payload.deliveryProofImageUrl ||
            payload.packingProofImageUrl,
          shippingBillUploadedAt:
            payload.shippingBillUploadedAt ||
            payload.deliveryProofAt ||
            payload.packingProofAt,
          packingProofImageUrl: undefined,
          packingProofAt: undefined,
          deliveryProofImageUrl: undefined,
          deliveryProofAt: undefined,
          cancelRefundedToCredit: undefined,
          cancelRefundAmount: undefined,
          cancelReason: undefined,
          cancelledFromStage: undefined,
        });
        await setDoc(orderRef, legacyPayload);
      } else {
        throw writeErr;
      }
    }
    return resolvedOwnerUid;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, orderPath);
    return null;
  }
}

// Cutoff timestamp (2026-12-02T23:37:10Z) for purging all pre-launch test order history
// while preserving 100% of customer accounts, stores, products, and all new real orders after this moment.
export const ORDER_HISTORY_PURGE_CUTOFF_TS = 1796254630000;

export function isOrderAfterPurgeCutoff(order: Partial<OrderRecord> | null | undefined): boolean {
  if (!order) return false;
  const ts = typeof order.orderTimestamp === 'number' ? order.orderTimestamp : 0;
  return ts >= ORDER_HISTORY_PURGE_CUTOFF_TS;
}

export async function deleteOrderFromCloud(orderId: string): Promise<void> {
  const safeId = sanitizeId(orderId, 'MS');
  const orderPath = `orders/${safeId}`;
  try {
    await deleteDoc(doc(db, 'orders', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, orderPath);
  }
}

export async function deleteTestOrdersBeforeCutoffFromCloud(
  cutoffTs: number = ORDER_HISTORY_PURGE_CUTOFF_TS
): Promise<number> {
  try {
    const snap = await getDocs(collection(db, 'orders'));
    let deleted = 0;
    for (const docSnap of snap.docs) {
      const d = docSnap.data();
      const ts = typeof d?.orderTimestamp === 'number' ? d.orderTimestamp : 0;
      if (ts < cutoffTs) {
        try {
          await deleteDoc(doc(db, 'orders', docSnap.id));
          deleted += 1;
        } catch {
          // skip individual permission errors safely
        }
      }
    }
    return deleted;
  } catch {
    return 0;
  }
}

export async function deleteAllOrdersFromCloud(): Promise<number> {
  try {
    const snap = await getDocs(collection(db, 'orders'));
    let deleted = 0;
    for (const docSnap of snap.docs) {
      try {
        await deleteDoc(doc(db, 'orders', docSnap.id));
        deleted += 1;
      } catch {
        // skip individual errors safely
      }
    }
    return deleted;
  } catch {
    return 0;
  }
}

// ==================== REAL-TIME LIVE CHAT (FIRESTORE `chats` COLLECTION) ====================

function sanitizeChatMessageForFirestore(msg: StoreChatMessage): StoreChatMessage {
  const safeAttachmentUrl =
    typeof msg.attachmentUrl === 'string' &&
    !msg.attachmentUrl.startsWith('blob:') &&
    msg.attachmentUrl.length <= 220000
      ? msg.attachmentUrl
      : undefined;

  return stripUndefinedDeep({
    ...msg,
    id: trimMax(msg.id || `msg-${Date.now()}`, 96),
    text: trimMax(msg.text || '', 4000),
    timeLabel: trimMax(msg.timeLabel || '', 32),
    customerId: msg.customerId ? trimMax(msg.customerId, 64) : undefined,
    customerName: msg.customerName ? trimMax(msg.customerName, 120) : undefined,
    customerPhone: msg.customerPhone ? trimMax(msg.customerPhone, 32) : undefined,
    storeId: msg.storeId ? trimMax(msg.storeId, 128) : undefined,
    storeName: msg.storeName ? trimMax(msg.storeName, 120) : undefined,
    adminProfileName: msg.adminProfileName
      ? trimMax(msg.adminProfileName, 120)
      : undefined,
    attachmentUrl: safeAttachmentUrl,
    attachmentName: msg.attachmentName ? trimMax(msg.attachmentName, 200) : undefined,
    attachmentType: safeAttachmentUrl ? msg.attachmentType : undefined,
    attachmentSizeBytes:
      typeof msg.attachmentSizeBytes === 'number' ? msg.attachmentSizeBytes : undefined,
    orderCard: msg.orderCard
      ? {
          ...msg.orderCard,
          paymentSlipUrl: undefined,
          shippingBillImageUrl: undefined,
        }
      : undefined,
  });
}

function hydrateChatDoc(docId: string, data: Record<string, unknown>): SupportChatSession {
  const createdAtMs =
    typeof data.createdAtMs === 'number' ? data.createdAtMs : Date.now();
  const updatedAtMs =
    typeof data.updatedAtMs === 'number' ? data.updatedAtMs : createdAtMs;

  return {
    sessionId: typeof data.sessionId === 'string' ? data.sessionId : docId,
    ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : undefined,
    channel: data.channel === 'store' ? 'store' : 'support',
    storeId: typeof data.storeId === 'string' ? data.storeId : undefined,
    storeName: typeof data.storeName === 'string' ? data.storeName : undefined,
    customerId: typeof data.customerId === 'string' ? data.customerId : '1000000',
    customerName:
      typeof data.customerName === 'string' ? data.customerName : 'Mini Shop Member',
    customerPhone: typeof data.customerPhone === 'string' ? data.customerPhone : '-',
    status:
      data.status === 'waiting_agent' ||
      data.status === 'agent_active' ||
      data.status === 'closed'
        ? data.status
        : 'ai',
    assignedAdminName:
      typeof data.assignedAdminName === 'string' ? data.assignedAdminName : undefined,
    unreadByAdmin:
      typeof data.unreadByAdmin === 'number' && data.unreadByAdmin >= 0
        ? data.unreadByAdmin
        : 0,
    messages: Array.isArray(data.messages)
      ? (data.messages as StoreChatMessage[])
      : [],
    feedback:
      data.feedback && typeof data.feedback === 'object'
        ? (data.feedback as SupportChatFeedback)
        : undefined,
    createdAt: createdAtMs,
    updatedAt: updatedAtMs,
  };
}

export async function upsertChatSessionToCloud(
  session: SupportChatSession,
  ownerUidOverride?: string
): Promise<void> {
  const currentUid = auth.currentUser?.uid;
  if (!currentUid) return;

  const safeId = sanitizeChatId(session.sessionId);
  const chatPath = `chats/${safeId}`;
  const chatRef = doc(db, 'chats', safeId);

  try {
    const snap = await getDoc(chatRef);
    const existing = snap.exists() ? snap.data() : null;
    const resolvedOwnerUid =
      (typeof existing?.ownerUid === 'string' && existing.ownerUid) ||
      ownerUidOverride ||
      session.ownerUid ||
      currentUid;

    const isCurrentAdmin = isAppAdminUser(auth.currentUser);
    const sanitizedMessages = (session.messages || [])
      .slice(-200)
      .map(sanitizeChatMessageForFirestore);

    const payload: Record<string, unknown> = stripUndefinedDeep({
      sessionId: safeId,
      ownerUid: resolvedOwnerUid,
      channel: existing?.channel || (session.channel === 'store' ? 'store' : 'support'),
      storeId:
        existing?.storeId !== undefined
          ? existing.storeId
          : session.storeId
          ? trimMax(session.storeId, 128)
          : undefined,
      storeName:
        existing?.storeName !== undefined
          ? existing.storeName
          : session.storeName
          ? trimMax(session.storeName, 120)
          : undefined,
      customerId: existing?.customerId || sanitizeId(session.customerId, '100'),
      customerName: trimMax(session.customerName || 'Mini Shop Member', 120, 'Member'),
      customerPhone: trimMax(session.customerPhone || '-', 32, '-'),
      status: session.status || 'ai',
      assignedAdminName: isCurrentAdmin
        ? session.assignedAdminName
          ? trimMax(session.assignedAdminName, 120)
          : existing?.assignedAdminName
        : existing?.assignedAdminName,
      unreadByAdmin: Math.max(0, Number(session.unreadByAdmin) || 0),
      messages: sanitizedMessages,
      feedback: session.feedback ? stripUndefinedDeep(session.feedback) : existing?.feedback,
      createdAtMs:
        typeof existing?.createdAtMs === 'number'
          ? existing.createdAtMs
          : session.createdAt || Date.now(),
      updatedAtMs: session.updatedAt || Date.now(),
      createdAt: existing?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(chatRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, chatPath);
  }
}

export function subscribeCustomerChatsFromCloud(
  uid: string,
  callback: (sessions: SupportChatSession[]) => void
): () => void {
  if (!uid || !auth.currentUser || !isEligibleFirebaseCustomer(auth.currentUser)) {
    return () => {};
  }
  const chatsQuery = query(collection(db, 'chats'), where('ownerUid', '==', uid));
  return onSnapshot(
    chatsQuery,
    (snap) => {
      const list = snap.docs
        .map((d) => hydrateChatDoc(d.id, d.data()))
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      callback(list);
    },
    (error) => {
      handleFirestoreSnapshotError(error, OperationType.LIST, 'chats');
    }
  );
}

export function subscribeAllChatsFromCloud(
  callback: (sessions: SupportChatSession[]) => void
): () => void {
  if (!auth.currentUser || !isAppAdminUser(auth.currentUser)) {
    return () => {};
  }
  return onSnapshot(
    collection(db, 'chats'),
    (snap) => {
      const list = snap.docs
        .map((d) => hydrateChatDoc(d.id, d.data()))
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      callback(list);
    },
    (error) => {
      handleFirestoreSnapshotError(error, OperationType.LIST, 'chats');
    }
  );
}

export function subscribeChatSessionByIdFromCloud(
  sessionId: string,
  callback: (session: SupportChatSession | null) => void
): () => void {
  if (!auth.currentUser || !isEligibleFirebaseCustomer(auth.currentUser)) {
    return () => {};
  }
  const safeId = sanitizeChatId(sessionId);
  const chatPath = `chats/${safeId}`;
  return onSnapshot(
    doc(db, 'chats', safeId),
    (snap) => {
      if (!snap.exists()) {
        callback(null);
        return;
      }
      callback(hydrateChatDoc(snap.id, snap.data()));
    },
    (error) => {
      handleFirestoreSnapshotError(error, OperationType.GET, chatPath);
    }
  );
}

export async function saveStoreToCloud(store: StoreProfile): Promise<void> {
  const safeId = sanitizeId(store.id, 'store');
  const storePath = `stores/${safeId}`;
  const ref = doc(db, 'stores', safeId);
  try {
    const snap = await getDoc(ref);
    const existing = snap.exists() ? snap.data() : null;
    await setDoc(
      ref,
      stripUndefinedDeep({
        id: safeId,
        name: trimMax(store.name, 120, 'Store'),
        city: store.city,
        logoUrl: store.logoUrl ? trimMax(store.logoUrl, 200000) : undefined,
        promotion: store.promotion,
        createdAt: existing?.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, storePath);
  }
}

export async function saveProductToCloud(product: Product): Promise<void> {
  const safeId = sanitizeId(product.id, 'prod');
  const prodPath = `products/${safeId}`;
  const ref = doc(db, 'products', safeId);
  try {
    const snap = await getDoc(ref);
    const existing = snap.exists() ? snap.data() : null;
    await setDoc(
      ref,
      stripUndefinedDeep({
        id: safeId,
        sku: trimMax(product.sku, 64, safeId),
        productType: product.productType,
        groupedItems: product.groupedItems?.slice(0, 50),
        name: trimMax(product.name, 200, 'Product'),
        nameEn: product.nameEn ? trimMax(product.nameEn, 200) : '',
        nameTh: product.nameTh ? trimMax(product.nameTh, 200) : undefined,
        nameZh: product.nameZh ? trimMax(product.nameZh, 200) : undefined,
        nameI18n: product.nameI18n,
        category: product.category,
        categoryLabel: trimMax(product.categoryLabel, 120),
        price: Math.max(0, Number(product.price) || 0),
        costPrice:
          typeof product.costPrice === 'number'
            ? Math.max(0, product.costPrice)
            : undefined,
        originalPrice: product.originalPrice,
        discountPercent: product.discountPercent,
        isBuyOneGetOne: product.isBuyOneGetOne,
        soldCount: product.soldCount,
        collectionTags: product.collectionTags?.slice(0, 10),
        stock: Math.max(0, Number(product.stock) || 0),
        promotion: trimMax(product.promotion, 240),
        promotionTh: product.promotionTh ? trimMax(product.promotionTh, 240) : undefined,
        promotionEn: product.promotionEn ? trimMax(product.promotionEn, 240) : undefined,
        promotionZh: product.promotionZh ? trimMax(product.promotionZh, 240) : undefined,
        image: trimMax(product.image, 200000),
        extraImages: product.extraImages?.slice(0, 12),
        videoUrl: product.videoUrl ? trimMax(product.videoUrl, 4000) : undefined,
        videoDurationSec: product.videoDurationSec,
        storeId: product.storeId ? trimMax(product.storeId, 128) : undefined,
        description: trimMax(product.description, 2000),
        descriptionTh: product.descriptionTh ? trimMax(product.descriptionTh, 2000) : undefined,
        descriptionEn: product.descriptionEn ? trimMax(product.descriptionEn, 2000) : undefined,
        descriptionZh: product.descriptionZh ? trimMax(product.descriptionZh, 2000) : undefined,
        descriptionI18n: product.descriptionI18n,
        specs: trimMax(product.specs, 1000),
        specsTh: product.specsTh ? trimMax(product.specsTh, 1000) : undefined,
        specsEn: product.specsEn ? trimMax(product.specsEn, 1000) : undefined,
        specsZh: product.specsZh ? trimMax(product.specsZh, 1000) : undefined,
        brandOptions: product.brandOptions?.slice(0, 30),
        customOptionGroups: product.customOptionGroups?.slice(0, 20),
        variants: (product.variants || []).slice(0, 20),
        sizes: product.sizes?.slice(0, 20),
        createdAt: existing?.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, prodPath);
  }
}

export async function deleteProductFromCloud(productId: string): Promise<void> {
  const safeId = sanitizeId(productId, 'prod');
  const prodPath = `products/${safeId}`;
  try {
    await deleteDoc(doc(db, 'products', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, prodPath);
  }
}

export async function saveBankSettingsToCloud(
  settings: BankAccountSettings
): Promise<void> {
  const cleanName = trimMax(settings.accountName, 120);
  const cleanNumber = trimMax(settings.accountNumber, 64).replace(/[^0-9]/g, '');
  if (!cleanName || cleanNumber.length < 6) {
    return;
  }
  const settingPath = 'settings/receiving_bank';
  const ref = doc(db, 'settings', 'receiving_bank');
  try {
    const snap = await getDoc(ref);
    const existing = snap.exists() ? snap.data() : null;
    await setDoc(ref, {
      bankId: settings.bankId,
      bankName: trimMax(settings.bankName, 120, 'BCEL One'),
      accountName: cleanName,
      accountNumber: cleanNumber,
      qrCodeImageUrl: trimMax(settings.qrCodeImageUrl, 350000),
      createdAt: existing?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, settingPath);
  }
}

// ==================== GLOBAL DISCOUNT VOUCHERS (FIRESTORE `vouchers` COLLECTION) ====================

export async function saveVoucherToCloud(voucher: DiscountVoucher): Promise<void> {
  const voucherId = sanitizeId(voucher.id, 'vch');
  const voucherPath = `vouchers/${voucherId}`;
  const ref = doc(db, 'vouchers', voucherId);
  try {
    const snap = await getDoc(ref);
    const existing = snap.exists() ? snap.data() : null;
    const safeMaxUses = Math.max(1, Math.round(Number(voucher.maxUses) || 1));
    const safeUsedCount = Math.min(
      safeMaxUses,
      Math.max(0, Math.round(Number(voucher.usedCount) || 0))
    );
    const payload = stripUndefinedDeep({
      id: voucherId,
      code: trimMax(voucher.code.trim(), 64, '#minishop0000000'),
      maxUses: safeMaxUses,
      usedCount: safeUsedCount,
      startDate: trimMax(voucher.startDate || '', 32),
      endDate: trimMax(voucher.endDate || '', 32),
      discountAmount: Math.max(0, Math.round(Number(voucher.discountAmount) || 0)),
      status: voucher.status === 'inactive' ? 'inactive' : 'active',
      createdAtLabel: voucher.createdAt ? trimMax(voucher.createdAt, 64) : undefined,
      updatedAtLabel: voucher.updatedAt ? trimMax(voucher.updatedAt, 64) : undefined,
      createdAt: existing?.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, voucherPath);
  }
}

export async function deleteVoucherFromCloud(voucherId: string): Promise<void> {
  const safeId = sanitizeId(voucherId, 'vch');
  const voucherPath = `vouchers/${safeId}`;
  try {
    await deleteDoc(doc(db, 'vouchers', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, voucherPath);
  }
}

export async function redeemVoucherInCloud(
  voucherId: string
): Promise<{ ok: boolean; reason?: string }> {
  const safeId = sanitizeId(voucherId, 'vch');
  const voucherPath = `vouchers/${safeId}`;
  const ref = doc(db, 'vouchers', safeId);
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        return { ok: false, reason: 'not_found' };
      }
      const d = snap.data();
      const status = d.status === 'inactive' ? 'inactive' : 'active';
      const maxUses = typeof d.maxUses === 'number' ? d.maxUses : 1;
      const usedCount = typeof d.usedCount === 'number' ? d.usedCount : 0;
      if (status !== 'active' || usedCount >= maxUses) {
        return { ok: false, reason: 'exhausted' };
      }
      tx.update(ref, {
        usedCount: usedCount + 1,
        updatedAt: serverTimestamp(),
      });
      return { ok: true };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, voucherPath);
    return { ok: false, reason: 'error' };
  }
}

export interface CloudRealtimeCallbacks {
  onPrivateProfile: (profile: Partial<CustomerProfile>) => void;
  onWorkspaceState: (state: CloudWorkspaceState) => void;
  onOrders: (orders: OrderRecord[]) => void;
  onStores: (stores: StoreProfile[]) => void;
  onProducts: (products: Product[]) => void;
  onVouchers?: (vouchers: DiscountVoucher[]) => void;
  onBankSettings: (settings: BankAccountSettings) => void;
  onAllCustomers?: (customers: CustomerProfile[]) => void;
}

export function subscribeCloudRealtime(
  user: User,
  callbacks: CloudRealtimeCallbacks
): () => void {
  const unsubs: Array<() => void> = [];
  const uid = user.uid;
  const isAdminUser = isAppAdminUser(user);

  const privatePath = `users/${uid}/private/profile`;
  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid, 'private', 'profile'),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        callbacks.onPrivateProfile({
          customerId: typeof d.customerId === 'string' ? d.customerId : undefined,
          fullName: typeof d.fullName === 'string' ? d.fullName : undefined,
          phone: typeof d.phone === 'string' ? d.phone : undefined,
          avatarUrl: typeof d.avatarUrl === 'string' ? d.avatarUrl : undefined,
          avatarFrameColor:
            typeof d.avatarFrameColor === 'string' ? d.avatarFrameColor : undefined,
          otpVerified: typeof d.otpVerified === 'boolean' ? d.otpVerified : true,
          termsAccepted:
            typeof d.termsAccepted === 'boolean' ? d.termsAccepted : undefined,
          termsAcceptedAt:
            typeof d.termsAcceptedAt === 'string' ? d.termsAcceptedAt : undefined,
          registeredAt:
            typeof d.registeredAt === 'string' ? d.registeredAt : undefined,
          addresses: Array.isArray(d.addresses) ? d.addresses.slice(0, 3) : [],
          bankAccounts: Array.isArray(d.bankAccounts)
            ? d.bankAccounts.slice(0, 1)
            : [],
          storeCreditBalance:
            typeof d.storeCreditBalance === 'number' ? d.storeCreditBalance : undefined,
          storeCreditHistory: Array.isArray(d.storeCreditHistory)
            ? (d.storeCreditHistory.slice(0, 50) as StoreCreditTransaction[])
            : undefined,
          savedVoucherCodes: Array.isArray(d.savedVoucherCodes)
            ? (d.savedVoucherCodes.slice(0, 500) as string[])
            : undefined,
          usedVoucherCodes: Array.isArray(d.usedVoucherCodes)
            ? (d.usedVoucherCodes.slice(0, 200) as string[])
            : undefined,
          ...extractCloudKycAndBlock(d),
        });
      },
      (error) => {
        handleFirestoreSnapshotError(error, OperationType.GET, privatePath);
      }
    )
  );

  const statePath = `users/${uid}/state/workspace`;
  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid, 'state', 'workspace'),
      (snap) => {
        if (!snap.exists()) return;
        const s = snap.data();
        callbacks.onWorkspaceState({
          cart: Array.isArray(s.cart) ? (s.cart.slice(0, 50) as CartItem[]) : [],
          welcomeCouponClaimed: Boolean(s.welcomeCouponClaimed),
          language:
            s.language === 'lo' ||
            s.language === 'th' ||
            s.language === 'en' ||
            s.language === 'zh'
              ? s.language
              : 'lo',
          notifications: Array.isArray(s.notifications)
            ? (s.notifications.slice(0, 50) as AppNotification[])
            : [],
        });
      },
      (error) => {
        handleFirestoreSnapshotError(error, OperationType.GET, statePath);
      }
    )
  );

  // Real-time Orders sync via Firestore onSnapshot:
  // Admin (02097315462 / bootstrapped email) receives ALL customer orders live;
  // Customers receive all their own orders live (instant payment approval & tracking updates).
  const ordersPath = 'orders';
  const ordersQuery = isAdminUser
    ? collection(db, 'orders')
    : query(collection(db, 'orders'), where('ownerUid', '==', uid));
  unsubs.push(
    onSnapshot(
      ordersQuery,
      (snap) => {
        const list: OrderRecord[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              ...(d as unknown as OrderRecord),
              orderId: typeof d.orderId === 'string' ? d.orderId : docSnap.id,
            };
          })
          .filter((o) => isOrderAfterPurgeCutoff(o));
        list.sort((a, b) => (b.orderTimestamp || 0) - (a.orderTimestamp || 0));
        callbacks.onOrders(list);
      },
      (error) => {
        handleFirestoreSnapshotError(error, OperationType.LIST, ordersPath);
      }
    )
  );

  // For Admin users, also hydrate registered customers list from Firestore in real time
  if (isAdminUser && callbacks.onAllCustomers) {
    const onAllCustomers = callbacks.onAllCustomers;
    unsubs.push(
      onSnapshot(
        collection(db, 'users'),
        (snap) => {
          void Promise.all(
            snap.docs.map(async (userDoc) => {
              const pub = userDoc.data();
              try {
                const privSnap = await getDoc(
                  doc(db, 'users', userDoc.id, 'private', 'profile')
                );
                if (privSnap.exists()) {
                  const d = privSnap.data();
                  return {
                    firebaseUid: userDoc.id,
                    customerId:
                      typeof d.customerId === 'string'
                        ? d.customerId
                        : String(pub.customerId || userDoc.id),
                    fullName:
                      typeof d.fullName === 'string'
                        ? d.fullName
                        : String(pub.displayName || 'Mini Shop Member'),
                    phone: typeof d.phone === 'string' ? d.phone : '-',
                    password: '',
                    avatarUrl:
                      typeof d.avatarUrl === 'string'
                        ? d.avatarUrl
                        : typeof pub.avatarUrl === 'string'
                        ? pub.avatarUrl
                        : undefined,
                    avatarFrameColor:
                      typeof d.avatarFrameColor === 'string'
                        ? d.avatarFrameColor
                        : undefined,
                    otpVerified:
                      typeof d.otpVerified === 'boolean' ? d.otpVerified : true,
                    termsAccepted:
                      typeof d.termsAccepted === 'boolean' ? d.termsAccepted : true,
                    termsAcceptedAt:
                      typeof d.termsAcceptedAt === 'string'
                        ? d.termsAcceptedAt
                        : undefined,
                    registeredAt:
                      typeof d.registeredAt === 'string' ? d.registeredAt : '-',
                    addresses: Array.isArray(d.addresses) ? d.addresses.slice(0, 3) : [],
                    bankAccounts: Array.isArray(d.bankAccounts)
                      ? d.bankAccounts.slice(0, 1)
                      : [],
                    storeCreditBalance:
                      typeof d.storeCreditBalance === 'number'
                        ? d.storeCreditBalance
                        : undefined,
                    storeCreditHistory: Array.isArray(d.storeCreditHistory)
                      ? (d.storeCreditHistory.slice(0, 50) as StoreCreditTransaction[])
                      : undefined,
                    savedVoucherCodes: Array.isArray(d.savedVoucherCodes)
                      ? (d.savedVoucherCodes.slice(0, 500) as string[])
                      : undefined,
                    usedVoucherCodes: Array.isArray(d.usedVoucherCodes)
                      ? (d.usedVoucherCodes.slice(0, 200) as string[])
                      : undefined,
                    ...extractCloudKycAndBlock(d),
                  } as CustomerProfile;
                }
              } catch {
                // fallback to public fields if private doc not yet initialized
              }
              return {
                firebaseUid: userDoc.id,
                customerId: String(pub.customerId || userDoc.id),
                fullName: String(pub.displayName || 'Mini Shop Member'),
                phone: '-',
                password: '',
                avatarUrl: typeof pub.avatarUrl === 'string' ? pub.avatarUrl : undefined,
                otpVerified: true,
                registeredAt: '-',
                addresses: [],
                bankAccounts: [],
              } as CustomerProfile;
            })
          ).then((customers) => {
            onAllCustomers(customers);
          });
        },
        (error) => {
          handleFirestoreSnapshotError(error, OperationType.LIST, 'users');
        }
      )
    );
  }

  unsubs.push(
    onSnapshot(
      collection(db, 'stores'),
      (snap) => {
        if (snap.empty) return;
        const list = snap.docs.map((d) => d.data() as unknown as StoreProfile);
        callbacks.onStores(list);
      },
      (error) => {
        handleFirestoreSnapshotError(error, OperationType.LIST, 'stores');
      }
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'products'),
      (snap) => {
        if (snap.empty) return;
        const list = snap.docs.map((d) => d.data() as unknown as Product);
        callbacks.onProducts(list);
      },
      (error) => {
        handleFirestoreSnapshotError(error, OperationType.LIST, 'products');
      }
    )
  );

  // Global Discount Vouchers: synced live across Admin & ALL customer accounts via Firestore onSnapshot
  if (callbacks.onVouchers) {
    const onVouchers = callbacks.onVouchers;
    unsubs.push(
      onSnapshot(
        collection(db, 'vouchers'),
        (snap) => {
          const list: DiscountVoucher[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: typeof d.id === 'string' ? d.id : docSnap.id,
              code: typeof d.code === 'string' ? d.code : docSnap.id,
              maxUses: typeof d.maxUses === 'number' ? d.maxUses : 1,
              usedCount: typeof d.usedCount === 'number' ? d.usedCount : 0,
              startDate: typeof d.startDate === 'string' ? d.startDate : '',
              endDate: typeof d.endDate === 'string' ? d.endDate : '',
              discountAmount:
                typeof d.discountAmount === 'number' ? d.discountAmount : 0,
              status: d.status === 'inactive' ? 'inactive' : 'active',
              createdAt:
                typeof d.createdAtLabel === 'string' ? d.createdAtLabel : '',
              updatedAt:
                typeof d.updatedAtLabel === 'string' ? d.updatedAtLabel : undefined,
            };
          });
          onVouchers(list);
        },
        (error) => {
          handleFirestoreSnapshotError(error, OperationType.LIST, 'vouchers');
        }
      )
    );
  }

  unsubs.push(
    onSnapshot(
      doc(db, 'settings', 'receiving_bank'),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        callbacks.onBankSettings({
          bankId: d.bankId,
          bankName: d.bankName,
          accountName: d.accountName,
          accountNumber: d.accountNumber,
          qrCodeImageUrl: d.qrCodeImageUrl,
        });
      },
      (error) => {
        handleFirestoreSnapshotError(error, OperationType.GET, 'settings/receiving_bank');
      }
    )
  );

  return () => {
    unsubs.forEach((fn) => fn());
  };
}
