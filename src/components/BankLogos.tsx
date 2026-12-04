import React from 'react';
import { AppLanguage, CustomerBankId } from '../types/shop';

export interface CustomerBankOption {
  id: CustomerBankId;
  shortName: string;
  logoUrl: string;
  fullName: Record<AppLanguage, string>;
  accentBg: string;
  accentBorder: string;
}

export const CUSTOMER_BANK_OPTIONS: CustomerBankOption[] = [
  {
    id: 'bcel_one',
    shortName: 'BCEL One',
    logoUrl: '/assets/clean/logo_bank_bcel.png',
    fullName: {
      lo: 'ທະນາຄານການຄ້າຕ່າງປະເທດລາວ (BCEL One)',
      th: 'ธนาคารการค้าต่างประเทศลาว (BCEL One)',
      en: 'BCEL One Bank',
      zh: '老挝外贸银行 (BCEL One)',
    },
    accentBg: 'bg-rose-50',
    accentBorder: 'border-rose-500',
  },
  {
    id: 'ldb',
    shortName: 'LDB',
    logoUrl: '/assets/clean/logo_bank_ldb.png',
    fullName: {
      lo: 'ທະນາຄານພັດທະນາລາວ (LDB)',
      th: 'ธนาคารพัฒนาลาว (LDB)',
      en: 'Lao Development Bank (LDB)',
      zh: '老挝发展银行 (LDB)',
    },
    accentBg: 'bg-sky-50',
    accentBorder: 'border-sky-500',
  },
  {
    id: 'jdb',
    shortName: 'JDB',
    logoUrl: '/assets/clean/logo_bank_jdb.png',
    fullName: {
      lo: 'ທະນາຄານຮ່ວມພັດທະນາ (JDB)',
      th: 'ธนาคารร่วมพัฒนา (JDB)',
      en: 'Joint Development Bank (JDB)',
      zh: '老挝联合发展银行 (JDB)',
    },
    accentBg: 'bg-blue-50',
    accentBorder: 'border-blue-600',
  },
  {
    id: 'indochina',
    shortName: 'INDOCHINA',
    logoUrl: '/assets/clean/logo_bank_indochina.png',
    fullName: {
      lo: 'ທະນາຄານອິນດູຈີນ (INDOCHINA)',
      th: 'ธนาคารอินโดจีน (INDOCHINA)',
      en: 'Indochina Bank',
      zh: '印支银行 (INDOCHINA)',
    },
    accentBg: 'bg-purple-50',
    accentBorder: 'border-purple-600',
  },
];

export const WalletLogo: React.FC<{ className?: string }> = ({
  className = 'w-11 h-11',
}) => (
  <div
    className={`ms-logo-box ms-logo-box-sky ${className} rounded-xl p-1.5 flex items-center justify-center overflow-hidden shrink-0`}
  >
    <img
      src="/assets/clean/logo_wallet.png"
      alt="Payment Wallet Logo"
      referrerPolicy="no-referrer"
      className="w-full h-full object-contain ms-transparent-logo"
    />
  </div>
);

export const BankLogo: React.FC<{
  bankId: CustomerBankId;
  className?: string;
}> = ({ bankId, className = 'w-11 h-11' }) => {
  const bank = CUSTOMER_BANK_OPTIONS.find((b) => b.id === bankId);
  if (!bank) return null;

  return (
    <div
      className={`ms-logo-box ms-logo-box-bank ${className} rounded-xl p-1 flex items-center justify-center overflow-hidden shrink-0`}
    >
      <img
        src={bank.logoUrl}
        alt={bank.shortName}
        className="w-full h-full object-contain ms-transparent-logo"
      />
    </div>
  );
};
