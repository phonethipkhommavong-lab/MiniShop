import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Globe,
  LogOut,
  Moon,
  RefreshCw,
  Settings,
  Sun,
} from 'lucide-react';
import { AppLanguage } from '../types/shop';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import { useCurrency } from '../context/CurrencyContext';
import { PageNavBar } from './PageNavBar';

export type AppThemeMode = 'light' | 'dark';

interface SettingsViewProps {
  language: AppLanguage;
  themeMode: AppThemeMode;
  onConfirmThemeMode: (mode: AppThemeMode) => void;
  onOpenLanguageCurrency: () => void;
  onSwitchAccount: () => void;
  onLogout: () => void;
  onBack: () => void;
  onGoHome: () => void;
}

const SETTINGS_I18N: Record<
  AppLanguage,
  {
    title: string;
    subtitle: string;
    screenMode: string;
    screenModeHint: string;
    usingLabel: string;
    lightMode: string;
    darkMode: string;
    switchedTo: (modeLabel: string) => string;
    photoColorsNotice: string;
    languageAndCurrency: string;
    switchAccount: string;
    switchAccountDesc: string;
    logout: string;
    logoutDesc: string;
  }
> = {
  lo: {
    title: 'ການຕັ້ງຄ່າ',
    subtitle: 'ຈັດການໜ້າຈໍ, ພາສາ ແລະ ບັນຊີຂອງທ່ານ',
    screenMode: 'ໂໝດໜ້າຈໍ',
    screenModeHint: 'ແຕະເພື່ອສະຫຼັບ ຫຼື ໃຊ້ນິ້ວລາກເລື່ອນ ຊ້າຍ-ຂວາ ໄດ້ເລີຍ',
    usingLabel: 'ກຳລັງໃຊ້',
    lightMode: 'ໂໝດສະຫວ່າງ',
    darkMode: 'ໂໝດມືດ',
    switchedTo: (m) => `ປ່ຽນເປັນ${m}ແລ້ວ`,
    photoColorsNotice: 'ຮູບພາບສິນຄ້າຈະຍັງຄົງສີສົດໃສຕາມເດີມໃນທັງ 2 ໂໝດ',
    languageAndCurrency: 'ພາສາ ແລະ ສະກຸນເງິນ',
    switchAccount: 'ສະຫຼັບບັນຊີ',
    switchAccountDesc: 'ເຂົ້າໃຊ້ບັນຊີອື່ນ ຫຼື ສະໝັກໃໝ່',
    logout: 'ອອກຈາກລະບົບ',
    logoutDesc: 'ອອກຈາກບັນຊີໃນເຄື່ອງນີ້',
  },
  th: {
    title: 'การตั้งค่า',
    subtitle: 'จัดการหน้าจอ ภาษา และบัญชีของคุณ',
    screenMode: 'โหมดหน้าจอ',
    screenModeHint: 'แตะเพื่อสลับ หรือใช้นิ้วลากเลื่อน ซ้าย-ขวา ได้ทันที',
    usingLabel: 'กำลังใช้',
    lightMode: 'โหมดสว่าง',
    darkMode: 'โหมดมืด',
    switchedTo: (m) => `เปลี่ยนเป็น${m}แล้ว`,
    photoColorsNotice: 'รูปสินค้าจะยังคงสีสันสดใสเหมือนเดิมในทั้ง 2 โหมด',
    languageAndCurrency: 'ภาษาและสกุลเงิน',
    switchAccount: 'สลับบัญชี',
    switchAccountDesc: 'เข้าใช้งานบัญชีอื่นหรือสมัครใหม่',
    logout: 'ออกจากระบบ',
    logoutDesc: 'ออกจากบัญชีบนอุปกรณ์นี้',
  },
  en: {
    title: 'Settings',
    subtitle: 'Manage display, language, and account preferences',
    screenMode: 'Display Mode',
    screenModeHint: 'Tap to switch or drag left & right smoothly',
    usingLabel: 'Active',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    switchedTo: (m) => `Switched to ${m}`,
    photoColorsNotice: 'Product photos remain vivid and true-to-color in both modes',
    languageAndCurrency: 'Language & Currency',
    switchAccount: 'Switch Account',
    switchAccountDesc: 'Sign in with another account or register',
    logout: 'Sign Out',
    logoutDesc: 'Sign out of your account on this device',
  },
  zh: {
    title: '设置',
    subtitle: '管理显示模式、语言与账户偏好',
    screenMode: '显示模式',
    screenModeHint: '点击切换或左右拖动滑块即可切换主题',
    usingLabel: '当前使用',
    lightMode: '浅色模式',
    darkMode: '深色模式',
    switchedTo: (m) => `已切换至${m}`,
    photoColorsNotice: '商品图片在两种模式下均保持原有色彩',
    languageAndCurrency: '语言与货币',
    switchAccount: '切换账户',
    switchAccountDesc: '登录其他账户或注册新账户',
    logout: '退出登录',
    logoutDesc: '退出当前设备上的登录状态',
  },
};

