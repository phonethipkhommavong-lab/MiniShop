import React from 'react';
import { StoreProfile } from '../types/shop';
import { sanitizeImageUrl } from '../utils/safeImage';

interface StoreLogoAvatarProps {
  store: Pick<StoreProfile, 'id' | 'name' | 'logoUrl'>;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const BRAND_PALETTES: Array<{ bg1: string; bg2: string; accent: string; ink: string; shape: number }> = [
  { bg1: '#0369A1', bg2: '#0284C7', accent: '#BAE6FD', ink: '#FFFFFF', shape: 0 },
  { bg1: '#1E3A8A', bg2: '#2563EB', accent: '#BFDBFE', ink: '#FFFFFF', shape: 1 },
  { bg1: '#0F766E', bg2: '#14B8A6', accent: '#CCFBF1', ink: '#FFFFFF', shape: 2 },
  { bg1: '#B45309', bg2: '#F59E0B', accent: '#FEF3C7', ink: '#FFFFFF', shape: 3 },
  { bg1: '#9F1239', bg2: '#E11D48', accent: '#FFE4E6', ink: '#FFFFFF', shape: 4 },
  { bg1: '#4338CA', bg2: '#6366F1', accent: '#E0E7FF', ink: '#FFFFFF', shape: 5 },
  { bg1: '#047857', bg2: '#10B981', accent: '#D1FAE5', ink: '#FFFFFF', shape: 0 },
  { bg1: '#0E7490', bg2: '#06B6D4', accent: '#CFFAFE', ink: '#FFFFFF', shape: 1 },
  { bg1: '#334155', bg2: '#0F172A', accent: '#38BDF8', ink: '#FFFFFF', shape: 2 },
  { bg1: '#C2410C', bg2: '#EA580C', accent: '#FFEDD5', ink: '#FFFFFF', shape: 3 },
  { bg1: '#6D28D9', bg2: '#8B5CF6', accent: '#EDE9FE', ink: '#FFFFFF', shape: 4 },
  { bg1: '#15803D', bg2: '#22C55E', accent: '#DCFCE7', ink: '#FFFFFF', shape: 5 },
  { bg1: '#0C4A6E', bg2: '#0284C7', accent: '#FDE047', ink: '#FFFFFF', shape: 0 },
  { bg1: '#881337', bg2: '#BE123C', accent: '#FECDD3', ink: '#FFFFFF', shape: 1 },
  { bg1: '#115E59', bg2: '#0D9488', accent: '#99F6E4', ink: '#FFFFFF', shape: 2 },
  { bg1: '#1D4ED8', bg2: '#3B82F6', accent: '#DBEAFE', ink: '#FFFFFF', shape: 3 },
  { bg1: '#7C2D12', bg2: '#D97706', accent: '#FDE68A', ink: '#FFFFFF', shape: 4 },
  { bg1: '#1E293B', bg2: '#475569', accent: '#7DD3FC', ink: '#FFFFFF', shape: 5 },
];

function hashStoreKey(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getMonogram(name: string): string {
  const words = name
    .trim()
    .split(/[\s&-]+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0] || ''}${words[1][0] || ''}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || 'MS';
}

const SIZE_CLASS: Record<NonNullable<StoreLogoAvatarProps['size']>, string> = {
  xs: 'w-5 h-5 rounded-md',
  sm: 'w-7 h-7 rounded-lg',
  md: 'w-9 h-9 rounded-xl',
  lg: 'w-12 h-12 rounded-2xl',
};

export const StoreLogoAvatar: React.FC<StoreLogoAvatarProps> = ({
  store,
  size = 'sm',
  className = '',
}) => {
  const safeCustomLogo = store.logoUrl ? sanitizeImageUrl(store.logoUrl, '') : '';
  const sizeCls = SIZE_CLASS[size];

  if (safeCustomLogo) {
    return (
      <div
        className={`ms-logo-box ms-logo-box-store ${sizeCls} p-1 flex items-center justify-center overflow-hidden shrink-0 ${className}`}
      >
        <img
          src={safeCustomLogo}
          alt={store.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain ms-transparent-logo"
        />
      </div>
    );
  }

  const seed = hashStoreKey(`${store.id}|${store.name}`);
  const palette = BRAND_PALETTES[seed % BRAND_PALETTES.length];
  const patternIndex = (seed >> 3) % 6;
  const monogram = getMonogram(store.name);
  const gradId = `st-grad-${seed % 100000}`;

  return (
    <div
      className={`${sizeCls} overflow-hidden shrink-0 shadow-2xs ring-1 ring-black/10 ${className}`}
      title={store.name}
    >
      <svg viewBox="0 0 40 40" className="w-full h-full block" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.bg1} />
            <stop offset="100%" stopColor={palette.bg2} />
          </linearGradient>
        </defs>
        <rect width="40" height="40" fill={`url(#${gradId})`} />

        {/* Unique realistic geometric retail emblem motif per store */}
        {patternIndex === 0 && (
          <>
            <circle cx="34" cy="7" r="10" fill={palette.accent} opacity="0.22" />
            <rect x="4" y="4" width="32" height="32" rx="7" fill="none" stroke={palette.accent} strokeWidth="1.2" opacity="0.55" />
          </>
        )}
        {patternIndex === 1 && (
          <>
            <polygon points="20,3 37,20 20,37 3,20" fill="none" stroke={palette.accent} strokeWidth="1.3" opacity="0.45" />
            <circle cx="8" cy="33" r="8" fill={palette.accent} opacity="0.18" />
          </>
        )}
        {patternIndex === 2 && (
          <>
            <path d="M0 28 Q20 18 40 30 L40 40 L0 40 Z" fill={palette.accent} opacity="0.2" />
            <circle cx="20" cy="20" r="15" fill="none" stroke={palette.accent} strokeWidth="1.2" strokeDasharray="3 2" opacity="0.55" />
          </>
        )}
        {patternIndex === 3 && (
          <>
            <polygon points="20,4 35,12 35,28 20,36 5,28 5,12" fill="none" stroke={palette.accent} strokeWidth="1.3" opacity="0.5" />
            <rect x="27" y="4" width="9" height="9" rx="2" fill={palette.accent} opacity="0.2" />
          </>
        )}
        {patternIndex === 4 && (
          <>
            <path d="M0 10 L40 0 L40 12 L0 22 Z" fill={palette.accent} opacity="0.16" />
            <rect x="5" y="5" width="30" height="30" rx="15" fill="none" stroke={palette.accent} strokeWidth="1.3" opacity="0.5" />
          </>
        )}
        {patternIndex === 5 && (
          <>
            <circle cx="7" cy="7" r="9" fill={palette.accent} opacity="0.2" />
            <circle cx="35" cy="35" r="9" fill={palette.accent} opacity="0.2" />
            <path d="M8 31 H32" stroke={palette.accent} strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
          </>
        )}

        <text
          x="20"
          y="23.5"
          textAnchor="middle"
          fill={palette.ink}
          fontSize="13.5"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, sans-serif"
          letterSpacing="0.5"
        >
          {monogram}
        </text>
      </svg>
    </div>
  );
};
