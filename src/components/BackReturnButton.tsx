import React from 'react';
import { CornerUpLeft } from 'lucide-react';

export const BackReturnLogo: React.FC<{ className?: string }> = ({
  className = 'w-5 h-5',
}) => (
  <span
    aria-hidden="true"
    className={`inline-flex items-center justify-center rounded-full bg-gradient-to-br from-[#38BDF8]/25 via-[#BAE6FD]/50 to-white/90 text-[#0284C7] shadow-[inset_0_1px_1px_rgba(255,255,255,0.95)] ${className}`}
  >
    <CornerUpLeft className="w-3.5 h-3.5 stroke-[2.5] drop-shadow-[0_0_5px_rgba(56,189,248,0.65)]" />
  </span>
);

interface BackReturnButtonProps {
  onClick: () => void;
  label: string;
  compact?: boolean;
  className?: string;
}

export const BackReturnButton: React.FC<BackReturnButtonProps> = ({
  onClick,
  label,
  compact = false,
  className = '',
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className={`group glass-capsule inline-flex items-center gap-1 sm:gap-1.5 rounded-full text-[#0B3B68] font-extrabold transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600 focus-visible:outline-offset-2 ${
      compact ? 'min-h-[36px] sm:min-h-[38px] px-2.5 sm:px-3.5 text-xs' : 'min-h-[40px] px-4 text-xs sm:text-sm'
    } ${className}`}
  >
    <CornerUpLeft className="w-3.5 h-3.5 text-[#0284C7] stroke-[2.5] drop-shadow-[0_0_6px_rgba(56,189,248,0.7)] transition-transform duration-150 group-hover:-translate-x-0.5 shrink-0" />
    <span>{label}</span>
  </button>
);
