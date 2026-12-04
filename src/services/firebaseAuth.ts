import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  browserLocalPersistence,
  indexedDBLocalPersistence,
  browserSessionPersistence,
  inMemoryPersistence,
  browserPopupRedirectResolver,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  updateProfile,
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut,
  User,
  type Auth,
} from 'firebase/auth';
import { getFirestore, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { firebaseConfig } from './firebaseConfig';
import { AppLanguage } from '../types/shop';

export const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/gmail.send',
];

export const PHONE_AUTH_EMAIL_DOMAIN = 'member.minishop.app';
export const PRIMARY_ADMIN_PHONE = '02097315462';
export const PRIMARY_ADMIN_MEMBER_ID = 'Admin-2005';
export const PRIMARY_ADMIN_AUTH_EMAIL = `p.${PRIMARY_ADMIN_PHONE}@${PHONE_AUTH_EMAIL_DOMAIN}`;

export const firebaseApp =
  getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);

function createMobileResilientAuth(): Auth {
  try {
    // Prioritize browserLocalPersistence (synchronous localStorage) before IndexedDB
    // to prevent iOS Safari / Android WebView IndexedDB stalls & auto-logouts on tab switch
    return initializeAuth(firebaseApp, {
      persistence: [
        browserLocalPersistence,
        indexedDBLocalPersistence,
        browserSessionPersistence,
      ],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    return getAuth(firebaseApp);
  }
}

export const auth = createMobileResilientAuth();

// Workspace OAuth provider (Sheets + Gmail scopes for Admin Workspace integration)
const workspaceProvider = new GoogleAuthProvider();
SCOPES.forEach((scope) => workspaceProvider.addScope(scope));
workspaceProvider.setCustomParameters({
  prompt: 'consent',
});

// Lightweight Customer/Account Google Sign-In provider for cross-device Firebase Firestore sync
const customerGoogleProvider = new GoogleAuthProvider();
customerGoogleProvider.setCustomParameters({
  prompt: 'select_account',
});

let isSigningIn = false;
// Strictly cache OAuth access token in memory only (never localStorage or sessionStorage)
let cachedAccessToken: string | null = null;

/**
 * Canonicalize Lao/Thai/international phone numbers so the exact same phone number
 * always maps to the exact same Firebase Authentication account across all devices.
 */
export function normalizePhoneForAuth(raw: string): string {
  const digits = raw
    .replace(/[๐-๙]/g, (ch) => String(ch.charCodeAt(0) - 0x0e50))
    .replace(/[໐-໙]/g, (ch) => String(ch.charCodeAt(0) - 0x0ed0))
    .replace(/[０-９]/g, (ch) => String(ch.charCodeAt(0) - 0xff10))
    .replace(/\D/g, '');
  if (!digits) return '';
  if (/^008560?[23]0\d{7,8}$/.test(digits)) {
    return digits.replace(/^008560?/, '0');
  }
  if (/^8560?[23]0\d{7,8}$/.test(digits)) {
    return digits.replace(/^8560?/, '0');
  }
  if (/^20\d{8}$/.test(digits)) return `0${digits}`;
  if (/^30\d{7}$/.test(digits)) return `0${digits}`;
  return digits;
}

/**
 * Deterministically maps a normalized phone number to a synthetic Firebase Auth email
 * used strictly with Firebase Email/Password authentication.
 */
export function phoneToAuthEmail(rawPhone: string): string {
  const canonical = normalizePhoneForAuth(rawPhone);
  const digits = canonical.replace(/\D/g, '');
  return `p.${digits}@${PHONE_AUTH_EMAIL_DOMAIN}`;
}

export function isPhoneAuthEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return /^p\.[0-9]{8,15}@member\.minishop\.app$/i.test(email.trim());
}

export function extractPhoneFromAuthEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const match = email.trim().match(/^p\.([0-9]{8,15})@member\.minishop\.app$/i);
  return match ? match[1] : null;
}

export function isAdminPhoneNumber(rawPhone: string | null | undefined): boolean {
  if (!rawPhone) return false;
  return normalizePhoneForAuth(rawPhone) === PRIMARY_ADMIN_PHONE;
}

export function isPhoneAdminUser(user: User | null | undefined): boolean {
  if (!user?.email) return false;
  return user.email.trim().toLowerCase() === PRIMARY_ADMIN_AUTH_EMAIL;
}

/**
 * Generates a unique Customer ID formatted as CUS- + 7 random digits (e.g. CUS-9816329).
 */
