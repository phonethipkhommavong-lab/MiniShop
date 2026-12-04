import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  User,
  ChevronRight,
  CornerUpLeft,
  Check,
  Heart,
  Settings,
} from 'lucide-react';
import { AppLanguage } from '../types/shop';
import { TRANSLATIONS } from '../i18n/translations';
import { useCurrency } from '../context/CurrencyContext';
import { useWishlist } from '../context/WishlistContext';

export type DrawerSection =
  | 'wishlist'
  | 'profile'
  | 'credit'
  | 'vouchers'
  | 'kyc'
  | 'notifications'
  | 'support'
  | 'language'
  | 'terms'
  | 'settings'
  | 'shop_registration';

interface SideMenuDrawerProps {
  open: boolean;
  onClose: () => void;
  language: AppLanguage;
  onSelectSection: (section: DrawerSection) => void;
  onSwitchAccount?: () => void;
  onLogout?: () => void;
  customerName?: string;
  customerPhone?: string;
  customerAvatarUrl?: string;
  customerAvatarFrameColor?: string;
  storeCreditBalance?: number;
  savedVoucherCount?: number;
  wishlistCount?: number;
  isKycVerified?: boolean;
  notificationCount?: number;
  shopApplicationStatus?: 'pending' | 'rejected' | 'approved' | null;
}

/* -------------------------------------------------------------------------- */
/* Bespoke 3D Glossy Volumetric Icons inside Glowing Frosted-Glass Containers */
/* -------------------------------------------------------------------------- */

const IconMedallion: React.FC<{
  tone: 'blue' | 'emerald' | 'rose' | 'cyan' | 'indigo' | 'shop';
  shape?: 'squircle' | 'circle';
  children: React.ReactNode;
}> = ({ shape = 'squircle', children }) => {
  const monochromeStyle =
    'bg-gradient-to-br from-white via-slate-50/95 to-slate-200/80 border-white/95 shadow-[0_6px_16px_-4px_rgba(15,23,42,0.22),inset_0_2px_4px_rgba(255,255,255,0.98)]';

  const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-[14px]';

  return (
    <span
      data-icon-medallion="true"
      className={`relative w-10 h-10 ${radiusClass} border md:backdrop-blur-md flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-[1.07] ${monochromeStyle}`}
    >
      {/* Top glossy glass reflection */}
      <span
        data-medallion-gloss="true"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1.5 top-0.5 h-3 rounded-full bg-gradient-to-b from-white/90 to-transparent"
      />
      <span className="relative z-10 flex items-center justify-center text-slate-950">
        {children}
      </span>
    </span>
  );
};

/* 1. Profile — Sleek monochrome black bust silhouette */
const Profile3DIcon = () => (
  <svg viewBox="0 0 32 32" className="w-[23px] h-[23px] drop-shadow-[0_2px_3px_rgba(15,23,42,0.28)]" aria-hidden="true">
    <defs>
      <linearGradient id="profBlack3d" x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="45%" stopColor="#0F172A" />
        <stop offset="100%" stopColor="#020617" />
      </linearGradient>
    </defs>
    <circle cx="16" cy="10.8" r="5.3" fill="url(#profBlack3d)" />
    <ellipse cx="14.2" cy="8.7" rx="1.9" ry="1.1" transform="rotate(-20 14.2 8.7)" fill="#FFFFFF" opacity="0.28" />
    <path
      d="M6.4 25.2C6.4 20.1 10.6 17.2 16 17.2C21.4 17.2 25.6 20.1 25.6 25.2C25.6 26.6 24.4 27.6 22.8 27.6H9.2C7.6 27.6 6.4 26.6 6.4 25.2Z"
      fill="url(#profBlack3d)"
    />
  </svg>
);

/* 2. Store Credit — Sleek monochrome black banknote with crisp white '₭' */
const Credit3DIcon = () => (
  <svg viewBox="0 0 32 32" className="w-[24px] h-[24px] drop-shadow-[0_2px_3px_rgba(15,23,42,0.28)]" aria-hidden="true">
    <defs>
      <linearGradient id="kipBackBlack" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#64748B" />
        <stop offset="100%" stopColor="#1E293B" />
      </linearGradient>
      <linearGradient id="kipFrontBlack" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="50%" stopColor="#0F172A" />
        <stop offset="100%" stopColor="#020617" />
      </linearGradient>
    </defs>
    <rect
      x="4.5"
      y="7.5"
      width="23"
      height="14.2"
      rx="3.4"
      transform="rotate(-9 16 14.5)"
      fill="url(#kipBackBlack)"
      opacity="0.65"
    />
    <rect x="3.5" y="9.5" width="25" height="15.5" rx="3.4" fill="url(#kipFrontBlack)" />
    <rect
      x="5.6"
      y="11.5"
      width="20.8"
      height="11.5"
      rx="2"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="0.9"
      opacity="0.32"
    />
    <circle cx="16" cy="17.25" r="4.8" fill="#020617" opacity="0.8" />
    <g stroke="#FFFFFF" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M14.3 14.4V20.1" />
      <path d="M18.3 14.4L14.6 17.25L18.4 20.1" />
      <path d="M12.9 17.25H19.1" strokeWidth="1.25" />
    </g>
  </svg>
);

