import React, { useRef, useState } from 'react';
import { X } from 'lucide-react';

interface SwipeableToastProps {
  onDismiss: () => void;
  className?: string;
  role?: 'status' | 'alert';
  ariaLive?: 'polite' | 'assertive';
  showCloseButton?: boolean;
  children: React.ReactNode;
}

/**
 * Swipe-to-dismiss notification wrapper:
 * Supports Swipe Up (dy < -32px) or Swipe Left / Right (|dx| > 50px) via touch or pointer drag
 * to hide the notification visually without deleting any underlying record.
 */
export const SwipeableToast: React.FC<SwipeableToastProps> = ({
  onDismiss,
  className = '',
  role = 'status',
  ariaLive = 'polite',
  showCloseButton = true,
  children,
}) => {
  const startRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const offsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);

  const beginDrag = (clientX: number, clientY: number) => {
    startRef.current = { x: clientX, y: clientY, active: true };
    offsetRef.current = { x: 0, y: 0 };
    setIsDragging(true);
  };

  const moveDrag = (clientX: number, clientY: number) => {
    if (!startRef.current.active) return;
    const dx = clientX - startRef.current.x;
    const dy = clientY - startRef.current.y;
    // Allow swiping left, right, or up (dampen downward pull so user clearly feels swipe-up/side)
    const clampedY = dy > 0 ? Math.min(18, dy * 0.25) : dy;
    offsetRef.current = { x: dx, y: clampedY };
    setOffset({ x: dx, y: clampedY });
  };

  const finishDrag = () => {
    if (!startRef.current.active) return;
    startRef.current.active = false;
    setIsDragging(false);

    const { x, y } = offsetRef.current;
    const swipedUp = y < -32;
    const swipedSide = Math.abs(x) > 52;

    if (swipedUp || swipedSide) {
      setIsDismissing(true);
      const next = {
        x: swipedSide ? (x > 0 ? 220 : -220) : x,
        y: swipedUp ? -110 : y,
      };
      offsetRef.current = next;
      setOffset(next);
      window.setTimeout(() => {
        onDismiss();
      }, 150);
    } else {
      offsetRef.current = { x: 0, y: 0 };
      setOffset({ x: 0, y: 0 });
    }
  };

  React.useEffect(() => {
    if (!isDragging) return;
    const handleWinMove = (e: MouseEvent) => {
      moveDrag(e.clientX, e.clientY);
    };
    const handleWinUp = () => {
      finishDrag();
    };
    window.addEventListener('mousemove', handleWinMove);
    window.addEventListener('mouseup', handleWinUp);
    return () => {
      window.removeEventListener('mousemove', handleWinMove);
      window.removeEventListener('mouseup', handleWinUp);
    };
  }, [isDragging]);

  const dragDistance = Math.max(Math.abs(offset.x), Math.abs(Math.min(0, offset.y)));
  const opacity = isDismissing
    ? 0
    : Math.max(0.25, 1 - dragDistance / 180);

  return (
    <div
      role={role}
      aria-live={ariaLive}
      data-swipeable-notification="true"
      onTouchStart={(e) => {
        if (e.touches.length === 1) {
          beginDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      }}
      onTouchMove={(e) => {
        if (e.touches.length === 1) {
          moveDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      }}
      onTouchEnd={finishDrag}
      onTouchCancel={finishDrag}
      onMouseDown={(e) => {
        if (e.button !== 0) return;
        beginDrag(e.clientX, e.clientY);
      }}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        opacity,
        transition: isDragging
          ? 'none'
          : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease',
        touchAction: 'none',
      }}
      className={`select-none cursor-grab active:cursor-grabbing ${className}`}
    >
      <div className="relative flex items-center gap-2.5">
        <div className="flex-1 min-w-0">{children}</div>
        {showCloseButton && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDismiss();
            }}
            aria-label="ປິດການແຈ້ງເຕືອນ"
            title="ປັດຂຶ້ນ / ປັດຊ້າຍ-ຂວາ ຫຼື ກົດເພື່ອປິດ"
            className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
