import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ImagePlus,
  MapPin,
  Package,
  ReceiptText,
  Star,
  Store,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { CreditCardCheckIcon } from './ChatAndPayIcons';
import {
  AppLanguage,
  CartHubTab,
  OrderFulfillmentStage,
  OrderRecord,
  StoreProfile,
} from '../types/shop';
import { TRANSLATIONS } from '../i18n/translations';
import { getCarrierInfoByNameOrId } from '../data/laoShipping';
import { SYSTEM_FEE_PER_ITEM } from '../data/pricing';
import { BankLogo, CUSTOMER_BANK_OPTIONS } from './BankLogos';
import { StoreLogoAvatar } from './StoreLogoAvatar';
import { useCurrency } from '../context/CurrencyContext';
import { ImageLightboxModal } from './ImageLightboxModal';
import { compressImageFileToDataUrl } from '../utils/safeImage';

export function resolveOrderStage(order: OrderRecord): OrderFulfillmentStage {
  if (order.fulfillmentStage) return order.fulfillmentStage;
  if (order.paymentStatus === 'ຍົກເລີກແລ້ວ') return 'cancelled';
  if (order.paymentStatus !== 'ຈ່າຍແລ້ວ') return 'pending_payment';
  if (order.trackingStatus === 'ອໍເດີ້ເຖິງປາຍທາງແລ້ວ') return 'delivered';
  if (order.trackingStatus === 'ກຳລັງຢູ່ໃນການຈັດສົ່ງ') return 'shipping';
  if (
    order.trackingStatus === 'ກຳລັງກຽມອໍເດີ້' ||
    order.trackingStatus === 'ຝາກອໍເດີ້ແລ້ວ'
  ) {
    return 'packing';
  }
  return 'paid';
}

/**
 * Volumetric 3D Glassmorphism step icons for the 5 Cart & Order Tracking menus:
 * 1. ກະຕ່າ (Cart)
 * 2. ການຊຳລະເງິນ (Payment — 3D blue credit card + glossy gold coin)
 * 3. ການແພັກຂອງ (Packing — 3D isometric indigo/purple & white parcel box with tape)
 * 4. ຢູ່ໃນການຈັດສົ່ງ (In Delivery — 3D orange & white scooter delivery rider with speed lines)
 * 5. ປະຫວັດສັ່ງຊື້ (Order History — 3D slate-blue & white receipt)
 */
