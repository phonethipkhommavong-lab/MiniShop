import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coins,
  Globe,
} from 'lucide-react';
import { AppCurrency, AppLanguage } from '../types/shop';
import { LANGUAGE_OPTIONS, TRANSLATIONS } from '../i18n/translations';
import {
  CURRENCY_OPTIONS,
  formatKipPrice,
  useCurrency,
} from '../context/CurrencyContext';
import { PageNavBar } from './PageNavBar';

interface LanguageCurrencyViewProps {
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  onConfirmGoHome: () => void;
  onBack: () => void;
  onGoHome?: () => void;
}

const COPY: Record<
  AppLanguage,
  {
    pageTitle: string;
    pageSubtitle: string;
    languageRowTitle: string;
    languageTapHint: string;
    currencyRowTitle: string;
    currencyTapHint: string;
    confirmBtn: string;
    selectedTag: string;
    sampleRateLabel: string;
  }
> = {
  th: {
    pageTitle: 'เปลี่ยนภาษาและสกุลเงิน',
    pageSubtitle: 'แตะเพื่อเลือกภาษาและสกุลเงินที่ต้องการ แล้วกดยืนยัน',
    languageRowTitle: 'เปลี่ยนภาษา',
    languageTapHint: 'แตะเพื่อเลือกภาษา',
    currencyRowTitle: 'เลือกสกุลเงิน',
    currencyTapHint: 'แตะเพื่อเลือกสกุลเงิน',
    confirmBtn: 'ยืนยัน',
    selectedTag: 'เลือกแล้ว',
    sampleRateLabel: 'ตัวอย่าง 100,000 ₭ =',
  },
  lo: {
    pageTitle: 'ປ່ຽນພາສາ ແລະ ສະກຸນເງິນ',
    pageSubtitle: 'ແຕະເພື່ອເລືອກພາສາ ແລະ ສະກຸນເງິນທີ່ຕ້ອງການ ແລ້ວກົດຢືນຢັນ',
    languageRowTitle: 'ປ່ຽນພາສາ',
    languageTapHint: 'ແຕະເພື່ອເລືອກພາສາ',
    currencyRowTitle: 'ເລືອກສະກຸນເງິນ',
    currencyTapHint: 'ແຕະເພື່ອເລືອກສະກຸນເງິນ',
    confirmBtn: 'ຢືນຢັນ',
    selectedTag: 'ເລືອກແລ້ວ',
    sampleRateLabel: 'ຕົວຢ່າງ 100,000 ₭ =',
  },
  en: {
    pageTitle: 'Language & Currency',
    pageSubtitle: 'Tap to choose your language and currency, then press Confirm',
    languageRowTitle: 'Change Language',
    languageTapHint: 'Tap to select language',
    currencyRowTitle: 'Select Currency',
    currencyTapHint: 'Tap to select currency',
    confirmBtn: 'Confirm',
    selectedTag: 'Selected',
    sampleRateLabel: 'Example 100,000 ₭ =',
  },
  zh: {
    pageTitle: '切换语言与货币',
    pageSubtitle: '点击选择语言和货币，完成后点击确认即可返回首页',
    languageRowTitle: '切换语言',
    languageTapHint: '点击选择语言',
    currencyRowTitle: '选择货币',
    currencyTapHint: '点击选择货币',
    confirmBtn: '确认',
    selectedTag: '已选择',
    sampleRateLabel: '示例 100,000 ₭ =',
  },
};

