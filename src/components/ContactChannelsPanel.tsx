import React from 'react';
import { ExternalLink } from 'lucide-react';
import { AppLanguage } from '../types/shop';
import { TRANSLATIONS } from '../i18n/translations';

interface ContactChannelsPanelProps {
  onCopyText?: (label: string, value: string) => void;
  supportEmail?: string;
  language?: AppLanguage;
}

const WhatsAppLogo: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <circle cx="16" cy="16" r="15" fill="#25D366" />
    <path
      d="M23.1 8.9A9.9 9.9 0 0 0 7.5 20.8L6.2 25.5l4.8-1.3a9.9 9.9 0 0 0 4.7 1.2h.1a9.9 9.9 0 0 0 7.3-16.5Zm-7.3 14.8h-.1a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-2.9.8.8-2.8-.2-.3a8.2 8.2 0 1 1 6.9 3.6Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.7.8-.8 1-.2.2-.3.2-.5.1-.2-.1-1-.4-2-1.2-.7-.7-1.2-1.5-1.4-1.7-.1-.2 0-.4.1-.5l.4-.5c.1-.1.2-.2.3-.4.1-.2 0-.3 0-.4-.1-.1-.6-1.4-.8-1.9-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.1s.9 2.5 1 2.6c.1.2 1.8 2.8 4.4 3.9.6.3 1.1.4 1.5.5.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.5-.3Z"
      fill="#FFFFFF"
    />
  </svg>
);

const FacebookLogo: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <circle cx="16" cy="16" r="15" fill="#1877F2" />
    <path
      d="M17.8 26.5V17.4h3l.5-3.6h-3.5v-2.3c0-1 .3-1.8 1.8-1.8h1.9V6.5c-.3 0-1.5-.1-2.8-.1-2.8 0-4.7 1.7-4.7 4.8v2.6h-3.1v3.6H14v9.1h3.8Z"
      fill="#FFFFFF"
    />
  </svg>
);

export const ContactChannelsPanel: React.FC<ContactChannelsPanelProps> = ({
  language = 'lo',
}) => {
  const t = TRANSLATIONS[language];

  const channels = [
    {
      id: 'whatsapp',
      ariaLabel: 'WhatsApp',
      href: 'https://wa.me/8562097315462',
      actionLabel: t.chatWhatsapp,
      logo: <WhatsAppLogo className="w-8 h-8" />,
      iconBg: 'bg-emerald-50 border-emerald-100',
    },
    {
      id: 'facebook',
      ariaLabel: 'Facebook',
      href: 'https://www.facebook.com/share/1MqXjbbNK8/?mibextid=wwXIfr',
      actionLabel: t.openFacebook,
      logo: <FacebookLogo className="w-8 h-8" />,
      iconBg: 'bg-blue-50 border-blue-100',
    },
  ];

  return (
    <div className="bg-white border border-sky-100 rounded-3xl p-6 sm:p-7 shadow-xs space-y-5">
      <div>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-sky-950 tracking-tight">
          {t.contactChannelsTitle}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          {t.contactChannelsDesc}
        </p>
      </div>

      <div className="divide-y divide-sky-50 border border-sky-100 rounded-2xl overflow-hidden bg-[#FBFDFF]">
        {channels.map((ch) => (
          <div
            key={ch.id}
            className="p-4 flex items-center justify-between gap-4 hover:bg-sky-50/40 transition-colors"
          >
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${ch.iconBg}`}
            >
              {ch.logo}
            </div>

            <a
              href={ch.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={ch.ariaLabel}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition-colors whitespace-nowrap"
            >
              <span>{ch.actionLabel}</span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
          </div>
        ))}
      </div>
    </div>
  );
};
