import React, { useState, useEffect, useRef } from 'react';
import {
  LogIn,
  UserPlus,
  Smartphone,
  Lock,
  ArrowLeft,
  X,
  Camera,
  User,
  Loader2,
  Eye,
  EyeOff,
  ShieldCheck,
  KeyRound,
  CheckCircle2,
  MessageSquare,
} from 'lucide-react';
import { AppLanguage, CustomerProfile } from '../types/shop';
import { STORE_LOGO_URL } from '../data/products';
import { normalizePhoneForAuth } from '../services/firebaseAuth';
import {
  sendSmsOtpOnServer,
  verifySmsOtpOnServer,
  confirmForgotPasswordOnServer,
} from '../services/accountSyncService';

interface AuthGateModalProps {
  open: boolean;
  initialMode?: 'choice' | 'login' | 'register' | 'forgot';
  language?: AppLanguage;
  registeredCustomers: CustomerProfile[];
  onLoginSuccess: (customer: CustomerProfile) => void;
  onLoginWithCredentials?: (phone: string, password: string) => Promise<void>;
  onCompleteRegistration: (data: {
    fullName: string;
    phone: string;
    password: string;
    avatarUrl?: string;
  }) => void | Promise<void>;
  onGoogleCustomerSignIn?: () => Promise<void>;
  getKnownRegisteredPhoneProfile?: (phone: string) => Partial<CustomerProfile> | null;
  onForgotPasswordResetSuccess?: (profile: CustomerProfile, newPassword: string) => void;
  blockedNotice?: string | null;
  onClearBlockedNotice?: () => void;
  onClose: () => void;
}

const AUTH_COPY = {
  welcome: 'ຍິນດີຕ້ອນຮັບສູ່ Mini Shop',
  loginSubtitle: 'ໃສ່ເບີໂທ ແລະ ລະຫັດຜ່ານທີ່ສະໝັກໄວ້',
  registerSubtitle: 'ສະໝັກບັນຊີໃໝ່ດ້ວຍເບີໂທ ແລະ SMS OTP',
  forgotSubtitle: 'ຕັ້ງລະຫັດຜ່ານໃໝ່ຜ່ານລະຫັດ SMS',
  choiceHint:
    'ມີບັນຊີແລ້ວກົດເຂົ້າລະບົບໄດ້ເລີຍ ຫຼື ສະໝັກໃໝ່ດ້ວຍເບີໂທ — ຂໍ້ມູນກະຕ່າ ແລະ ອໍເດີ້ຈະຕາມໄປທຸກເຄື່ອງ.',
  loginExisting: 'ເຂົ້າສູ່ລະບົບ (ມີບັນຊີແລ້ວ)',
  registerNew: 'ສະໝັກສະມາຊິກໃໝ່',
  back: 'ກັບຄືນ',
  phoneLabel: 'ເບີໂທລະສັບ *',
  passwordLabel: 'ລະຫັດຜ່ານ *',
  passwordPlaceholder: 'ປ້ອນລະຫັດຜ່ານຂອງທ່ານ',
  loginBtn: 'ເຂົ້າສູ່ລະບົບ',
  forgotPasswordBtn: 'ລືມລະຫັດຜ່ານ?',
  noAccount: 'ຍັງບໍ່ມີບັນຊີ?',
  registerLink: 'ສະໝັກໃໝ່',
  avatarTitle: 'ຮູບໂປຣໄຟລ໌ (ໃສ່ພາຍຫຼັງກໍໄດ້)',
  changeAvatar: 'ປ່ຽນຮູບໂປຣໄຟລ໌',
  uploadAvatar: 'ເລືອກຮູບໂປຣໄຟລ໌',
  fullNameLabel: 'ຊື່-ນາມສະກຸນ *',
  fullNamePlaceholder: 'ເຊັ່ນ ຄຳຫຼ້າ ວົງສະຫວັນ',
  regPhoneLabel: 'ເບີໂທລະສັບ (ຮັບລະຫັດ OTP) *',
  setPasswordLabel: 'ຕັ້ງລະຫັດຜ່ານ *',
  setPasswordPlaceholder: 'ຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ',
  confirmPasswordLabel: 'ຢືນຢັນລະຫັດຜ່ານອີກຄັ້ງ *',
  confirmPasswordPlaceholder: 'ພິມລະຫັດຜ່ານຄືນອີກເທື່ອ',
  finishRegisterBtn: 'ສ້າງບັນຊີສະມາຊິກ',
  errInvalidLogin:
    'ເບີໂທ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກ ລອງກວດຄືນ ຫຼື ກົດ "ລືມລະຫັດຜ່ານ?"',
  errNameOrPhone:
    'ກະລຸນາໃສ່ຊື່ ແລະ ເບີໂທໃຫ້ຄົບ (ຢ່າງໜ້ອຍ 8 ຕົວເລກ)',
  errPhoneInvalid: 'ກະລຸນາໃສ່ເບີໂທໃຫ້ຖືກຕ້ອງ (ຢ່າງໜ້ອຍ 8 ຕົວເລກ)',
  errDuplicatePhone: 'ເບີໂທນີ້ສະໝັກໄວ້ແລ້ວ ກົດເຂົ້າສູ່ລະບົບໄດ້ເລີຍ',
  errPasswordShort: 'ຕັ້ງລະຫັດຜ່ານຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ',
  errPasswordMismatch: 'ລະຫັດຜ່ານທັງ 2 ຊ່ອງຍັງບໍ່ຕົງກັນ',
  errOtpRequired: 'ກົດຂໍລະຫັດ OTP ແລ້ວຢືນຢັນກ່ອນສະໝັກເດີ້',
  loadingText: 'ກຳລັງດຳເນີນການ...',
};

