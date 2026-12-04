import React from 'react';
import { Menu, RefreshCw, ShoppingCart } from 'lucide-react';
import { AppLanguage } from '../types/shop';
import { TRANSLATIONS } from '../i18n/translations';
import { STORE_LOGO_URL } from '../data/products';
import { BackReturnButton } from './BackReturnButton';

export type NavbarDesktopView =
  | 'home'
  | 'categories'
  | 'vouchers'
  | 'notifications'
  | 'support'
  | 'profile';

interface NavbarProps {
  cartCount: number;
  activeOrderCount?: number;
  unreadNotificationCount?: number;
  cartPulseKey?: number;
  language: AppLanguage;
  activeView?: string;
  onNavigateView?: (view: NavbarDesktopView) => void;
  onOpenDrawer: () => void;
  onGoHome: () => void;
  onGoBack: () => void;
  onOpenCart: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  customerName?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  activeOrderCount = 0,
  unreadNotificationCount = 0,
  cartPulseKey = 0,
  language,
  activeView,
  onNavigateView,
  onOpenDrawer,
  onGoHome,
  onGoBack,
  onOpenCart,
  onRefresh,
  isRefreshing = false,
  customerName,
}) => {
  const t = TRANSLATIONS[language];

  return (
    <header className="sticky top-0 z-30 w-full max-w-full overflow-x-clip bg-gradient-to-r from-white/95 via-[#EDF6FF]/94 to-[#DCF0FF]/94 md:from-white/82 md:via-[#EDF6FF]/82 md:to-[#DCF0FF]/82 backdrop-blur-md md:backdrop-blur-2xl border-b border-white/90 shadow-[0_8px_28px_-10px_rgba(10,52,99,0.2),inset_0_-1px_0_rgba(125,211,252,0.4)]">
      <div className="w-full max-w-none px-3 sm:px-6 lg:px-8 xl:px-10 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
        {/* Left: 3D Glass Menu Button (≡) + Crisp Mini Shop Branding */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 lg:flex-none min-w-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label={t.openMenuAria}
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-br from-white via-[#E5F3FF] to-[#C6E3FF] hover:from-white hover:to-[#B4DAFF] border border-white ring-1 ring-sky-200/80 shadow-[0_6px_16px_-4px_rgba(2,132,199,0.34),inset_0_1.5px_2px_rgba(255,255,255,1)] flex items-center justify-center text-[#0A3A6A] transition-all active:scale-[0.96] shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 cursor-pointer"
          >
            <Menu className="w-5 h-5 stroke-[2.4]" />
            {unreadNotificationCount > 0 && (
              <span className="badge-3d-red absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full text-[10px] font-extrabold font-mono-tabular flex items-center justify-center">
                {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="text-left flex items-center gap-2 flex-1 lg:flex-none min-w-0 focus-visible:outline-2 focus-visible:outline-sky-600 rounded-xl px-0.5 sm:px-1 cursor-pointer group"
          >
            <div className="ms-logo-box ms-logo-box-sky w-8 h-8 sm:w-9 sm:h-9 rounded-xl p-0.5 flex items-center justify-center shrink-0">
              <img
                src={STORE_LOGO_URL}
                alt="Mini Shop"
                className="w-full h-full object-contain ms-transparent-logo"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#3B6086] leading-tight truncate sm:max-w-[230px]">
                {customerName ? `${t.welcomeUser} · ${customerName}` : t.welcomeUser}
              </p>
              <p className="font-display text-[15px] sm:text-lg font-extrabold tracking-tight text-[#0A2540] group-hover:text-[#0369A1] transition-colors leading-tight whitespace-nowrap truncate">
                Mini Shop
              </p>
            </div>
          </button>
        </div>

        {/* Right: Frosted Glass Return Capsule + 3D Glossy Shopping Bag + Top-Right Refresh Button */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <BackReturnButton
            compact
            onClick={onGoBack}
            label={t.backBtn}
          />

          <button
            id="navbar-cart-button"
            key={cartPulseKey > 0 ? `cart-pop-${cartPulseKey}` : 'cart-idle'}
            type="button"
            onClick={onOpenCart}
            aria-label={`${t.myCartTitle} (${cartCount})`}
            className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-white via-[#EEF7FF] to-[#D4EAFF] hover:from-white hover:to-[#C0E2FF] border border-white ring-1 ring-sky-200/80 shadow-[0_6px_16px_-4px_rgba(2,132,199,0.34),inset_0_1.5px_2px_rgba(255,255,255,1)] flex items-center justify-center text-[#0A3A6A] transition-all active:scale-[0.96] shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 cursor-pointer ${
              cartPulseKey > 0 ? 'animate-cart-pop ring-2 ring-sky-400' : ''
            }`}
          >
            <ShoppingCart
              className="w-5 h-5 stroke-[2.3] shrink-0"
              aria-hidden="true"
            />
            {cartCount > 0 ? (
              <span className="badge-3d-red absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full text-[10px] font-extrabold font-mono-tabular flex items-center justify-center">
                {cartCount}
              </span>
            ) : activeOrderCount > 0 ? (
              <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-gradient-to-b from-amber-400 to-orange-600 text-white border border-white text-[10px] font-extrabold font-mono-tabular flex items-center justify-center shadow-[0_4px_10px_rgba(234,88,12,0.55)]">
                {activeOrderCount}
              </span>
            ) : null}
            {cartCount > 0 && activeOrderCount > 0 && (
              <span
                className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-gradient-to-b from-amber-400 to-orange-600 border-2 border-white shadow-xs"
                aria-hidden="true"
              />
            )}
          </button>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              title="ໂຫຼດຂໍ້ມູນໃໝ່"
              aria-label="ໂຫຼດຂໍ້ມູນໃໝ່"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-white via-[#EEF7FF] to-[#D4EAFF] hover:from-white hover:to-[#C0E2FF] border border-white ring-1 ring-sky-200/80 shadow-[0_6px_16px_-4px_rgba(2,132,199,0.34),inset_0_1.5px_2px_rgba(255,255,255,1)] flex items-center justify-center text-[#0369A1] transition-all active:scale-[0.95] disabled:opacity-70 shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 stroke-[2.5] ${isRefreshing ? 'animate-spin' : ''}`}
              />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
