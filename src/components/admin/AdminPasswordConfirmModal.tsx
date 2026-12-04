import React, { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Lock, ShieldAlert, X } from 'lucide-react';
import { verifyAdminPassword } from '../../services/adminAuthService';

interface AdminPasswordConfirmModalProps {
  isOpen: boolean;
  title?: string;
  description?: string;
  confirmLabel?: string;
  danger?: boolean;
  passwordLabel?: string;
  /** Optional custom handler that receives the verified password and performs the server action directly.
   *  If omitted, the modal verifies against /api/admin/verify-password then calls onVerified(password). */
  customSubmitWithPassword?: (password: string) => Promise<void>;
  onVerified?: (password: string) => void | Promise<void>;
  onClose: () => void;
}

export const AdminPasswordConfirmModal: React.FC<AdminPasswordConfirmModalProps> = ({
  isOpen,
  title = 'ຢືນຢັນລະຫັດຜ່ານກ່ອນດຳເນີນການ',
  description = 'ກະລຸນາປ້ອນລະຫັດຜ່ານແອັດມິນເພື່ອຢືນຢັນຄວາມປອດໄພກ່ອນລຶບຂໍ້ມູນ',
  confirmLabel = 'ຢືນຢັນ',
  danger = true,
  passwordLabel = 'ລະຫັດຜ່ານຢືນຢັນ',
  customSubmitWithPassword,
  onVerified,
  onClose,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setShowPassword(false);
      setErrorMsg('');
      setSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = password.trim();
    if (!clean) {
      setErrorMsg('ກະລຸນາປ້ອນລະຫັດຜ່ານກ່ອນຢືນຢັນ');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      if (customSubmitWithPassword) {
        await customSubmitWithPassword(clean);
        onClose();
        return;
      }

      const isValid = await verifyAdminPassword(clean);
      if (!isValid) {
        setErrorMsg('ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ');
        setSubmitting(false);
        return;
      }

      if (onVerified) {
        await onVerified(clean);
      }
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : 'ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ ຫຼື ບໍ່ສາມາດຢືນຢັນໄດ້'
      );
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div
          className={`px-5 py-4 flex items-center justify-between gap-3 border-b ${
            danger
              ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white border-rose-700'
              : 'bg-gradient-to-r from-sky-700 to-blue-700 text-white border-sky-800'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              {danger ? (
                <ShieldAlert className="w-5 h-5 text-white" />
              ) : (
                <Lock className="w-5 h-5 text-white" />
              )}
            </div>
            <h3 className="text-sm sm:text-base font-extrabold truncate">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="ປິດ"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-5 space-y-4">
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{description}</p>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800">
              {passwordLabel} <span className="text-rose-600">*</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                autoFocus
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="ປ້ອນລະຫັດຜ່ານ..."
                className={`w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border bg-white focus:outline-none transition-colors ${
                  errorMsg
                    ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40 text-rose-900'
                    : 'border-sky-200 focus:border-sky-500'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="ສະແດງ/ເຊື່ອງລະຫັດຜ່ານ"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errorMsg && (
              <p className="text-xs font-bold text-rose-600 flex items-center gap-1.5 pt-0.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errorMsg}</span>
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              ຍົກເລີກ
            </button>
            <button
              type="submit"
              data-save-guard="true"
              disabled={submitting || !password.trim()}
              className={`px-5 py-2.5 rounded-xl text-white text-xs font-extrabold shadow-sm cursor-pointer transition-colors ${
                danger
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-sky-600 hover:bg-sky-700'
              }`}
            >
              {submitting ? 'ກຳລັງກວດສອບ...' : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
