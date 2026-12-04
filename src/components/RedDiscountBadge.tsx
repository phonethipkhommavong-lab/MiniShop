import React from 'react';

interface RedDiscountBadgeProps {
  discountPercent?: number;
  size?: 'sm' | 'md';
  className?: string;
}

export const RedDiscountBadge: React.FC<RedDiscountBadgeProps> = ({
  discountPercent,
  size = 'sm',
  className = '',
}) => {
  if (!discountPercent || discountPercent <= 0) return null;

  const isMd = size === 'md';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg bg-rose-600 text-white font-bold font-mono-tabular shadow-xs whitespace-nowrap shrink-0 ${
        isMd ? 'px-2.5 py-1 text-xs' : 'px-1.5 py-0.5 text-[10px]'
      } ${className}`}
    >
      <svg
        viewBox="0 0 16 16"
        fill="none"
        className={isMd ? 'w-3.5 h-3.5 shrink-0' : 'w-3 h-3 shrink-0'}
        aria-hidden="true"
      >
        <path
          d="M8.6 1.6a1.4 1.4 0 0 0-1.2 0L2.3 4.2A1.4 1.4 0 0 0 1.5 5.4v5.2a1.4 1.4 0 0 0 .8 1.2l5.1 2.6a1.4 1.4 0 0 0 1.2 0l5.1-2.6a1.4 1.4 0 0 0 .8-1.2V5.4a1.4 1.4 0 0 0-.8-1.2L8.6 1.6Z"
          fill="#FFFFFF"
          fillOpacity="0.22"
        />
        <circle cx="5.7" cy="5.7" r="1.1" fill="#FFFFFF" />
        <circle cx="10.3" cy="10.3" r="1.1" fill="#FFFFFF" />
        <path
          d="M10.8 5.2 5.2 10.8"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <span>-{discountPercent}%</span>
    </span>
  );
};
