import React, { useEffect, useState } from 'react';

export interface FlyingCartItem {
  id: string;
  image: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

interface FlyToCartOverlayProps {
  items: FlyingCartItem[];
}

const FlyingParticle: React.FC<{ item: FlyingCartItem }> = ({ item }) => {
  const [phase, setPhase] = useState<'start' | 'mid' | 'end'>('start');

  useEffect(() => {
    const raf1 = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setPhase('mid');
      });
    });
    const timer = window.setTimeout(() => {
      setPhase('end');
    }, 380);
    return () => {
      window.cancelAnimationFrame(raf1);
      window.clearTimeout(timer);
    };
  }, []);

  const dx = item.endX - item.startX;
  const dy = item.endY - item.startY;
  // Midpoint bounces softly upward in a graceful floating arc before landing in the cart (~1000ms total)
  const midX = dx * 0.42;
  const midY = Math.min(dy * 0.35 - 64, -48);

  const transform =
    phase === 'start'
      ? 'translate3d(0, 0, 0) scale(1.06)'
      : phase === 'mid'
      ? `translate3d(${midX}px, ${midY}px, 0) scale(0.86) rotate(-8deg)`
      : `translate3d(${dx}px, ${dy}px, 0) scale(0.32) rotate(6deg)`;

  const opacity = phase === 'end' ? 0.25 : 1;
  const transition =
    phase === 'mid'
      ? 'transform 400ms cubic-bezier(0.22, 0.85, 0.32, 1), opacity 400ms ease-out'
      : 'transform 620ms cubic-bezier(0.32, 0.08, 0.24, 1), opacity 620ms ease-in';

  return (
    <div
      style={{
        left: `${item.startX - 28}px`,
        top: `${item.startY - 28}px`,
        transform,
        opacity,
        transition,
      }}
      className="fixed z-[80] pointer-events-none w-14 h-14 rounded-2xl bg-white border-2 border-sky-500 shadow-2xl shadow-sky-400/30 p-1 flex items-center justify-center"
    >
      {item.image?.trim() ? (
        <img
          src={item.image.trim()}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain rounded-xl"
        />
      ) : null}
      <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-gradient-to-br from-rose-500 to-orange-500 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
        +1
      </span>
    </div>
  );
};

export const FlyToCartOverlay: React.FC<FlyToCartOverlayProps> = ({ items }) => {
  if (items.length === 0) return null;

  return (
    <div aria-hidden="true" className="fixed inset-0 z-[80] pointer-events-none overflow-hidden">
      {items.map((item) => (
        <FlyingParticle key={item.id} item={item} />
      ))}
    </div>
  );
};
