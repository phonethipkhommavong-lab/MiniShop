import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  XCircle,
  Sparkles,
  ShoppingBag,
} from 'lucide-react';
import { AppLanguage, CustomerProfile, DiscountVoucher } from '../types/shop';
import { useCurrency } from '../context/CurrencyContext';
import { PageNavBar } from './PageNavBar';
import { LOGO_VOUCHER_URL } from '../data/brandLogos';

interface VouchersViewProps {
  currentCustomer: CustomerProfile | null;
  vouchers: DiscountVoucher[];
  language: AppLanguage;
  onClaimVoucher: (code: string) => { ok: boolean; message: string; voucher?: DiscountVoucher };
  onBack: () => void;
  onGoHome: () => void;
  onOpenCart?: () => void;
}

export function isVoucherValidNow(v: DiscountVoucher): boolean {
  if (v.status !== 'active') return false;
  if (v.usedCount >= v.maxUses) return false;
  const today = new Date().toISOString().slice(0, 10);
  if (v.startDate && today < v.startDate) return false;
  if (v.endDate && today > v.endDate) return false;
  return true;
}

export const VouchersView: React.FC<VouchersViewProps> = ({
  currentCustomer,
  vouchers,
  language,
  onClaimVoucher,
  onBack,
  onGoHome,
  onOpenCart,
}) => {
  const { formatPrice } = useCurrency();
  const [codeInput, setCodeInput] = useState('');
  const [feedback, setFeedback] = useState<{
    status: 'success' | 'fail';
    text: string;
  } | null>(null);

  const savedCodes = currentCustomer?.savedVoucherCodes || [];
  const usedCodeSet = useMemo(
    () =>
      new Set(
        (currentCustomer?.usedVoucherCodes || []).map((c) => c.toLowerCase())
      ),
    [currentCustomer?.usedVoucherCodes]
  );

  const savedVoucherCards = useMemo(() => {
    const codeSet = new Set(savedCodes.map((c) => c.toLowerCase()));
    return vouchers.filter(
      (v) =>
        codeSet.has(v.code.toLowerCase()) &&
        !usedCodeSet.has(v.code.toLowerCase())
    );
  }, [vouchers, savedCodes, usedCodeSet]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = codeInput.trim();
    if (!trimmed) {
      setFeedback({ status: 'fail', text: 'ກະລຸນາພິມລະຫັດບັດສ່ວນຫຼຸດກ່ອນກົດເກັບ' });
      return;
    }

    const res = onClaimVoucher(trimmed);
    if (res.ok) {
      setFeedback({
        status: 'success',
        text: `ເກັບບັດ ${res.voucher?.code || trimmed} ໄວ້ແລ້ວ ໃຊ້ຫຼຸດຕອນຊຳລະເງິນໄດ້ເລີຍ`,
      });
      setCodeInput('');
    } else {
      setFeedback({ status: 'fail', text: res.message.replace(/^ລົ້ມເຫຼວ\s*[—-]\s*/, '') });
    }
  };

  return (
    <section className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 pb-16 min-h-[75vh] space-y-6">
      {/* Header + PageNavBar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="ms-logo-box ms-logo-box-rose w-12 h-12 rounded-2xl p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src={LOGO_VOUCHER_URL}
              alt="ບັດສ່ວນຫຼຸດ"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-sky-950">
              ບັດສ່ວນຫຼຸດຂອງຂ້ອຍ
            </h1>
            <p className="text-xs text-slate-500">
              ໃສ່ລະຫັດທີ່ໄດ້ຮັບຈາກຮ້ານ ເພື່ອເກັບໄວ້ຫັກຫຼຸດຕອນຈ່າຍເງິນ
            </p>
          </div>
        </div>

        <PageNavBar language={language} onBack={onBack} onGoHome={onGoHome} />
      </div>

      {/* Desktop 2-Column Horizontal Grid: Claim Form (Left) + Saved Vouchers (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Claim Voucher Code Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-4 xl:col-span-4 lg:sticky lg:top-20 bg-white border border-sky-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="space-y-1">
          <label
            htmlFor="voucher-code-input"
            className="text-sm font-bold text-sky-950 flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-rose-500" />
            <span>ໃສ່ລະຫັດສ່ວນຫຼຸດ</span>
          </label>
          <p className="text-xs text-slate-500">
            ຮູບແບບລະຫັດເຊັ່ນ{' '}
            <span className="font-mono-tabular font-semibold text-sky-700">#minishop1234567</span>
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            id="voucher-code-input"
            type="text"
            value={codeInput}
            onChange={(e) => {
              setCodeInput(e.target.value);
              setFeedback(null);
            }}
            placeholder="#minishopXXXXXXX"
            className="flex-1 px-4 py-3 text-sm font-mono-tabular font-bold bg-[#F6FBFE] border border-sky-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
          />
          <button
            type="submit"
            className="px-5 py-3 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-500 hover:from-sky-700 hover:to-cyan-600 text-white text-sm font-bold shadow-xs transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            ເກັບບັດສ່ວນຫຼຸດ
          </button>
        </div>

        {feedback && (
          <div
            role="status"
            className={`px-4 py-3 rounded-2xl border flex items-center gap-2.5 text-xs sm:text-sm font-bold ${
              feedback.status === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {feedback.status === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </form>

      {/* Saved Vouchers List */}
      <div className="lg:col-span-8 xl:col-span-8 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-sky-950">
            ບັດສ່ວນຫຼຸດທີ່ເກັບໄວ້ ({savedVoucherCards.length})
          </h2>
          {savedVoucherCards.length > 0 && onOpenCart && (
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 hover:underline"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>ໄປໃຊ້ທີ່ກະຕ່າສິນຄ້າ</span>
            </button>
          )}
        </div>

        {savedVoucherCards.length === 0 ? (
          <div className="bg-white border border-sky-100 rounded-2xl p-8 text-center space-y-2">
            <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 p-2 mx-auto flex items-center justify-center">
              <img
                src={LOGO_VOUCHER_URL}
                alt="ບັດສ່ວນຫຼຸດ"
                className="w-full h-full object-contain"
              />
            </div>
            <p className="text-sm font-bold text-slate-800">ຍັງບໍ່ມີບັດສ່ວນຫຼຸດທີ່ເກັບໄວ້</p>
            <p className="text-xs text-slate-500">
              ປ້ອນລະຫັດສ່ວນຫຼຸດທີ່ໄດ້ຮັບຈາກຮ້ານຄ້າ ຫຼື ແອັດມິນດ້ານເທິງ ແລ້ວກົດຢືນຢັນເພື່ອເກັບບັດໄວ້ໃຊ້ງານ
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {savedVoucherCards.map((v) => {
              const valid = isVoucherValidNow(v);
              const remaining = Math.max(0, v.maxUses - v.usedCount);
              return (
                <div
                  key={v.id}
                  className={`relative rounded-2xl border-2 p-4 overflow-hidden transition-all ${
                    valid
                      ? 'bg-gradient-to-br from-white via-rose-50/40 to-orange-50/40 border-rose-200 shadow-xs'
                      : 'bg-slate-50 border-slate-200 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-white border border-rose-200 p-1 shrink-0 flex items-center justify-center shadow-2xs">
                        <img
                          src={LOGO_VOUCHER_URL}
                          alt={v.code}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="space-y-0.5 min-w-0">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[11px] font-extrabold font-mono-tabular">
                          <span>{v.code}</span>
                        </span>
                        <p className="font-mono-tabular text-lg font-extrabold text-rose-700">
                          ຫຼຸດ {formatPrice(v.discountAmount)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold shrink-0 ${
                        valid
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {valid ? 'ໃຊ້ງານໄດ້' : 'ໝົດອາຍຸ/ສິດເຕັມ'}
                    </span>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-dashed border-rose-200 flex items-center justify-between gap-2 text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1 font-mono-tabular">
                      <CalendarClock className="w-3.5 h-3.5 text-rose-500" />
                      <span>
                        ໝົດເຂດ: {v.endDate} 23:59
                      </span>
                    </span>
                    <span className="font-mono-tabular font-semibold text-slate-700">
                      ເຫຼືອ {remaining} ສິດ
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      </div>
    </section>
  );
};
