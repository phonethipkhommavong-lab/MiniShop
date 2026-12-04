import React from 'react';

export const PromoCollectionLogo: React.FC<{ className?: string }> = ({
  className = 'h-12 w-12',
}) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="promoTag" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FF5277" />
        <stop offset="1" stopColor="#DC143C" />
      </linearGradient>
    </defs>
    <path
      d="M6.5 12.2A5.7 5.7 0 0 1 12.2 6.5h10.2a4.6 4.6 0 0 1 3.3 1.4l14.6 14.6a4.4 4.4 0 0 1 0 6.2L28.7 40.3a4.4 4.4 0 0 1-6.2 0L7.9 25.7a4.6 4.6 0 0 1-1.4-3.3V12.2Z"
      fill="url(#promoTag)"
    />
    <circle cx="15" cy="15" r="3" fill="#FFFFFF" />
    <circle cx="23.2" cy="22.4" r="2.1" fill="#FFFFFF" />
    <circle cx="30.4" cy="29.6" r="2.1" fill="#FFFFFF" />
    <path
      d="m31.2 21.8-8.8 8.8"
      stroke="#FFFFFF"
      strokeWidth="2.7"
      strokeLinecap="round"
    />
    <path
      d="M38.5 5 39.9 8.2 43 9.5 39.9 10.8 38.5 14 37.2 10.8 34 9.5 37.2 8.2 38.5 5Z"
      fill="#FB7185"
    />
  </svg>
);

export const BestSellerCollectionLogo: React.FC<{ className?: string }> = ({
  className = 'h-12 w-auto',
}) => (
  <img
    src="/assets/aistudio/logo_best_seller_clean.png"
    alt="ສິນຄ້າຍອດຂາຍດີ"
    className={`object-contain select-none ms-transparent-logo ${className}`}
    draggable={false}
  />
);

export const TrendingCollectionLogo: React.FC<{ className?: string }> = ({
  className = 'h-12 w-auto',
}) => (
  <img
    src="/assets/aistudio/logo_trending_clean.png"
    alt="ສິນຄ້າຍອດຮິດ"
    className={`object-contain select-none ms-transparent-logo ${className}`}
    draggable={false}
  />
);

export const NewArrivalCollectionLogo: React.FC<{ className?: string }> = ({
  className = 'h-12 w-auto',
}) => (
  <img
    src="/assets/aistudio/logo_new_arrival_clean.png"
    alt="ສິນຄ້າໃໝ່"
    className={`object-contain select-none ms-transparent-logo ${className}`}
    draggable={false}
  />
);