export const LanguageCurrencyView: React.FC<LanguageCurrencyViewProps> = ({
  language,
  onChangeLanguage,
  onConfirmGoHome,
  onBack,
  onGoHome,
}) => {
  const { currency, setCurrency } = useCurrency();

  const [draftLanguage, setDraftLanguage] = useState<AppLanguage>(language);
  const [draftCurrency, setDraftCurrency] = useState<AppCurrency>(currency);
  const [openDropdown, setOpenDropdown] = useState<'language' | 'currency' | null>(
    null
  );
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);

  const c = COPY[draftLanguage];

  const activeLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === draftLanguage) ||
    LANGUAGE_OPTIONS[0];
  const activeCurrencyOption =
    CURRENCY_OPTIONS.find((opt) => opt.code === draftCurrency) ||
    CURRENCY_OPTIONS[0];

  const handleSelectLanguage = (code: AppLanguage) => {
    setDraftLanguage(code);
    setHasInteracted(true);
    // Auto-collapse unselected language options immediately after choosing
    setOpenDropdown(null);
  };

  const handleSelectCurrency = (code: AppCurrency) => {
    setDraftCurrency(code);
    setHasInteracted(true);
    // Auto-collapse unselected currency options immediately after choosing
    setOpenDropdown(null);
  };

  const handleConfirm = () => {
    onChangeLanguage(draftLanguage);
    setCurrency(draftCurrency);
    onConfirmGoHome();
  };

  const showConfirmButton =
    hasInteracted ||
    draftLanguage !== language ||
    draftCurrency !== currency;

  return (
    <section className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 pb-16 min-h-[75vh] space-y-6">
      {/* Top Full-Page Navigation & Header */}
      <div className="space-y-3 pb-4 border-b border-sky-100">
        <PageNavBar
          language={draftLanguage}
          onBack={onBack}
          onGoHome={onGoHome || onConfirmGoHome}
        />
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Globe className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-sky-950 tracking-tight">
              {c.pageTitle}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
              {c.pageSubtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Desktop 2-Column Side-by-Side Selectors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {/* 1) Collapsible Language Selector */}
      <div className="bg-white rounded-2xl border border-sky-200 overflow-hidden shadow-xs">
        <button
          type="button"
          onClick={() =>
            setOpenDropdown((prev) => (prev === 'language' ? null : 'language'))
          }
          aria-expanded={openDropdown === 'language'}
          className="w-full px-4 py-4 flex items-center justify-between gap-3 text-left hover:bg-sky-50/50 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-sky-700">
                {c.languageRowTitle}
              </p>
              <p className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2 mt-0.5 truncate">
                <span className="text-lg leading-none">{activeLangOption.flag}</span>
                <span className="truncate">{activeLangOption.nativeLabel}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-semibold text-slate-500 hidden sm:inline">
              {c.languageTapHint}
            </span>
            <span className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
              {openDropdown === 'language' ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </span>
          </div>
        </button>

        {/* Expanded Language Choices — Auto-Hides Other Options Immediately on Tap */}
        {openDropdown === 'language' && (
          <div className="px-3 pb-3 pt-1 border-t border-sky-100 bg-[#F8FCFF] space-y-1.5">
            {LANGUAGE_OPTIONS.map((opt) => {
              const isSelected = opt.code === draftLanguage;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => handleSelectLanguage(opt.code)}
                  className={`w-full px-3.5 py-3 rounded-xl border flex items-center justify-between gap-3 text-left transition-all ${
                    isSelected
                      ? 'border-sky-600 bg-sky-50 text-sky-950 font-bold'
                      : 'border-slate-200/80 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50/40'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="text-xl shrink-0">{opt.flag}</span>
                    <span className="text-sm font-bold truncate">
                      {opt.nativeLabel}
                    </span>
                  </span>

                  {isSelected && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-600 text-white text-[10px] font-bold shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                      <span>{c.selectedTag}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 2) Collapsible Currency Selector (LAK / THB 690 / USD 23,000 / CNY 3,400) */}
      <div className="bg-white rounded-2xl border border-emerald-200 overflow-hidden shadow-xs">
        <button
          type="button"
          onClick={() =>
            setOpenDropdown((prev) => (prev === 'currency' ? null : 'currency'))
          }
          aria-expanded={openDropdown === 'currency'}
          className="w-full px-4 py-4 flex items-center justify-between gap-3 text-left hover:bg-emerald-50/40 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-emerald-700">
                {c.currencyRowTitle}
              </p>
              <p className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2 mt-0.5 truncate">
                <span className="text-lg leading-none">
                  {activeCurrencyOption.flag}
                </span>
                <span className="truncate">
                  {activeCurrencyOption.labels[draftLanguage]}
                </span>
              </p>
              <p className="text-[11px] font-mono-tabular text-slate-500 mt-0.5">
                {activeCurrencyOption.rateNote[draftLanguage]} ·{' '}
                <span className="text-emerald-700 font-semibold">
                  {c.sampleRateLabel} {formatKipPrice(100000, draftCurrency)}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-semibold text-slate-500 hidden sm:inline">
              {c.currencyTapHint}
            </span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              {openDropdown === 'currency' ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </span>
          </div>
        </button>

        {/* Expanded Currency Choices — Auto-Hides Other Options Immediately on Tap */}
        {openDropdown === 'currency' && (
          <div className="px-3 pb-3 pt-1 border-t border-emerald-100 bg-[#F4FDF9] space-y-1.5">
            {CURRENCY_OPTIONS.map((opt) => {
              const isSelected = opt.code === draftCurrency;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => handleSelectCurrency(opt.code)}
                  className={`w-full px-3.5 py-3 rounded-xl border flex items-center justify-between gap-3 text-left transition-all ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                      : 'border-slate-200/80 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/40'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex flex-col items-center justify-center shrink-0">
                      <span className="text-sm leading-none">{opt.flag}</span>
                      <span className="text-[10px] font-mono-tabular font-extrabold text-slate-700 mt-0.5">
                        {opt.symbol}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">
                        {opt.labels[draftLanguage]}
                      </p>
                      <p className="text-[11px] font-mono-tabular text-slate-500">
                        {opt.rateNote[draftLanguage]} · 100,000 ₭ →{' '}
                        {formatKipPrice(100000, opt.code)}
                      </p>
                    </div>
                  </div>

                  {isSelected && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                      <span>{c.selectedTag}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
      </div>

      {/* Confirm Button (Appears after selecting language/currency -> Applies & Jumps to Home) */}
      {showConfirmButton && (
        <div className="pt-2 lg:flex lg:justify-end">
          <button
            type="button"
            onClick={handleConfirm}
            className="w-full lg:w-auto lg:min-w-[280px] inline-flex items-center justify-center gap-2 px-8 py-4 text-base font-extrabold text-white bg-sky-600 hover:bg-sky-700 active:scale-[0.99] rounded-2xl shadow-md transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{c.confirmBtn}</span>
          </button>
        </div>
      )}
    </section>
  );
};