export function generateRandomNumericMemberId(): string {
  const min = 1000000;
  const max = 9999999;
  const range = max - min + 1;
  let num: number;
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    num = min + (buf[0] % range);
  } else {
    num = min + Math.floor(Math.random() * range);
  }
  return `CUS-${num}`;
}

/**
 * True when the Firebase user is authorized to read/write their own customer Firestore documents:
 * either a verified Google/email user OR a phone+password member authenticated via Firebase Auth.
 */
export function isEligibleFirebaseCustomer(user: User | null | undefined): boolean {
  if (!user) return false;
  return Boolean(user.emailVerified || isPhoneAuthEmail(user.email));
}

function formatPhoneAuthError(err: unknown, language: AppLanguage = 'lo'): Error {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  if (code === 'auth/email-already-in-use') {
    if (language === 'th') {
      return new Error('เบอร์โทรศัพท์นี้ถูกลงทะเบียนแล้ว กรุณาเข้าสู่ระบบ');
    }
    if (language === 'en') {
      return new Error('This phone number is already registered. Please sign in.');
    }
    if (language === 'zh') {
      return new Error('该手机号码已注册，请直接登录');
    }
    return new Error('ເບີໂທລະສັບນີ້ຖືກລົງທະບຽນແລ້ວ ກະລຸນາເຂົ້າສູ່ລະບົບ');
  }

  if (code === 'auth/weak-password') {
    if (language === 'th') {
      return new Error('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
    }
    if (language === 'en') {
      return new Error('Password must be at least 6 characters long.');
    }
    if (language === 'zh') {
      return new Error('密码长度至少需要 6 个字符');
    }
    return new Error('ລະຫັດຜ່ານຕ້ອງມີຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ');
  }

  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-login-credentials'
  ) {
    if (language === 'th') {
      return new Error('เบอร์โทรศัพท์หรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบหรือสมัครสมาชิกใหม่');
    }
    if (language === 'en') {
      return new Error('Incorrect phone number or password. Please check or register.');
    }
    if (language === 'zh') {
      return new Error('手机号或密码不正确，请核对或注册新账号');
    }
    return new Error('ເບີໂທ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ ກະລຸນາກວດສອບ ຫຼື ລົງທະບຽນໃໝ່');
  }

  if (
    code === 'auth/operation-not-allowed' ||
    code === 'auth/configuration-not-found'
  ) {
    if (language === 'th') {
      return new Error(
        'ยังไม่ได้เปิดใช้งาน Email/Password ใน Firebase Console — กรุณาไปที่ Authentication > Sign-in method > เปิดใช้งาน Email/Password แล้วลองใหม่อีกครั้ง'
      );
    }
    if (language === 'en') {
      return new Error(
        'Email/Password sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method → Email/Password and try again.'
      );
    }
    if (language === 'zh') {
      return new Error(
        '尚未在 Firebase 控制台启用 Email/Password 登录方式，请前往 Authentication → Sign-in method 开启后重试'
      );
    }
    return new Error(
      'ຍັງບໍ່ໄດ້ເປີດໃຊ້ງານ Email/Password ໃນ Firebase Console — ກະລຸນາໄປທີ່ Authentication > Sign-in method > ເປີດໃຊ້ງານ Email/Password ແລ້ວລອງໃໝ່'
    );
  }

  if (code === 'auth/too-many-requests') {
    if (language === 'th') {
      return new Error('ลองเข้าสู่ระบบผิดหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่');
    }
    if (language === 'en') {
      return new Error('Too many failed attempts. Please wait a moment and try again.');
    }
    if (language === 'zh') {
      return new Error('尝试次数过多，请稍后再试');
    }
    return new Error('ລອງເຂົ້າສູ່ລະບົບຫຼາຍຄັ້ງເກີນໄປ ກະລຸນາລໍຖ້າສັກຄູ່ແລ້ວລອງໃໝ່');
  }

  if (code === 'auth/network-request-failed') {
    if (language === 'th') {
      return new Error('ไม่สามารถเชื่อมต่อฐานข้อมูล Firebase ได้ กรุณาตรวจสอบอินเทอร์เน็ต');
    }
    if (language === 'en') {
      return new Error('Network error connecting to Firebase. Please check your connection.');
    }
    if (language === 'zh') {
      return new Error('网络连接失败，无法连接到 Firebase，请检查网络');
    }
    return new Error('ບໍ່ສາມາດເຊື່ອມຕໍ່ຖານຂໍ້ມູນ Firebase ໄດ້ ກະລຸນາກວດສອບອິນເຕີເນັດ');
  }

  if (err instanceof Error && err.message) return err;
  return new Error(
    language === 'th'
      ? 'ไม่สามารถดำเนินการกับ Firebase Authentication ได้ กรุณาลองใหม่อีกครั้ง'
      : 'ບໍ່ສາມາດດຳເນີນການກັບ Firebase Authentication ໄດ້ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ'
  );
}

