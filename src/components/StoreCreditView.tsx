import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Info,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { AppLanguage, CustomerProfile } from '../types/shop';
import { useCurrency } from '../context/CurrencyContext';
import { PageNavBar } from './PageNavBar';
import { LOGO_STORE_CREDIT_URL } from '../data/brandLogos';

interface StoreCreditViewProps {
  currentCustomer: CustomerProfile | null;
  language: AppLanguage;
  onBack: () => void;
  onGoHome: () => void;
  onOpenCart?: () => void;
}

export const StoreCreditView: React.FC<StoreCreditViewProps> = ({
  currentCustomer,
  language,
  onBack,
  onGoHome,
  onOpenCart,
}) => {
  const { formatPrice } = useCurrency();
  const balance = Math.max(0, currentCustomer?.storeCreditBalance || 0);
  const history = currentCustomer?.storeCreditHistory || [];

  return (
    <section className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 pb-16 min-h-[75vh] space-y-6">
      {/* Header + PageNavBar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="ms-logo-box ms-logo-box-emerald w-12 h-12 rounded-2xl p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src={LOGO_STORE_CREDIT_URL}
              alt="ຍອດສະສົມ"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-sky-950">
              ຍອດສະສົມຂອງຂ້ອຍ
            </h1>
            <p className="text-xs text-slate-500">
              ເງິນຄືນຈາກອໍເດີ້ສິນຄ້າໝົດ ໃຊ້ຫັກຫຼຸດໃນອໍເດີ້ຖັດໄປໄດ້ທັນທີ
            </p>
          </div>
        </div>

        <PageNavBar language={language} onBack={onBack} onGoHome={onGoHome} />
      </div>

      {/* Desktop 2-Column Horizontal Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-5">
      {/* Balance Card */}
      <div className="rounded-3xl bg-gradient-to-br from-sky-600 via-cyan-600 to-teal-500 p-6 sm:p-7 text-white shadow-lg relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/15 blur-xl"
        />
        <div className="relative z-10 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/20 backdrop-blur-xs text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>ຍອດທີ່ໃຊ້ໄດ້</span>
            </span>
            {currentCustomer && (
              <span className="text-xs font-mono-tabular text-sky-100">
                ID: {currentCustomer.customerId}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-mono-tabular text-3xl sm:text-4xl font-extrabold tracking-tight">
                {formatPrice(balance)}
              </p>
              <p className="text-xs text-sky-100 mt-1">
                ເລືອກຫັກຍອດນີ້ໄດ້ເລີຍໃນໜ້າກະຕ່າສິນຄ້າ
              </p>
            </div>
            <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/25 backdrop-blur-xs p-2 hidden sm:flex items-center justify-center shrink-0">
              <img
                src={LOGO_STORE_CREDIT_URL}
                alt="ຍອດສະສົມ"
                className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)]"
              />
            </div>
          </div>

          {balance > 0 && onOpenCart && (
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-sky-50 text-sky-900 text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-sky-600" />
              <span>ໄປໃຊ້ຍອດນີ້ທີ່ກະຕ່າ</span>
            </button>
          )}
        </div>
      </div>

      {/* Mandatory Rule Notice */}
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
        <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
          <Info className="w-4 h-4" />
        </div>
        <div className="space-y-1">
          <p className="text-xs font-bold text-amber-950">ໝາຍເຫດການໃຊ້ຍອດສະສົມ</p>
          <p className="text-xs sm:text-sm font-semibold text-amber-900 leading-relaxed text-pretty">
            ຍອດເງິນຄືນນີ້ໃຊ້ຫັກຄ່າສິນຄ້າໃນຄຳສັ່ງຊື້ຄັ້ງຕໍ່ໄປເທົ່ານັ້ນ ບໍ່ສາມາດຖອນເປັນເງິນສົດໄດ້
          </p>
        </div>
      </div>
        </div>

      {/* History List */}
      <div className="lg:col-span-7 bg-white border border-sky-100 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-4 sm:px-5 py-3.5 border-b border-sky-100 bg-sky-50/50 flex items-center justify-between">
          <h2 className="text-sm font-bold text-sky-950">ປະຫວັດຍອດສະສົມ</h2>
          <span className="text-xs font-mono-tabular text-slate-500">
            {history.length} ລາຍການ
          </span>
        </div>

        {history.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <p className="text-sm font-bold text-slate-700">ຍັງບໍ່ມີປະຫວັດຍອດສະສົມ</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto text-pretty">
              ຖ້າສິນຄ້າທີ່ທ່ານຊຳລະແລ້ວໝົດສະຕັອກ ຮ້ານຈະຄືນຍອດເຂົ້ານີ້ໃຫ້ເພື່ອໃຊ້ສັ່ງເຄື່ອງຄັ້ງຕໍ່ໄປ
            </p>
          </div>
        ) : (
          <div className="divide-y divide-sky-50">
            {history.map((tx) => {
              const isCredit = tx.type === 'refund_credit';
              return (
                <div
                  key={tx.id}
                  className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isCredit
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-sky-50 text-sky-700 border border-sky-200'
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 break-words">
                        {tx.note}
                      </p>
                      <p className="text-[11px] font-mono-tabular text-slate-500 mt-0.5">
                        #{tx.orderId} · {tx.createdAt}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-mono-tabular text-sm font-extrabold whitespace-nowrap shrink-0 ${
                      isCredit ? 'text-emerald-600' : 'text-sky-700'
                    }`}
                  >
                    {isCredit ? '+' : '-'}
                    {formatPrice(tx.amount)}
                  </span>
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
