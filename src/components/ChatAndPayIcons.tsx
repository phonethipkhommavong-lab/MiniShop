import React from 'react';

/**
 * Circular sky-blue gradient send arrow icon matching the uploaded send icon asset.
 */
export const GradientSendIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => {
  const gradId = React.useId();
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="4"
          y1="24"
          x2="44"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#8DEEFF" />
          <stop offset="50%" stopColor="#77C3FF" />
          <stop offset="100%" stopColor="#7A9AFF" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="22.5" fill={`url(#${gradId})`} />
      <path
        d="M14.2 14.4C13.6 14.1 13 14.7 13.3 15.3L17.4 23.4C17.6 23.8 17.6 24.2 17.4 24.6L13.3 32.7C13 33.3 13.6 33.9 14.2 33.6L35.4 24.9C36.1 24.6 36.1 23.4 35.4 23.1L14.2 14.4Z"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/**
 * Credit card with bottom-left circular checkmark badge matching the uploaded payment icon asset.
 * Uses `currentColor` with a transparent background so it stays crisp on both blue and white buttons.
 */
export const CreditCardCheckIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => {
  const maskId = React.useId();
  return (
    <svg
      viewBox="0 0 32 26"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <mask id={maskId}>
          <rect width="32" height="26" fill="white" />
          {/* Cut out checkmark inside the bottom-left circle */}
          <path
            d="M4.6 17.9L7.4 20.6L12.6 15.1"
            stroke="black"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </mask>
      </defs>

      {/* Card outline & magnetic stripe (open bottom-left for the check badge) */}
      <path
        d="M6.5 9.8V4.4C6.5 2.8 7.8 1.5 9.4 1.5H27.1C28.7 1.5 30 2.8 30 4.4V18.1C30 19.7 28.7 21 27.1 21H16.2"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Top magnetic stripe bar */}
      <rect x="6.5" y="5.6" width="23.5" height="3.2" fill="currentColor" />

      {/* Overlapping twin circles on right side of card */}
      <circle cx="20.4" cy="14.4" r="2.7" fill="currentColor" />
      <circle cx="24.2" cy="14.4" r="2.7" fill="currentColor" />

      {/* Solid bottom-left circle with transparent checkmark cutout */}
      <circle
        cx="8.5"
        cy="17.8"
        r="6.5"
        fill="currentColor"
        mask={`url(#${maskId})`}
      />
    </svg>
  );
};

interface ChatSpeechBubbleProps {
  side: 'left' | 'right';
  children: React.ReactNode;
  className?: string;
}

/**
 * Capsule speech bubble with an organic curved tail:
 * - side="right": Sender's own message, tail at bottom-right
 * - side="left": Counterparty (Admin / Store / AI) message, tail at bottom-left
 */
export const ChatSpeechBubble: React.FC<ChatSpeechBubbleProps> = ({
  side,
  children,
  className = '',
}) => {
  const isRight = side === 'right';

  return (
    <div
      className={`relative mb-2 max-w-[86%] sm:max-w-[78%] rounded-[24px] px-4 py-2.5 text-xs sm:text-sm leading-relaxed break-words space-y-2 ${
        isRight
          ? 'bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#2563EB] text-white shadow-[0_6px_16px_-6px_rgba(37,99,235,0.45)]'
          : 'bg-white text-slate-800 border-[1.5px] border-blue-500 shadow-[0_4px_14px_-6px_rgba(37,99,235,0.2)]'
      } ${className}`}
    >
      <div className="relative z-10 space-y-2">{children}</div>

      {isRight ? (
        /* Bottom-right curved speech tail (sender) */
        <svg
          viewBox="0 0 24 14"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[7px] right-[14px] w-6 h-3.5"
        >
          <path
            d="M2 0C4.5 6.8 11.5 11.8 22.5 12.2C17.2 8.4 15.2 4.2 15.6 0H2Z"
            fill="#226CEB"
          />
        </svg>
      ) : (
        /* Bottom-left curved speech tail (counterparty) with seamless blue border */
        <svg
          viewBox="0 0 24 14"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[9px] left-[18px] w-6 h-3.5"
        >
          <path
            d="M21 0C17.5 6.2 10.8 11.2 1.8 12.2C6.8 8.3 8.8 4.2 8.4 0H21Z"
            fill="#FFFFFF"
          />
          <path
            d="M20.2 0.8C16.8 6.4 10.6 11.1 2.2 12.1C6.8 8.4 8.7 4.6 8.5 0.8"
            stroke="#3B82F6"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  );
};