/**
 * Registers a new member directly in Firebase Authentication using their normalized phone number
 * and password so they can sign in from any device and load their Firestore cloud data.
 */
export const registerWithPhoneAndPassword = async (params: {
  fullName: string;
  phone: string;
  password: string;
  language?: AppLanguage;
}): Promise<{ user: User; canonicalPhone: string }> => {
  const canonicalPhone = normalizePhoneForAuth(params.phone);
  const digits = canonicalPhone.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) {
    throw new Error(
      params.language === 'th'
        ? 'กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (8-15 หลัก)'
        : 'ກະລຸນາປ້ອນເບີໂທລະສັບໃຫ້ຖືກຕ້ອງ (8-15 ຕົວເລກ)'
    );
  }
  const cleanPassword = params.password.trim();
  if (cleanPassword.length < 6) {
    throw formatPhoneAuthError({ code: 'auth/weak-password' }, params.language);
  }

  const syntheticEmail = phoneToAuthEmail(canonicalPhone);
  try {
    isSigningIn = true;
    const credential = await createUserWithEmailAndPassword(
      auth,
      syntheticEmail,
      cleanPassword
    );
    const cleanName = params.fullName.trim().slice(0, 120);
    if (cleanName) {
      await updateProfile(credential.user, { displayName: cleanName }).catch(() => {});
    }
    return { user: credential.user, canonicalPhone };
  } catch (err) {
    throw formatPhoneAuthError(err, params.language);
  } finally {
    isSigningIn = false;
  }
};

/**
 * Signs in an existing member directly against Firebase Authentication using their phone number
 * and password from any device.
 */
export const loginWithPhoneAndPassword = async (params: {
  phone: string;
  password: string;
  language?: AppLanguage;
}): Promise<{ user: User; canonicalPhone: string }> => {
  const canonicalPhone = normalizePhoneForAuth(params.phone);
  const digits = canonicalPhone.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) {
    throw formatPhoneAuthError({ code: 'auth/invalid-credential' }, params.language);
  }
  const cleanPassword = params.password.trim();
  if (!cleanPassword) {
    throw formatPhoneAuthError({ code: 'auth/invalid-credential' }, params.language);
  }

  const syntheticEmail = phoneToAuthEmail(canonicalPhone);
  try {
    isSigningIn = true;
    const credential = await signInWithEmailAndPassword(
      auth,
      syntheticEmail,
      cleanPassword
    );
    return { user: credential.user, canonicalPhone };
  } catch (err) {
    throw formatPhoneAuthError(err, params.language);
  } finally {
    isSigningIn = false;
  }
};

/**
 * Provisions a customer account in Firebase Authentication + Cloud Firestore using an isolated
 * secondary Firebase App (inMemoryPersistence) so the active Admin or Member session is NEVER disturbed.
 */
export const createFirebaseCustomerWithoutSwitchingSession = async (params: {
  fullName: string;
  phone: string;
  password: string;
  customerId?: string;
  email?: string;
  language?: AppLanguage;
}): Promise<{
  ok: boolean;
  canonicalPhone: string;
  firebaseUid?: string;
  alreadyExisted?: boolean;
  error?: string;
}> => {
  const canonicalPhone = normalizePhoneForAuth(params.phone);
  const digits = canonicalPhone.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) {
    return {
      ok: false,
      canonicalPhone,
      error: 'ເບີໂທລະສັບບໍ່ຖືກຕ້ອງ (8-15 ຕົວເລກ)',
    };
  }
  const cleanPassword = params.password.trim();
  if (cleanPassword.length < 6) {
    return {
      ok: false,
      canonicalPhone,
      error: 'ລະຫັດຜ່ານຕ້ອງມີຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ',
    };
  }

  const SECONDARY_APP_NAME = 'minishop-secondary-customer-creator';
  const secondaryApp =
    getApps().find((a) => a.name === SECONDARY_APP_NAME) ||
    initializeApp(firebaseConfig, SECONDARY_APP_NAME);

  let secondaryAuth: Auth;
  try {
    secondaryAuth = initializeAuth(secondaryApp, {
      persistence: [inMemoryPersistence],
    });
  } catch {
    secondaryAuth = getAuth(secondaryApp);
  }

  const syntheticEmail = phoneToAuthEmail(canonicalPhone);
  const cleanName = params.fullName.trim().slice(0, 120) || 'Mini Shop Member';

  try {
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      syntheticEmail,
      cleanPassword
    );
    if (cleanName) {
      await updateProfile(credential.user, { displayName: cleanName }).catch(() => {});
    }

    // Best-effort seed the new user's Firestore profile while authenticated on the secondary app
    try {
      const secondaryDb = getFirestore(secondaryApp);
      const memberId =
        params.customerId && params.customerId.trim()
          ? params.customerId.trim()
          : generateRandomNumericMemberId();
      await setDoc(
        doc(secondaryDb, 'users', credential.user.uid),
        {
          uid: credential.user.uid,
          customerId: memberId,
          fullName: cleanName,
          phone: canonicalPhone,
          ...(params.email?.trim() ? { email: params.email.trim() } : {}),
          otpVerified: true,
          termsAccepted: true,
          termsAcceptedAt: new Date().toISOString(),
          registeredAt: new Date().toLocaleString('lo-LA'),
          addresses: [],
          bankAccounts: [],
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch {
      // Firestore write is best-effort; Firebase Auth account is already permanently saved
    }

    return {
      ok: true,
      canonicalPhone,
      firebaseUid: credential.user.uid,
      alreadyExisted: false,
    };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    if (code === 'auth/email-already-in-use') {
      return {
        ok: true,
        canonicalPhone,
        alreadyExisted: true,
      };
    }
    return {
      ok: false,
      canonicalPhone,
      error: formatPhoneAuthError(err, params.language).message,
    };
  } finally {
    await signOut(secondaryAuth).catch(() => {});
  }
};

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (user: User | null) => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.(user);
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.(null);
    }
  });
};

