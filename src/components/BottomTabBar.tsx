import React from 'react';
import { Home, List, Bell, User } from 'lucide-react';

export type AppTab = 'home' | 'categories' | 'notifications' | 'account';

interface BottomTabBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  notificationCount?: number;
}

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  activeTab,
  onSelectTab,
  notificationCount = 0,
}) => {
  const tabs: Array<{
    id: AppTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'home', label: 'ໜ້າຫຼັກ', icon: Home },
    { id: 'categories', label: 'ໝວດໝູ່', icon: List },
    {
      id: 'notifications',
      label: 'ແຈ້ງເຕືອນ',
      icon: Bell,
      badge: notificationCount,
    },
    { id: 'account', label: 'ບັນຊີຂອງຂ້ອຍ', icon: User },
  ];

  return (
    <nav
      aria-label="ເມນູລຸ່ມ"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/96 border-t border-slate-200/80 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_-6px_rgba(10,52,99,0.12)]"
    >
      <div className="grid grid-cols-4 items-center h-16">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`min-h-[44px] touch-manipulation active:scale-[0.95] flex flex-col items-center justify-center gap-1 transition-colors relative ${
                isActive
                  ? 'text-[#0891B2]'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {tab.badge && tab.badge > 0 ? (
                  <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold font-mono-tabular flex items-center justify-center">
                    {tab.badge}
                  </span>
                ) : null}
              </div>
              <span
                className={`text-[11px] leading-none whitespace-nowrap ${
                  isActive ? 'font-bold' : 'font-medium'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