interface InteractiveThemeToggleSwitchProps {
  themeMode: AppThemeMode;
  lightLabel: string;
  darkLabel: string;
  onChangeMode: (mode: AppThemeMode) => void;
}

/**
 * Unified Interactive Light / Dark Mode Sliding Toggle Switch
 * - Left: Light Mode (Pink-to-Orange track, Golden Sun icon, Light Mode text)
 * - Right: Dark Mode (Blue-to-Indigo track, Cyan Crescent Moon + Stars icon, Dark Mode text)
 * - Supports both click/tap and smooth 1:1 pointer/finger dragging left-right.
 */
const InteractiveThemeToggleSwitch: React.FC<
  InteractiveThemeToggleSwitchProps
> = ({ themeMode, lightLabel, darkLabel, onChangeMode }) => {
  const switchRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);

  const isDark = themeMode === 'dark';
  const [progress, setProgress] = useState<number>(isDark ? 1 : 0);
  const [isSnapping, setIsSnapping] = useState<boolean>(true);
  const [maxTravel, setMaxTravel] = useState<number>(146);

  const dragStateRef = useRef({
    isDragging: false,
    hasMoved: false,
    startX: 0,
    startProgress: 0,
    latestProgress: isDark ? 1 : 0,
  });

  const measureTravel = useCallback(() => {
    const trackEl = trackRef.current;
    const knobEl = knobRef.current;
    if (!trackEl || !knobEl) return 146;
    const travel = Math.max(1, trackEl.clientWidth - knobEl.offsetWidth - 6);
    setMaxTravel(travel);
    return travel;
  }, []);

  useEffect(() => {
    measureTravel();
    const onResize = () => {
      measureTravel();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [measureTravel]);

  useEffect(() => {
    if (!dragStateRef.current.isDragging) {
      const target = isDark ? 1 : 0;
      setIsSnapping(true);
      setProgress(target);
      dragStateRef.current.latestProgress = target;
    }
  }, [isDark]);

  const commitMode = useCallback(
    (nextDark: boolean) => {
      const target = nextDark ? 1 : 0;
      setIsSnapping(true);
      setProgress(target);
      dragStateRef.current.latestProgress = target;
      const nextMode: AppThemeMode = nextDark ? 'dark' : 'light';
      if (nextMode !== themeMode) {
        onChangeMode(nextMode);
      }
    },
    [onChangeMode, themeMode]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    measureTravel();
    dragStateRef.current.isDragging = true;
    dragStateRef.current.hasMoved = false;
    dragStateRef.current.startX = e.clientX;
    dragStateRef.current.startProgress = progress;
    dragStateRef.current.latestProgress = progress;
    setIsSnapping(false);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.isDragging) return;
    const deltaX = e.clientX - dragStateRef.current.startX;
    if (Math.abs(deltaX) > 4) {
      dragStateRef.current.hasMoved = true;
    }
    const travel = Math.max(1, maxTravel);
    const nextProgress = Math.max(
      0,
      Math.min(1, dragStateRef.current.startProgress + deltaX / travel)
    );
    dragStateRef.current.latestProgress = nextProgress;
    setProgress(nextProgress);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.isDragging) return;
    dragStateRef.current.isDragging = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!dragStateRef.current.hasMoved) {
      commitMode(!isDark);
    } else {
      commitMode(dragStateRef.current.latestProgress >= 0.5);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      commitMode(!isDark);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      commitMode(false);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      commitMode(true);
    }
  };

  const translateX = progress * maxTravel;
  const dayLabelOpacity = Math.max(0, 1 - progress * 1.8);
  const nightLabelOpacity = Math.max(0, (progress - 0.45) * 1.82);

  const sunOpacity = Math.max(0, 1 - progress * 1.6);
  const sunRotate = progress * 120;
  const sunScale = 1 - progress * 0.45;

  const moonOpacity = Math.max(0, (progress - 0.35) * 1.55);
  const moonRotate = -90 + progress * 90;
  const moonScale = 0.5 + progress * 0.5;

  return (
    <div
      ref={switchRef}
      role="switch"
      aria-checked={isDark}
      aria-label={`${lightLabel} / ${darkLabel}`}
      tabIndex={0}
      data-theme-toggle-switch="true"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={handleKeyDown}
      className="ms-theme-toggle-bezel"
    >
      <div ref={trackRef} className="ms-theme-toggle-track">
        {/* Left: Light Mode Gradient */}
        <div className="ms-theme-bg-day" />

        {/* Right: Dark Mode Gradient */}
        <div
          className={`ms-theme-bg-night ${isSnapping ? 'ms-theme-smooth-fade' : ''}`}
          style={{ opacity: progress }}
        />

        {/* Light Mode Text (visible when knob is on Left) */}
        <span
          className={`ms-theme-track-label ms-theme-label-day ${
            isSnapping ? 'ms-theme-smooth-fade' : ''
          }`}
          style={{ opacity: dayLabelOpacity }}
        >
          {lightLabel}
        </span>

        {/* Dark Mode Text (visible when knob is on Right) */}
        <span
          className={`ms-theme-track-label ms-theme-label-night ${
            isSnapping ? 'ms-theme-smooth-fade' : ''
          }`}
          style={{ opacity: nightLabelOpacity }}
        >
          {darkLabel}
        </span>

        {/* Draggable Circular Knob with Morphing Sun & Moon Icons */}
        <div
          ref={knobRef}
          className={`ms-theme-toggle-knob ${isSnapping ? 'ms-theme-smooth-snap' : ''}`}
          style={{ transform: `translateX(${translateX}px)` }}
        >
          <div className="relative w-7 h-7 flex items-center justify-center">
            {/* Golden Sun Logo (Light Mode) */}
            <svg
              viewBox="0 0 64 64"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="absolute inset-0 w-full h-full will-change-transform"
              style={{
                opacity: sunOpacity,
                transform: `rotate(${sunRotate}deg) scale(${sunScale})`,
              }}
              aria-hidden="true"
            >
              <circle cx="32" cy="32" r="13" fill="#FFC107" />
              <g stroke="#FFC107" strokeWidth="4.2" strokeLinecap="round">
                <line x1="32" y1="7" x2="32" y2="13" />
                <line x1="32" y1="51" x2="32" y2="57" />
                <line x1="7" y1="32" x2="13" y2="32" />
                <line x1="51" y1="32" x2="57" y2="32" />
                <line x1="14.3" y1="14.3" x2="18.6" y2="18.6" />
                <line x1="45.4" y1="45.4" x2="49.7" y2="49.7" />
                <line x1="49.7" y1="14.3" x2="45.4" y2="18.6" />
                <line x1="18.6" y1="45.4" x2="14.3" y2="49.7" />
              </g>
            </svg>

            {/* Cyan Crescent Moon & Sparkle Stars Logo (Dark Mode) */}
            <svg
              viewBox="0 0 64 64"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="absolute inset-0 w-full h-full will-change-transform"
              style={{
                opacity: moonOpacity,
                transform: `rotate(${moonRotate}deg) scale(${moonScale})`,
              }}
              aria-hidden="true"
            >
              <path
                d="M36.5 13.5C26.5 14.8 19 23.3 19 33.6C19 44.8 28.1 53.9 39.3 53.9C45.8 53.9 51.6 50.8 55.3 46C53.2 46.7 51 47.1 48.6 47.1C37.4 47.1 28.3 38 28.3 26.8C28.3 21.4 30.4 16.5 33.9 12.9C34.8 13.1 35.6 13.3 36.5 13.5Z"
                fill="#22D3EE"
              />
              <path
                d="M44 15L45.6 19.4L50 21L45.6 22.6L44 27L42.4 22.6L38 21L42.4 19.4L44 15Z"
                fill="#22D3EE"
              />
              <path
                d="M52 26L53 28.8L55.8 29.8L53 30.8L52 33.6L51 30.8L48.2 29.8L51 28.8L52 26Z"
                fill="#22D3EE"
              />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SettingsView: React.FC<SettingsViewProps> = ({
  language,
  themeMode,
  onConfirmThemeMode,
  onOpenLanguageCurrency,
  onSwitchAccount,
  onLogout,
  onBack,
  onGoHome,
}) => {
  const { currency, currencyOption } = useCurrency();
  const [savedNotice, setSavedNotice] = useState(false);

  const s = SETTINGS_I18N[language] || SETTINGS_I18N.lo;
  const currentLang = LANGUAGE_OPTIONS.find((l) => l.code === language);

  const handleThemeChange = (nextMode: AppThemeMode) => {
    onConfirmThemeMode(nextMode);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-20 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-600 to-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#0A2540]">
              {s.title}
            </h1>
            <p className="text-xs text-slate-600">{s.subtitle}</p>
          </div>
        </div>
        <PageNavBar language={language} onBack={onBack} onGoHome={onGoHome} />
      </div>

      {/* 1. Unified Interactive Sliding Light / Dark Mode Toggle Switch */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-extrabold text-[#0A2540] flex items-center gap-2">
              {themeMode === 'dark' ? (
                <Moon className="w-4 h-4 text-cyan-400" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
              <span>{s.screenMode}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{s.screenModeHint}</p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-extrabold ${
              themeMode === 'dark'
                ? 'bg-cyan-950/80 border-cyan-700/70 text-cyan-300'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full animate-pulse ${
                themeMode === 'dark' ? 'bg-cyan-400' : 'bg-amber-500'
              }`}
            />
            <span>
              {s.usingLabel}: {themeMode === 'dark' ? s.darkMode : s.lightMode}
            </span>
          </span>
        </div>

        {/* Centered Single Sliding Toggle Switch */}
        <div className="flex flex-col items-center justify-center py-2">
          <InteractiveThemeToggleSwitch
            themeMode={themeMode}
            lightLabel={s.lightMode}
            darkLabel={s.darkMode}
            onChangeMode={handleThemeChange}
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-center">
          {savedNotice ? (
            <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              <span>
                {s.switchedTo(themeMode === 'dark' ? s.darkMode : s.lightMode)}
              </span>
            </span>
          ) : (
            <span className="text-[11px] text-slate-500">
              {s.photoColorsNotice}
            </span>
          )}
        </div>
      </div>

      {/* 2. Language & Currency, Switch Account, Logout */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-2.5">
        <button
          type="button"
          onClick={onOpenLanguageCurrency}
          className="w-full p-4 rounded-2xl bg-white/85 hover:bg-white border border-sky-100 hover:border-sky-300 flex items-center justify-between gap-3 text-left transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#0A2540]">
                {s.languageAndCurrency}
              </p>
              <p className="text-xs text-slate-500 truncate">
                {currentLang?.nativeLabel || 'ພາສາລາວ'} · {currencyOption.symbol}{' '}
                {currency}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-sky-500 shrink-0" />
        </button>

        <button
          type="button"
          onClick={onSwitchAccount}
          className="w-full p-4 rounded-2xl bg-white/85 hover:bg-white border border-sky-100 hover:border-sky-300 flex items-center justify-between gap-3 text-left transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#0A2540]">
                {s.switchAccount}
              </p>
              <p className="text-xs text-slate-500 truncate">
                {s.switchAccountDesc}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-indigo-500 shrink-0" />
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="w-full p-4 rounded-2xl bg-rose-50/90 hover:bg-rose-100/90 border border-rose-200 flex items-center justify-between gap-3 text-left transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
              <LogOut className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-rose-700">
                {s.logout}
              </p>
              <p className="text-xs text-rose-600/80 truncate">
                {s.logoutDesc}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-rose-500 shrink-0" />
        </button>
      </div>
    </div>
  );
};