/* 3. Discount Vouchers — Sleek monochrome black voucher ticket with white '%' */
const Voucher3DIcon = () => (
  <svg viewBox="0 0 32 32" className="w-[23px] h-[23px] drop-shadow-[0_2px_3px_rgba(15,23,42,0.28)]" aria-hidden="true">
    <defs>
      <linearGradient id="couponBlack3d" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="48%" stopColor="#0F172A" />
        <stop offset="100%" stopColor="#020617" />
      </linearGradient>
    </defs>
    <rect
      x="6"
      y="6.5"
      width="20"
      height="13.5"
      rx="3"
      transform="rotate(-9 16 13)"
      fill="#475569"
      opacity="0.6"
    />
    <path
      d="M4.5 11C4.5 9.6 5.6 8.5 7 8.5H25C26.4 8.5 27.5 9.6 27.5 11V14.2C26.2 14.4 25.3 15.4 25.3 16.7C25.3 18 26.2 19 27.5 19.2V22.5C27.5 23.9 26.4 25 25 25H7C5.6 25 4.5 23.9 4.5 22.5V19.2C5.8 19 6.7 18 6.7 16.7C6.7 15.4 5.8 14.4 4.5 14.2V11Z"
      fill="url(#couponBlack3d)"
    />
    <circle cx="12.8" cy="14.2" r="1.7" fill="#FFFFFF" />
    <circle cx="19.2" cy="19.4" r="1.7" fill="#FFFFFF" />
    <path d="M19.5 13.4L12.5 20.2" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

/* 4. Notifications — Sleek monochrome black bell */
const Bell3DIcon: React.FC<{ hasAlert?: boolean }> = ({ hasAlert }) => (
  <svg viewBox="0 0 32 32" className="w-[23px] h-[23px] drop-shadow-[0_2px_3px_rgba(15,23,42,0.28)]" aria-hidden="true">
    <defs>
      <linearGradient id="bellBlack3d" x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="45%" stopColor="#0F172A" />
        <stop offset="100%" stopColor="#020617" />
      </linearGradient>
    </defs>
    <path
      d="M13.6 7.5C13.6 6.1 14.7 5 16 5C17.3 5 18.4 6.1 18.4 7.5"
      stroke="#0F172A"
      strokeWidth="2.1"
      strokeLinecap="round"
      fill="none"
    />
    <path
      d="M12.6 24C13.1 25.9 14.4 27 16 27C17.6 27 18.9 25.9 19.4 24Z"
      fill="#0F172A"
    />
    <path
      d="M16 6.8C11.2 6.8 8.6 10.1 8.6 14.6V19H23.4V14.6C23.4 10.1 20.8 6.8 16 6.8Z"
      fill="url(#bellBlack3d)"
    />
    <path
      d="M8.5 19.7H23.5L25.4 22.1C26 22.9 25.4 24 24.4 24H7.6C6.6 24 6 22.9 6.6 22.1L8.5 19.7Z"
      fill="url(#bellBlack3d)"
    />
    <path d="M8.8 19.35H23.2" stroke="#FFFFFF" strokeWidth="0.9" opacity="0.45" />
    <path
      d="M12.1 10.3C11.1 11.8 10.8 13.7 10.8 16.4"
      stroke="#FFFFFF"
      strokeWidth="1.4"
      strokeLinecap="round"
      opacity="0.32"
      fill="none"
    />
    {hasAlert && (
      <circle
        cx="23.4"
        cy="9.2"
        r={3.2}
        fill="#0F172A"
        stroke="#FFFFFF"
        strokeWidth="1.4"
      />
    )}
  </svg>
);

/* 5. Customer Support — Sleek monochrome black operator with headset */
const Headset3DIcon = () => (
  <svg viewBox="0 0 32 32" className="w-[23px] h-[23px] drop-shadow-[0_2px_3px_rgba(15,23,42,0.28)]" aria-hidden="true">
    <defs>
      <linearGradient id="opBlack3d" x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="50%" stopColor="#0F172A" />
        <stop offset="100%" stopColor="#020617" />
      </linearGradient>
    </defs>
    <path
      d="M5.6 25.8C5.6 21.8 9.8 19.6 16 19.6C22.2 19.6 26.4 21.8 26.4 25.8C26.4 27.1 25.1 28 23.4 28H8.6C6.9 28 5.6 27.1 5.6 25.8Z"
      fill="url(#opBlack3d)"
    />
    <ellipse cx="16" cy="12.5" rx="4.7" ry="5.5" fill="url(#opBlack3d)" />
    <path
      d="M8.8 12.8V11.8C8.8 7.6 12 4.4 16 4.4C20 4.4 23.2 7.6 23.2 11.8V12.8"
      stroke="#0F172A"
      strokeWidth="2.3"
      strokeLinecap="round"
      fill="none"
    />
    <rect x="7" y="10.8" width="3.1" height="5.4" rx="1.55" fill="#0F172A" />
    <rect x="21.9" y="10.8" width="3.1" height="5.4" rx="1.55" fill="#0F172A" />
    <path
      d="M23.3 15.8C22.8 17.9 20.8 18.8 18.1 18.7"
      stroke="#334155"
      strokeWidth="1.65"
      strokeLinecap="round"
      fill="none"
    />
    <circle cx="17.2" cy="18.6" r="1.45" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.1" />
  </svg>
);

/* 7. Terms of Service — Sleek monochrome black document with crisp white lines */
const Terms3DIcon = () => (
  <svg viewBox="0 0 32 32" className="w-[23px] h-[23px] drop-shadow-[0_2px_3px_rgba(15,23,42,0.28)]" aria-hidden="true">
    <defs>
      <linearGradient id="docBlack3d" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="48%" stopColor="#0F172A" />
        <stop offset="100%" stopColor="#020617" />
      </linearGradient>
    </defs>
    <rect x="9.5" y="4.2" width="16.5" height="20.2" rx="3" fill="#475569" opacity="0.58" />
    <path
      d="M8.2 6.8H18.4L23.6 12V25.2C23.6 26.7 22.4 27.8 20.9 27.8H8.2C6.7 27.8 5.5 26.7 5.5 25.2V9.4C5.5 7.9 6.7 6.8 8.2 6.8Z"
      fill="url(#docBlack3d)"
    />
    <path d="M18.4 6.8V10.7C18.4 11.4 19 12 19.7 12H23.6L18.4 6.8Z" fill="#E2E8F0" />
    <path d="M9.4 15.2H19.6" stroke="#FFFFFF" strokeWidth="1.85" strokeLinecap="round" opacity="0.95" />
    <path d="M9.4 19.1H19.6" stroke="#FFFFFF" strokeWidth="1.85" strokeLinecap="round" opacity="0.82" />
    <path d="M9.4 23H15.4" stroke="#FFFFFF" strokeWidth="1.85" strokeLinecap="round" opacity="0.72" />
  </svg>
);

/* 8. Apply for Shop — Sleek monochrome black storefront */
const Shop3DIcon = () => (
  <svg viewBox="0 0 32 32" className="w-[23px] h-[23px] drop-shadow-[0_2px_3px_rgba(15,23,42,0.28)]" aria-hidden="true">
    <defs>
      <linearGradient id="shopBlack3d" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="50%" stopColor="#0F172A" />
        <stop offset="100%" stopColor="#020617" />
      </linearGradient>
    </defs>
    <path
      d="M6.4 15.6H25.6V25.2C25.6 26.2 24.8 27 23.8 27H8.2C7.2 27 6.4 26.2 6.4 25.2V15.6Z"
      fill="url(#shopBlack3d)"
    />
    <rect x="8.8" y="18.2" width="6.8" height="4.8" rx="1" fill="#FFFFFF" />
    <rect x="18.4" y="18.2" width="4.8" height="7.6" rx="1" fill="#E2E8F0" />
    <path
      d="M4.2 12.6L7.6 7.2C8 6.6 8.6 6.2 9.3 6.2H22.7C23.4 6.2 24 6.6 24.4 7.2L27.8 12.6C27.8 14.5 26.3 15.9 24.5 15.9C23.1 15.9 21.9 15.1 21.4 13.9C20.8 15.1 19.6 15.9 18.2 15.9C17.1 15.9 16.4 15.4 16 14.6C15.6 15.4 14.9 15.9 13.8 15.9C12.4 15.9 11.2 15.1 10.6 13.9C10.1 15.1 8.9 15.9 7.5 15.9C5.7 15.9 4.2 14.5 4.2 12.6Z"
      fill="url(#shopBlack3d)"
      stroke="#FFFFFF"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path d="M10.4 8L9.2 12.6" stroke="#FFFFFF" strokeWidth="1.25" strokeLinecap="round" opacity="0.45" />
    <path d="M16 8V12.6" stroke="#FFFFFF" strokeWidth="1.25" strokeLinecap="round" opacity="0.45" />
    <path d="M21.6 8L22.8 12.6" stroke="#FFFFFF" strokeWidth="1.25" strokeLinecap="round" opacity="0.45" />
  </svg>
);

const DRAWER_I18N: Record<
  AppLanguage,
  {
    kycVerified: string;
    kycUnverified: string;
    storeCredit: string;
    vouchers: string;
    wishlist: string;
    shopRegistration: string;
    statusPending: string;
    statusRejected: string;
    statusApproved: string;
    settings: string;
    settingsSubtitle: string;
  }
> = {
  lo: {
    kycVerified: 'ຢືນຢັນສຳເລັດ',
    kycUnverified: 'ຍັງບໍ່ຢືນຢັນຕົວຕົນ',
    storeCredit: 'ຍອດສະສົມ',
    vouchers: 'ບັດສ່ວນຫຼຸດ',
    wishlist: 'ລາຍການທີ່ມັກ',
    shopRegistration: 'ສະໝັກຮ້ານຄ້າ',
    statusPending: 'ລໍຖ້າອະນຸມັດ',
    statusRejected: 'ແກ້ໄຂ',
    statusApproved: 'ອະນຸມັດແລ້ວ',
    settings: 'ການຕັ້ງຄ່າ',
    settingsSubtitle: 'ໂໝດໜ້າຈໍ · ພາສາ · ສະຫຼັບບັນຊີ · ອອກຈາກລະບົບ',
  },
  th: {
    kycVerified: 'ยืนยันตัวตนแล้ว',
    kycUnverified: 'ยังไม่ยืนยันตัวตน',
    storeCredit: 'ยอดสะสม',
    vouchers: 'คูปองส่วนลด',
    wishlist: 'รายการที่ชอบ',
    shopRegistration: 'สมัครเปิดร้านค้า',
    statusPending: 'รออนุมัติ',
    statusRejected: 'แก้ไข',
    statusApproved: 'อนุมัติแล้ว',
    settings: 'การตั้งค่า',
    settingsSubtitle: 'โหมดหน้าจอ · ภาษา · สลับบัญชี · ออกจากระบบ',
  },
  en: {
    kycVerified: 'Verified',
    kycUnverified: 'Unverified',
    storeCredit: 'Store Credit',
    vouchers: 'Vouchers',
    wishlist: 'Wishlist',
    shopRegistration: 'Open a Store',
    statusPending: 'Pending',
    statusRejected: 'Edit',
    statusApproved: 'Approved',
    settings: 'Settings',
    settingsSubtitle: 'Theme · Language · Switch Account · Logout',
  },
  zh: {
    kycVerified: '已实名认证',
    kycUnverified: '未认证',
    storeCredit: '店铺余额',
    vouchers: '优惠券',
    wishlist: '心愿单',
    shopRegistration: '申请开店',
    statusPending: '待审核',
    statusRejected: '修改',
    statusApproved: '已通过',
    settings: '设置',
    settingsSubtitle: '主题 · 语言 · 切换账号 · 退出登录',
  },
};

export const SideMenuDrawer: React.FC<SideMenuDrawerProps> = ({
  open,
  onClose,
  language,
  onSelectSection,
  customerName,
  customerPhone,
  customerAvatarUrl,
  customerAvatarFrameColor,
  storeCreditBalance = 0,
  savedVoucherCount = 0,
  wishlistCount = 0,
  isKycVerified = false,
  notificationCount = 0,
  shopApplicationStatus = null,
}) => {
  const { formatPrice } = useCurrency();
  const { wishlistCount: ctxWishlistCount } = useWishlist();
  const resolvedWishlistCount = wishlistCount || ctxWishlistCount;

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const suppressClickTimerRef = useRef<number | null>(null);
  const suppressNextClickRef = useRef(false);
  const dragOffsetXRef = useRef(0);
  const drawerWidthRef = useRef(320);

  const [isVisible, setIsVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);

  const clearTimers = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (suppressClickTimerRef.current !== null) {
      window.clearTimeout(suppressClickTimerRef.current);
      suppressClickTimerRef.current = null;
    }
  }, []);

  const requestAnimatedClose = useCallback(() => {
    if (isClosing) return;
    clearTimers();
    setIsClosing(true);
    setIsDragging(false);
    setIsVisible(false);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      dragOffsetXRef.current = 0;
      setDragOffsetX(0);
      setIsClosing(false);
      onClose();
    }, 190);
  }, [clearTimers, isClosing, onClose]);

  useEffect(() => {
    if (!open) {
      clearTimers();
      dragOffsetXRef.current = 0;
      setDragOffsetX(0);
      setIsDragging(false);
      setIsClosing(false);
      setIsVisible(false);
      return;
    }

    clearTimers();
    dragOffsetXRef.current = 0;
    setDragOffsetX(0);
    setIsDragging(false);
    setIsClosing(false);
    setIsVisible(false);

    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        if (drawerRef.current) {
          drawerWidthRef.current = drawerRef.current.offsetWidth || 320;
        }
        setIsVisible(true);
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [open, clearTimers]);

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  // Close with Escape key
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        requestAnimatedClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, requestAnimatedClose]);

  // Native non-passive touch listeners for smooth 1:1 finger swipe-left to close
  // and instant tap-outside-to-close on mobile browsers (while keeping vertical scroll native)
  useEffect(() => {
    if (!open) return;
    const overlayEl = overlayRef.current;
    if (!overlayEl) return;

    let active = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastTime = 0;
    let velocityX = 0;
    let axis: 'undecided' | 'horizontal' | 'vertical' = 'undecided';
    let startedOnBackdrop = false;

    const markSuppressClick = () => {
      suppressNextClickRef.current = true;
      if (suppressClickTimerRef.current !== null) {
        window.clearTimeout(suppressClickTimerRef.current);
      }
      suppressClickTimerRef.current = window.setTimeout(() => {
        suppressNextClickRef.current = false;
        suppressClickTimerRef.current = null;
      }, 220);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || isClosing) return;
      const touch = e.touches[0];
      active = true;
      startX = touch.clientX;
      startY = touch.clientY;
      lastX = touch.clientX;
      lastTime = performance.now();
      velocityX = 0;
      axis = 'undecided';
      const drawerEl = drawerRef.current;
      drawerWidthRef.current = drawerEl?.offsetWidth || 320;
      startedOnBackdrop = !(drawerEl && drawerEl.contains(e.target as Node));
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!active || e.touches.length !== 1 || isClosing) return;
      const touch = e.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;

      if (axis === 'undecided') {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (dx < 0 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          axis = 'horizontal';
          setIsDragging(true);
        } else {
          axis = 'vertical';
          return;
        }
      }

      if (axis === 'horizontal') {
        if (e.cancelable) {
          e.preventDefault();
        }
        const now = performance.now();
        const dt = Math.max(1, now - lastTime);
        velocityX = (touch.clientX - lastX) / dt;
        lastX = touch.clientX;
        lastTime = now;

        const width = drawerWidthRef.current || 320;
        const clampedDx = Math.max(-width, Math.min(0, dx));
        dragOffsetXRef.current = clampedDx;
        setDragOffsetX(clampedDx);

        // Auto-close immediately once swiped almost all the way off-screen
        if (Math.abs(clampedDx) >= width * 0.92) {
          active = false;
          axis = 'undecided';
          markSuppressClick();
          requestAnimatedClose();
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!active) return;
      active = false;

      if (axis === 'horizontal') {
        markSuppressClick();
        const width = drawerWidthRef.current || 320;
        const dragged = Math.abs(dragOffsetXRef.current);
        const shouldClose =
          dragged >= width * 0.25 || (velocityX <= -0.32 && dragged >= 20);

        if (shouldClose) {
          requestAnimatedClose();
        } else {
          setIsDragging(false);
          dragOffsetXRef.current = 0;
          setDragOffsetX(0);
        }
      } else if (startedOnBackdrop && axis === 'undecided') {
        const changed = e.changedTouches[0];
        const endDx = changed ? Math.abs(changed.clientX - startX) : 0;
        const endDy = changed ? Math.abs(changed.clientY - startY) : 0;
        if (endDx < 12 && endDy < 12) {
          if (e.cancelable) {
            e.preventDefault();
          }
          markSuppressClick();
          requestAnimatedClose();
        }
      }

      axis = 'undecided';
      startedOnBackdrop = false;
    };

    const handleTouchCancel = () => {
      if (!active) return;
      active = false;
      axis = 'undecided';
      startedOnBackdrop = false;
      setIsDragging(false);
      dragOffsetXRef.current = 0;
      setDragOffsetX(0);
    };

    overlayEl.addEventListener('touchstart', handleTouchStart, { passive: true });
    overlayEl.addEventListener('touchmove', handleTouchMove, { passive: false });
    overlayEl.addEventListener('touchend', handleTouchEnd, { passive: false });
    overlayEl.addEventListener('touchcancel', handleTouchCancel, { passive: true });

    return () => {
      overlayEl.removeEventListener('touchstart', handleTouchStart);
      overlayEl.removeEventListener('touchmove', handleTouchMove);
      overlayEl.removeEventListener('touchend', handleTouchEnd);
      overlayEl.removeEventListener('touchcancel', handleTouchCancel);
    };
  }, [open, isClosing, requestAnimatedClose]);

  if (!open) return null;

  const t = TRANSLATIONS[language];
  const d = DRAWER_I18N[language] || DRAWER_I18N.lo;

  const drawerWidth = drawerWidthRef.current || 320;
  const backdropOpacity =
    isClosing || !isVisible
      ? 0
      : Math.max(0, Math.min(1, 1 - Math.abs(dragOffsetX) / drawerWidth));

  const drawerTransform = isDragging
    ? `translate3d(${dragOffsetX}px, 0, 0)`
    : isVisible && !isClosing
    ? 'translate3d(0, 0, 0)'
    : 'translate3d(-100%, 0, 0)';

  const drawerTransition = isDragging
    ? 'none'
    : isClosing
    ? 'transform 190ms cubic-bezier(0.32, 0, 0.67, 0)'
    : 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)';

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (suppressNextClickRef.current) return;
    requestAnimatedClose();
  };

  const drawerContent = (
    <div
      ref={overlayRef}
      className={`fixed inset-0 z-[90] flex justify-start overscroll-contain ${
        isClosing ? 'pointer-events-none' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={t.menuDrawerTitle}
    >
      {/* Clickable / Tappable Dimmed Backdrop outside the drawer */}
      <div
        data-drawer-backdrop="true"
        aria-hidden="true"
        onClick={handleBackdropClick}
        style={{
          opacity: backdropOpacity,
          transition: isDragging ? 'none' : 'opacity 200ms ease',
        }}
        className="absolute inset-0 bg-[#062244]/55 md:backdrop-blur-sm cursor-pointer touch-none"
      />

      <aside
        ref={drawerRef}
        data-side-drawer="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          transform: drawerTransform,
          transition: drawerTransition,
          willChange: 'transform',
        }}
        className="relative z-10 w-[84vw] max-w-[348px] h-[100dvh] max-h-[100dvh] rounded-r-[28px] bg-gradient-to-br from-white/97 via-[#EAF5FF]/96 to-[#D4E8FF]/95 md:from-white/95 md:via-[#EAF5FF]/92 md:to-[#D4E8FF]/90 backdrop-blur-md md:backdrop-blur-2xl border-r-[1.5px] border-white/85 shadow-[16px_0_48px_-8px_rgba(4,28,62,0.48),inset_0_1px_1px_rgba(255,255,255,0.95)] flex flex-col justify-between overflow-hidden touch-pan-y select-none"
      >
        {/* Ambient Glassmorphism Organic Glows & Flowing Curved Lines Background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="hidden sm:block absolute -top-12 -right-12 w-56 h-56 rounded-full bg-gradient-to-br from-[#38BDF8]/35 via-[#3B82F6]/25 to-transparent blur-2xl" />
          <div className="hidden sm:block absolute top-[36%] -left-16 w-48 h-48 rounded-full bg-gradient-to-tr from-[#60A5FA]/20 via-[#BAE6FD]/25 to-transparent blur-2xl" />
          <div className="hidden sm:block absolute -bottom-16 -right-10 w-64 h-64 rounded-full bg-gradient-to-tl from-[#1D4ED8]/24 via-[#0EA5E9]/18 to-transparent blur-3xl" />

          <svg
            viewBox="0 0 360 780"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full opacity-75"
          >
            <defs>
              <linearGradient id="glassRibbon1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
                <stop offset="50%" stopColor="#7DD3FC" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#2563EB" stopOpacity="0.18" />
              </linearGradient>
              <linearGradient id="glassRibbon2" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
                <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.12" />
              </linearGradient>
            </defs>
            <path
              d="M195 -10 C 215 95, 290 140, 370 155"
              fill="none"
              stroke="url(#glassRibbon1)"
              strokeWidth="1.5"
            />
            <path
              d="M225 -10 C 245 85, 305 122, 370 135"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.65"
              strokeWidth="1"
            />
            <path
              d="M-15 168 C 95 198, 225 148, 375 198"
              fill="none"
              stroke="url(#glassRibbon1)"
              strokeWidth="1.4"
            />
            <path
              d="M-15 182 C 110 212, 235 168, 375 212"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.55"
              strokeWidth="1"
            />
            <path
              d="M-20 560 C 85 520, 230 615, 375 555"
              fill="none"
              stroke="url(#glassRibbon2)"
              strokeWidth="1.4"
            />
            <path
              d="M-20 690 C 115 645, 245 730, 375 680"
              fill="none"
              stroke="url(#glassRibbon2)"
              strokeWidth="1.6"
            />
          </svg>

          <div className="absolute inset-y-0 right-0 w-[1.5px] bg-gradient-to-b from-white via-sky-200/70 to-white/60" />
        </div>

        {/* Scrollable Glass Content */}
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
          {/* Top Header Bar */}
          <div className="px-4 pt-4 pb-3.5 bg-gradient-to-r from-white/92 via-[#E9F5FF]/90 to-[#CBE4FF]/88 md:from-white/75 md:via-[#E9F5FF]/70 md:to-[#CBE4FF]/70 backdrop-blur-sm md:backdrop-blur-xl border-b border-white/75 flex items-center justify-between gap-2 sticky top-0 z-20">
            <p className="font-display text-base sm:text-[17px] font-extrabold text-[#0A2540] tracking-tight truncate">
              {t.menuDrawerTitle}
            </p>

            <button
              type="button"
              onClick={requestAnimatedClose}
              className="group inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full bg-gradient-to-b from-white/95 via-[#EAF5FF]/95 to-[#D2E8FF]/95 hover:from-white hover:to-[#C2E1FF] active:scale-[0.97] border border-white ring-1 ring-sky-300/65 shadow-[0_6px_16px_-4px_rgba(14,116,214,0.34),inset_0_1px_1px_rgba(255,255,255,1)] text-[#0B3B68] text-xs font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600 focus-visible:outline-offset-2"
            >
              <CornerUpLeft className="w-3.5 h-3.5 text-[#0284C7] drop-shadow-[0_0_5px_rgba(56,189,248,0.65)] transition-transform duration-200 group-hover:-translate-x-0.5 shrink-0" />
              <span>{t.backBtn}</span>
            </button>
          </div>

          {/* User Profile Glass Header Card */}
          {customerName && (
            <div className="px-4 py-4 border-b border-sky-200/55 bg-white/65 md:bg-white/45 md:backdrop-blur-md flex items-center gap-3.5">
              <div className="relative shrink-0">
                <div className="relative p-[2.5px] rounded-2xl overflow-hidden shadow-[0_8px_20px_-6px_rgba(2,132,199,0.45)]">
                  <span
                    aria-hidden="true"
                    className="animate-avatar-halo pointer-events-none absolute -inset-3 bg-[conic-gradient(from_0deg,#38BDF8,#2563EB,#93C5FD,#10B981,#38BDF8)] opacity-85"
                  />
                  <div
                    style={
                      customerAvatarFrameColor && customerAvatarFrameColor !== 'none'
                        ? { borderColor: customerAvatarFrameColor }
                        : undefined
                    }
                    className={`relative w-12 h-12 aspect-square rounded-[13px] bg-white p-[1.5px] transition-all ${
                      customerAvatarFrameColor && customerAvatarFrameColor !== 'none'
                        ? 'border-[2px]'
                        : 'border border-white'
                    }`}
                  >
                    <div className="w-full h-full rounded-[10px] overflow-hidden bg-gradient-to-br from-sky-50 to-blue-100 flex items-center justify-center text-sky-600">
                      {customerAvatarUrl ? (
                        <img
                          src={customerAvatarUrl}
                          alt={customerName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-5 h-5" />
                      )}
                    </div>
                  </div>
                </div>

                <span
                  title={isKycVerified ? d.kycVerified : d.kycUnverified}
                  className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-[2.5px] border-white ${
                    isKycVerified
                      ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.9)]'
                      : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.75)]'
                  }`}
                />
              </div>

              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-[14px] sm:text-[15px] font-extrabold text-[#0B2239] truncate leading-tight">
                  {customerName}
                </p>
                {customerPhone && (
                  <p className="text-xs font-mono-tabular font-medium text-slate-600 truncate">
                    {customerPhone}
                  </p>
                )}
                {isKycVerified && (
                  <div className="inline-flex items-center gap-1.5 pt-0.5 text-[11px] font-bold text-emerald-700">
                    <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-white flex items-center justify-center shadow-[0_2px_6px_rgba(16,185,129,0.5)] shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[3.2]" />
                    </span>
                    <span>{d.kycVerified}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Interactive Navigation List (Pure Sleek Black Icons) */}
          <nav className="px-3 py-3 space-y-1.5" aria-label={t.menuDrawerTitle}>
            {/* 1. Profile */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('profile');
              }}
              className="group w-full min-h-[54px] px-3 py-2 rounded-2xl border border-transparent hover:border-white/90 hover:bg-white/75 hover:shadow-[0_8px_22px_-8px_rgba(14,116,214,0.28)] active:scale-[0.985] flex items-center justify-between gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <span className="flex items-center gap-3 min-w-0">
                <IconMedallion tone="blue">
                  <Profile3DIcon />
                </IconMedallion>
                <span className="text-[13.5px] sm:text-sm font-bold text-[#0D2847] group-hover:text-[#0369A1] truncate transition-colors">
                  {t.menuProfile}
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-sky-400/90 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>

            {/* 2. Store Credit */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('credit');
              }}
              className="group w-full min-h-[54px] px-3 py-2 rounded-2xl border border-transparent hover:border-white/90 hover:bg-white/75 hover:shadow-[0_8px_22px_-8px_rgba(16,185,129,0.24)] active:scale-[0.985] flex items-center justify-between gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <span className="flex items-center gap-3 min-w-0">
                <IconMedallion tone="emerald">
                  <Credit3DIcon />
                </IconMedallion>
                <span className="text-[13.5px] sm:text-sm font-bold text-[#0D2847] group-hover:text-emerald-800 truncate transition-colors">
                  {d.storeCredit}
                </span>
              </span>
              <span className="flex items-center gap-2 shrink-0">
                {storeCreditBalance > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-gradient-to-b from-white/95 to-emerald-50/90 border border-emerald-200/90 shadow-[0_3px_10px_-3px_rgba(16,185,129,0.3)] text-emerald-700 text-[11px] font-extrabold font-mono-tabular">
                    {formatPrice(storeCreditBalance)}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-sky-400/90 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
              </span>
            </button>

            {/* 3. Discount Vouchers */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('vouchers');
              }}
              className="group w-full min-h-[54px] px-3 py-2 rounded-2xl border border-transparent hover:border-white/90 hover:bg-white/75 hover:shadow-[0_8px_22px_-8px_rgba(244,63,94,0.24)] active:scale-[0.985] flex items-center justify-between gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <span className="flex items-center gap-3 min-w-0">
                <IconMedallion tone="rose">
                  <Voucher3DIcon />
                </IconMedallion>
                <span className="text-[13.5px] sm:text-sm font-bold text-[#0D2847] group-hover:text-rose-700 truncate transition-colors">
                  {d.vouchers}
                </span>
              </span>
              <span className="flex items-center gap-2 shrink-0">
                {savedVoucherCount > 0 && (
                  <span className="min-w-[24px] h-6 px-1.5 rounded-full bg-gradient-to-b from-[#FB7185] via-[#F43F5E] to-[#E11D48] text-white text-[11px] font-extrabold font-mono-tabular flex items-center justify-center border border-white/70 shadow-[0_4px_12px_-1px_rgba(244,63,94,0.65),inset_0_1px_1px_rgba(255,255,255,0.6)]">
                    {savedVoucherCount}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-sky-400/90 group-hover:text-rose-500 group-hover:translate-x-0.5 transition-all" />
              </span>
            </button>

            {/* 4. Notifications */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('notifications');
              }}
              className="group w-full min-h-[54px] px-3 py-2 rounded-2xl border border-transparent hover:border-white/90 hover:bg-white/75 hover:shadow-[0_8px_22px_-8px_rgba(14,116,214,0.28)] active:scale-[0.985] flex items-center justify-between gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <span className="flex items-center gap-3 min-w-0">
                <IconMedallion tone="cyan">
                  <Bell3DIcon hasAlert={notificationCount > 0} />
                </IconMedallion>
                <span className="text-[13.5px] sm:text-sm font-bold text-[#0D2847] group-hover:text-[#0369A1] truncate transition-colors">
                  {t.menuNotifications}
                </span>
              </span>
              <span className="flex items-center gap-2 shrink-0">
                {notificationCount > 0 && (
                  <span className="min-w-[24px] h-6 px-1.5 rounded-full bg-gradient-to-b from-[#FB7185] via-[#F43F5E] to-[#E11D48] text-white text-[11px] font-extrabold font-mono-tabular flex items-center justify-center border border-white/70 shadow-[0_4px_12px_-1px_rgba(244,63,94,0.65),inset_0_1px_1px_rgba(255,255,255,0.6)]">
                    {notificationCount}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-sky-400/90 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all" />
              </span>
            </button>

            {/* 5. Contact Service */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectSection('support');
              }}
              className="group w-full min-h-[54px] px-3 py-2 rounded-2xl border border-transparent hover:border-white/90 hover:bg-white/75 hover:shadow-[0_8px_22px_-8px_rgba(14,116,214,0.28)] active:scale-[0.985] flex items-center justify-between gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <span className="flex items-center gap-3 min-w-0">
                <IconMedallion tone="cyan">
                  <Headset3DIcon />
                </IconMedallion>
                <span className="text-[13.5px] sm:text-sm font-bold text-[#0D2847] group-hover:text-[#0369A1] truncate transition-colors">
                  {t.menuSupport}
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-sky-400/90 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>

            {/* 6. Terms of Service */}
            <button
              type="button"
              data-drawer-item="terms"
              onClick={() => {
                onClose();
                onSelectSection('terms');
              }}
              className="group w-full min-h-[54px] px-3 py-2 rounded-2xl border border-transparent hover:border-white/90 hover:bg-white/75 hover:shadow-[0_8px_22px_-8px_rgba(14,116,214,0.28)] active:scale-[0.985] flex items-center justify-between gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <span className="flex items-center gap-3 min-w-0">
                <IconMedallion tone="indigo">
                  <Terms3DIcon />
                </IconMedallion>
                <span className="text-[13.5px] sm:text-sm font-bold text-[#0D2847] group-hover:text-[#0369A1] truncate transition-colors">
                  {t.menuTerms}
                </span>
              </span>
              <ChevronRight className="w-4 h-4 text-sky-400/90 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>

            {/* 7. Wishlist / Favorites */}
            <button
              type="button"
              data-drawer-item="wishlist"
              onClick={() => {
                onClose();
                onSelectSection('wishlist');
              }}
              className="group w-full min-h-[54px] px-3 py-2 rounded-2xl border border-slate-200/80 bg-white/60 hover:border-slate-300 hover:bg-white/90 hover:shadow-[0_8px_22px_-8px_rgba(15,23,42,0.18)] active:scale-[0.985] flex items-center justify-between gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <span className="flex items-center gap-3 min-w-0">
                <IconMedallion tone="rose">
                  <Heart className="w-5 h-5 fill-slate-950 text-slate-950" />
                </IconMedallion>
                <span className="text-[13.5px] sm:text-sm font-extrabold text-[#0D2847] group-hover:text-slate-950 truncate transition-colors">
                  {d.wishlist}
                </span>
              </span>
              <span className="flex items-center gap-2 shrink-0">
                {resolvedWishlistCount > 0 && (
                  <span className="min-w-[24px] h-6 px-1.5 rounded-full bg-gradient-to-b from-[#FB7185] via-[#F43F5E] to-[#E11D48] text-white text-[11px] font-extrabold font-mono-tabular flex items-center justify-center border border-white/70 shadow-[0_4px_12px_-1px_rgba(244,63,94,0.65)]">
                    {resolvedWishlistCount}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-all" />
              </span>
            </button>

            {/* 8. Featured Capsule CTA: Shop Registration */}
            <div className="pt-2 pb-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectSection('shop_registration');
                }}
                className="group relative w-full min-h-[60px] px-3.5 py-2.5 rounded-[22px] bg-gradient-to-r from-[#CBE8FF]/85 via-[#E7F4FF]/92 to-[#C5E3FF]/85 hover:from-[#BFE2FF]/95 hover:via-[#EEF7FF] hover:to-[#B8DDFF]/95 active:scale-[0.985] border-[1.5px] border-[#60A5FA]/80 ring-1 ring-white/90 shadow-[0_12px_26px_-8px_rgba(2,132,199,0.42),inset_0_1.5px_2px_rgba(255,255,255,0.98)] flex items-center justify-between gap-2.5 text-left transition-all duration-200 overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 top-0.5 h-5 rounded-full bg-gradient-to-b from-white/75 to-transparent"
                />

                <span className="relative z-10 flex items-center gap-3 min-w-0">
                  <IconMedallion tone="shop" shape="circle">
                    <Shop3DIcon />
                  </IconMedallion>
                  <span className="text-[14.5px] sm:text-[15px] font-extrabold bg-gradient-to-r from-[#072B52] via-[#0369A1] to-[#0284C7] bg-clip-text text-transparent truncate">
                    {d.shopRegistration}
                  </span>
                </span>

                <span className="relative z-10 flex items-center gap-1.5 shrink-0">
                  {shopApplicationStatus === 'pending' && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100/95 border border-amber-300 text-amber-900 text-[10px] font-extrabold shadow-2xs whitespace-nowrap">
                      {d.statusPending}
                    </span>
                  )}
                  {shopApplicationStatus === 'rejected' && (
                    <span className="px-2 py-0.5 rounded-full bg-gradient-to-b from-rose-400 to-rose-600 text-white text-[10px] font-extrabold shadow-[0_3px_10px_rgba(244,63,94,0.5)] whitespace-nowrap">
                      {d.statusRejected}
                    </span>
                  )}
                  {shopApplicationStatus === 'approved' && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100/95 border border-emerald-300 text-emerald-800 text-[10px] font-extrabold shadow-2xs whitespace-nowrap">
                      {d.statusApproved}
                    </span>
                  )}
                  <span className="w-7 h-7 rounded-full bg-white/75 border border-white shadow-[0_3px_10px_-2px_rgba(2,132,199,0.3)] flex items-center justify-center text-[#0284C7] group-hover:translate-x-0.5 transition-transform">
                    <ChevronRight className="w-4 h-4 stroke-[2.75]" />
                  </span>
                </span>
              </button>
            </div>

            {/* BOTTOM ITEM: Settings */}
            <div className="mt-2 pt-2.5 border-t border-white/80">
              <button
                type="button"
                data-drawer-item="settings"
                onClick={() => {
                  onClose();
                  onSelectSection('settings');
                }}
                className="group w-full min-h-[56px] px-3 py-2 rounded-2xl bg-white/75 hover:bg-white border border-sky-200/80 hover:border-sky-300 shadow-[0_6px_18px_-8px_rgba(14,116,214,0.28)] active:scale-[0.985] flex items-center justify-between gap-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <IconMedallion tone="indigo">
                    <Settings className="w-5 h-5 text-slate-950 stroke-[2.2]" />
                  </IconMedallion>
                  <div className="min-w-0">
                    <span className="block text-[13.5px] sm:text-sm font-extrabold text-[#0D2847] group-hover:text-slate-950 truncate transition-colors">
                      {d.settings}
                    </span>
                    <span className="block text-[10px] text-slate-500 truncate">
                      {d.settingsSubtitle}
                    </span>
                  </div>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            </div>
          </nav>
        </div>
      </aside>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(drawerContent, document.body)
    : drawerContent;
};
