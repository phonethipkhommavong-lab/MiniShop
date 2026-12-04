import React, { useState } from 'react';
import { AppLanguage } from '../types/shop';

export type FloatingNavTab =
  | 'home'
  | 'search'
  | 'notifications'
  | 'chat'
  | 'profile';

interface FloatingBottomNavProps {
  activeTab: FloatingNavTab;
  language: AppLanguage;
  notificationCount?: number;
  unreadChatCount?: number;
  onSelectTab: (tab: FloatingNavTab) => void;
}

const NAV_LABELS: Record<
  AppLanguage,
  {
    ariaLabel: string;
    home: string;
    search: string;
    notifications: string;
    chat: string;
    profile: string;
  }
> = {
  lo: {
    ariaLabel: 'ເມນູຫຼັກ',
    home: 'ໜ້າຫຼັກ',
    search: 'ຄົ້ນຫາສິນຄ້າ',
    notifications: 'ການແຈ້ງເຕືອນ',
    chat: 'ແຊັດ',
    profile: 'ໂປຣໄຟລ໌',
  },
  th: {
    ariaLabel: 'เมนูหลัก',
    home: 'หน้าหลัก',
    search: 'ค้นหาสินค้า',
    notifications: 'การแจ้งเตือน',
    chat: 'แชท',
    profile: 'โปรไฟล์',
  },
  en: {
    ariaLabel: 'Main Menu',
    home: 'Home',
    search: 'Search',
    notifications: 'Alerts',
    chat: 'Chat',
    profile: 'Profile',
  },
  zh: {
    ariaLabel: '主菜单',
    home: '首页',
    search: '搜索商品',
    notifications: '通知',
    chat: '聊天',
    profile: '我的',
  },
};

export const FloatingBottomNav: React.FC<FloatingBottomNavProps> = ({
  activeTab,
  language,
  notificationCount = 0,
  unreadChatCount = 0,
  onSelectTab,
}) => {
  const [poppingTab, setPoppingTab] = useState<FloatingNavTab | null>(null);
  const [popKey, setPopKey] = useState(0);

  const labels = NAV_LABELS[language] || NAV_LABELS.lo;

  const handlePress = (tab: FloatingNavTab) => {
    setPoppingTab(tab);
    setPopKey((k) => k + 1);
    onSelectTab(tab);
  };

  const getBtnClass = (tab: FloatingNavTab, isCenter = false) => {
    const classes = ['fp-btn'];
    if (isCenter) classes.push('fp-center');
    if (activeTab === tab) classes.push('is-active');
    if (poppingTab === tab) classes.push('tap-pop');
    return classes.join(' ');
  };

  return (
    <nav
      className="floating-pill-nav"
      aria-label={labels.ariaLabel}
      data-floating-bottom-nav="true"
    >
      {/* Mobile (< 768px): Compact floating pill capsule SVG */}
      <svg
        className="pill-bg-svg md:hidden"
        viewBox="0 0 430 76"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          className="pill-bg-path"
          d="M 38,8 L 164,8 C 182,8 193,0 215,0 C 237,0 248,8 266,8 L 392,8 A 34,34 0 0 1 392,76 L 38,76 A 34,34 0 0 1 38,8 Z"
          fill="#FFFFFF"
        />
      </svg>

      {/* Desktop / Tablet (>= 768px): Full-width edge-to-edge bar with centered convex arch */}
      <div className="pill-desktop-bg hidden md:block" aria-hidden="true">
        <div className="pill-desktop-bar" />
        <svg
          className="pill-desktop-arch"
          viewBox="0 0 160 20"
          preserveAspectRatio="none"
        >
          <path
            className="pill-bg-path"
            d="M 0,12 C 30,12 46,0 80,0 C 114,0 130,12 160,12 L 160,20 L 0,20 Z"
            fill="#FFFFFF"
          />
        </svg>
      </div>

      <div className="pill-items-grid">
        {/* 1. ໜ້າຫຼັກ (Home) */}
        <button
          type="button"
          key={poppingTab === 'home' ? `home-${popKey}` : 'home'}
          className={getBtnClass('home')}
          data-tab="home"
          aria-current={activeTab === 'home' ? 'page' : undefined}
          onClick={() => handlePress('home')}
        >
          <div className="fp-icon">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M11.47 3.84a.75.75 0 011.06 0l8.69 8.69a.75.75 0 101.06-1.06l-8.689-8.69a2.25 2.25 0 00-3.182 0l-8.69 8.69a.75.75 0 001.061 1.06l8.69-8.69z" />
              <path d="M12 5.432l8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 01-.75-.75v-4.5a.75.75 0 00-.75-.75h-3a.75.75 0 00-.75.75V21a.75.75 0 01-.75.75H5.625a1.875 1.875 0 01-1.875-1.875v-6.198a2.29 2.29 0 00.091-.086L12 5.43z" />
            </svg>
          </div>
          <span className="fp-label">{labels.home}</span>
        </button>

        {/* 2. ຄົ້ນຫາສິນຄ້າ (Search) */}
        <button
          type="button"
          key={poppingTab === 'search' ? `search-${popKey}` : 'search'}
          className={getBtnClass('search')}
          data-tab="search"
          aria-current={activeTab === 'search' ? 'page' : undefined}
          onClick={() => handlePress('search')}
        >
          <div className="fp-icon">
            <svg
              width="21"
              height="21"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
          <span className="fp-label">{labels.search}</span>
        </button>

        {/* 3. ການແຈ້ງເຕືອນ (Center Soft Light-Blue Raised Button) */}
        <button
          type="button"
          key={poppingTab === 'notifications' ? `notifications-${popKey}` : 'notifications'}
          className={getBtnClass('notifications', true)}
          data-tab="notifications"
          aria-current={activeTab === 'notifications' ? 'page' : undefined}
          onClick={() => handlePress('notifications')}
        >
          <div className="fp-icon">
            <svg
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
              />
            </svg>
            {notificationCount > 0 && (
              <span className="fp-notif-dot" aria-label={`${notificationCount}`} />
            )}
          </div>
          <span className="fp-label">{labels.notifications}</span>
        </button>

        {/* 4. ແຊັດ (Chat) */}
        <button
          type="button"
          key={poppingTab === 'chat' ? `chat-${popKey}` : 'chat'}
          className={getBtnClass('chat')}
          data-tab="chat"
          aria-current={activeTab === 'chat' ? 'page' : undefined}
          onClick={() => handlePress('chat')}
        >
          <div className="fp-icon">
            <svg
              width="21"
              height="21"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.95"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z"
              />
            </svg>
            {unreadChatCount > 0 && (
              <span
                className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#FF4D6D] ring-2 ring-white"
                aria-label={`${unreadChatCount}`}
              />
            )}
          </div>
          <span className="fp-label">{labels.chat}</span>
        </button>

        {/* 5. ໂປຣໄຟລ໌ (Profile) */}
        <button
          type="button"
          key={poppingTab === 'profile' ? `profile-${popKey}` : 'profile'}
          className={getBtnClass('profile')}
          data-tab="profile"
          aria-current={activeTab === 'profile' ? 'page' : undefined}
          onClick={() => handlePress('profile')}
        >
          <div className="fp-icon">
            <svg
              width="21"
              height="21"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.95"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
              />
            </svg>
          </div>
          <span className="fp-label">{labels.profile}</span>
        </button>
      </div>
    </nav>
  );
};
