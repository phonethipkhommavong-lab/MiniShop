import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Phone,
  Shield,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react';
import { AdminLoginMode, AppLanguage } from '../types/shop';
import {
  AdminSessionState,
  loginAdminWithCredentials,
} from '../services/adminAuthService';

interface AdminLoginModalProps {
  isOpen: boolean;
  language?: AppLanguage;
  onClose: () => void;
  onSuccess: (session: AdminSessionState) => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  language = 'lo',
  onClose,
  onSuccess,
}) => {
  const [loginMode, setLoginMode] = useState<AdminLoginMode>('admin');
  const [phone, setPhone] = useState('');
  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setPassword('');
    setShowPass(false);
  }, [isOpen]);

  if (!isOpen) return null;

  const isShopOwnerMode = loginMode === 'shop_owner';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const session = await loginAdminWithCredentials({
        phone: phone.trim(),
        adminId: adminId.trim(),
        password: password.trim(),
        loginMode,
      });
      onSuccess(session);
      setPhone('');
      setAdminId('');
      setPassword('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'ຂໍ້ມູນບໍ່ຖືກຕ້ອງ ກະລຸນາກວດສອບເບີໂທລະສັບ, ID ແລະ ລະຫັດຜ່ານໃຫ້ຖືກຕ້ອງ'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const title = isShopOwnerMode
    ? language === 'en'
      ? 'Shop Owner Login'
      : 'ເຂົ້າສູ່ລະບົບແບບເຈົ້າຂອງຮ້ານ (Shop Owner)'
    : language === 'en'
    ? 'Admin Login'
    : 'ເຂົ້າສູ່ລະບົບແບບແອັດມິນ (Admin Login)';

  const subtitle = isShopOwnerMode
    ? language === 'en'
      ? 'Manage only your store: products, orders, store income/expenses, and customer chat'
      : 'ຈັດການສະເພາະຮ້ານຄ້າຂອງຕົນເອງ: ສິນຄ້າ, ອໍເດີ້, ລາຍຮັບ-ລາຍຈ່າຍຮ້ານ ແລະ ແຊັດລູກຄ້າ'
    : language === 'en'
    ? 'For Super Admin and approved administrators with full backend access'
    : 'ສຳລັບແອັດມິນຫຼັກ ແລະ ຜູ້ດູແລລະບົບທີ່ໄດ້ຮັບອະນຸມັດສິດເທົ່ານັ້ນ';

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white border border-sky-200 rounded-3xl shadow-2xl overflow-hidden max-h-[calc(100dvh-1.75rem)] sm:max-h-[90dvh] flex flex-col my-auto"
      >
        {/* Header */}
        <div
          className={`px-5 sm:px-6 py-4 sm:py-5 text-white flex items-center justify-between gap-3 transition-colors shrink-0 ${
            isShopOwnerMode
              ? 'bg-gradient-to-r from-[#92400E] via-[#B45309] to-[#D97706]'
              : 'bg-gradient-to-r from-[#0C4A6E] via-[#0369A1] to-[#0284C7]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              {isShopOwnerMode ? (
                <Store className="w-5 h-5 text-white" />
              ) : (
                <Shield className="w-5 h-5 text-white" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="admin-login-title"
                className="font-display text-base sm:text-lg font-bold leading-tight truncate"
              >
                {title}
              </h2>
              <p className="text-[11px] text-white/85 mt-0.5 line-clamp-2">
                {subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
        {/* 2 Clear Mode Selector Buttons BEFORE Login Inputs */}
        <div className="px-5 sm:px-6 pt-5 pb-2">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-2">
            ເລືອກປະເພດການເຂົ້າສູ່ລະບົບຫຼັງບ້ານ
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setLoginMode('admin');
                setError(null);
              }}
              className={`flex flex-col items-center justify-center gap-1.5 px-3 py-3 rounded-2xl border-2 text-center transition-all cursor-pointer ${
                loginMode === 'admin'
                  ? 'border-sky-600 bg-sky-50 text-sky-900 shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-sky-300'
              }`}
            >
              <ShieldCheck
                className={`w-5 h-5 ${
                  loginMode === 'admin' ? 'text-sky-600' : 'text-slate-400'
                }`}
              />
              <span className="text-xs font-bold leading-tight">
                ເຂົ້າສູ່ລະບົບແບບແອັດມິນ
              </span>
              <span className="text-[10px] opacity-75">Admin Login</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLoginMode('shop_owner');
                setError(null);
              }}
              className={`flex flex-col items-center justify-center gap-1.5 px-3 py-3 rounded-2xl border-2 text-center transition-all cursor-pointer ${
                loginMode === 'shop_owner'
                  ? 'border-amber-500 bg-amber-50 text-amber-950 shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-amber-300'
              }`}
            >
              <Store
                className={`w-5 h-5 ${
                  loginMode === 'shop_owner' ? 'text-amber-600' : 'text-slate-400'
                }`}
              />
              <span className="text-xs font-bold leading-tight">
                ເຂົ້າສູ່ລະບົບແບບເຈົ້າຂອງຮ້ານ
              </span>
              <span className="text-[10px] opacity-75">Shop Owner Login</span>
            </button>
          </div>
        </div>

        {/* 3-Field Login Form */}
        <form onSubmit={handleSubmit} className="p-6 pt-3 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="admin-phone-input"
              className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5 text-sky-600" />
              <span>ເບີໂທລະສັບ (Phone Number) *</span>
            </label>
            <input
              id="admin-phone-input"
              type="tel"
              required
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="020xxxxxxxx"
              className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-slate-50 border border-sky-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-500"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-id-input"
              className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
            >
              <KeyRound className="w-3.5 h-3.5 text-sky-600" />
              <span>
                {isShopOwnerMode
                  ? 'ລະຫັດປະຈຳຕົວເຈົ້າຂອງຮ້ານ (Shop Owner ID) *'
                  : 'ລະຫັດແອັດມິນ (Admin ID) *'}
              </span>
            </label>
            <input
              id="admin-id-input"
              type="text"
              required
              autoComplete="username"
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
              placeholder={isShopOwnerMode ? 'ເຊັ່ນ SHOP-01' : 'ເຊັ່ນ Admin-2005'}
              className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-slate-50 border border-sky-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-500"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-password-input"
              className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5 text-sky-600" />
              <span>ລະຫັດຜ່ານ (Password) *</span>
            </label>
            <div className="relative">
              <input
                id="admin-password-input"
                type={showPass ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm font-mono-tabular bg-slate-50 border border-sky-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-500"
              />
              <button
                type="button"
                onClick={() => setShowPass((p) => !p)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                {showPass ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !phone.trim() || !adminId.trim() || !password.trim()}
            className={`w-full py-3 rounded-xl text-white text-sm font-bold shadow-md disabled:bg-slate-300 transition-colors cursor-pointer ${
              isShopOwnerMode
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-sky-600 hover:bg-sky-700'
            }`}
          >
            {submitting
              ? 'ກຳລັງກວດສອບສິດ...'
              : isShopOwnerMode
              ? 'ເຂົ້າສູ່ລະບົບຫຼັງບ້ານ (ເຈົ້າຂອງຮ້ານ)'
              : 'ເຂົ້າສູ່ລະບົບຫຼັງບ້ານ (ແອັດມິນ)'}
          </button>

          <p className="text-[11px] text-center text-slate-400">
            ລະບົບກວດສອບສິດຕາມຕຳແໜ່ງທີ່ເລືອກອັດຕະໂນມັດ · ຈື່ສະຖານະການເຂົ້າລະບົບ 7 ວັນ
          </p>
        </form>
        </div>
      </div>
    </div>
  );
};
