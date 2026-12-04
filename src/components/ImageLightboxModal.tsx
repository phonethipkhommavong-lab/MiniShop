import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

export interface LightboxImageItem {
  url: string;
  caption?: string;
  subcaption?: string;
}

interface ImageLightboxModalProps {
  isOpen: boolean;
  images: LightboxImageItem[];
  initialIndex?: number;
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;

export const ImageLightboxModal: React.FC<ImageLightboxModalProps> = ({
  isOpen,
  images,
  initialIndex = 0,
  onClose,
}) => {
  const safeImages = images.filter((img) => Boolean(img?.url));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const pinchStartRef = useRef<{ dist: number; startScale: number } | null>(null);
  const lastTapRef = useRef<number>(0);
  const movedDuringPointerRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    const clamped = Math.max(0, Math.min(initialIndex, Math.max(0, safeImages.length - 1)));
    setCurrentIndex(clamped);
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, [isOpen, initialIndex, safeImages.length]);

  const resetZoom = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const goPrev = useCallback(() => {
    if (safeImages.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + safeImages.length) % safeImages.length);
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, [safeImages.length]);

  const goNext = useCallback(() => {
    if (safeImages.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % safeImages.length);
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, [safeImages.length]);

  const adjustScale = useCallback((delta: number) => {
    setScale((prev) => {
      const next = Math.max(MIN_SCALE, Math.min(MAX_SCALE, Number((prev + delta).toFixed(2))));
      if (next <= 1) {
        setOffset({ x: 0, y: 0 });
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      } else if (e.key === 'ArrowRight') {
        goNext();
      } else if (e.key === '+' || e.key === '=') {
        adjustScale(0.5);
      } else if (e.key === '-') {
        adjustScale(-0.5);
      } else if (e.key === '0') {
        resetZoom();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, goPrev, goNext, adjustScale, resetZoom]);

  if (!isOpen || safeImages.length === 0) return null;

  const activeItem = safeImages[Math.min(currentIndex, safeImages.length - 1)];

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.35 : -0.35;
    adjustScale(delta);
  };

  const handleDoubleZoom = () => {
    setScale((prev) => {
      if (prev > 1.2) {
        setOffset({ x: 0, y: 0 });
        return 1;
      }
      return 2.4;
    });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    movedDuringPointerRef.current = false;
    if (scale > 1) {
      setIsDragging(true);
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        origX: offset.x,
        origY: offset.y,
      };
    } else if (safeImages.length > 1) {
      swipeStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        time: Date.now(),
      };
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (dragStartRef.current && scale > 1) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        movedDuringPointerRef.current = true;
      }
      setOffset({
        x: dragStartRef.current.origX + dx,
        y: dragStartRef.current.origY + dy,
      });
    }
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (dragStartRef.current) {
      dragStartRef.current = null;
      setIsDragging(false);
    }
    if (swipeStartRef.current && scale === 1 && safeImages.length > 1) {
      const dx = e.clientX - swipeStartRef.current.x;
      const dy = e.clientY - swipeStartRef.current.y;
      swipeStartRef.current = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        movedDuringPointerRef.current = true;
        if (dx < 0) goNext();
        else goPrev();
      }
    }
  };

  const getTouchDist = (t1: React.Touch, t2: React.Touch) => {
    const dx = t1.clientX - t2.clientX;
    const dy = t1.clientY - t2.clientY;
    return Math.hypot(dx, dy);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    movedDuringPointerRef.current = false;
    if (e.touches.length === 2) {
      pinchStartRef.current = {
        dist: getTouchDist(e.touches[0], e.touches[1]),
        startScale: scale,
      };
      dragStartRef.current = null;
      swipeStartRef.current = null;
      return;
    }

    if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        lastTapRef.current = 0;
        handleDoubleZoom();
        return;
      }
      lastTapRef.current = now;

      const touch = e.touches[0];
      if (scale > 1) {
        setIsDragging(true);
        dragStartRef.current = {
          x: touch.clientX,
          y: touch.clientY,
          origX: offset.x,
          origY: offset.y,
        };
      } else {
        swipeStartRef.current = {
          x: touch.clientX,
          y: touch.clientY,
          time: now,
        };
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const dist = getTouchDist(e.touches[0], e.touches[1]);
      if (pinchStartRef.current.dist > 0) {
        const ratio = dist / pinchStartRef.current.dist;
        const nextScale = Math.max(
          MIN_SCALE,
          Math.min(MAX_SCALE, Number((pinchStartRef.current.startScale * ratio).toFixed(2)))
        );
        setScale(nextScale);
        if (nextScale <= 1) {
          setOffset({ x: 0, y: 0 });
        }
        movedDuringPointerRef.current = true;
      }
      return;
    }

    if (e.touches.length === 1 && dragStartRef.current && scale > 1) {
      const touch = e.touches[0];
      const dx = touch.clientX - dragStartRef.current.x;
      const dy = touch.clientY - dragStartRef.current.y;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        movedDuringPointerRef.current = true;
      }
      setOffset({
        x: dragStartRef.current.origX + dx,
        y: dragStartRef.current.origY + dy,
      });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) {
      pinchStartRef.current = null;
    }
    if (e.touches.length === 0) {
      setIsDragging(false);
      dragStartRef.current = null;
      if (swipeStartRef.current && scale === 1 && safeImages.length > 1) {
        const changed = e.changedTouches[0];
        if (changed) {
          const dx = changed.clientX - swipeStartRef.current.x;
          const dy = changed.clientY - swipeStartRef.current.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            if (dx < 0) goNext();
            else goPrev();
          }
        }
      }
      swipeStartRef.current = null;
    }
  };

  return (
    <div
      data-fullscreen-dialog="true"
      className="fixed inset-0 z-[140] bg-slate-950/92 backdrop-blur-md flex flex-col select-none touch-none animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label={activeItem.caption || 'Full screen image viewer'}
      onClick={onClose}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onWheel={handleWheel}
    >
      {/* Top Controls Bar */}
      <div
        className="shrink-0 px-3 sm:px-5 py-3 flex items-center justify-between gap-3 bg-gradient-to-b from-black/75 to-transparent z-20"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0 flex items-center gap-2.5 text-white">
          {safeImages.length > 1 && (
            <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-mono-tabular font-bold shrink-0">
              {currentIndex + 1} / {safeImages.length}
            </span>
          )}
          <div className="min-w-0">
            {activeItem.caption && (
              <p className="text-xs sm:text-sm font-bold text-white truncate">
                {activeItem.caption}
              </p>
            )}
            {activeItem.subcaption && (
              <p className="text-[11px] text-sky-200 truncate">
                {activeItem.subcaption}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => adjustScale(-0.5)}
            disabled={scale <= MIN_SCALE}
            aria-label="Zoom out"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-40 text-white flex items-center justify-center transition-colors"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="px-2 text-xs font-mono-tabular font-bold text-white/90 min-w-[46px] text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => adjustScale(0.5)}
            disabled={scale >= MAX_SCALE}
            aria-label="Zoom in"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-40 text-white flex items-center justify-center transition-colors"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          {scale > 1 && (
            <button
              type="button"
              onClick={resetZoom}
              aria-label="Reset zoom"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close image preview"
            className="w-9 h-9 rounded-full bg-white/20 hover:bg-rose-600 text-white flex items-center justify-center transition-colors ml-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Viewport — clicking outside the image frame closes immediately */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden px-4 sm:px-14 py-2">
        {safeImages.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Previous image"
            className="absolute left-2 sm:left-4 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        <img
          src={activeItem.url}
          alt={activeItem.caption || 'Preview'}
          referrerPolicy="no-referrer"
          draggable={false}
          onClick={(e) => {
            e.stopPropagation();
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            handleDoubleZoom();
          }}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transition: isDragging ? 'none' : 'transform 160ms ease-out',
            cursor: scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in',
          }}
          className="max-w-full max-h-full object-contain rounded-xl shadow-2xl select-none"
        />

        {safeImages.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label="Next image"
            className="absolute right-2 sm:right-4 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white flex items-center justify-center transition-colors"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Bottom Hint & Thumbnail Strip */}
      <div
        className="shrink-0 px-4 py-2.5 bg-gradient-to-t from-black/80 to-transparent z-20 space-y-2"
        onClick={(e) => e.stopPropagation()}
      >
        {safeImages.length > 1 && (
          <div className="flex items-center justify-center gap-2 overflow-x-auto pb-1">
            {safeImages.map((item, idx) => (
              <button
                key={`${item.url.slice(0, 32)}-${idx}`}
                type="button"
                onClick={() => {
                  setCurrentIndex(idx);
                  resetZoom();
                }}
                className={`w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 bg-white/10 transition-all ${
                  idx === currentIndex
                    ? 'border-sky-400 scale-105 ring-2 ring-sky-400/50'
                    : 'border-white/25 opacity-65 hover:opacity-100'
                }`}
              >
                <img
                  src={item.url}
                  alt={item.caption || `Image ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
        <p className="text-center text-[11px] text-white/65">
          ແຕະສອງຄັ້ງ ຫຼື ຖ່າງນິ້ວເພື່ອຊູມ · ຄລິກພື້ນທີ່ວ່າງດ້ານນອກຮູບເພື່ອປິດ
        </p>
      </div>
    </div>
  );
};