export const observeFirebaseAuth = (
  callback: (user: User | null) => void
): (() => void) => {
  return onAuthStateChanged(auth, callback);
};

function formatGoogleAuthError(err: unknown): Error {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const host =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : '';

  if (code === 'auth/unauthorized-domain') {
    return new Error(
      `ໂດເມນນີ້ (${host}) ຍັງບໍ່ໄດ້ເພີ່ມໃນ Firebase Authentication → Settings → Authorized domains — ກະລຸນາເພີ່ມ "${host}" ໃນ Firebase Console ແລ້ວລອງໃໝ່`
    );
  }
  if (code === 'auth/popup-blocked') {
    return new Error(
      'ບຣາວເຊີບລັອກໜ້າຕ່າງປັອບອັບ Google Sign-In ກະລຸນາກົດອະນຸຍາດປັອບອັບ (Allow Pop-ups) ແລ້ວລອງອີກຄັ້ງ'
    );
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return new Error('ຍົກເລີກການເຂົ້າສູ່ລະບົບ Google ແລ້ວ ກະລຸນາກົດລອງໃໝ່ອີກຄັ້ງ');
  }
  if (err instanceof Error) return err;
  return new Error('ບໍ່ສາມາດເຂົ້າສູ່ລະບົບ Google ໄດ້ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ');
}

export const waitForFirebaseAuthReady = async (timeoutMs = 2500): Promise<User | null> => {
  try {
    if (typeof auth.authStateReady === 'function') {
      await Promise.race([
        auth.authStateReady(),
        new Promise<void>((resolve) => {
          window.setTimeout(resolve, timeoutMs);
        }),
      ]);
    }
  } catch {
    // ignore readiness errors
  }
  return auth.currentUser;
};

export const getFirebaseCustomerIdToken = async (
  userOverride?: User | null
): Promise<string | null> => {
  const target = userOverride || auth.currentUser;
  if (!target) return null;
  try {
    return await target.getIdToken();
  } catch {
    return null;
  }
};

export const checkGoogleRedirectSignInResult = async (): Promise<User | null> => {
  try {
    const result = await getRedirectResult(auth);
    return result?.user || null;
  } catch {
    return null;
  }
};

export const googleCustomerSignIn = async (): Promise<User> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, customerGoogleProvider);
    return result.user;
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    // On mobile browsers where popups are blocked/unsupported, fall back smoothly to redirect
    const isMobileUa =
      typeof navigator !== 'undefined' &&
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    if (
      isMobileUa &&
      (code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment')
    ) {
      await signInWithRedirect(auth, customerGoogleProvider);
      throw new Error('ກຳລັງເປີດໜ້າເຂົ້າສູ່ລະບົບ Google...');
    }
    throw formatGoogleAuthError(err);
  } finally {
    isSigningIn = false;
  }
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, workspaceProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('ບໍ່ສາມາດຮັບສິດເຂົ້າເຖິງ Google Workspace ໄດ້ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err) {
    throw formatGoogleAuthError(err);
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const logoutGoogle = async (): Promise<void> => {
  await auth.signOut();
  cachedAccessToken = null;
};
