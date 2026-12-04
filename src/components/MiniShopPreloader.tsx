import React, { useEffect, useId, useRef } from 'react';

interface MiniShopPreloaderProps {
  fading?: boolean;
  loadingText?: string;
  logoSize?: number;
  dropletCount?: number;
  onComplete?: () => void;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInCubic(t: number): number {
  return t * t * t;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export const MiniShopPreloader: React.FC<MiniShopPreloaderProps> = ({
  logoSize = 120,
  dropletCount = 7,
  onComplete,
}) => {
  const rawId = useId();
  const safeUid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const seedGradId = `msBlueSeed-${safeUid}`;
  const trailGradId = `msBlueTrail-${safeUid}`;
  const surfGradId = `msSurf-${safeUid}`;
  const extrGradId = `msExtr-${safeUid}`;

  const logoBadgeRef = useRef<HTMLDivElement | null>(null);
  const convergeRippleRef = useRef<HTMLDivElement | null>(null);
  const dropletGroupRefs = useRef<Array<SVGGElement | null>>([]);
  const dropletTrailRefs = useRef<Array<SVGPathElement | null>>([]);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let startTimestamp: number | null = null;
    let finished = false;

    const orbitRadius = logoSize / 2 + 26;
    const scaleFactor = logoSize / 150;

    const tPhase1 = 0.35;
    const tPhase2 = 0.65;
    const tPhase3 = 0.98;
    const tHoldEnd = prefersReducedMotion ? 1.0 : 1.75;
    const tExitEnd = prefersReducedMotion ? 1.3 : 2.15;

    if (convergeRippleRef.current) {
      convergeRippleRef.current.style.opacity = '0';
      convergeRippleRef.current.style.transform = 'scale(1)';
    }

    const step = (timestamp: number) => {
      if (finished) return;
      if (startTimestamp === null) startTimestamp = timestamp;
      const elapsed = (timestamp - startTimestamp) / 1000;

      let logoScale = 0;
      let logoOpacity = 1;
      let dropletRadius = 0;
      let swirlAngleOffset = 0;
      let dropletScale = 0;
      let dropletOpacity = 0;
      let trailOpacity = 0;
      let radialTilt = 0;

      if (prefersReducedMotion) {
        if (elapsed < 0.25) {
          const p = elapsed / 0.25;
          logoScale = 0.9 + 0.1 * easeOutCubic(p);
          logoOpacity = p;
        } else if (elapsed < tHoldEnd) {
          logoScale = 1.0;
          logoOpacity = 1;
        } else if (elapsed < tExitEnd) {
          const p = easeInOutCubic((elapsed - tHoldEnd) / (tExitEnd - tHoldEnd));
          logoScale = 1.0 + p * 0.06;
          logoOpacity = 1 - p;
        } else {
          finished = true;
          onCompleteRef.current?.();
          return;
        }
      } else if (elapsed < tPhase1) {
        // PHASE 1: Pop-in & Burst Out
        const p = elapsed / tPhase1;
        logoScale = 0.66 * easeOutBack(Math.min(1, p * 1.15));
        logoOpacity = Math.min(1, p * 3);

        const burst = easeOutCubic(p);
        dropletRadius = orbitRadius * burst;
        swirlAngleOffset = p * 1.25;
        dropletScale = scaleFactor * (0.45 + 0.55 * burst);
        dropletOpacity = Math.min(1, p * 2.5);
        trailOpacity = Math.sin(p * Math.PI) * 0.85;
        radialTilt = 28;
      } else if (elapsed < tPhase2) {
        // PHASE 2: Orbiting Water Droplets
        const p = (elapsed - tPhase1) / (tPhase2 - tPhase1);
        logoScale = 0.66 + Math.sin(p * Math.PI) * 0.02;
        logoOpacity = 1;

        dropletRadius = orbitRadius + Math.sin(p * Math.PI) * 5;
        swirlAngleOffset = 1.25 + p * 1.45;
        dropletScale = scaleFactor;
        dropletOpacity = 1;
        trailOpacity = 0.25;
        radialTilt = 82;
      } else if (elapsed < tPhase3) {
        // PHASE 3: Spiral Implosion & Logo Zoom-In
        const p = (elapsed - tPhase2) / (tPhase3 - tPhase2);
        const implosion = easeInCubic(p);
        const zoomIn = easeOutBack(p);

        logoScale = 0.66 + (1.0 - 0.66) * zoomIn;
        logoOpacity = 1;

        dropletRadius = orbitRadius * (1 - implosion);
        swirlAngleOffset = 2.7 + p * 2.1;
        dropletScale = scaleFactor * (1 - 0.45 * implosion);
        dropletOpacity = p > 0.85 ? (1 - p) / 0.15 : 1;
        trailOpacity = Math.sin(p * Math.PI) * 0.95;
        radialTilt = 165;

        if (p > 0.72 && convergeRippleRef.current) {
          const rp = (p - 0.72) / 0.28;
          convergeRippleRef.current.style.opacity = `${(1 - rp) * 0.75}`;
          convergeRippleRef.current.style.transform = `scale(${1 + rp * 0.32})`;
        }
      } else if (elapsed < tHoldEnd) {
        // PHASE 4A: Hold at Full Size (1.0)
        const p = (elapsed - tPhase3) / (tHoldEnd - tPhase3);
        logoScale = 1.0;
        logoOpacity = 1;
        dropletOpacity = 0;
        if (convergeRippleRef.current) {
          convergeRippleRef.current.style.opacity = `${Math.max(0, 0.25 * (1 - p * 3))}`;
          convergeRippleRef.current.style.transform = `scale(${1.32 + p * 0.12})`;
        }
      } else if (elapsed < tExitEnd) {
        // PHASE 4B: Smooth Fade / Zoom Out
        const p = easeInOutCubic((elapsed - tHoldEnd) / (tExitEnd - tHoldEnd));
        logoScale = 1.0 + p * 0.14;
        logoOpacity = 1 - p;
        dropletOpacity = 0;
        if (convergeRippleRef.current) {
          convergeRippleRef.current.style.opacity = '0';
        }
      } else {
        finished = true;
        onCompleteRef.current?.();
        return;
      }

      if (logoBadgeRef.current) {
        logoBadgeRef.current.style.transform = `scale(${logoScale.toFixed(4)})`;
        logoBadgeRef.current.style.opacity = logoOpacity.toFixed(3);
      }

      for (let i = 0; i < dropletCount; i++) {
        const groupEl = dropletGroupRefs.current[i];
        const trailEl = dropletTrailRefs.current[i];
        if (!groupEl) continue;

        const baseAngle = (i / dropletCount) * Math.PI * 2;
        const theta = baseAngle + swirlAngleOffset;
        const x = Math.cos(theta) * dropletRadius;
        const y = Math.sin(theta) * dropletRadius;
        const deg = (theta * 180) / Math.PI + 90 + radialTilt;

        groupEl.setAttribute(
          'transform',
          `translate(${x.toFixed(2)}, ${y.toFixed(2)}) rotate(${deg.toFixed(1)}) scale(${dropletScale.toFixed(3)})`
        );
        groupEl.setAttribute('opacity', dropletOpacity.toFixed(3));
        if (trailEl) {
          trailEl.setAttribute('opacity', trailOpacity.toFixed(3));
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      finished = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [logoSize, dropletCount]);

  const stagePx = Math.round(logoSize * 2.0);
  const droplets = Array.from({ length: dropletCount }, (_, idx) => idx);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Mini Shop"
      data-water-preloader="true"
      className="fixed inset-0 z-[99999] flex items-center justify-center pointer-events-none select-none"
      style={{ background: 'transparent' }}
    >
      <div
        className="relative flex items-center justify-center"
        style={{ width: `${stagePx}px`, height: `${stagePx}px` }}
      >
        <svg
          viewBox="-160 -160 320 320"
          className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          style={{ filter: 'drop-shadow(0px 3px 6px rgba(2, 132, 199, 0.38))' }}
        >
          <defs>
            <linearGradient id={seedGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="45%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
            <linearGradient id={trailGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0284C7" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g>
            {droplets.map((i) => (
              <g
                key={i}
                ref={(el) => {
                  dropletGroupRefs.current[i] = el;
                }}
                opacity="0"
              >
                <path
                  ref={(el) => {
                    dropletTrailRefs.current[i] = el;
                  }}
                  d="M -3.5,4 L 0,26 L 3.5,4 Z"
                  fill={`url(#${trailGradId})`}
                  opacity="0"
                />
                <path
                  d="M 0,-11 C 5.5,-3 7.5,2.5 7.5,6.5 C 7.5,11 4.2,14 0,14 C -4.2,14 -7.5,11 -7.5,6.5 C -7.5,2.5 -5.5,-3 0,-11 Z"
                  fill={`url(#${seedGradId})`}
                />
                <ellipse
                  cx="-2.2"
                  cy="3.5"
                  rx="1.6"
                  ry="4.2"
                  transform="rotate(-16 -2.2 3.5)"
                  fill="#FFFFFF"
                  opacity="0.88"
                />
              </g>
            ))}
          </g>
        </svg>

        <div
          ref={convergeRippleRef}
          className="absolute rounded-full pointer-events-none"
          style={{
            width: `${logoSize}px`,
            height: `${logoSize}px`,
            border: '2px solid rgba(56, 189, 248, 0.72)',
            opacity: 0,
          }}
        />

        <div
          ref={logoBadgeRef}
          className="ms-preloader-badge relative rounded-full flex items-center justify-center"
          style={{
            width: `${logoSize}px`,
            height: `${logoSize}px`,
            transform: 'scale(0)',
            opacity: 0,
            willChange: 'transform, opacity',
          }}
        >
          <div
            className="absolute rounded-full pointer-events-none"
            style={{
              inset: '5px',
              border: '1.5px solid rgba(255, 255, 255, 0.72)',
            }}
          />

          <svg
            viewBox="0 0 360 320"
            className="w-[86%] h-[86%] overflow-visible"
            style={{ filter: 'drop-shadow(0px 4px 5px rgba(10, 114, 173, 0.34))' }}
            aria-label="Mini Shop"
          >
            <defs>
              <linearGradient id={surfGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="50%" stopColor="#DCF8FE" />
                <stop offset="100%" stopColor="#9BE5FA" />
              </linearGradient>
              <linearGradient id={extrGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#2BB5E8" />
                <stop offset="100%" stopColor="#0D85C4" />
              </linearGradient>
            </defs>
            <g style={{ fontFamily: "'Lobster', cursive", fontWeight: 700 }}>
              <text
                x="180"
                y="142"
                textAnchor="middle"
                fontSize="104"
                fill={`url(#${extrGradId})`}
                stroke={`url(#${extrGradId})`}
                strokeWidth="18"
                strokeLinejoin="round"
                transform="translate(0,7)"
              >
                Mini
              </text>
              <text
                x="180"
                y="142"
                textAnchor="middle"
                fontSize="104"
                fill="#FFFFFF"
                stroke="#FFFFFF"
                strokeWidth="13"
                strokeLinejoin="round"
              >
                Mini
              </text>
              <text
                x="180"
                y="142"
                textAnchor="middle"
                fontSize="104"
                fill="#66D4F5"
                stroke="#45C3EC"
                strokeWidth="5"
                strokeLinejoin="round"
              >
                Mini
              </text>
              <text
                x="180"
                y="142"
                textAnchor="middle"
                fontSize="104"
                fill={`url(#${surfGradId})`}
              >
                Mini
              </text>
            </g>
            <g style={{ fontFamily: "'Lobster', cursive", fontWeight: 700 }}>
              <text
                x="180"
                y="246"
                textAnchor="middle"
                fontSize="108"
                fill={`url(#${extrGradId})`}
                stroke={`url(#${extrGradId})`}
                strokeWidth="18"
                strokeLinejoin="round"
                transform="translate(0,7)"
              >
                Shop
              </text>
              <text
                x="180"
                y="246"
                textAnchor="middle"
                fontSize="108"
                fill="#FFFFFF"
                stroke="#FFFFFF"
                strokeWidth="13"
                strokeLinejoin="round"
              >
                Shop
              </text>
              <text
                x="180"
                y="246"
                textAnchor="middle"
                fontSize="108"
                fill="#66D4F5"
                stroke="#45C3EC"
                strokeWidth="5"
                strokeLinejoin="round"
              >
                Shop
              </text>
              <text
                x="180"
                y="246"
                textAnchor="middle"
                fontSize="108"
                fill={`url(#${surfGradId})`}
              >
                Shop
              </text>
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};
