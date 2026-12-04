import React from 'react';

/**
 * Site-wide fluid 3D Glassmorphism atmospheric backdrop.
 * Blends icy white, luminous cyan, and subtle navy edge washes with
 * faint flowing curved ribbons and organic ambient glows behind both
 * customer front-end and admin back-end interfaces.
 */
export const AmbientGlassBackground: React.FC = () => (
  <div
    aria-hidden="true"
    data-ambient-bg="true"
    className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-gradient-to-br from-[#F4FAFF] via-[#E5F2FF] to-[#CFE4FF]"
  >
    {/* Deep navy atmospheric corner vignette washes (desktop GPU only to keep mobile 60fps) */}
    <div className="hidden md:block absolute -top-28 -right-28 w-[34rem] h-[34rem] rounded-full bg-gradient-to-br from-[#1D4ED8]/22 via-[#0EA5E9]/18 to-transparent blur-3xl" />
    <div className="hidden md:block absolute top-[28%] -left-32 w-[30rem] h-[30rem] rounded-full bg-gradient-to-tr from-[#38BDF8]/22 via-[#BAE6FD]/26 to-transparent blur-3xl" />
    <div className="hidden md:block absolute -bottom-32 right-[12%] w-[38rem] h-[38rem] rounded-full bg-gradient-to-tl from-[#0C4A6E]/20 via-[#0284C7]/14 to-transparent blur-3xl" />
    <div className="hidden md:block absolute bottom-[18%] left-[38%] w-[24rem] h-[24rem] rounded-full bg-white/60 blur-3xl" />

    {/* Faint flowing curved ribbons for dimensional depth */}
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full opacity-75"
    >
      <defs>
        <linearGradient id="ambientCurveA" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
          <stop offset="50%" stopColor="#7DD3FC" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.16" />
        </linearGradient>
        <linearGradient id="ambientCurveB" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#0C4A6E" stopOpacity="0.14" />
        </linearGradient>
      </defs>

      <path
        d="M-60 170 C 260 60, 560 290, 920 155 C 1170 60, 1340 120, 1500 60"
        fill="none"
        stroke="url(#ambientCurveA)"
        strokeWidth="2"
      />
      <path
        d="M-60 198 C 280 95, 575 315, 935 182 C 1185 90, 1345 148, 1500 92"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.6"
        strokeWidth="1.2"
      />
      <path
        d="M-80 540 C 240 430, 580 650, 960 510 C 1210 420, 1370 505, 1520 450"
        fill="none"
        stroke="url(#ambientCurveB)"
        strokeWidth="1.8"
      />
      <path
        d="M-60 760 C 310 660, 680 860, 1080 710 C 1280 635, 1410 700, 1510 660"
        fill="none"
        stroke="url(#ambientCurveA)"
        strokeWidth="2"
      />
      <path
        d="M960 -40 C 1030 160, 1210 260, 1480 300"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.55"
        strokeWidth="1.5"
      />
    </svg>
  </div>
);
