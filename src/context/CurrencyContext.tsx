import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppCurrency, AppLanguage } from '../types/shop';

const CURRENCY_STORAGE_KEY = 'minishop_currency_v1';

// Exact store exchange rates defined by owner:
// 1,000 THB = 690,000 LAK  =>  1 THB = 690 LAK
// 1 USD     = 23,000 LAK
// 1 CNY     = 3,400 LAK
export const LAK_PER_THB = 690;
export const LAK_PER_USD = 23000;
export const LAK_PER_CNY = 3400;

export interface CurrencyOption {
  code: AppCurrency;
  symbol: string;
  flag: string;
  rateNote: Record<AppLanguage, string>;
  labels: Record<AppLanguage, string>;
}

export const CURRENCY_OPTIONS: CurrencyOption[] = [
  {
    code: 'LAK',
    symbol: '₭',
    flag: '🇱🇦',
    labels: {
      lo: 'ສະກຸນເງິນກີບ (LAK)',
      th: 'สกุลเงินกีบ (LAK)',
      en: 'Lao Kip (LAK)',
      zh: '老挝基普 (LAK)',
    },
    rateNote: {
      lo: 'ສະກຸນເງິນຫຼັກ (₭)',
      th: 'สกุลเงินหลัก (₭)',
      en: 'Base currency (₭)',
      zh: '基准货币 (₭)',
    },
  },
  {
    code: 'THB',
    symbol: '฿',
    flag: '🇹🇭',
    labels: {
      lo: 'ສະກຸນເງິນບາດ (THB)',
      th: 'สกุลเงินบาท (THB)',
      en: 'Thai Baht (THB)',
      zh: '泰铢 (THB)',
    },
    rateNote: {
      lo: '1,000 ฿ = 690,000 ₭ (690)',
      th: '1,000 ฿ = 690,000 ₭ (690)',
      en: '1,000 ฿ = 690,000 ₭ (690)',
      zh: '1,000 ฿ = 690,000 ₭ (690)',
    },
  },
  {
    code: 'USD',
    symbol: '$',
    flag: '🇺🇸',
    labels: {
      lo: 'ສະກຸນເງິນໂດລາ (USD)',
      th: 'สกุลเงินดอลลาร์ (USD)',
      en: 'US Dollar (USD)',
      zh: '美元 (USD)',
    },
    rateNote: {
      lo: '1 $ = 23,000 ₭',
      th: '1 $ = 23,000 ₭',
      en: '1 $ = 23,000 ₭',
      zh: '1 $ = 23,000 ₭',
    },
  },
  {
    code: 'CNY',
    symbol: '¥',
    flag: '🇨🇳',
    labels: {
      lo: 'ສະກຸນເງິນຢວນ (CNY)',
      th: 'สกุลเงินหยวน (CNY)',
      en: 'Chinese Yuan (CNY)',
      zh: '人民币 (CNY)',
    },
    rateNote: {
      lo: '1 ¥ = 3,400 ₭',
      th: '1 ¥ = 3,400 ₭',
      en: '1 ¥ = 3,400 ₭',
      zh: '1 ¥ = 3,400 ₭',
    },
  },
];

export function formatKipPrice(amountKip: number, currency: AppCurrency): string {
  const safeAmount = Number.isFinite(amountKip) ? amountKip : 0;
  const isNegative = safeAmount < 0;
  const absKip = Math.abs(safeAmount);
  const sign = isNegative ? '-' : '';

  if (currency === 'LAK') {
    return `${sign}₭${Math.round(absKip).toLocaleString('en-US')}`;
  }

  if (currency === 'THB') {
    if (absKip === 0) return '฿0';
    const converted = absKip / LAK_PER_THB;
    const rounded = Math.round(converted * 100) / 100;
    const formatted = Number.isInteger(rounded)
      ? rounded.toLocaleString('en-US')
      : rounded.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
    return `${sign}฿${formatted}`;
  }

  if (currency === 'CNY') {
    if (absKip === 0) return '¥0';
    const converted = absKip / LAK_PER_CNY;
    const rounded = Math.round(converted * 100) / 100;
    const formatted = Number.isInteger(rounded)
      ? rounded.toLocaleString('en-US')
      : rounded.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
    return `${sign}¥${formatted}`;
  }

  // USD (1 USD = 23,000 LAK)
  if (absKip === 0) return '$0.00';
  const converted = absKip / LAK_PER_USD;
  const rounded = Math.round(converted * 100) / 100;
  const formatted = rounded.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}$${formatted}`;
}

interface CurrencyContextValue {
  currency: AppCurrency;
  setCurrency: (next: AppCurrency) => void;
  formatPrice: (amountKip: number) => string;
  currencyOption: CurrencyOption;
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: 'LAK',
  setCurrency: () => {},
  formatPrice: (amountKip) => formatKipPrice(amountKip, 'LAK'),
  currencyOption: CURRENCY_OPTIONS[0],
});

function readStoredCurrency(): AppCurrency {
  try {
    const raw = localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (raw === 'LAK' || raw === 'THB' || raw === 'USD' || raw === 'CNY') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'LAK';
}

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [currency, setCurrencyState] = useState<AppCurrency>(readStoredCurrency);

  useEffect(() => {
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
    } catch {
      // ignore storage errors
    }
  }, [currency]);

  const setCurrency = useCallback((next: AppCurrency) => {
    setCurrencyState(next);
  }, []);

  const formatPrice = useCallback(
    (amountKip: number) => formatKipPrice(amountKip, currency),
    [currency]
  );

  const currencyOption = useMemo(
    () =>
      CURRENCY_OPTIONS.find((opt) => opt.code === currency) ||
      CURRENCY_OPTIONS[0],
    [currency]
  );

  const value = useMemo(
    () => ({
      currency,
      setCurrency,
      formatPrice,
      currencyOption,
    }),
    [currency, setCurrency, formatPrice, currencyOption]
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
};

export function useCurrency(): CurrencyContextValue {
  return useContext(CurrencyContext);
}
