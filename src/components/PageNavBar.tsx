import React from 'react';
import { ArrowLeft, Home } from 'lucide-react';
import { AppLanguage } from '../types/shop';

interface PageNavBarProps {
  onBack: () => void;
  onGoHome?: () => void;
  language?: AppLanguage;
  compact?: boolean;
  className?: string;
}

const LABELS: Record<AppLanguage, { backOnce: string; goHome: string }> = {
  th: {
    backOnce: 'ย้อนกลับ 1 ครั้ง',
    goHome: 'กลับหน้าหลักของเมนูสินค้า',
  },
  lo: {
    backOnce: 'ຍ້ອນກັບ 1 ຄັ້ງ',
    goHome: 'ກັບໜ້າຫຼັກເມນູສິນຄ້າ',
  },
  en: {
    backOnce: 'Back 1 Step',
    goHome: 'Product Home',
  },
  zh: {
    backOnce: '返回上一步',
    goHome: '返回商品首页',
  },
};

export const PageNavBar: React.FC<PageNavBarProps> = ({
  onBack,
  onGoHome,
  language = 'lo',
  compact = false,
  className = '',
}) => {
  const copy = LABELS[language] || LABELS.lo;
  const homeHandler = onGoHome || onBack;

  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      <button
        type="button"
        onClick={onBack}
        className={`group glass-capsule inline-flex items-center justify-center gap-1.5 font-extrabold text-[#0B3B68] rounded-full transition-all duration-150 whitespace-nowrap shrink-0 active:scale-[0.97] cursor-pointer ${
          compact
            ? 'min-h-[36px] px-3.5 text-[11px] sm:text-xs'
            : 'min-h-[40px] px-4 text-xs sm:text-sm'
        }`}
      >
        <ArrowLeft className="w-3.5 h-3.5 text-[#0284C7] drop-shadow-[0_0_5px_rgba(56,189,248,0.65)] transition-transform group-hover:-translate-x-0.5 shrink-0" />
        <span>{copy.backOnce}</span>
      </button>

      <button
        type="button"
        onClick={homeHandler}
        className={`btn-3d-blue inline-flex items-center justify-center gap-1.5 font-extrabold rounded-full transition-all duration-150 whitespace-nowrap shrink-0 active:scale-[0.97] cursor-pointer ${
          compact
            ? 'min-h-[36px] px-3.5 text-[11px] sm:text-xs'
            : 'min-h-[40px] px-4 text-xs sm:text-sm'
        }`}
      >
        <Home className="w-3.5 h-3.5 drop-shadow-[0_1px_2px_rgba(12,74,110,0.4)] shrink-0" />
        <span>{copy.goHome}</span>
      </button>
    </div>
  );
};