export const OrderTabLogo: React.FC<{
  tab: CartHubTab;
  active: boolean;
}> = ({ tab, active }) => {
  if (tab === 'cart') {
    return (
      <span
        className={`relative w-11 h-11 rounded-[15px] border backdrop-blur-md flex items-center justify-center transition-all duration-200 group-hover:scale-[1.06] ${
          active
            ? 'bg-gradient-to-br from-[#38BDF8] via-[#0284C7] to-[#1D4ED8] border-white/85 shadow-[0_10px_22px_-4px_rgba(2,132,199,0.6),0_0_16px_-2px_rgba(56,189,248,0.65),inset_0_2px_4px_rgba(255,255,255,0.65)]'
            : 'bg-gradient-to-br from-white/94 via-[#E2F2FF]/88 to-[#BCE0FF]/84 border-white/95 shadow-[0_8px_18px_-4px_rgba(2,132,199,0.34),0_0_14px_-2px_rgba(56,189,248,0.42),inset_0_2px_4px_rgba(255,255,255,0.98)]'
        }`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1.5 top-0.5 h-3 rounded-full bg-gradient-to-b from-white/75 to-transparent"
        />
        <svg
          viewBox="0 0 32 32"
          className={`relative z-10 w-[25px] h-[25px] ${
            active
              ? 'drop-shadow-[0_3px_5px_rgba(7,37,79,0.42)]'
              : 'drop-shadow-[0_3px_5px_rgba(2,132,199,0.38)]'
          }`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="cartBodyActive" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="65%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#BAE6FD" />
            </linearGradient>
            <linearGradient id="cartBodyIdle" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="52%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
          </defs>
          {/* 3D handle */}
          <path
            d="M4.8 7.5H7.8L10.4 18.8C10.6 19.8 11.5 20.5 12.5 20.5H23.2"
            fill="none"
            stroke={active ? '#FFFFFF' : 'url(#cartBodyIdle)'}
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Volumetric filled basket */}
          <path
            d="M8.8 10.6H25.8C26.7 10.6 27.3 11.4 27 12.3L25 18.4C24.7 19.3 23.9 19.9 22.9 19.9H11.8C10.9 19.9 10.1 19.3 9.9 18.4L8.8 10.6Z"
            fill={active ? 'url(#cartBodyActive)' : 'url(#cartBodyIdle)'}
          />
          {/* Glossy basket highlight */}
          <path
            d="M11.6 12.8H24.2"
            stroke="#FFFFFF"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity={active ? '0.85' : '0.52'}
          />
          <path
            d="M13 16.2H22.2"
            stroke={active ? '#0284C7' : '#BAE6FD'}
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity={active ? '0.45' : '0.7'}
          />
          {/* 3D Wheels */}
          <circle cx="12.8" cy="24.2" r="2.2" fill={active ? '#FFFFFF' : '#1E3A8A'} />
          <circle cx="22.4" cy="24.2" r="2.2" fill={active ? '#FFFFFF' : '#1E3A8A'} />
          <circle cx="12.4" cy="23.7" r="0.7" fill={active ? '#38BDF8' : '#7DD3FC'} />
          <circle cx="22" cy="23.7" r="0.7" fill={active ? '#38BDF8' : '#7DD3FC'} />
        </svg>
      </span>
    );
  }

  if (tab === 'payment') {
    return (
      <span
        className={`relative w-11 h-11 rounded-[15px] border backdrop-blur-md flex items-center justify-center transition-all duration-200 group-hover:scale-[1.06] ${
          active
            ? 'bg-gradient-to-br from-[#67E8F9] via-[#0EA5E9] to-[#0284C7] border-white/90 shadow-[0_10px_22px_-4px_rgba(2,132,199,0.56),0_0_16px_-2px_rgba(56,189,248,0.6),inset_0_2px_4px_rgba(255,255,255,0.75)]'
            : 'bg-gradient-to-br from-white/94 via-[#E2F7F6]/90 to-[#BEEBF4]/84 border-white/95 shadow-[0_8px_18px_-4px_rgba(14,165,233,0.34),0_0_14px_-2px_rgba(56,189,248,0.44),inset_0_2px_4px_rgba(255,255,255,0.98)]'
        }`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1.5 top-0.5 h-3 rounded-full bg-gradient-to-b from-white/85 to-transparent"
        />
        {/* Sleek 3D diagonal blue credit card + glossy gold coin (matching uploaded images (1).png) */}
        <svg
          viewBox="0 0 32 32"
          className="relative z-10 w-[26px] h-[26px] drop-shadow-[0_3px_5px_rgba(29,78,216,0.38)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="payCard3d" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="48%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
            <linearGradient id="payStripe3d" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
            <radialGradient id="payCoin3d" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="52%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#D97706" />
            </radialGradient>
          </defs>
          {/* Tilted 3D Blue Credit Card */}
          <g transform="rotate(-38 14.5 14.5)">
            <rect
              x="2.8"
              y="7.2"
              width="23.5"
              height="15.2"
              rx="3.2"
              fill="url(#payCard3d)"
              stroke="#FFFFFF"
              strokeWidth="0.7"
              strokeOpacity="0.65"
            />
            {/* Glossy top sheen */}
            <path d="M5.4 8.6H23.6" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" opacity="0.55" />
            {/* Dark slate magnetic stripe */}
            <rect x="2.8" y="10.2" width="23.5" height="3.1" fill="url(#payStripe3d)" opacity="0.92" />
            {/* White chip rectangle on right */}
            <rect x="20.4" y="15.1" width="4" height="2.4" rx="0.6" fill="#F8FAFC" opacity="0.95" />
            {/* 3 rounded card number dashes */}
            <rect x="5.4" y="16.2" width="3.1" height="1.6" rx="0.8" fill="#1E3A8A" opacity="0.72" />
            <rect x="9.6" y="16.2" width="3.1" height="1.6" rx="0.8" fill="#1E3A8A" opacity="0.72" />
            <rect x="13.8" y="16.2" width="3.1" height="1.6" rx="0.8" fill="#1E3A8A" opacity="0.72" />
          </g>
          {/* Glossy 3D Gold Coin at bottom-right */}
          <circle
            cx="22.4"
            cy="22.2"
            r="6.2"
            fill="url(#payCoin3d)"
            stroke="#FFFBEB"
            strokeWidth="1.15"
          />
          <circle
            cx="22.4"
            cy="22.2"
            r="4.5"
            fill="none"
            stroke="#FEF9C3"
            strokeWidth="0.8"
            opacity="0.75"
          />
          {/* Crisp gold embossed '$' glyph */}
          <path
            d="M22.4 18.8V25.6M24 20.4C24 19.7 23.3 19.3 22.4 19.3C21.5 19.3 20.9 19.7 20.9 20.4C20.9 21.2 21.6 21.5 22.4 21.7C23.3 22 24.1 22.3 24.1 23.2C24.1 24 23.4 24.5 22.4 24.5C21.4 24.5 20.8 24 20.8 23.3"
            fill="none"
            stroke="#B45309"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }

  if (tab === 'packing') {
    return (
      <span
        className={`relative w-11 h-11 rounded-[15px] border backdrop-blur-md flex items-center justify-center transition-all duration-200 group-hover:scale-[1.06] ${
          active
            ? 'bg-gradient-to-br from-[#818CF8] via-[#6366F1] to-[#4338CA] border-white/90 shadow-[0_10px_22px_-4px_rgba(79,70,229,0.56),0_0_16px_-2px_rgba(129,140,248,0.6),inset_0_2px_4px_rgba(255,255,255,0.72)]'
            : 'bg-gradient-to-br from-white/94 via-[#F1EEFF]/90 to-[#DBD0FF]/84 border-white/95 shadow-[0_8px_18px_-4px_rgba(99,102,241,0.34),0_0_14px_-2px_rgba(165,180,252,0.46),inset_0_2px_4px_rgba(255,255,255,0.98)]'
        }`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1.5 top-0.5 h-3 rounded-full bg-gradient-to-b from-white/85 to-transparent"
        />
        {/* Volumetric 3D indigo/purple & white parcel box with tape & shipping label lines (matching uploaded images (2).png) */}
        <svg
          viewBox="0 0 32 32"
          className="relative z-10 w-[26px] h-[26px] drop-shadow-[0_3px_5px_rgba(67,56,202,0.38)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="boxTop3d" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#E0E7FF" />
              <stop offset="100%" stopColor="#C7D2FE" />
            </linearGradient>
            <linearGradient id="boxFront3d" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#A5B4FC" />
              <stop offset="50%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#4338CA" />
            </linearGradient>
            <linearGradient id="boxSide3d" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#312E81" />
            </linearGradient>
            <linearGradient id="boxTape3d" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#DDD6FE" />
            </linearGradient>
          </defs>
          {/* Top face */}
          <path
            d="M5.4 10.6L10.6 5.6H26.6L21.6 10.6H5.4Z"
            fill="url(#boxTop3d)"
            stroke="#4F46E5"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          {/* Right angled side face */}
          <path
            d="M21.6 10.6L26.6 5.6V21.2L21.6 26.4V10.6Z"
            fill="url(#boxSide3d)"
            stroke="#3730A3"
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
          {/* Front face */}
          <rect
            x="5.4"
            y="10.6"
            width="16.2"
            height="15.8"
            rx="1.6"
            fill="url(#boxFront3d)"
            stroke="#E0E7FF"
            strokeWidth="0.8"
          />
          {/* Glossy sealing tape running across top and folding down front flap */}
          <path
            d="M11.6 10.6L16.4 5.6H19.6L14.8 10.6H11.6Z"
            fill="url(#boxTape3d)"
            opacity="0.95"
          />
          <path
            d="M11.6 10.6H15.2V15.4C15.2 15.9 14.8 16.3 14.3 16.3H12.5C12 16.3 11.6 15.9 11.6 15.4V10.6Z"
            fill="url(#boxTape3d)"
            stroke="#C7D2FE"
            strokeWidth="0.7"
          />
          {/* 3 crisp white shipping label lines at bottom-left */}
          <path d="M8.2 19.6H14" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.92" />
          <path d="M8.2 21.9H14" stroke="#E0E7FF" strokeWidth="1.5" strokeLinecap="round" opacity="0.88" />
          <path d="M8.2 24.2H12.6" stroke="#C7D2FE" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
        </svg>
      </span>
    );
  }

  if (tab === 'shipping') {
    return (
      <span
        className={`relative w-11 h-11 rounded-[15px] border backdrop-blur-md flex items-center justify-center transition-all duration-200 group-hover:scale-[1.06] ${
          active
            ? 'bg-gradient-to-br from-[#FB923C] via-[#F97316] to-[#EA580C] border-white/90 shadow-[0_10px_22px_-4px_rgba(234,88,12,0.56),0_0_16px_-2px_rgba(251,146,60,0.6),inset_0_2px_4px_rgba(255,255,255,0.72)]'
            : 'bg-gradient-to-br from-white/94 via-[#FFF1E6]/90 to-[#FFD8BA]/84 border-white/95 shadow-[0_8px_18px_-4px_rgba(249,115,22,0.34),0_0_14px_-2px_rgba(251,146,60,0.44),inset_0_2px_4px_rgba(255,255,255,0.98)]'
        }`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1.5 top-0.5 h-3 rounded-full bg-gradient-to-b from-white/85 to-transparent"
        />
        {/* Modern 3D orange-and-white delivery rider on scooter with speed lines (matching uploaded images (3).png) */}
        <svg
          viewBox="0 0 32 32"
          className="relative z-10 w-[26px] h-[26px] drop-shadow-[0_3px_5px_rgba(194,65,12,0.38)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="scooterOrange3d" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={active ? '#FFFFFF' : '#FDBA74'} />
              <stop offset="48%" stopColor={active ? '#FFEDD5' : '#F97316'} />
              <stop offset="100%" stopColor={active ? '#FED7AA' : '#C2410C'} />
            </linearGradient>
            <linearGradient id="scooterBox3d" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor={active ? '#FED7AA' : '#FFEDD5'} />
            </linearGradient>
          </defs>
          {/* Speed lines on the left */}
          <path
            d="M3.4 11.4H6.8M2.4 13.8H6.4M4 16.2H6.8M2.8 20.6H6.6"
            stroke={active ? '#FFFFFF' : '#FB923C'}
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.88"
          />
          {/* Rear delivery box */}
          <rect
            x="7.6"
            y="10.4"
            width="6.4"
            height="6"
            rx="1.3"
            transform="skewX(-8)"
            fill="url(#scooterBox3d)"
            stroke={active ? '#EA580C' : '#F97316'}
            strokeWidth="0.9"
          />
          {/* Rider helmet */}
          <path
            d="M19.8 5.2C17.8 5.2 16.5 6.6 16.5 8.4C16.5 9.8 17.6 10.9 19.3 11.1L21 10.8C21.3 10.7 21.4 10.2 21.1 10L19.6 9.2V7.6L21.9 8.1C22.4 8.2 22.8 7.8 22.6 7.3C22.1 6 21.1 5.2 19.8 5.2Z"
            fill="url(#scooterOrange3d)"
          />
          {/* Rider torso & arm reaching handlebars */}
          <path
            d="M16.4 11.4C15.1 11.9 14.3 13.6 14.1 15.8C14 16.8 14.7 17.5 15.7 17.5H19.4L18.4 21.2H20.8L22.2 16.7C22.4 15.9 21.9 15.1 21 15L18.2 14.7L19 13.3L22.4 13.9C23 14 23.6 13.6 23.6 13C23.6 12.5 23.2 12.1 22.7 12L19.8 11.4L19 10.8C18.2 10.4 17.1 10.9 16.4 11.4Z"
            fill="url(#scooterOrange3d)"
          />
          {/* Scooter front shield, deck & rear fender */}
          <path
            d="M23.2 11.8L25.4 11.8L24.9 14.4L26.2 18.6C27.5 18.9 28.6 19.6 29.3 20.6L24.2 23.2L23.1 21.9H8.2C8.8 19.3 11.1 17.7 13.8 17.7H17.2L15.9 20.2H22.2L24 16.8L23.2 11.8Z"
            fill="url(#scooterOrange3d)"
          />
          {/* Gloss highlight on fender */}
          <path d="M10.4 19.1H15.2" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" opacity="0.65" />
          {/* Front & rear wheels */}
          <circle
            cx="12.6"
            cy="23.4"
            r="3"
            fill={active ? '#7C2D12' : '#FFFFFF'}
            stroke={active ? '#FFFFFF' : '#C2410C'}
            strokeWidth="2.1"
          />
          <circle
            cx="25.8"
            cy="23.4"
            r="3"
            fill={active ? '#7C2D12' : '#FFFFFF'}
            stroke={active ? '#FFFFFF' : '#C2410C'}
            strokeWidth="2.1"
          />
        </svg>
      </span>
    );
  }

  /* 5. Order History (ປະຫວັດສັ່ງຊື້) — Clean 3D slate-blue and white receipt icon */
  return (
    <span
      className={`relative w-11 h-11 rounded-[15px] border backdrop-blur-md flex items-center justify-center transition-all duration-200 group-hover:scale-[1.06] ${
        active
          ? 'bg-gradient-to-br from-[#475569] via-[#1E3A5F] to-[#0A2540] border-white/85 shadow-[0_10px_22px_-4px_rgba(15,23,42,0.52),0_0_16px_-2px_rgba(100,116,139,0.55),inset_0_2px_4px_rgba(255,255,255,0.5)]'
          : 'bg-gradient-to-br from-white/94 via-[#EFF4FA]/90 to-[#D3E0EE]/84 border-white/95 shadow-[0_8px_18px_-4px_rgba(51,65,85,0.28),0_0_14px_-2px_rgba(148,163,184,0.4),inset_0_2px_4px_rgba(255,255,255,0.98)]'
      }`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1.5 top-0.5 h-3 rounded-full bg-gradient-to-b from-white/85 to-transparent"
      />
      <svg
        viewBox="0 0 32 32"
        className="relative z-10 w-[24px] h-[24px] drop-shadow-[0_3px_5px_rgba(15,23,42,0.32)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="histBack3d" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id="histFront3d" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={active ? '#FFFFFF' : '#64748B'} />
            <stop offset="55%" stopColor={active ? '#E2E8F0' : '#334155'} />
            <stop offset="100%" stopColor={active ? '#CBD5E1' : '#0F172A'} />
          </linearGradient>
        </defs>
        {/* Offset shadow layer for 3D depth */}
        <path
          d="M10.4 4.8H22.2L24.6 7.2V24.6L22.1 23L19.6 24.6L17.1 23L14.6 24.6L10.4 23V4.8Z"
          fill="url(#histBack3d)"
          opacity="0.48"
        />
        {/* Main glossy receipt sheet */}
        <path
          d="M7.6 6.2H19.4L22.4 9.2V26.4L19.9 24.8L17.4 26.4L14.9 24.8L12.4 26.4L7.6 24.8V6.2Z"
          fill="url(#histFront3d)"
        />
        {/* Folded white corner */}
        <path d="M19.4 6.2V8.6C19.4 9 19.7 9.2 20.1 9.2H22.4L19.4 6.2Z" fill={active ? '#94A3B8' : '#E2E8F0'} />
        {/* Crisp receipt lines */}
        <path
          d="M10.8 12.2H19"
          stroke={active ? '#1E3A5F' : '#FFFFFF'}
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M10.8 16H16.8"
          stroke={active ? '#475569' : '#CBD5E1'}
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        {/* Checkmark confirmation */}
        <path
          d="M10.8 20.1L12.7 21.9L16.8 18.2"
          fill="none"
          stroke={active ? '#0284C7' : '#38BDF8'}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
};

/**
 * Small crisp black delivery motorcycle logo facing right along the order progress line
 */
const BlackMotorcycleIcon: React.FC<{ className?: string; moving?: boolean }> = ({
  className = 'w-5 h-5',
  moving = false,
}) => (
  <svg
    viewBox="0 0 36 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {moving && (
      <g stroke="#111827" strokeWidth="1.4" strokeLinecap="round" opacity="0.6">
        <path d="M1.2 9.2H5.2" />
        <path d="M2.2 12.6H5.8" />
      </g>
    )}
    {/* Rear parcel box */}
    <rect x="6.8" y="6.4" width="7.2" height="5.8" rx="1.2" fill="#111827" />
    <path
      d="M8.4 8.5H12.4"
      stroke="#FFFFFF"
      strokeWidth="1"
      strokeLinecap="round"
      opacity="0.88"
    />
    {/* Rider helmet */}
    <circle cx="20.6" cy="4.8" r="2.6" fill="#111827" />
    <path
      d="M21.4 4.2H23.1"
      stroke="#FFFFFF"
      strokeWidth="0.95"
      strokeLinecap="round"
    />
    {/* Rider body & arm */}
    <path
      d="M16.8 12.6C16.9 9.8 18.2 8 20.4 8.2L24.5 9.8C25.2 10.1 25.4 10.9 25 11.4C24.6 11.9 23.9 12 23.3 11.7L20.5 10.7L19.8 12.8H22.2C22.9 12.8 23.4 13.4 23.3 14.1L22.5 17.2H20.3L20.8 14.8H17.8C17.1 14.8 16.7 14 16.8 12.6Z"
      fill="#111827"
    />
    {/* Motorcycle body, handlebars & fenders */}
    <path
      d="M24.8 8.4H27.2L26.5 11.4L28.8 15.2C29.8 15.4 30.8 16 31.4 16.9L26.9 18.4L25.4 16.9H8.8C9.6 14.6 11.6 13.4 14 13.4H17.6L16.8 15.6H24.1L25.6 12.4L24.8 8.4Z"
      fill="#111827"
    />
    {/* Rear wheel */}
    <circle cx="12.2" cy="18.2" r="3.4" fill="#111827" />
    <circle cx="12.2" cy="18.2" r="1.4" fill="#FFFFFF" />
    {/* Front wheel */}
    <circle cx="28.2" cy="18.2" r="3.4" fill="#111827" />
    <circle cx="28.2" cy="18.2" r="1.4" fill="#FFFFFF" />
  </svg>
);

interface OrderMotorcycleProgressBarProps {
  stage: OrderFulfillmentStage;
  language: AppLanguage;
  orderId?: string;
  extraActiveCount?: number;
  compact?: boolean;
  onClick?: () => void;
}

/**
 * Live Order Progress Line with Small Black Motorcycle Logo
 * Tracks: Payment -> Packing -> In Delivery -> Order History
 * Automatically HIDES once order is completed (delivered / cancelled in Order History).
 */
export const OrderMotorcycleProgressBar: React.FC<
  OrderMotorcycleProgressBarProps
> = ({
  stage,
  language,
  orderId,
  extraActiveCount = 0,
  compact = false,
  onClick,
}) => {
  // Disappear automatically when moved to Order History (delivered or cancelled)
  if (stage === 'delivered' || stage === 'cancelled') {
    return null;
  }

  const t = TRANSLATIONS[language];

  const stageMeta: Record<
    Exclude<OrderFulfillmentStage, 'delivered' | 'cancelled'>,
    {
      percent: number;
      stepIdx: number;
      barGradient: string;
      statusLabel: string;
      moving: boolean;
    }
  > = {
    pending_payment: {
      percent: 7,
      stepIdx: 0,
      barGradient: 'linear-gradient(90deg, #F59E0B 0%, #38BDF8 100%)',
      statusLabel: t.statusPendingPayment,
      moving: false,
    },
    paid: {
      percent: 21,
      stepIdx: 0,
      barGradient: 'linear-gradient(90deg, #10B981 0%, #0EA5E9 100%)',
      statusLabel: t.statusPaidSuccess,
      moving: true,
    },
    packing: {
      percent: 48,
      stepIdx: 1,
      barGradient: 'linear-gradient(90deg, #0EA5E9 0%, #6366F1 100%)',
      statusLabel: t.statusPackingSub,
      moving: true,
    },
    shipping: {
      percent: 78,
      stepIdx: 2,
      barGradient: 'linear-gradient(90deg, #0EA5E9 0%, #6366F1 48%, #F97316 100%)',
      statusLabel: t.statusInDelivery,
      moving: true,
    },
  };

  const meta = stageMeta[stage];
  const steps = [
    { id: 'payment', label: t.tabPayment, pos: 0 },
    { id: 'packing', label: t.tabPacking, pos: 33.33 },
    { id: 'shipping', label: t.tabShipping, pos: 66.66 },
    { id: 'history', label: t.tabHistory, pos: 100 },
  ];

  const innerContent = (
    <div
      className={
        compact
          ? 'px-3 py-2.5 bg-gradient-to-r from-[#F4FAFF] via-[#EEF7FF] to-[#F8FCFF] border-b border-sky-100'
          : 'rounded-2xl px-3.5 py-2.5 bg-white/85 border border-sky-200/80 shadow-[0_6px_18px_-10px_rgba(2,132,199,0.28)]'
      }
    >
      {/* Top micro header */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse shrink-0" />
          <span className="text-[10.5px] sm:text-[11px] font-extrabold text-[#0A2540] truncate">
            {orderId ? `#${orderId} · ` : ''}
            {meta.statusLabel}
          </span>
          {extraActiveCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[9.5px] font-extrabold font-mono-tabular shrink-0">
              +{extraActiveCount}
            </span>
          )}
        </div>
        <span className="text-[10px] font-extrabold font-mono-tabular text-sky-700 shrink-0">
          {meta.percent}%
        </span>
      </div>

      {/* Progress Track + Small Black Motorcycle Logo */}
      <div className="relative pt-4 pb-1 mx-2">
        {/* Track background */}
        <div className="relative h-1.5 rounded-full bg-slate-200/90">
          {/* Animated filled line */}
          <div
            className="absolute inset-y-0 left-0 rounded-full transition-all duration-700 ease-out"
            style={{
              width: `${meta.percent}%`,
              background: meta.barGradient,
            }}
          />

          {/* 4 milestone dots along the track */}
          {steps.map((s, idx) => {
            const reached = idx <= meta.stepIdx;
            return (
              <span
                key={s.id}
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border-2 transition-colors duration-300 ${
                  reached
                    ? 'bg-sky-600 border-white shadow-[0_0_0_2px_rgba(14,165,233,0.25)]'
                    : 'bg-white border-slate-300'
                }`}
                style={{ left: `${s.pos}%` }}
              />
            );
          })}

          {/* Small Black Motorcycle Icon riding along the line */}
          <div
            className="absolute -top-[18px] -translate-x-1/2 transition-all duration-700 ease-out z-10 pointer-events-none"
            style={{ left: `${meta.percent}%` }}
          >
            <div
              className={`moto-rider-pill inline-flex items-center justify-center px-1.5 py-0.5 rounded-full bg-white border border-slate-900/20 shadow-[0_3px_8px_rgba(15,23,42,0.22)] ${
                meta.moving ? 'animate-moto-ride' : ''
              }`}
            >
              <BlackMotorcycleIcon className="w-[22px] h-[15px]" moving={meta.moving} />
            </div>
          </div>
        </div>
      </div>

      {/* Step labels underneath */}
      <div className="grid grid-cols-4 gap-1 mt-1.5">
        {steps.map((s, idx) => {
          const isCurrent = idx === meta.stepIdx;
          const isPassed = idx < meta.stepIdx;
          return (
            <span
              key={`lbl-${s.id}`}
              className={`text-[9.5px] sm:text-[10px] leading-tight truncate ${
                idx === 0
                  ? 'text-left'
                  : idx === 3
                  ? 'text-right'
                  : 'text-center'
              } ${
                isCurrent
                  ? 'font-extrabold text-[#0A2540]'
                  : isPassed
                  ? 'font-bold text-sky-700'
                  : 'font-medium text-slate-400'
              }`}
            >
              {s.label}
            </span>
          );
        })}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full text-left block hover:brightness-[0.99] active:scale-[0.995] transition-all cursor-pointer"
      >
        {innerContent}
      </button>
    );
  }

  return innerContent;
};

interface CartHubTabsBarProps {
  activeTab: CartHubTab;
  onChangeTab: (tab: CartHubTab) => void;
  language: AppLanguage;
  counts: Record<CartHubTab, number>;
  orders?: OrderRecord[];
}

export const CartHubTabsBar: React.FC<CartHubTabsBarProps> = ({
  activeTab,
  onChangeTab,
  language,
  counts,
  orders = [],
}) => {
  const t = TRANSLATIONS[language];
  const tabs: Array<{ id: CartHubTab; label: string }> = [
    { id: 'cart', label: t.tabCart },
    { id: 'payment', label: t.tabPayment },
    { id: 'packing', label: t.tabPacking },
    { id: 'shipping', label: t.tabShipping },
    { id: 'history', label: t.tabHistory },
  ];

  // Live active orders (Payment -> Packing -> Shipping). Disappears automatically once all orders reach Order History!
  const featuredActiveOrder = useMemo(() => {
    const inProgress = orders
      .map((order) => ({ order, stage: resolveOrderStage(order) }))
      .filter(
        ({ stage }) =>
          stage === 'pending_payment' ||
          stage === 'paid' ||
          stage === 'packing' ||
          stage === 'shipping'
      );

    if (inProgress.length === 0) return null;

    // If user is currently viewing a specific active tab, prioritize an order in that tab
    const tabMatch = inProgress.find(({ stage }) => {
      if (activeTab === 'payment') {
        return stage === 'pending_payment' || stage === 'paid';
      }
      if (activeTab === 'packing') return stage === 'packing';
      if (activeTab === 'shipping') return stage === 'shipping';
      return false;
    });

    const chosen = tabMatch || inProgress[0];
    const targetTab: CartHubTab =
      chosen.stage === 'shipping'
        ? 'shipping'
        : chosen.stage === 'packing'
        ? 'packing'
        : 'payment';

    return {
      order: chosen.order,
      stage: chosen.stage,
      targetTab,
      extraCount: Math.max(0, inProgress.length - 1),
    };
  }, [orders, activeTab]);

  return (
    <div
      className="px-2 sm:px-4 py-3 bg-transparent shrink-0 space-y-2.5"
      role="tablist"
      aria-label="Cart and order tracking navigation"
    >
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const badgeCount = counts[tab.id] || 0;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChangeTab(tab.id)}
              className={`group relative flex flex-col items-center justify-start gap-1.5 py-2.5 px-1.5 rounded-2xl transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-b from-[#EAF6FF]/95 via-[#DEF1FF]/90 to-[#CEE9FF]/86 border border-white/95 shadow-[0_10px_24px_-10px_rgba(2,132,199,0.42),inset_0_1.5px_2px_rgba(255,255,255,1)]'
                  : 'border border-transparent hover:bg-white/60 hover:border-white/85 hover:shadow-[0_6px_16px_-8px_rgba(7,37,79,0.18)]'
              }`}
            >
              <div className="relative">
                <OrderTabLogo tab={tab.id} active={isActive} />
                {badgeCount > 0 && (
                  <span
                    key={`${tab.id}-${badgeCount}`}
                    className={`absolute -top-1.5 -right-2 min-w-[20px] h-[20px] px-1 rounded-full text-[10px] font-extrabold font-mono-tabular flex items-center justify-center animate-cart-pop ${
                      tab.id === 'shipping'
                        ? 'bg-gradient-to-b from-[#FB923C] to-[#EA580C] text-white border border-white/85 shadow-[0_4px_10px_rgba(234,88,12,0.55)]'
                        : tab.id === 'history'
                        ? 'badge-3d-green text-white'
                        : 'badge-3d-red'
                    }`}
                  >
                    {badgeCount > 99 ? '99+' : badgeCount}
                  </span>
                )}
              </div>
              <span
                className={`text-[10.5px] sm:text-xs leading-tight text-center font-extrabold line-clamp-2 ${
                  isActive ? 'text-[#0A2540]' : 'text-[#3C5675] group-hover:text-[#0A2540]'
                }`}
              >
                {tab.label}
              </span>
              {isActive && (
                <span className="w-7 h-[3px] rounded-full bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] shadow-[0_0_8px_rgba(14,165,233,0.7)] mt-0.5" />
              )}
            </button>
          );
        })}
      </div>

      {/* Live Order Progress Line with Small Black Motorcycle (Hidden automatically when in Order History or no active orders) */}
      {featuredActiveOrder && activeTab !== 'history' && (
        <OrderMotorcycleProgressBar
          stage={featuredActiveOrder.stage}
          language={language}
          orderId={featuredActiveOrder.order.orderId}
          extraActiveCount={featuredActiveOrder.extraCount}
          onClick={() => onChangeTab(featuredActiveOrder.targetTab)}
        />
      )}
    </div>
  );
};

interface OrderStatusBadgeProps {
  stage: OrderFulfillmentStage;
  language: AppLanguage;
  paymentApprovalState?: 'waiting' | 'approved' | 'rejected';
}

/**
 * Mandatory Color-Coded Status Badges:
 * 1. pending_payment -> Yellow (รอการชำระ) or Rose-Red if rejected (ยังไม่ได้รับยอด)
 * 2. paid / packing  -> Green (ชำระสำเร็จ) [+ packing sub-tag when packing]
 * 3. shipping        -> Orange (อยู่ในการจัดส่ง)
 * 4. delivered       -> Green (การจัดส่งสำเร็จ)
 */
const OrderStatusBadge: React.FC<OrderStatusBadgeProps> = ({
  stage,
  language,
  paymentApprovalState,
}) => {
  const t = TRANSLATIONS[language];

  if (stage === 'pending_payment') {
    if (paymentApprovalState === 'rejected') {
      const notReceivedText =
        language === 'th'
          ? 'ยังไม่ได้รับยอด'
          : language === 'en'
          ? 'Not Received'
          : language === 'zh'
          ? '未收到款'
          : 'ຍັງບໍ່ໄດ້ຮັບຍອດ';
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300 shrink-0">
          <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
          <span>{notReceivedText}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300 shrink-0">
        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
        <span>{t.statusPendingPayment}</span>
      </span>
    );
  }

  if (stage === 'paid') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 shrink-0">
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        <span>{t.statusPaidSuccess}</span>
      </span>
    );
  }

  if (stage === 'packing') {
    return (
      <div className="inline-flex flex-wrap items-center justify-end gap-1">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>{t.statusPaidSuccess}</span>
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200 shrink-0">
          <Package className="w-3 h-3 shrink-0" />
          <span>{t.statusPackingSub}</span>
        </span>
      </div>
    );
  }

  if (stage === 'shipping') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-100 text-orange-800 border border-orange-300 shrink-0">
        <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
        <span>{t.statusInDelivery}</span>
      </span>
    );
  }

  if (stage === 'cancelled') {
    const cancelText =
      language === 'th'
        ? 'ยกเลิกแล้ว'
        : language === 'en'
        ? 'Cancelled'
        : language === 'zh'
        ? '已取消'
        : 'ຍົກເລີກແລ້ວ';
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300 shrink-0">
        <X className="w-3.5 h-3.5 text-rose-600 shrink-0" />
        <span>{cancelText}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 shrink-0">
      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
      <span>{t.statusDeliveredSuccess}</span>
    </span>
  );
};

interface CartOrderStatusPanelsProps {
  activeTab: Exclude<CartHubTab, 'cart'>;
  orders: OrderRecord[];
  stores?: StoreProfile[];
  language: AppLanguage;
  onResumePendingOrder: (orderId: string) => void;
  onCancelPendingOrder: (orderId: string) => void;
  onConfirmOrderReceived: (orderId: string) => void;
  onSubmitOrderReview: (
    orderId: string,
    rating: number,
    comment: string,
    photos?: string[]
  ) => void;
  onOpenReceipt: (order: OrderRecord) => void;
  onGoToCart: () => void;
}

export const CartOrderStatusPanels: React.FC<CartOrderStatusPanelsProps> = ({
  activeTab,
  orders,
  stores = [],
  language,
  onResumePendingOrder,
  onCancelPendingOrder,
  onConfirmOrderReceived,
  onSubmitOrderReview,
  onOpenReceipt,
  onGoToCart,
}) => {
  const t = TRANSLATIONS[language];
  const { formatPrice } = useCurrency();
  const [expandedOrderIds, setExpandedOrderIds] = useState<Record<string, boolean>>({});
  const [expandedStoreKeys, setExpandedStoreKeys] = useState<Record<string, boolean>>({});
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [proofLightbox, setProofLightbox] = useState<{
    url: string;
    caption: string;
    subcaption?: string;
  } | null>(null);

  // Product Review Modal state (rating + comment + up to 3 photos, locked after submission)
  const [reviewModalOrder, setReviewModalOrder] = useState<OrderRecord | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [reviewPhotos, setReviewPhotos] = useState<string[]>([]);
  const [reviewPhotoError, setReviewPhotoError] = useState<string | null>(null);
  const [isUploadingReviewPhoto, setIsUploadingReviewPhoto] = useState(false);

  const reviewLabels = useMemo(() => {
    if (language === 'th') {
      return {
        reviewBtn: 'รีวิวสินค้า',
        reviewedLockedBtn: 'รีวิวสำเร็จแล้ว',
        modalTitle: 'รีวิวสินค้า',
        ratingLabel: 'ให้คะแนนสินค้า',
        commentLabel: 'เขียนความคิดเห็น / รีวิวสินค้า',
        commentPlaceholder: 'บอกเล่าความประทับใจ คุณภาพสินค้า หรือการบริการ...',
        photoLabel: 'อัปโหลดรูปภาพสินค้า (สูงสุด 3 รูป)',
        addPhotoBtn: 'เพิ่มรูปภาพ',
        uploading: 'กำลังอัปโหลด...',
        submitBtn: 'ส่งรีวิวสินค้า',
        cancelBtn: 'ยกเลิก',
        proofSectionTitle: 'หลักฐานก่อนจัดส่ง & การจัดส่งสินค้า (กดเพื่อดูรูปขยาย)',
        packingProofLabel: 'หลักฐานก่อนการจัดส่ง / แพ็คสินค้า',
        shippingBillProofLabel: 'รูปภาพบิล / หลักฐานจากขนส่ง',
        deliveryProofLabel: 'หลักฐานการจัดส่งถึงมือลูกค้า',
        tapToViewPhoto: 'กดดูรูปภาพ',
        ordersCountLabel: (n: number) => `${n} ออเดอร์`,
        viewStoreDetails: 'ดูรายละเอียด',
        hideStoreDetails: 'ซ่อน',
        billRoundLabel: (idx: number) => `รอบการชำระ / บิลที่ ${idx}`,
        tapToViewDetails: 'แตะเพื่อดูรายละเอียดคำสั่งซื้อและบิล',
        defaultStoreName: 'ร้านค้า Mini Shop',
      };
    }
    if (language === 'en') {
      return {
        reviewBtn: 'Review Product',
        reviewedLockedBtn: 'Reviewed',
        modalTitle: 'Product Review',
        ratingLabel: 'Rate this product',
        commentLabel: 'Write your review',
        commentPlaceholder: 'Share product quality, packaging, or delivery experience...',
        photoLabel: 'Upload product photos (max 3)',
        addPhotoBtn: 'Add Photo',
        uploading: 'Uploading...',
        submitBtn: 'Submit Review',
        cancelBtn: 'Cancel',
        proofSectionTitle: 'Pre-Shipping & Delivery Evidence Photos (Tap to zoom)',
        packingProofLabel: 'Pre-Shipping / Packing Evidence',
        shippingBillProofLabel: 'Shipping Bill / Carrier Evidence',
        deliveryProofLabel: 'Delivery Evidence',
        tapToViewPhoto: 'Tap to view',
        ordersCountLabel: (n: number) => `${n} orders`,
        viewStoreDetails: 'Details',
        hideStoreDetails: 'Hide',
        billRoundLabel: (idx: number) => `Bill / Payment #${idx}`,
        tapToViewDetails: 'Tap to view order & bill details',
        defaultStoreName: 'Mini Shop Store',
      };
    }
    if (language === 'zh') {
      return {
        reviewBtn: '评价商品',
        reviewedLockedBtn: '已评价',
        modalTitle: '商品评价',
        ratingLabel: '商品评分',
        commentLabel: '评价内容',
        commentPlaceholder: '分享商品质量、包装或配送体验...',
        photoLabel: '上传商品照片（最多3张）',
        addPhotoBtn: '添加图片',
        uploading: '上传中...',
        submitBtn: '提交评价',
        cancelBtn: '取消',
        proofSectionTitle: '发货前及送达凭证照片（点击放大查看）',
        packingProofLabel: '发货前 / 打包凭证',
        shippingBillProofLabel: '物流单据 / 发货凭证',
        deliveryProofLabel: '送达凭证',
        tapToViewPhoto: '点击查看',
        ordersCountLabel: (n: number) => `${n} 笔订单`,
        viewStoreDetails: '查看详情',
        hideStoreDetails: '收起',
        billRoundLabel: (idx: number) => `账单 / 付款批次 #${idx}`,
        tapToViewDetails: '点击查看各账单详情',
        defaultStoreName: 'Mini Shop 店铺',
      };
    }
    return {
      reviewBtn: 'ຣີວິວສິນຄ້າ',
      reviewedLockedBtn: 'ຣີວິວສຳເລັດແລ້ວ',
      modalTitle: 'ຣີວິວສິນຄ້າ',
      ratingLabel: 'ໃຫ້ຄະແນນສິນຄ້າ',
      commentLabel: 'ຂຽນຄອມເມັ້ນ / ຄວາມຄິດເຫັນ',
      commentPlaceholder: 'ບອກເລົ່າຄວາມປະທັບໃຈ ຄຸນນະພາບສິນຄ້າ ຫຼື ການບໍລິການ...',
      photoLabel: 'ອັບໂຫຼດຮູບພາບສິນຄ້າ (ສູງສຸດ 3 ຮູບ)',
      addPhotoBtn: 'ເພີ່ມຮູບພາບ',
      uploading: 'ກຳລັງອັບໂຫຼດ...',
      submitBtn: 'ສົ່ງຣີວິວສິນຄ້າ',
      cancelBtn: 'ຍົກເລີກ',
      proofSectionTitle: 'ຫຼັກຖານກ່ອນຈັດສົ່ງ & ການຈັດສົ່ງສິນຄ້າ (ກົດເພື່ອເບິ່ງຮູບຂະຫຍາຍ)',
      packingProofLabel: 'ຫຼັກຖານກ່ອນຈັດສົ່ງ / ແພັກສິນຄ້າ',
      shippingBillProofLabel: 'ຮູບພາບບິນ / ຫຼັກຖານຈາກຂົນສົ່ງ',
      deliveryProofLabel: 'ຫຼັກຖານການຈັດສົ່ງເຖິງມືລູກຄ້າ',
      tapToViewPhoto: 'ກົດເບິ່ງຮູບ',
      ordersCountLabel: (n: number) => `${n} ອໍເດີ້`,
      viewStoreDetails: 'ເບິ່ງລາຍລະອຽດ',
      hideStoreDetails: 'ຊ່ອນ',
      billRoundLabel: (idx: number) => `ຮອບຊຳລະ / ບິນທີ ${idx}`,
      tapToViewDetails: 'ກົດເພື່ອເບິ່ງລາຍລະອຽດຄຳສັ່ງຊື້ ແລະ ບິນ',
      defaultStoreName: 'ຮ້ານຄ້າ Mini Shop',
    };
  }, [language]);

  const openReviewModal = (order: OrderRecord) => {
    if (order.review) return; // Strictly locked if already reviewed
    setReviewModalOrder(order);
    setReviewRating(5);
    setReviewComment('');
    setReviewPhotos([]);
    setReviewPhotoError(null);
  };

  const handleUploadReviewPhotos = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    const remainingSlots = Math.max(0, 3 - reviewPhotos.length);
    if (remainingSlots <= 0) return;

    setIsUploadingReviewPhoto(true);
    setReviewPhotoError(null);
    try {
      const nextUrls: string[] = [];
      for (const file of files.slice(0, remainingSlots)) {
        const compressed = await compressImageFileToDataUrl(file, 960, 0.82);
        nextUrls.push(compressed);
      }
      setReviewPhotos((prev) => [...prev, ...nextUrls].slice(0, 3));
    } catch {
      setReviewPhotoError(
        language === 'th'
          ? 'ไม่สามารถอัปโหลดรูปภาพได้ กรุณาเลือกไฟล์รูปภาพอื่น'
          : 'ບໍ່ສາມາດອັບໂຫຼດຮູບພາບໄດ້ ກະລຸນາເລືອກໄຟລ໌ອື່ນ'
      );
    } finally {
      setIsUploadingReviewPhoto(false);
    }
  };

  const handleConfirmSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewModalOrder || reviewModalOrder.review) return;
    const trimmed = reviewComment.trim();
    if (reviewRating <= 0 && !trimmed && reviewPhotos.length === 0) return;
    onSubmitOrderReview(
      reviewModalOrder.orderId,
      reviewRating,
      trimmed,
      reviewPhotos.length > 0 ? reviewPhotos : undefined
    );
    setReviewModalOrder(null);
    setReviewComment('');
    setReviewPhotos([]);
  };

  useEffect(() => {
    if (activeTab !== 'payment') return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [activeTab]);

  const displayedOrders = useMemo(() => {
    return orders.filter((order) => {
      const st = resolveOrderStage(order);
      if (activeTab === 'payment') {
        return st === 'pending_payment' || st === 'paid';
      }
      if (activeTab === 'packing') return st === 'packing';
      if (activeTab === 'shipping') return st === 'shipping';
      return st === 'delivered' || st === 'cancelled';
    });
  }, [orders, activeTab]);

  // Group active tracking orders by Store:
  // - Same store -> grouped together under one Store card (expandable to show each payment round / bill)
  // - Different stores -> separated clearly by store with compact Order ID + Progress bar summary
  const groupedStoreOrders = useMemo(() => {
    if (activeTab === 'history') return [];
    const groups: Array<{
      storeKey: string;
      storeName: string;
      storeProfile: StoreProfile | null;
      orders: OrderRecord[];
    }> = [];
    const byKey = new Map<string, (typeof groups)[number]>();

    for (const order of displayedOrders) {
      const rawStoreId =
        order.gameTopUpMeta?.storeId ||
        order.items.find((i) => i.storeId)?.storeId ||
        '';
      const rawStoreName =
        order.gameTopUpMeta?.storeName ||
        order.items.find((i) => i.storeName)?.storeName ||
        '';
      const matchedStore =
        stores.find((s) => rawStoreId && s.id === rawStoreId) ||
        stores.find(
          (s) =>
            rawStoreName &&
            s.name.trim().toLowerCase() === rawStoreName.trim().toLowerCase()
        ) ||
        null;

      const storeName =
        matchedStore?.name || rawStoreName || reviewLabels.defaultStoreName;
      const storeKey =
        matchedStore?.id ||
        rawStoreId ||
        `name:${storeName.trim().toLowerCase()}`;

      let group = byKey.get(storeKey);
      if (!group) {
        group = {
          storeKey,
          storeName,
          storeProfile: matchedStore,
          orders: [],
        };
        byKey.set(storeKey, group);
        groups.push(group);
      }
      group.orders.push(order);
    }
    return groups;
  }, [activeTab, displayedOrders, stores, reviewLabels.defaultStoreName]);

  const toggleExpanded = (orderId: string) => {
    setExpandedOrderIds((prev) => ({
      ...prev,
      [orderId]: !prev[orderId],
    }));
  };

  const toggleStoreGroup = (storeKey: string) => {
    setExpandedStoreKeys((prev) => ({
      ...prev,
      [storeKey]: !prev[storeKey],
    }));
  };

  const emptyLabel =
    activeTab === 'payment'
      ? t.emptyPaymentTab
      : activeTab === 'packing'
      ? t.emptyPackingTab
      : activeTab === 'shipping'
      ? t.emptyShippingTab
      : t.emptyHistoryTab;

  const renderOrderDetailCard = (order: OrderRecord, billRoundIndex?: number) => {
    const stage = resolveOrderStage(order);
            const carrierInfo = getCarrierInfoByNameOrId(
              order.carrierId,
              order.shippingBranch
            );
            const bankInfo = CUSTOMER_BANK_OPTIONS.find(
              (b) => b.id === order.paymentMethod
            );
            const isExpanded = Boolean(expandedOrderIds[order.orderId]);
            const totalUnits = order.items.reduce(
              (sum, item) => sum + item.quantity,
              0
            );
            const computedSystemFee =
              typeof order.systemFee === 'number'
                ? order.systemFee
                : totalUnits * SYSTEM_FEE_PER_ITEM;
            const fullAddress = [
              order.province,
              order.district,
              order.branchName || order.addressDetail,
            ]
              .filter(Boolean)
              .join(' · ');

            const isReviewed = Boolean(order.review);

            return (
              <div
                key={order.orderId}
                className="rounded-2xl border border-sky-200 bg-white overflow-hidden shadow-xs"
              >
                {/* Row Header: Bill ID + Time + Mandatory Color Status Badge */}
                <div className="px-3 py-2.5 bg-[#F8FCFF] border-b border-sky-100 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {typeof billRoundIndex === 'number' && (
                        <span className="px-2 py-0.5 rounded-full bg-sky-100 border border-sky-200 text-[10px] font-extrabold text-sky-800">
                          {reviewLabels.billRoundLabel(billRoundIndex)}
                        </span>
                      )}
                      <span className="font-mono-tabular text-xs font-extrabold text-sky-950">
                        #{order.orderId}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono-tabular">
                        · {totalUnits} {t.itemsUnit}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3 text-sky-500 shrink-0" />
                      <span>{order.paidAt || order.orderDate}</span>
                    </p>
                  </div>

                  <OrderStatusBadge
                    stage={stage}
                    language={language}
                    paymentApprovalState={order.paymentApprovalState}
                  />
                </div>

                {/* Per-Order Live Motorcycle Progress Line (auto-hides once delivered/cancelled in Order History) */}
                {activeTab !== 'history' && (
                  <OrderMotorcycleProgressBar
                    stage={stage}
                    language={language}
                    compact
                  />
                )}

                {/* Compact Vertical Product Rows (Uncropped Thumbnails + Right-Side Review Button in History) */}
                <div className="divide-y divide-slate-100 px-3">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${order.orderId}-${item.productId}-${idx}`}
                      className="py-2.5 flex items-center gap-2.5"
                    >
                      <div className="w-11 h-11 rounded-lg bg-slate-50 border border-slate-200 p-1 flex items-center justify-center shrink-0">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <Package className="w-5 h-5 text-sky-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-900 leading-snug break-words">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-slate-500 leading-snug break-words">
                          {item.variant} · ×{item.quantity}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span className="font-mono-tabular text-xs font-bold text-slate-900 whitespace-nowrap">
                          {formatPrice(item.unitPrice * item.quantity)}
                        </span>
                        {/* Right-side Review Product / Reviewed Locked button on first row of delivered orders */}
                        {stage === 'delivered' && idx === 0 && (
                          isReviewed ? (
                            <button
                              type="button"
                              disabled
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-700 text-[10.5px] font-extrabold cursor-not-allowed select-none"
                            >
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                              <span>{reviewLabels.reviewedLockedBtn}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openReviewModal(order)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 text-[10.5px] font-extrabold transition-colors cursor-pointer shadow-2xs"
                            >
                              <Star className="w-3 h-3 text-amber-500 fill-amber-400 shrink-0" />
                              <span>{reviewLabels.reviewBtn}</span>
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Shipping + Total Summary Strip */}
                <div className="px-3 py-2 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 min-w-0 text-slate-600">
                    {carrierInfo ? (
                      <>
                        <img
                          src={carrierInfo.logoUrl}
                          alt={carrierInfo.labels[language]}
                          className="w-5 h-5 rounded bg-white p-0.5 border border-red-100 object-contain shrink-0"
                        />
                        <span className="text-[11px] font-semibold text-red-800 truncate">
                          {carrierInfo.labels[language]}
                        </span>
                      </>
                    ) : (
                      <>
                        <Truck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="text-[11px] truncate">
                          {order.shippingBranch}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-slate-500 mr-1.5">
                      {t.grandTotalLabel}
                    </span>
                    <span className="font-mono-tabular text-sm font-extrabold text-sky-700">
                      {formatPrice(order.total)}
                    </span>
                  </div>
                </div>

                {/* Pre-Shipping, Shipping Bill & Delivery Evidence Photos (Clickable to Zoom in Order History & Tracking) */}
                {(order.packingProofImageUrl ||
                  order.shippingBillImageUrl ||
                  order.deliveryProofImageUrl) && (
                  <div className="px-3 py-2.5 bg-sky-50/70 border-t border-sky-100 space-y-1.5">
                    <p className="text-[11px] font-bold text-sky-900 flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      <span>{reviewLabels.proofSectionTitle}</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {order.packingProofImageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setProofLightbox({
                              url: order.packingProofImageUrl!,
                              caption: `${reviewLabels.packingProofLabel} · #${order.orderId}`,
                              subcaption: order.packingProofAt,
                            })
                          }
                          className="flex items-center gap-2 p-1.5 pr-3 rounded-xl bg-white border border-indigo-200 hover:border-indigo-400 transition-colors cursor-zoom-in text-left shadow-2xs"
                        >
                          <img
                            src={order.packingProofImageUrl}
                            alt={reviewLabels.packingProofLabel}
                            className="w-11 h-11 rounded-lg object-cover border border-indigo-100 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-indigo-900">
                              {reviewLabels.packingProofLabel}
                            </p>
                            <p className="text-[10px] text-indigo-600 font-semibold">
                              {order.packingProofAt || reviewLabels.tapToViewPhoto}
                            </p>
                          </div>
                        </button>
                      )}
                      {order.shippingBillImageUrl &&
                        (order.shippingBillImageUrl.startsWith(
                          'data:application/pdf'
                        ) ? (
                          <a
                            href={order.shippingBillImageUrl}
                            download={`shipping-bill-${order.orderId}.pdf`}
                            className="flex items-center gap-2 p-1.5 pr-3 rounded-xl bg-white border border-sky-200 hover:border-sky-400 transition-colors text-left shadow-2xs"
                          >
                            <div className="w-11 h-11 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-[11px] font-extrabold text-sky-700 shrink-0">
                              PDF
                            </div>
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold text-sky-900">
                                {reviewLabels.shippingBillProofLabel}
                              </p>
                              <p className="text-[10px] text-sky-600 font-semibold">
                                {order.shippingBillUploadedAt ||
                                  reviewLabels.tapToViewPhoto}
                              </p>
                            </div>
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setProofLightbox({
                                url: order.shippingBillImageUrl!,
                                caption: `${reviewLabels.shippingBillProofLabel} · #${order.orderId}`,
                                subcaption: order.shippingBillUploadedAt,
                              })
                            }
                            className="flex items-center gap-2 p-1.5 pr-3 rounded-xl bg-white border border-sky-200 hover:border-sky-400 transition-colors cursor-zoom-in text-left shadow-2xs"
                          >
                            <img
                              src={order.shippingBillImageUrl}
                              alt={reviewLabels.shippingBillProofLabel}
                              className="w-11 h-11 rounded-lg object-cover border border-sky-100 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold text-sky-900">
                                {reviewLabels.shippingBillProofLabel}
                              </p>
                              <p className="text-[10px] text-sky-600 font-semibold">
                                {order.shippingBillUploadedAt ||
                                  reviewLabels.tapToViewPhoto}
                              </p>
                            </div>
                          </button>
                        ))}
                      {order.deliveryProofImageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setProofLightbox({
                              url: order.deliveryProofImageUrl!,
                              caption: `${reviewLabels.deliveryProofLabel} · #${order.orderId}`,
                              subcaption: order.deliveryProofAt,
                            })
                          }
                          className="flex items-center gap-2 p-1.5 pr-3 rounded-xl bg-white border border-emerald-200 hover:border-emerald-400 transition-colors cursor-zoom-in text-left shadow-2xs"
                        >
                          <img
                            src={order.deliveryProofImageUrl}
                            alt={reviewLabels.deliveryProofLabel}
                            className="w-11 h-11 rounded-lg object-cover border border-emerald-100 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-emerald-900">
                              {reviewLabels.deliveryProofLabel}
                            </p>
                            <p className="text-[10px] text-emerald-600 font-semibold">
                              {order.deliveryProofAt || reviewLabels.tapToViewPhoto}
                            </p>
                          </div>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Expandable Full Permanent Order & Bill Details (especially rich in History) */}
                {isExpanded && (
                  <div className="px-3 py-2.5 bg-[#F8FCFF] border-t border-sky-100 space-y-2 text-[11px] text-slate-700">
                    <div className="grid grid-cols-1 gap-1">
                      <p>
                        <strong className="text-slate-900">{t.orderTimeLabel}:</strong>{' '}
                        <span className="font-mono-tabular">{order.orderDate}</span>
                      </p>
                      {order.paidAt && (
                        <p>
                          <strong className="text-slate-900">{t.paidAtLabel}:</strong>{' '}
                          <span className="font-mono-tabular">{order.paidAt}</span>
                        </p>
                      )}
                      {order.deliveredAt && (
                        <p>
                          <strong className="text-emerald-800">{t.deliveredAtLabel}:</strong>{' '}
                          <span className="font-mono-tabular text-emerald-900">
                            {order.deliveredAt}
                          </span>
                        </p>
                      )}
                      <p className="flex items-start gap-1">
                        <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-slate-900">{t.addressLabel}:</strong>{' '}
                          {fullAddress || order.shippingBranch}
                        </span>
                      </p>
                      <p>
                        <strong className="text-slate-900">{t.recipientLabel}:</strong>{' '}
                        {order.customerName} ({order.customerPhone})
                      </p>
                      <div className="flex items-center gap-1.5 pt-0.5">
                        <BankLogo bankId={order.paymentMethod} className="w-4 h-4" />
                        <span className="font-semibold text-slate-800">
                          {bankInfo?.shortName || order.paymentMethodLabel}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-sky-100 space-y-0.5">
                      <div className="flex justify-between">
                        <span>{t.subtotalLabel}</span>
                        <span className="font-mono-tabular">
                          {formatPrice(order.subtotal)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>{t.systemFeeLabel}</span>
                        <span className="font-mono-tabular">
                          {formatPrice(computedSystemFee)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>{t.shippingFeeLabel}</span>
                        <span className="font-mono-tabular">
                          {formatPrice(order.shippingFee)}
                        </span>
                      </div>
                      <div className="flex justify-between font-bold text-sky-950 pt-1 border-t border-sky-100">
                        <span>{t.grandTotalLabel}</span>
                        <span className="font-mono-tabular text-sky-700">
                          {formatPrice(order.total)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Stage-Specific Actions (Strictly Customer-Allowed Actions Only) */}
                <div className="px-3 py-2.5 border-t border-sky-100 bg-white space-y-2.5">
                  {stage === 'pending_payment' && (
                    <div className="space-y-2">
                      {order.paymentApprovalState === 'rejected' ? (
                        <div
                          role="alert"
                          className="px-3 py-2.5 rounded-xl bg-rose-50 border-2 border-rose-300 text-xs text-rose-900 space-y-0.5"
                        >
                          <p className="font-extrabold flex items-center gap-1.5 text-rose-950">
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                            <span>
                              {language === 'th'
                                ? 'ยังไม่ได้รับยอดเงิน'
                                : language === 'en'
                                ? 'Payment Not Received Yet'
                                : language === 'zh'
                                ? '尚未收到付款金额'
                                : 'ຍັງບໍ່ໄດ້ຮັບຍອດເງິນ'}
                            </span>
                          </p>
                          <p className="text-[11px] text-rose-800 leading-relaxed">
                            {language === 'th'
                              ? 'แอดมินตรวจสอบแล้วพบว่ายังไม่ได้รับยอดโอน กรุณากดเปิด QR เพื่อโอนเงินหรือแนบสลิปยืนยันอีกครั้ง'
                              : language === 'en'
                              ? 'Admin checked and has not received your transfer yet. Open QR to pay or attach your slip.'
                              : language === 'zh'
                              ? '管理员核验暂未收到您的转账，请打开二维码重新支付或上传转账凭证。'
                              : 'ແອັດມິນກວດສອບແລ້ວພົບວ່າຍັງບໍ່ໄດ້ຮັບຍອດໂອນ ກະລຸນາກົດເປີດ QR ເພື່ອໂອນເງິນ ຫຼື ແນບສະລິບຢືນຢັນອີກຄັ້ງ'}
                          </p>
                        </div>
                      ) : !order.paymentSlipUrl ? (
                        (() => {
                          const expiresAt =
                            order.paymentExpiresAt ||
                            (order.orderTimestamp
                              ? order.orderTimestamp + 5 * 60 * 1000
                              : nowMs + 5 * 60 * 1000);
                          const secsLeft = Math.max(
                            0,
                            Math.ceil((expiresAt - nowMs) / 1000)
                          );
                          const mm = String(Math.floor(secsLeft / 60)).padStart(2, '0');
                          const ss = String(secsLeft % 60).padStart(2, '0');
                          return (
                            <div className="px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-900 flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                <span>
                                  {language === 'th'
                                    ? 'หากไม่ชำระภายใน 5 นาที ออเดอร์จะหายอัตโนมัติ'
                                    : language === 'lo'
                                    ? 'ຫາກບໍ່ຊຳລະພາຍໃນ 5 ນາທີ ອໍເດີ້ຈະຫາຍອັດຕະໂນມັດ'
                                    : language === 'zh'
                                    ? '若 5 分钟内未付款订单将自动取消'
                                    : 'Auto-cancels if unpaid within 5 min'}
                                </span>
                              </span>
                              <span
                                className={`font-mono-tabular font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
                                  secsLeft <= 60
                                    ? 'bg-rose-600 text-white animate-pulse'
                                    : 'bg-amber-500 text-white'
                                }`}
                              >
                                {mm}:{ss}
                              </span>
                            </div>
                          );
                        })()
                      ) : (
                        <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-900 flex items-center justify-between gap-2">
                          <span>
                            {language === 'th'
                              ? 'ส่งหลักฐานโอนเงินแล้ว · รอแอดมินตรวจสอบยอดเงิน'
                              : language === 'lo'
                              ? 'ສົ່ງຫຼັກຖານໂອນເງິນແລ້ວ · ລໍຖ້າແອັດມິນກວດສອບຍອດເງິນ'
                              : language === 'zh'
                              ? '已上传转账凭证 · 等待管理员核验'
                              : 'Payment slip submitted · Awaiting store verification'}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onResumePendingOrder(order.orderId)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-amber-500 hover:bg-amber-600 rounded-xl transition-colors"
                        >
                          <CreditCardCheckIcon className="w-4 h-4 shrink-0" />
                          <span>{t.continuePayBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onCancelPendingOrder(order.orderId)}
                          className="px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors"
                        >
                          {t.cancelPaymentBtn}
                        </button>
                      </div>
                    </div>
                  )}

                  {stage === 'paid' && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-emerald-800">
                        {language === 'th'
                          ? 'ชำระเงินเรียบร้อย · รอร้านค้าดำเนินการแพ็คสินค้า'
                          : language === 'lo'
                          ? 'ຊຳລະເງິນສຳເລັດ · ລໍຖ້າຮ້ານຄ້າດຳເນີນການແພັກສິນຄ້າ'
                          : language === 'zh'
                          ? '已付款成功 · 等待商家打包发货'
                          : 'Paid · Waiting for store to pack your order'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenReceipt(order)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition-colors shrink-0"
                      >
                        <ReceiptText className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.viewReceiptBtn}</span>
                      </button>
                    </div>
                  )}

                  {stage === 'packing' && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-indigo-800">
                        {language === 'th'
                          ? 'ร้านค้ากำลังแพ็คสินค้าและเตรียมส่งมอบให้ขนส่ง'
                          : language === 'lo'
                          ? 'ຮ້ານຄ້າກຳລັງແພັກສິນຄ້າ ແລະ ກຽມສົ່ງມອບໃຫ້ຂົນສົ່ງ'
                          : language === 'zh'
                          ? '商家正在打包商品并准备交付物流'
                          : 'Store is packing your items for shipment'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenReceipt(order)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition-colors shrink-0"
                      >
                        <ReceiptText className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.viewReceiptBtn}</span>
                      </button>
                    </div>
                  )}

                  {stage === 'shipping' && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-medium text-orange-800 bg-orange-50/80 border border-orange-200 rounded-xl px-3 py-2 flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                        <span>
                          {language === 'th'
                            ? 'สินค้าอยู่ระหว่างการจัดส่ง · รอแอดมินร้านค้าหรือไรเดอร์ยืนยันเมื่อส่งถึงมือลูกค้า'
                            : language === 'en'
                            ? 'Order is out for delivery · Store admin or rider will confirm once handed over'
                            : language === 'zh'
                            ? '商品正在配送中 · 送达后将由商家管理员或骑手确认收货'
                            : 'ສິນຄ້າຢູ່ລະຫວ່າງການຈັດສົ່ງ · ລໍຖ້າແອັດມິນຮ້ານຄ້າ ຫຼື ໄຣເດີ້ຢືນຢັນເມື່ອສົ່ງເຖິງມືລູກຄ້າ'}
                        </span>
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleExpanded(order.orderId)}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                              <span>{t.hideDetailsBtn}</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                              <span>{t.viewBillDetailsBtn}</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenReceipt(order)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors cursor-pointer"
                        >
                          <ReceiptText className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.viewReceiptBtn}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {stage === 'delivered' && (
                    <div className="space-y-2.5">
                      {/* Permanent Details Toggle + Official Bill Button */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleExpanded(order.orderId)}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                              <span>{t.hideDetailsBtn}</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                              <span>{t.viewBillDetailsBtn}</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenReceipt(order)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors"
                        >
                          <ReceiptText className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.viewReceiptBtn}</span>
                        </button>
                      </div>

                      {/* Submitted Review Display (Permanent & Locked — Order Details Remain Visible) */}
                      {order.review && (
                        <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              {order.review.rating > 0 && (
                                <div className="flex items-center gap-0.5 mr-1">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                      key={star}
                                      className={`w-3.5 h-3.5 ${
                                        star <= order.review!.rating
                                          ? 'text-amber-400 fill-amber-400'
                                          : 'text-slate-300'
                                      }`}
                                    />
                                  ))}
                                </div>
                              )}
                              <span className="text-[11px] font-bold text-emerald-800">
                                {reviewLabels.reviewedLockedBtn}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-500 font-mono-tabular">
                              {order.review.reviewedAt}
                            </span>
                          </div>
                          {order.review.comment && (
                            <p className="text-xs text-slate-700 leading-relaxed break-words">
                              “{order.review.comment}”
                            </p>
                          )}
                          {order.review.photos && order.review.photos.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-0.5">
                              {order.review.photos.map((photoUrl, photoIdx) => (
                                <button
                                  key={`${order.orderId}-rev-img-${photoIdx}`}
                                  type="button"
                                  onClick={() =>
                                    setProofLightbox({
                                      url: photoUrl,
                                      caption: `${reviewLabels.modalTitle} · #${order.orderId}`,
                                      subcaption: order.review?.reviewedAt,
                                    })
                                  }
                                  className="w-14 h-14 rounded-lg overflow-hidden border border-emerald-200 hover:border-emerald-400 bg-white cursor-zoom-in shrink-0"
                                >
                                  <img
                                    src={photoUrl}
                                    alt={`Review photo ${photoIdx + 1}`}
                                    className="w-full h-full object-cover"
                                  />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
  };

  return (
    <div className="space-y-3">
      {/* Empty State */}
      {displayedOrders.length === 0 ? (
        <div className="py-12 px-4 rounded-2xl bg-[#F8FCFF] border border-sky-100 text-center space-y-3">
          <div className="mx-auto w-12 h-12 flex items-center justify-center">
            <OrderTabLogo tab={activeTab} active={false} />
          </div>
          <p className="text-sm font-bold text-slate-800">{emptyLabel}</p>
          <button
            type="button"
            onClick={onGoToCart}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-sky-700 bg-white hover:bg-sky-50 border border-sky-200 rounded-xl transition-colors cursor-pointer"
          >
            <span>{t.tabCart}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : activeTab === 'history' ? (
        /* Order History: Clean Single-Row Vertical List with Right-Side Review Button */
        <div className="flex flex-col space-y-3">
          {displayedOrders.map((order) => renderOrderDetailCard(order))}
        </div>
      ) : (
        /* Order Tracking (Payment / Packing / Shipping): Grouped by Store with Compact Order ID + Progress Summary */
        <div className="flex flex-col space-y-3">
          {groupedStoreOrders.map((group) => {
            const isStoreExpanded = Boolean(expandedStoreKeys[group.storeKey]);
            const isMultiOrder = group.orders.length > 1;
            return (
              <div
                key={group.storeKey}
                className="rounded-2xl border border-sky-200 bg-white overflow-hidden shadow-xs"
              >
                {/* Store Group Header — Tap to Expand / Collapse Full Bill Details */}
                <button
                  type="button"
                  onClick={() => toggleStoreGroup(group.storeKey)}
                  className="w-full px-3.5 py-3 bg-gradient-to-r from-[#F4FAFF] via-[#EEF7FF] to-[#F8FCFF] hover:from-[#EAF5FF] hover:to-[#F0F9FF] border-b border-sky-100 flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {group.storeProfile ? (
                      <StoreLogoAvatar store={group.storeProfile} size="sm" />
                    ) : (
                      <div className="w-9 h-9 rounded-xl bg-sky-100 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
                        <Store className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-xs sm:text-sm font-extrabold text-[#0A2540] truncate">
                          {group.storeName}
                        </p>
                        <span className="px-2 py-0.5 rounded-full bg-sky-100 border border-sky-200 text-[10px] font-extrabold font-mono-tabular text-sky-800 shrink-0">
                          {reviewLabels.ordersCountLabel(group.orders.length)}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-[#3C5675] font-medium truncate">
                        {reviewLabels.tapToViewDetails}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-sky-200 text-[11px] font-bold text-sky-800 shrink-0">
                    <span>
                      {isStoreExpanded
                        ? reviewLabels.hideStoreDetails
                        : reviewLabels.viewStoreDetails}
                    </span>
                    {isStoreExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </span>
                </button>

                {/* Collapsed Default View: Clean Compact Summary (Order ID + Progress Bar + Quick Proof Photo Pill) */}
                {!isStoreExpanded ? (
                  <div className="divide-y divide-sky-100">
                    {group.orders.map((order, idx) => {
                      const stage = resolveOrderStage(order);
                      const firstProof = order.packingProofImageUrl
                        ? {
                            url: order.packingProofImageUrl,
                            caption: `${reviewLabels.packingProofLabel} · #${order.orderId}`,
                            subcaption: order.packingProofAt,
                            label: reviewLabels.packingProofLabel,
                          }
                        : order.shippingBillImageUrl &&
                          !order.shippingBillImageUrl.startsWith(
                            'data:application/pdf'
                          )
                        ? {
                            url: order.shippingBillImageUrl,
                            caption: `${reviewLabels.shippingBillProofLabel} · #${order.orderId}`,
                            subcaption: order.shippingBillUploadedAt,
                            label: reviewLabels.shippingBillProofLabel,
                          }
                        : order.deliveryProofImageUrl
                        ? {
                            url: order.deliveryProofImageUrl,
                            caption: `${reviewLabels.deliveryProofLabel} · #${order.orderId}`,
                            subcaption: order.deliveryProofAt,
                            label: reviewLabels.deliveryProofLabel,
                          }
                        : null;
                      return (
                        <div
                          key={`compact-${order.orderId}`}
                          className="hover:bg-sky-50/40 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => toggleStoreGroup(group.storeKey)}
                            className="w-full text-left block cursor-pointer"
                          >
                            <div className="px-3.5 pt-2.5 pb-1 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                {isMultiOrder && (
                                  <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                                    {reviewLabels.billRoundLabel(idx + 1)}
                                  </span>
                                )}
                                <span className="font-mono-tabular text-xs font-extrabold text-sky-950">
                                  #{order.orderId}
                                </span>
                              </div>
                              <OrderStatusBadge
                                stage={stage}
                                language={language}
                                paymentApprovalState={order.paymentApprovalState}
                              />
                            </div>
                            <OrderMotorcycleProgressBar
                              stage={stage}
                              language={language}
                              compact
                            />
                          </button>
                          {firstProof && (
                            <div className="px-3.5 pb-2.5 pt-0.5 flex justify-end">
                              <button
                                type="button"
                                onClick={() =>
                                  setProofLightbox({
                                    url: firstProof.url,
                                    caption: firstProof.caption,
                                    subcaption: firstProof.subcaption,
                                  })
                                }
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-[10.5px] font-extrabold transition-colors cursor-zoom-in"
                              >
                                <Camera className="w-3 h-3 text-indigo-600 shrink-0" />
                                <span>{firstProof.label}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* Expanded Deep-Dive View: Full Order Details Separated Clearly by Payment Round / Bill */
                  <div className="p-3 bg-[#F6FBFE] space-y-3">
                    {group.orders.map((order, idx) =>
                      renderOrderDetailCard(
                        order,
                        isMultiOrder ? idx + 1 : undefined
                      )
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Product Review Modal (Stars + Comment + Photo Upload, Locked Once Submitted) */}
      {reviewModalOrder && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-label={reviewLabels.modalTitle}
          onClick={() => setReviewModalOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-sky-200 rounded-3xl shadow-2xl overflow-hidden my-auto"
          >
            {/* Modal Header */}
            <div className="px-5 py-3.5 bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#2563EB] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Star className="w-5 h-5 text-amber-300 fill-amber-300 shrink-0" />
                <div className="min-w-0">
                  <h3 className="font-display text-sm sm:text-base font-extrabold truncate">
                    {reviewLabels.modalTitle}
                  </h3>
                  <p className="text-[11px] text-sky-100 font-mono-tabular truncate">
                    #{reviewModalOrder.orderId}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReviewModalOrder(null)}
                className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
                aria-label={reviewLabels.cancelBtn}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmSubmitReview} className="p-5 space-y-4">
              {/* Product preview */}
              {reviewModalOrder.items[0] && (
                <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#F6FBFE] border border-sky-100">
                  <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0">
                    {reviewModalOrder.items[0].image ? (
                      <img
                        src={reviewModalOrder.items[0].image}
                        alt={reviewModalOrder.items[0].name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <Package className="w-5 h-5 text-sky-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 line-clamp-2">
                      {reviewModalOrder.items[0].name}
                    </p>
                    {reviewModalOrder.items.length > 1 && (
                      <p className="text-[10.5px] text-sky-700 font-semibold mt-0.5">
                        +{reviewModalOrder.items.length - 1} {t.itemsUnit}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Star Rating Picker */}
              <div className="space-y-1.5 text-center">
                <p className="text-xs font-bold text-slate-700">
                  {reviewLabels.ratingLabel}
                </p>
                <div className="flex items-center justify-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`${star} stars`}
                      className="p-1 hover:scale-110 active:scale-95 transition-transform cursor-pointer"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= reviewRating
                            ? 'text-amber-400 fill-amber-400 drop-shadow-xs'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Comment Box */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  {reviewLabels.commentLabel}
                </label>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={reviewLabels.commentPlaceholder}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200 resize-none"
                />
              </div>

              {/* Photo Upload */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700">
                    {reviewLabels.photoLabel}
                  </span>
                  {reviewPhotos.length < 3 && (
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 text-[11px] font-bold cursor-pointer transition-colors">
                      <ImagePlus className="w-3.5 h-3.5 text-sky-600" />
                      <span>
                        {isUploadingReviewPhoto
                          ? reviewLabels.uploading
                          : reviewLabels.addPhotoBtn}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={isUploadingReviewPhoto}
                        onChange={(e) => void handleUploadReviewPhotos(e)}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {reviewPhotoError && (
                  <p className="text-[11px] font-bold text-rose-600">
                    {reviewPhotoError}
                  </p>
                )}

                {reviewPhotos.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {reviewPhotos.map((url, idx) => (
                      <div
                        key={`draft-photo-${idx}`}
                        className="relative w-16 h-16 rounded-xl overflow-hidden border border-sky-200 bg-slate-50"
                      >
                        <img
                          src={url}
                          alt={`Upload ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setReviewPhotos((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-rose-600 transition-colors cursor-pointer"
                          aria-label="Remove photo"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-sky-100">
                <button
                  type="button"
                  onClick={() => setReviewModalOrder(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                >
                  {reviewLabels.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={
                    isUploadingReviewPhoto ||
                    (reviewRating <= 0 &&
                      !reviewComment.trim() &&
                      reviewPhotos.length === 0)
                  }
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-extrabold shadow-sm transition-all cursor-pointer"
                >
                  {reviewLabels.submitBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ImageLightboxModal
        isOpen={Boolean(proofLightbox)}
        images={
          proofLightbox
            ? [
                {
                  url: proofLightbox.url,
                  caption: proofLightbox.caption,
                  subcaption: proofLightbox.subcaption,
                },
              ]
            : []
        }
        onClose={() => setProofLightbox(null)}
      />
    </div>
  );
};
