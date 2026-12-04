import React from 'react';
import {
  Lock,
  LogIn,
  UserPlus,
  ShoppingBag,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  Store,
} from 'lucide-react';
import { STORE_LOGO_URL } from '../data/products';
import { AmbientGlassBackground } from './AmbientGlassBackground';

interface UnauthGateViewProps {
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onGoogleCustomerSignIn?: () => Promise<void>;
  onCopyContact?: (label: string, value: string) => void;
  supportEmail?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  sharedStoreBannerName?: string | null;
  blockedNotice?: string | null;
  onClearBlockedNotice?: () => void;
}

export const UnauthGateView: React.FC<UnauthGateViewProps> = ({
  onOpenLogin,
  onOpenRegister,
  onRefresh,
  isRefreshing = false,
  sharedStoreBannerName,
  blockedNotice,
  onClearBlockedNotice,
}) => {
  return (
    <div className="w-full min-h-screen flex flex-col bg-transparent text-[#0B2239] relative">
      <AmbientGlassBackground />

      {/* Restricted Glass Top Bar: Customer Brand + Member Auth Actions + Top-Right Refresh */}
      <header className="sticky top-0 z-30 w-full bg-gradient-to-r from-white/82 via-[#EDF6FF]/82 to-[#DCF0FF]/82 backdrop-blur-2xl border-b border-white/90 shadow-[0_8px_28px_-10px_rgba(10,52,99,0.2)]">
        <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="ms-logo-box ms-logo-box-sky w-10 h-10 rounded-xl p-1 flex items-center justify-center shrink-0">
              <img
                src={STORE_LOGO_URL}
                alt="Mini Shop Logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain ms-transparent-logo shrink-0"
              />
            </div>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#0A2540]">
              Mini Shop
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenLogin}
              className="btn-3d-blue inline-flex items-center gap-1.5 min-h-[38px] px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-extrabold rounded-full transition-all active:scale-[0.97] whitespace-nowrap cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>ເຂົ້າສູ່ລະບົບ</span>
            </button>
            <button
              type="button"
              onClick={onOpenRegister}
              className="glass-capsule inline-flex items-center gap-1.5 min-h-[38px] px-3 sm:px-4 py-2 text-xs sm:text-sm font-extrabold text-[#0B3B68] rounded-full transition-all active:scale-[0.97] whitespace-nowrap cursor-pointer"
            >
              <UserPlus className="w-4 h-4 text-[#0284C7] shrink-0" />
              <span className="hidden xs:inline sm:inline">ລົງທະບຽນ</span>
            </button>
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                title="ໂຫຼດຂໍ້ມູນໃໝ່"
                aria-label="ໂຫຼດຂໍ້ມູນໃໝ່"
                className="w-9 h-9 rounded-full bg-gradient-to-br from-white via-[#EEF7FF] to-[#D4EAFF] hover:from-white hover:to-[#C0E2FF] border border-white ring-1 ring-sky-200/80 shadow-[0_6px_16px_-4px_rgba(2,132,199,0.34)] flex items-center justify-center text-[#0369A1] transition-all active:scale-[0.95] disabled:opacity-70 shrink-0 cursor-pointer"
              >
                <RefreshCw
                  className={`w-4 h-4 stroke-[2.5] ${isRefreshing ? 'animate-spin' : ''}`}
                />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content: Glassmorphism Member Login/Register Gate + Lao Notice Card */}
      <main className="relative z-10 flex-1 py-8 sm:py-10 lg:py-12 flex items-center glass-surface-scope">
        <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-12">
          {blockedNotice && (
            <div
              role="alert"
              className="mb-5 p-4 sm:p-5 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-900 shadow-md flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-xs sm:text-sm font-extrabold text-rose-800">
                    ແຈ້ງເຕືອນສະຖານະບັນຊີ
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-rose-900 leading-relaxed">
                    {blockedNotice}
                  </p>
                </div>
              </div>
              {onClearBlockedNotice && (
                <button
                  type="button"
                  onClick={onClearBlockedNotice}
                  className="px-2.5 py-1 rounded-lg text-xs font-bold text-rose-700 hover:bg-rose-100 shrink-0 cursor-pointer"
                >
                  ປິດ
                </button>
              )}
            </div>
          )}
          {sharedStoreBannerName && (
            <div className="mb-5 p-4 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-lg flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-sky-100">
                  ລິ້ງແຊຣ໌ໂປຣໄຟລ໌ຮ້ານຄ້າ
                </p>
                <p className="text-sm font-extrabold leading-snug">
                  ກະລຸນາເຂົ້າສູ່ລະບົບ ຫຼື ລົງທະບຽນກ່ອນ ເພື່ອເຂົ້າຊົມຮ້ານ &ldquo;{sharedStoreBannerName}&rdquo; ທັນທີ
                </p>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-stretch">
            {/* Left: Member Access Gate */}
            <section className="lg:col-span-5 glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center gap-3.5">
                <div className="ms-logo-box ms-logo-box-sky w-14 h-14 rounded-2xl p-1.5 flex items-center justify-center shrink-0">
                  <img
                    src={STORE_LOGO_URL}
                    alt="Mini Shop"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain ms-transparent-logo shrink-0"
                  />
                </div>
                <div>
                  <h1 className="font-display text-2xl font-extrabold text-[#0A2540] leading-tight">
                    Mini Shop
                  </h1>
                  <p className="text-xs font-semibold text-[#0369A1] mt-0.5">
                    ຊື້ເຄື່ອງອອນລາຍສຳລັບສະມາຊິກ
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white/65 border border-white/90 shadow-[inset_0_1px_1px_rgba(255,255,255,0.95)] space-y-2">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#0A2540]">
                  <Lock className="w-4 h-4 text-[#0284C7] shrink-0" />
                  <span>ເຂົ້າລະບົບກ່ອນເຂົ້າຊົມຮ້ານ</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed text-pretty">
                  ລົງຊື່ເຂົ້າໃຊ້ດ້ວຍເບີໂທຂອງທ່ານ ເພື່ອເບິ່ງລາຄາສິນຄ້າ, ເກັບບັດສ່ວນຫຼຸດ ແລະ ຕິດຕາມພັດສະດຸໃນບັນຊີດຽວ.
                </p>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="btn-3d-blue w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-extrabold rounded-2xl transition-all active:scale-[0.98] cursor-pointer"
                >
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span>ເຂົ້າສູ່ລະບົບໄປເລືອກຊື້</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="glass-capsule w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-extrabold text-[#0B3B68] rounded-2xl transition-all active:scale-[0.98] cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-[#0284C7] shrink-0" />
                  <span>ສະໝັກສະມາຊິກໃໝ່ຟຣີ</span>
                </button>
              </div>
            </section>

            {/* Right: Lao Member Welcome & Access Notice Panel */}
            <section className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#38BDF8] via-[#0284C7] to-[#1D4ED8] flex items-center justify-center text-white shadow-[0_10px_22px_-6px_rgba(2,132,199,0.55),inset_0_1px_1px_rgba(255,255,255,0.6)] shrink-0">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0A2540] leading-snug">
                      ຍິນດີຕ້ອນຮັບສູ່ Mini Shop
                    </h2>
                    <p className="text-xs sm:text-sm font-semibold text-[#0369A1]">
                      ແຫຼ່ງລວມຮ້ານຄ້າ ແລະ ເຕີມເກມໃນລາວ
                    </p>
                  </div>
                </div>

                <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-white/85 via-[#F0F8FF]/80 to-[#E0F2FE]/70 border border-white shadow-[0_10px_28px_-14px_rgba(10,52,99,0.22),inset_0_1px_1px_rgba(255,255,255,0.95)]">
                  <p className="text-base sm:text-lg font-bold text-[#0A2540] leading-relaxed text-pretty">
                    ເຂົ້າລະບົບແລ້ວເລືອກຊື້ສິນຄ້າ ຫຼື ເຕີມເກມໄດ້ທັນທີ — ຖ້າຍັງບໍ່ເຄີຍມີບັນຊີ ສາມາດສະໝັກດ້ວຍເບີໂທໃຊ້ເວລາບໍ່ເຖິງນາທີ.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl bg-white/65 border border-white/90 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0284C7]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>01 · ສະໝັກດ້ວຍເບີໂທ</span>
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-[#0A2540]">
                      ໃຊ້ເບີ 020 ຢືນຢັນ OTP
                    </p>
                    <p className="text-xs text-[#3C5675] leading-relaxed">
                      ບໍ່ເສຍຄ່າສະໝັກ ບັນທຶກທີ່ຢູ່ຂົນສົ່ງໄວ້ໄດ້ເລີຍ
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/65 border border-white/90 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0284C7]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>02 · ເລືອກຊື້ຕາມໃຈ</span>
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-[#0A2540]">
                      ທັງເຄື່ອງໃຊ້, ແຟຊັນ ແລະ ເຕີມເກມ
                    </p>
                    <p className="text-xs text-[#3C5675] leading-relaxed">
                      ຖາມຮ້ານຄ້າຜ່ານແຊັດໂດຍກົງກ່ອນກົດສັ່ງໄດ້
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/65 border border-white/90 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0284C7]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>03 · ໂອນ QR ແລ້ວລໍຮັບ</span>
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-[#0A2540]">
                      ເຊັກບິນ ແລະ ຂົນສົ່ງໃນໜ້າດຽວ
                    </p>
                    <p className="text-xs text-[#3C5675] leading-relaxed">
                      ຮອງຮັບ BCEL One, LDB, JDB ແລະ ສົ່ງທົ່ວປະເທດ
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-4 border-t border-white/80 text-xs font-semibold text-[#3B6086]">
                <ShieldCheck className="w-4 h-4 text-[#0284C7] shrink-0" />
                <span>ທຸກຄຳສັ່ງຊື້ມີໃບບິນຢືນຢັນ ແລະ ທີມງານຊ່ວຍເບິ່ງແຍງ 08:00–20:00 ທຸກມື້</span>
              </div>
            </section>
          </div>
        </div>
      </main>

      <footer className="relative z-10 w-full bg-white/70 backdrop-blur-xl border-t border-white/85 py-5">
        <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-medium text-[#3B6086]">
          <span>Mini Shop Laos</span>
          <span>ບໍລິການສັ່ງຊື້ສິນຄ້າ ແລະ ເຕີມເກມອອນລາຍ</span>
        </div>
      </footer>
    </div>
  );
};
