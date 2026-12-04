import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  AppLanguage,
  CustomerBankId,
  CustomerProfile,
  SavedBankAccount,
} from '../types/shop';
import { TRANSLATIONS } from '../i18n/translations';
import {
  BankLogo,
  CUSTOMER_BANK_OPTIONS,
  WalletLogo,
} from './BankLogos';
import { BackReturnButton } from './BackReturnButton';

interface PaymentWalletSectionProps {
  currentCustomer: CustomerProfile;
  language: AppLanguage;
  onAddBankAccount: (account: Omit<SavedBankAccount, 'id' | 'createdAt'>) => void;
  onDeleteBankAccount: (accountId: string) => void;
  embedded?: boolean;
}

const DIGIT_REGEX = /[0-9\u0ED0-\u0ED9\u0E50-\u0E59]/;
const NON_ASCII_DIGIT_REGEX = /[^0-9]/;
const MAX_BANK_ACCOUNTS = 1;

export const PaymentWalletSection: React.FC<PaymentWalletSectionProps> = ({
  currentCustomer,
  language,
  onAddBankAccount,
  onDeleteBankAccount,
  embedded = false,
}) => {
  const t = TRANSLATIONS[language];
  const savedAccounts = currentCustomer.bankAccounts || [];
  const isLockedByKyc =
    currentCustomer.kyc?.status === 'verified' ||
    savedAccounts.some((acc) => acc.lockedByKyc);
  const hasReachedLimit = savedAccounts.length >= MAX_BANK_ACCOUNTS || isLockedByKyc;

  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedBankId, setSelectedBankId] = useState<CustomerBankId | null>(null);
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [isPasswordVerified, setIsPasswordVerified] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const selectedBank =
    CUSTOMER_BANK_OPTIONS.find((b) => b.id === selectedBankId) || null;

  const trimmedName = accountName.trim();
  const hasDigitsInName = DIGIT_REGEX.test(accountName);
  const isAccountNameValid = trimmedName.length >= 2 && !hasDigitsInName;

  const trimmedNumber = accountNumber.trim();
  const hasNonDigitsInNumber =
    accountNumber.length > 0 && NON_ASCII_DIGIT_REGEX.test(accountNumber);
  const isAccountNumberTooShort =
    accountNumber.length > 0 && !hasNonDigitsInNumber && trimmedNumber.length < 6;
  const isAccountNumberValid =
    trimmedNumber.length >= 6 && !NON_ASCII_DIGIT_REGEX.test(trimmedNumber);

  const canVerifyPassword =
    Boolean(selectedBank) && isAccountNameValid && isAccountNumberValid;

  const resetForm = () => {
    setSelectedBankId(null);
    setAccountName('');
    setAccountNumber('');
    setPasswordInput('');
    setIsPasswordVerified(false);
    setPasswordError(null);
  };

  const handleSelectBank = (bankId: CustomerBankId) => {
    setSelectedBankId(bankId);
    setIsPasswordVerified(false);
    setPasswordError(null);
  };

  const handleVerifyPassword = () => {
    setPasswordError(null);
    if (!canVerifyPassword) return;
    if (passwordInput !== currentCustomer.password) {
      setIsPasswordVerified(false);
      setPasswordError(t.wrongPasswordError);
      return;
    }
    setIsPasswordVerified(true);
  };

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasReachedLimit || isLockedByKyc) {
      setShowAddForm(false);
      return;
    }
    if (!selectedBank || !isAccountNameValid || !isAccountNumberValid) return;
    if (!isPasswordVerified || passwordInput !== currentCustomer.password) {
      setPasswordError(t.wrongPasswordError);
      setIsPasswordVerified(false);
      return;
    }

    onAddBankAccount({
      bankId: selectedBank.id,
      bankName: selectedBank.shortName,
      accountName: trimmedName,
      accountNumber: trimmedNumber,
    });
    resetForm();
    setShowAddForm(false);
  };

  return (
    <section
      aria-label={t.walletTitle}
      className={
        embedded
          ? 'w-full space-y-4'
          : 'w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-6 space-y-6'
      }
    >
      <div
        className={
          embedded
            ? 'space-y-4'
            : 'glass-panel rounded-3xl p-6 sm:p-8 space-y-6'
        }
      >
        {/* Section Header with Wallet Logo */}
        <div
          className={
            embedded
              ? 'flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-sky-100'
              : 'flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/80'
          }
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <WalletLogo className="w-12 h-12 shrink-0 drop-shadow-[0_6px_14px_rgba(2,132,199,0.28)]" />
            <div className="min-w-0">
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#0A2540] truncate">
                {t.walletTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[#476A8F] mt-0.5">
                {t.walletSubtitle}
              </p>
            </div>
          </div>

          {isLockedByKyc ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-800 bg-white/85 border border-emerald-200/90 shadow-xs px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0">
              <Lock className="w-3.5 h-3.5 text-emerald-600" />
              <span>ລັອກບັນຊີທະນາຄານໂດຍລະບົບ KYC</span>
            </span>
          ) : !hasReachedLimit ? (
            <button
              type="button"
              onClick={() => {
                if (showAddForm) {
                  resetForm();
                  setShowAddForm(false);
                } else {
                  resetForm();
                  setShowAddForm(true);
                }
              }}
              className="btn-3d-blue inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-extrabold rounded-full transition-all active:scale-[0.97] shrink-0 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>
                {t.addPaymentMethodBtn} ({savedAccounts.length}/{MAX_BANK_ACCOUNTS})
              </span>
            </button>
          ) : (
            <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl font-mono-tabular whitespace-nowrap shrink-0">
              {language === 'th'
                ? `ผูกครบสูงสุด ${savedAccounts.length}/${MAX_BANK_ACCOUNTS} บัญชี`
                : language === 'en'
                ? `Limit ${savedAccounts.length}/${MAX_BANK_ACCOUNTS} account`
                : language === 'zh'
                ? `已达上限 ${savedAccounts.length}/${MAX_BANK_ACCOUNTS}`
                : `ຜູກຄົບສູງສຸດ ${savedAccounts.length}/${MAX_BANK_ACCOUNTS} ບັນຊີ`}
            </span>
          )}
        </div>

        {/* Category 4.3: Post-KYC Bank Lock Notice */}
        {isLockedByKyc ? (
          <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900 flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              ບັນຊີທະນາຄານນີ້ໄດ້ຮັບການຜູກ ແລະ ຢືນຢັນຜ່ານລະບົບຢືນຢັນຕົວຕົນ (KYC) ຮຽບຮ້ອຍແລ້ວ ບໍ່ສາມາດລຶບ ແກ້ໄຂ ຫຼື ເພີ່ມບັນຊີອື່ນໄດ້ອີກ ຫາກຕ້ອງການປ່ຽນແປງບັນຊີກະລຸນາຕິດຕໍ່ແອັດມິນ
            </p>
          </div>
        ) : (
          hasReachedLimit && (
            <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900">
              {language === 'th'
                ? 'จำกัดการเพิ่มบัญชีธนาคารในโปรไฟล์ได้เพียง 1 บัญชีเท่านั้น — หากต้องการใช้บัญชีอื่น กรุณาลบบัญชีเดิมออกก่อน'
                : language === 'en'
                ? 'Only 1 bank account can be linked per profile — please delete the existing account first to add another.'
                : language === 'zh'
                ? '每个资料仅限添加 1 个银行账户 — 如需使用其他账户，请先删除原有账户。'
                : 'ຈຳກັດການເພີ່ມບັນຊີທະນາຄານໃນໂປຣໄຟລ໌ໄດ້ພຽງ 1 ບັນຊີເທົ່ານັ້ນ — ຫາກຕ້ອງການໃຊ້ບັນຊີອື່ນ ກະລຸນາລຶບບັນຊີເດີມອອກກ່ອນ'}
            </div>
          )
        )}

        {/* Saved Bank Accounts Vertical List */}
        {savedAccounts.length === 0 && !showAddForm ? (
          <div className="p-6 rounded-xl bg-sky-50/40 border border-sky-100 text-center text-sm text-slate-500">
            {t.emptyWalletHint}
          </div>
        ) : (
          savedAccounts.length > 0 && (
            <div className="flex flex-col space-y-2.5">
              {savedAccounts.map((acc) => {
                const bankOpt = CUSTOMER_BANK_OPTIONS.find(
                  (b) => b.id === acc.bankId
                );
                return (
                  <div
                    key={acc.id}
                    className="glass-card p-4 rounded-2xl flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <BankLogo bankId={acc.bankId} className="w-11 h-11 shrink-0" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-xs font-extrabold text-[#0A2540] truncate">
                            {bankOpt ? bankOpt.fullName[language] : acc.bankName}
                          </p>
                          {(isLockedByKyc || acc.lockedByKyc) && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-extrabold text-emerald-700">
                              <ShieldCheck className="w-3 h-3" />
                              <span>ຢືນຢັນ KYC</span>
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-bold text-[#0B2239] truncate mt-0.5">
                          {acc.accountName}
                        </p>
                        <p className="text-xs font-mono-tabular text-slate-600 mt-0.5 truncate">
                          {acc.accountNumber}
                        </p>
                      </div>
                    </div>

                    {!isLockedByKyc && !acc.lockedByKyc ? (
                      <button
                        type="button"
                        onClick={() => onDeleteBankAccount(acc.id)}
                        className="btn-3d-red inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold rounded-full transition-all active:scale-95 shrink-0 cursor-pointer"
                        aria-label="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>
                          {language === 'th'
                            ? 'ลบบัญชี'
                            : language === 'en'
                            ? 'Delete'
                            : language === 'zh'
                            ? '删除账户'
                            : 'ລຶບບັນຊີ'}
                        </span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-[11px] font-bold shrink-0">
                        <Lock className="w-3.5 h-3.5" />
                        <span>ລັອກຖາວອນ</span>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )
        )}

        {/* Add Payment Bank Account Form */}
        {showAddForm && !hasReachedLimit && !isLockedByKyc && (
          <form
            onSubmit={handleConfirmSave}
            className="p-4 sm:p-6 rounded-2xl bg-[#F6FBFE] border border-sky-200 space-y-5"
          >
            {!selectedBank ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm font-bold text-sky-950">
                    {t.selectBankLabel}
                  </p>
                  <BackReturnButton
                    compact
                    label={t.backBtn}
                    onClick={() => {
                      resetForm();
                      setShowAddForm(false);
                    }}
                  />
                </div>

                <div className="flex flex-col space-y-2.5">
                  {CUSTOMER_BANK_OPTIONS.map((bank) => (
                    <button
                      key={bank.id}
                      type="button"
                      onClick={() => handleSelectBank(bank.id)}
                      className="w-full px-4 py-3 rounded-2xl border-2 border-sky-100 bg-white hover:border-sky-300 hover:bg-sky-50/40 text-left transition-all flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <BankLogo bankId={bank.id} className="w-11 h-11 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {bank.shortName}
                          </p>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {bank.fullName[language]}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-white border-2 border-sky-200">
                  <div className="flex items-center gap-3 min-w-0">
                    <BankLogo bankId={selectedBank.id} className="w-11 h-11 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-sky-950 truncate">
                        {selectedBank.fullName[language]}
                      </p>
                      <p className="text-xs text-amber-700 font-medium mt-0.5 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                        <span>{t.realBankInfoNote}</span>
                      </p>
                    </div>
                  </div>

                  <BackReturnButton
                    compact
                    label={t.backBtn}
                    onClick={() => {
                      setSelectedBankId(null);
                      setIsPasswordVerified(false);
                      setPasswordError(null);
                    }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    {t.bankAccountNameLabel}
                  </label>
                  <input
                    type="text"
                    value={accountName}
                    onChange={(e) => {
                      setAccountName(e.target.value);
                      setIsPasswordVerified(false);
                      setPasswordError(null);
                    }}
                    placeholder={t.bankAccountNamePlaceholder}
                    aria-invalid={hasDigitsInName}
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border-2 focus:outline-none transition-colors ${
                      hasDigitsInName
                        ? 'border-red-500 bg-red-50/50 text-red-900 placeholder:text-red-300 focus:border-red-600'
                        : isAccountNameValid
                        ? 'border-emerald-400 bg-white text-slate-900 focus:border-emerald-600'
                        : 'border-sky-200 bg-white text-slate-900 focus:border-sky-500'
                    }`}
                  />
                  {hasDigitsInName && (
                    <p
                      role="alert"
                      className="mt-1.5 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5 flex items-center gap-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.bankAccountNameNumberError}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    {t.bankAccountNumberLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={accountNumber}
                    onChange={(e) => {
                      setAccountNumber(e.target.value);
                      setIsPasswordVerified(false);
                      setPasswordError(null);
                    }}
                    placeholder={t.bankAccountNumberPlaceholder}
                    aria-invalid={hasNonDigitsInNumber || isAccountNumberTooShort}
                    className={`w-full px-3.5 py-2.5 text-sm font-mono-tabular rounded-xl border-2 focus:outline-none transition-colors ${
                      hasNonDigitsInNumber || isAccountNumberTooShort
                        ? 'border-red-500 bg-red-50/50 text-red-900 placeholder:text-red-300 focus:border-red-600'
                        : isAccountNumberValid
                        ? 'border-emerald-400 bg-white text-slate-900 focus:border-emerald-600'
                        : 'border-sky-200 bg-white text-slate-900 focus:border-sky-500'
                    }`}
                  />
                  {hasNonDigitsInNumber && (
                    <p
                      role="alert"
                      className="mt-1.5 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5 flex items-center gap-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.bankAccountNumberTextError}</span>
                    </p>
                  )}
                  {isAccountNumberTooShort && (
                    <p
                      role="alert"
                      className="mt-1.5 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5 flex items-center gap-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.bankAccountNumberLengthError}</span>
                    </p>
                  )}
                </div>

                {canVerifyPassword && (
                  <div className="p-4 rounded-xl bg-white border border-sky-200 space-y-3">
                    <label className="block text-xs font-bold text-sky-950">
                      {t.verifyAccountPasswordLabel}
                    </label>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div className="relative flex-1">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="password"
                          autoComplete="current-password"
                          value={passwordInput}
                          onChange={(e) => {
                            setPasswordInput(e.target.value);
                            setIsPasswordVerified(false);
                            setPasswordError(null);
                          }}
                          placeholder={t.confirmPasswordPlaceholder}
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={handleVerifyPassword}
                        disabled={!passwordInput}
                        className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-sky-900 bg-sky-100 hover:bg-sky-200 disabled:bg-slate-100 disabled:text-slate-400 rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>{t.verifyPasswordBtn}</span>
                      </button>
                    </div>

                    {passwordError && (
                      <p
                        role="alert"
                        className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex items-center gap-1.5"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{passwordError}</span>
                      </p>
                    )}

                    {isPasswordVerified && (
                      <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                        <span>{t.passwordVerifiedOk}</span>
                      </p>
                    )}
                  </div>
                )}

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setShowAddForm(false);
                    }}
                    className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors"
                  >
                    {t.cancelBtn}
                  </button>
                  <button
                    type="submit"
                    data-save-guard="true"
                    disabled={!canVerifyPassword || !isPasswordVerified}
                    className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors inline-flex items-center gap-1.5 shadow-xs"
                  >
                    <Check className="w-4 h-4" />
                    <span>{t.confirmSaveBankBtn}</span>
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </div>
    </section>
  );
};