export const AuthGateModal: React.FC<AuthGateModalProps> = ({
  open,
  initialMode = 'choice',
  registeredCustomers,
  onLoginWithCredentials,
  onCompleteRegistration,
  getKnownRegisteredPhoneProfile,
  onForgotPasswordResetSuccess,
  blockedNotice,
  onClearBlockedNotice,
  onClose,
}) => {
  const c = AUTH_COPY;
  const [mode, setMode] = useState<'choice' | 'login' | 'register' | 'forgot'>(initialMode);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Login State (Phone + Password)
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginSuccessNotice, setLoginSuccessNotice] = useState<string | null>(null);

  // Registration State (Name + Phone + SMS OTP + Password + Confirm Password)
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAvatarUrl, setRegAvatarUrl] = useState<string>('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  // Registration SMS OTP State
  const [regOtpSending, setRegOtpSending] = useState(false);
  const [regOtpVerifying, setRegOtpVerifying] = useState(false);
  const [regOtpChallengeToken, setRegOtpChallengeToken] = useState('');
  const [regOtpCode, setRegOtpCode] = useState('');
  const [regOtpVerified, setRegOtpVerified] = useState(false);
  const [regOtpVerifiedPhone, setRegOtpVerifiedPhone] = useState('');
  const [regOtpCountdown, setRegOtpCountdown] = useState(0);
  const [regOtpNotice, setRegOtpNotice] = useState<string | null>(null);
  const [regOtpPreviewCode, setRegOtpPreviewCode] = useState<string | null>(null);
  const [regOtpPreviewSms, setRegOtpPreviewSms] = useState<string | null>(null);

  // Forgot Password via SMS OTP State
  const [forgotPhone, setForgotPhone] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [showForgotNewPassword, setShowForgotNewPassword] = useState(false);
  const [showForgotConfirmPassword, setShowForgotConfirmPassword] = useState(false);
  const [forgotOtpSending, setForgotOtpSending] = useState(false);
  const [forgotOtpChallengeToken, setForgotOtpChallengeToken] = useState('');
  const [forgotOtpCode, setForgotOtpCode] = useState('');
  const [forgotOtpCountdown, setForgotOtpCountdown] = useState(0);
  const [forgotOtpNotice, setForgotOtpNotice] = useState<string | null>(null);
  const [forgotOtpPreviewCode, setForgotOtpPreviewCode] = useState<string | null>(null);
  const [forgotOtpPreviewSms, setForgotOtpPreviewSms] = useState<string | null>(null);
  const [forgotError, setForgotError] = useState<string | null>(null);

  const resetRegOtpState = () => {
    setRegOtpChallengeToken('');
    setRegOtpCode('');
    setRegOtpVerified(false);
    setRegOtpVerifiedPhone('');
    setRegOtpCountdown(0);
    setRegOtpNotice(null);
    setRegOtpPreviewCode(null);
    setRegOtpPreviewSms(null);
  };

  const resetForgotState = (prefillPhone = '') => {
    setForgotPhone(prefillPhone);
    setForgotNewPassword('');
    setForgotConfirmPassword('');
    setShowForgotNewPassword(false);
    setShowForgotConfirmPassword(false);
    setForgotOtpChallengeToken('');
    setForgotOtpCode('');
    setForgotOtpCountdown(0);
    setForgotOtpNotice(null);
    setForgotOtpPreviewCode(null);
    setForgotOtpPreviewSms(null);
    setForgotError(null);
  };

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setLoginPhone('');
      setLoginPassword('');
      setShowLoginPassword(false);
      setShowRegPassword(false);
      setShowRegConfirmPassword(false);
      setLoginError(null);
      setLoginSuccessNotice(null);
      setRegError(null);
      resetRegOtpState();
      resetForgotState('');
      setIsSubmitting(false);
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (regOtpCountdown <= 0) return;
    const t = window.setInterval(() => {
      setRegOtpCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [regOtpCountdown]);

  useEffect(() => {
    if (forgotOtpCountdown <= 0) return;
    const t = window.setInterval(() => {
      setForgotOtpCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [forgotOtpCountdown]);

  if (!open) return null;

  const findLocalProfileForPhone = (
    rawPhone: string
  ): Partial<CustomerProfile> | null => {
    const cleanPhone = normalizePhoneForAuth(rawPhone);
    if (getKnownRegisteredPhoneProfile) {
      const found = getKnownRegisteredPhoneProfile(cleanPhone);
      if (found) return found;
    }
    const cleanDigits = cleanPhone.replace(/\D/g, '');
    const matched = registeredCustomers.find((item) => {
      const itemDigits = normalizePhoneForAuth(item.phone).replace(/\D/g, '');
      return (
        itemDigits === cleanDigits ||
        (itemDigits.length >= 8 &&
          cleanDigits.length >= 8 &&
          itemDigits.slice(-8) === cleanDigits.slice(-8))
      );
    });
    return matched || null;
  };

  // --- Item 4: Send SMS OTP for Registration ---
  const handleSendRegisterOtp = async () => {
    if (regOtpSending || regOtpCountdown > 0) return;
    setRegError(null);
    setRegOtpNotice(null);
    const cleanPhone = normalizePhoneForAuth(regPhone);
    if (cleanPhone.replace(/\D/g, '').length < 8) {
      setRegError(c.errPhoneInvalid);
      return;
    }
    setRegOtpSending(true);
    try {
      const result = await sendSmsOtpOnServer({
        phone: cleanPhone,
        purpose: 'register',
      });
      setRegOtpChallengeToken(result.challengeToken);
      setRegOtpVerified(false);
      setRegOtpVerifiedPhone('');
      setRegOtpCode('');
      setRegOtpCountdown(60);
      setRegOtpNotice(result.message);
      setRegOtpPreviewCode(result.previewOtpCode || null);
      setRegOtpPreviewSms(result.previewSmsText || null);
    } catch (err) {
      setRegError(
        err instanceof Error ? err.message : 'ບໍ່ສາມາດສົ່ງລະຫັດ OTP ໄດ້ ກະລຸນາລອງໃໝ່'
      );
    } finally {
      setRegOtpSending(false);
    }
  };

  // --- Item 4: Verify SMS OTP for Registration ---
  const handleVerifyRegisterOtp = async () => {
    if (regOtpVerifying) return;
    setRegError(null);
    const cleanPhone = normalizePhoneForAuth(regPhone);
    if (!regOtpChallengeToken) {
      setRegError('ກະລຸນາກົດ "ສົ່ງລະຫັດ OTP" ກ່ອນ');
      return;
    }
    const cleanCode = regOtpCode.replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      setRegError('ລະຫັດ OTP ບໍ່ຖືກຕ້ອງ');
      return;
    }
    setRegOtpVerifying(true);
    try {
      const res = await verifySmsOtpOnServer({
        phone: cleanPhone,
        code: cleanCode,
        challengeToken: regOtpChallengeToken,
        purpose: 'register',
      });
      setRegOtpVerified(true);
      setRegOtpVerifiedPhone(cleanPhone);
      setRegOtpNotice(res.message || 'ຢືນຢັນລະຫັດ OTP ສຳເລັດແລ້ວ');
    } catch (err) {
      setRegOtpVerified(false);
      setRegError(err instanceof Error ? err.message : 'ລະຫັດ OTP ບໍ່ຖືກຕ້ອງ');
    } finally {
      setRegOtpVerifying(false);
    }
  };

  const handleFinishRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setRegError(null);

    const cleanPhone = normalizePhoneForAuth(regPhone);
    const digits = cleanPhone.replace(/\D/g, '');
    if (!regName.trim() || digits.length < 8) {
      setRegError(c.errNameOrPhone);
      return;
    }

    if (!regOtpVerified || regOtpVerifiedPhone !== cleanPhone) {
      setRegError(c.errOtpRequired);
      return;
    }

    const cleanPass = regPassword.trim();
    const cleanConfirm = regConfirmPassword.trim();
    if (cleanPass.length < 6) {
      setRegError(c.errPasswordShort);
      return;
    }
    if (cleanPass !== cleanConfirm) {
      setRegError(c.errPasswordMismatch);
      return;
    }

    setIsSubmitting(true);
    try {
      await onCompleteRegistration({
        fullName: regName.trim(),
        phone: cleanPhone,
        password: cleanPass,
        avatarUrl: regAvatarUrl || undefined,
      });

      setRegName('');
      setRegPhone('');
      setRegAvatarUrl('');
      setRegPassword('');
      setRegConfirmPassword('');
      resetRegOtpState();
    } catch (err) {
      setRegError(err instanceof Error ? err.message : c.errDuplicatePhone);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Item 5: Send SMS OTP for Forgot Password ---
  const handleSendForgotOtp = async () => {
    if (forgotOtpSending || forgotOtpCountdown > 0) return;
    setForgotError(null);
    setForgotOtpNotice(null);
    const cleanPhone = normalizePhoneForAuth(forgotPhone);
    if (cleanPhone.replace(/\D/g, '').length < 8) {
      setForgotError(c.errPhoneInvalid);
      return;
    }
    const localKnown = findLocalProfileForPhone(cleanPhone);
    setForgotOtpSending(true);
    try {
      const result = await sendSmsOtpOnServer({
        phone: cleanPhone,
        purpose: 'forgot_password',
        clientKnownRegistered: Boolean(localKnown),
      });
      setForgotOtpChallengeToken(result.challengeToken);
      setForgotOtpCode('');
      setForgotOtpCountdown(60);
      setForgotOtpNotice(result.message);
      setForgotOtpPreviewCode(result.previewOtpCode || null);
      setForgotOtpPreviewSms(result.previewSmsText || null);
    } catch (err) {
      setForgotError(
        err instanceof Error ? err.message : 'ເບີໂທລະສັບນີ້ຍັງບໍ່ໄດ້ລົງທະບຽນ'
      );
    } finally {
      setForgotOtpSending(false);
    }
  };

  // --- Item 5: Confirm Forgot Password with OTP + New Password ---
  const handleConfirmForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setForgotError(null);

    const cleanPhone = normalizePhoneForAuth(forgotPhone);
    if (cleanPhone.replace(/\D/g, '').length < 8) {
      setForgotError(c.errPhoneInvalid);
      return;
    }
    if (!forgotOtpChallengeToken) {
      setForgotError('ກະລຸນາກົດ "ສົ່ງລະຫັດ OTP" ກ່ອນ');
      return;
    }
    const cleanCode = forgotOtpCode.replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      setForgotError('ລະຫັດ OTP ບໍ່ຖືກຕ້ອງ');
      return;
    }
    const cleanNewPass = forgotNewPassword.trim();
    const cleanConfirmPass = forgotConfirmPassword.trim();
    if (cleanNewPass.length < 6) {
      setForgotError(c.errPasswordShort);
      return;
    }
    if (cleanNewPass !== cleanConfirmPass) {
      setForgotError(c.errPasswordMismatch);
      return;
    }

    const localKnown = findLocalProfileForPhone(cleanPhone);
    setIsSubmitting(true);
    try {
      const res = await confirmForgotPasswordOnServer({
        phone: cleanPhone,
        code: cleanCode,
        challengeToken: forgotOtpChallengeToken,
        newPassword: cleanNewPass,
        localFallbackProfile: localKnown,
      });
      onForgotPasswordResetSuccess?.(res.profile, cleanNewPass);
      setLoginPhone(cleanPhone);
      setLoginPassword('');
      setLoginError(null);
      setLoginSuccessNotice(
        res.message ||
          'ປ່ຽນລະຫັດຜ່ານໃໝ່ສຳເລັດແລ້ວ ກະລຸນາເຂົ້າສູ່ລະບົບດ້ວຍລະຫັດຜ່ານໃໝ່'
      );
      resetForgotState('');
      setMode('login');
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : 'ລະຫັດ OTP ບໍ່ຖືກຕ້ອງ');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const minSide = Math.min(img.width, img.height);
        const sx = Math.floor((img.width - minSide) / 2);
        const sy = Math.floor((img.height - minSide) / 2);
        const canvas = document.createElement('canvas');
        canvas.width = 600;
        canvas.height = 600;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, 600, 600);
          setRegAvatarUrl(canvas.toDataURL('image/jpeg', 0.88));
        }
      };
      img.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.readAsDataURL(file);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setLoginError(null);
    setLoginSuccessNotice(null);
    const cleanPhone = normalizePhoneForAuth(loginPhone);

    if (!onLoginWithCredentials) {
      setLoginError(c.errInvalidLogin);
      return;
    }
    setIsSubmitting(true);
    try {
      await onLoginWithCredentials(cleanPhone, loginPassword);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : c.errInvalidLogin);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isRegOtpValidForCurrentPhone =
    regOtpVerified && regOtpVerifiedPhone === normalizePhoneForAuth(regPhone);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C4A6E]/45 backdrop-blur-xs p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="Mini Shop Auth"
    >
      <div className="w-full max-w-md bg-white border border-sky-200 rounded-3xl shadow-2xl overflow-hidden max-h-[calc(100dvh-1.75rem)] sm:max-h-[90dvh] flex flex-col my-auto">
        <div className="px-5 sm:px-6 py-4 sm:py-5 bg-gradient-to-br from-[#EAF6FD] to-white border-b border-sky-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="ms-logo-box ms-logo-box-sky w-11 h-11 rounded-2xl p-1 flex items-center justify-center shrink-0">
              <img
                src={STORE_LOGO_URL}
                alt="Mini Shop"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain ms-transparent-logo"
              />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-sky-950">
                Mini Shop
              </h2>
              <p className="text-xs text-sky-700">
                {mode === 'choice'
                  ? c.welcome
                  : mode === 'login'
                  ? c.loginSubtitle
                  : mode === 'forgot'
                  ? c.forgotSubtitle
                  : c.registerSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-sky-50 transition-colors cursor-pointer"
            aria-label="ປິດໜ້າຕ່າງ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
          {blockedNotice && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-900 flex items-start gap-2.5 shadow-xs"
            >
              <div className="w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                <Lock className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-xs font-extrabold text-rose-800">
                  ບັນຊີຖືກບລັອກຊົ່ວຄາວ
                </p>
                <p className="text-xs font-semibold text-rose-900 leading-relaxed">
                  {blockedNotice}
                </p>
              </div>
              {onClearBlockedNotice && (
                <button
                  type="button"
                  onClick={onClearBlockedNotice}
                  aria-label="ປິດແຈ້ງເຕືອນ"
                  className="p-1 text-rose-500 hover:text-rose-800 rounded-lg cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {mode === 'choice' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600 text-center leading-relaxed">
                {c.choiceHint}
              </p>

              <div className="grid grid-cols-1 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setLoginError(null);
                    setMode('login');
                  }}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{c.loginExisting}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setRegError(null);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-sm font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-sky-600" />
                  <span>{c.registerNew}</span>
                </button>
              </div>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <button
                type="button"
                onClick={() => setMode('choice')}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900 mb-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{c.back}</span>
              </button>

              {loginSuccessNotice && (
                <div className="flex items-start gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{loginSuccessNotice}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {c.phoneLabel}
                </label>
                <div className="relative">
                  <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value)}
                    placeholder="020xxxxxxxx"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    {c.passwordLabel}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      resetForgotState(loginPhone);
                      setMode('forgot');
                    }}
                    className="text-xs font-semibold text-sky-700 hover:text-sky-900 hover:underline cursor-pointer"
                  >
                    {c.forgotPasswordBtn}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder={c.passwordPlaceholder}
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'ເຊື່ອງລະຫັດຜ່ານ' : 'ສະແດງລະຫັດຜ່ານ'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-sky-700 cursor-pointer"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {loginError && loginError !== blockedNotice && (
                <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 space-y-1.5">
                  <p className="font-semibold leading-relaxed">{loginError}</p>
                  {!loginError.includes('ບລັອກ') && (
                    <button
                      type="button"
                      onClick={() => {
                        resetForgotState(loginPhone);
                        setMode('forgot');
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 hover:text-sky-900 underline cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>ລືມລະຫັດຜ່ານ? ກົດທີ່ນີ້ເພື່ອຕັ້ງລະຫັດຜ່ານໃໝ່ຜ່ານ SMS OTP</span>
                    </button>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
                <span>{isSubmitting ? c.loadingText : c.loginBtn}</span>
              </button>

              <p className="text-xs text-center text-slate-500 pt-1">
                {c.noAccount}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setRegError(null);
                  }}
                  className="text-sky-700 font-semibold hover:underline cursor-pointer"
                >
                  {c.registerLink}
                </button>
              </p>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleConfirmForgotPassword} className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setForgotError(null);
                  setMode('login');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>ກັບຄືນໜ້າເຂົ້າສູ່ລະບົບ</span>
              </button>

              <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-sky-900 leading-relaxed flex items-start gap-2.5">
                <KeyRound className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <span>
                  ປ້ອນເບີໂທລະສັບທີ່ລົງທະບຽນໄວ້ ແລ້ວກົດ <strong>ສົ່ງລະຫັດ OTP</strong>{' '}
                  ເພື່ອຢືນຢັນຕົວຕົນ ແລະ ຕັ້ງລະຫັດຜ່ານໃໝ່ທັນທີ
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ເບີໂທລະສັບທີ່ລົງທະບຽນໄວ້ *
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      required
                      value={forgotPhone}
                      onChange={(e) => {
                        setForgotPhone(e.target.value);
                        setForgotOtpChallengeToken('');
                        setForgotOtpCode('');
                        setForgotOtpNotice(null);
                        setForgotOtpPreviewCode(null);
                        setForgotOtpPreviewSms(null);
                        setForgotError(null);
                      }}
                      placeholder="020xxxxxxxx"
                      className="w-full pl-10 pr-3 py-2.5 text-sm font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={forgotOtpSending || forgotOtpCountdown > 0}
                    onClick={() => void handleSendForgotOtp()}
                    className="px-3.5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:text-slate-600 rounded-xl shrink-0 transition-colors cursor-pointer"
                  >
                    {forgotOtpSending
                      ? 'ກຳລັງສົ່ງ...'
                      : forgotOtpCountdown > 0
                      ? `ສົ່ງໃໝ່ (${forgotOtpCountdown}ວິ)`
                      : 'ສົ່ງລະຫັດ OTP'}
                  </button>
                </div>
              </div>

              {forgotOtpNotice && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1.5">
                  <p className="font-semibold flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{forgotOtpNotice}</span>
                  </p>
                  {forgotOtpPreviewCode && (
                    <div className="p-2 rounded-lg bg-white border border-emerald-200 text-[11px] text-slate-700 space-y-1">
                      {forgotOtpPreviewSms && <p>{forgotOtpPreviewSms}</p>}
                      <p className="font-bold text-emerald-700">
                        ລະຫັດ OTP ຂອງທ່ານ:{' '}
                        <span className="font-mono-tabular text-sm tracking-widest bg-emerald-100 px-2 py-0.5 rounded-md">
                          {forgotOtpPreviewCode}
                        </span>
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ລະຫັດ OTP 6 ຕົວເລກ *
                </label>
                <div className="relative">
                  <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={forgotOtpCode}
                    onChange={(e) =>
                      setForgotOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="ປ້ອນລະຫັດ OTP 6 ຕົວເລກ"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono-tabular tracking-widest bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ຕັ້ງລະຫັດຜ່ານໃໝ່ *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showForgotNewPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={forgotNewPassword}
                    onChange={(e) => setForgotNewPassword(e.target.value)}
                    placeholder="ຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ"
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowForgotNewPassword((prev) => !prev)}
                    aria-label={showForgotNewPassword ? 'ເຊື່ອງລະຫັດຜ່ານ' : 'ສະແດງລະຫັດຜ່ານ'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-sky-700 cursor-pointer"
                  >
                    {showForgotNewPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ຢືນຢັນລະຫັດຜ່ານໃໝ່ອີກຄັ້ງ *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showForgotConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={forgotConfirmPassword}
                    onChange={(e) => setForgotConfirmPassword(e.target.value)}
                    placeholder="ປ້ອນລະຫັດຜ່ານໃໝ່ອີກຄັ້ງ"
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowForgotConfirmPassword((prev) => !prev)}
                    aria-label={showForgotConfirmPassword ? 'ເຊື່ອງລະຫັດຜ່ານ' : 'ສະແດງລະຫັດຜ່ານ'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-sky-700 cursor-pointer"
                  >
                    {showForgotConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {forgotError && (
                <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                  {forgotError}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !forgotOtpChallengeToken}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <KeyRound className="w-4 h-4" />
                )}
                <span>
                  {isSubmitting ? c.loadingText : 'ຢືນຢັນປ່ຽນລະຫັດຜ່ານໃໝ່'}
                </span>
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleFinishRegister} className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setRegError(null);
                  setMode('choice');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{c.back}</span>
              </button>

              {/* Optional Square Profile Photo Upload */}
              <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#F6FBFE] border border-sky-100">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleRegAvatarChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="w-16 h-16 aspect-square rounded-2xl overflow-hidden bg-white border-2 border-dashed border-sky-300 hover:border-sky-500 flex items-center justify-center text-sky-600 shrink-0 transition-colors cursor-pointer"
                >
                  {regAvatarUrl ? (
                    <img
                      src={regAvatarUrl}
                      alt="Avatar preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-6 h-6" />
                  )}
                </button>
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-semibold text-slate-900">
                    {c.avatarTitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-sky-800 bg-sky-100/70 hover:bg-sky-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <Camera className="w-3 h-3" />
                    <span>{regAvatarUrl ? c.changeAvatar : c.uploadAvatar}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {c.fullNameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder={c.fullNamePlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* Phone + SMS OTP Verification Step (Item 4) */}
              <div className="p-3.5 rounded-2xl bg-[#F6FBFE] border border-sky-200 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                    {c.regPhoneLabel}
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        required
                        value={regPhone}
                        onChange={(e) => {
                          setRegPhone(e.target.value);
                          if (
                            regOtpVerified ||
                            regOtpChallengeToken ||
                            regOtpNotice
                          ) {
                            resetRegOtpState();
                          }
                        }}
                        placeholder="020xxxxxxxx"
                        className="w-full pl-10 pr-3 py-2.5 text-sm font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={regOtpSending || regOtpCountdown > 0}
                      onClick={() => void handleSendRegisterOtp()}
                      className="px-3.5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:text-slate-600 rounded-xl shrink-0 transition-colors cursor-pointer"
                    >
                      {regOtpSending
                        ? 'ກຳລັງສົ່ງ...'
                        : regOtpCountdown > 0
                        ? `ສົ່ງໃໝ່ (${regOtpCountdown}ວິ)`
                        : 'ສົ່ງລະຫັດ OTP'}
                    </button>
                  </div>
                </div>

                {regOtpNotice && !isRegOtpValidForCurrentPhone && (
                  <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900 space-y-1.5">
                    <p className="font-semibold flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      <span>{regOtpNotice}</span>
                    </p>
                    {regOtpPreviewCode && (
                      <div className="p-2 rounded-lg bg-white border border-sky-200 text-[11px] text-slate-700 space-y-1">
                        {regOtpPreviewSms && <p>{regOtpPreviewSms}</p>}
                        <p className="font-bold text-sky-700">
                          ລະຫັດ OTP ຂອງທ່ານ:{' '}
                          <span className="font-mono-tabular text-sm tracking-widest bg-sky-100 px-2 py-0.5 rounded-md">
                            {regOtpPreviewCode}
                          </span>
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {regOtpChallengeToken && !isRegOtpValidForCurrentPhone && (
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={regOtpCode}
                        onChange={(e) =>
                          setRegOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                        placeholder="ປ້ອນລະຫັດ OTP 6 ຕົວເລກ"
                        className="w-full pl-10 pr-3 py-2 text-sm font-mono-tabular tracking-widest bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={regOtpVerifying || regOtpCode.length !== 6}
                      onClick={() => void handleVerifyRegisterOtp()}
                      className="px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-600 rounded-xl shrink-0 transition-colors cursor-pointer"
                    >
                      {regOtpVerifying ? 'ກຳລັງກວດ...' : 'ຢືນຢັນ OTP'}
                    </button>
                  </div>
                )}

                {isRegOtpValidForCurrentPhone && (
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>ຢືນຢັນເບີໂທລະສັບດ້ວຍລະຫັດ OTP ສຳເລັດແລ້ວ</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {c.setPasswordLabel}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder={c.setPasswordPlaceholder}
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    aria-label={showRegPassword ? 'ເຊື່ອງລະຫັດຜ່ານ' : 'ສະແດງລະຫັດຜ່ານ'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-sky-700 cursor-pointer"
                  >
                    {showRegPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {c.confirmPasswordLabel}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showRegConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder={c.confirmPasswordPlaceholder}
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegConfirmPassword((prev) => !prev)}
                    aria-label={
                      showRegConfirmPassword ? 'ເຊື່ອງລະຫັດຜ່ານ' : 'ສະແດງລະຫັດຜ່ານ'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-sky-700 cursor-pointer"
                  >
                    {showRegConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {regError && regError !== blockedNotice && (
                <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 leading-relaxed">
                  {regError}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !isRegOtpValidForCurrentPhone}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isSubmitting ? c.loadingText : c.finishRegisterBtn}</span>
              </button>

              {!isRegOtpValidForCurrentPhone && (
                <p className="text-[11px] text-center text-amber-700 font-medium">
                  * ກະລຸນາກົດ "ສົ່ງລະຫັດ OTP" ແລະ ຢືນຢັນລະຫັດ 6 ຕົວເລກໃຫ້ສຳເລັດກ່ອນກົດລົງທະບຽນ
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
