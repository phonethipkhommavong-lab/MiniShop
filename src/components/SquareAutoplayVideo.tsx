import React, { useEffect, useRef, useState } from 'react';
import { Video, Volume2, VolumeX } from 'lucide-react';

interface SquareAutoplayVideoProps {
  src: string;
  durationSec?: number;
  compact?: boolean;
  defaultUnmuted?: boolean;
  className?: string;
}

/**
 * 1:1 Square Product Video Player:
 * - Aspect Ratio 1:1 (aspect-square) with crisp object-cover framing
 * - Autoplay + Loop + Unmuted by default (gracefully falls back to muted only if browser policy blocks unmuted playback)
 * - Floating Lao Mute / Unmute toggle button so customers can control audio anytime
 */
export const SquareAutoplayVideo: React.FC<SquareAutoplayVideoProps> = ({
  src,
  durationSec,
  compact = false,
  defaultUnmuted = true,
  className = '',
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(!defaultUnmuted);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !src) return;

    let cancelled = false;
    const startPlayback = async () => {
      try {
        el.loop = true;
        el.muted = !defaultUnmuted;
        setIsMuted(!defaultUnmuted);
        await el.play();
      } catch {
        if (cancelled) return;
        // Browser autoplay policy blocked unmuted autoplay -> fall back to muted autoplay so video still plays automatically
        try {
          el.muted = true;
          setIsMuted(true);
          await el.play();
        } catch {
          // Ignore if playback cannot start yet
        }
      }
    };

    void startPlayback();
    return () => {
      cancelled = true;
    };
  }, [src, defaultUnmuted]);

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = videoRef.current;
    if (!el) return;
    const nextMuted = !isMuted;
    el.muted = nextMuted;
    setIsMuted(nextMuted);
    if (el.paused) {
      void el.play().catch(() => {});
    }
  };

  return (
    <div
      className={`relative aspect-square w-full rounded-2xl overflow-hidden bg-slate-950 border border-sky-200 shadow-sm ${className}`}
    >
      <video
        ref={videoRef}
        src={src}
        autoPlay
        loop
        muted={isMuted}
        playsInline
        preload="auto"
        className="w-full h-full object-cover bg-black"
      />

      {!compact && (
        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/75 backdrop-blur-xs text-cyan-200 text-[10px] font-bold border border-cyan-400/30 pointer-events-none">
          <Video className="w-3 h-3" />
          <span>
            ວິດີໂອສິນຄ້າ{durationSec ? ` (${durationSec} ວິນາທີ)` : ''}
          </span>
        </span>
      )}

      <button
        type="button"
        onClick={handleToggleMute}
        aria-label={isMuted ? 'ເປີດສຽງວິດີໂອ' : 'ປິດສຽງວິດີໂອ'}
        title={isMuted ? 'ເປີດສຽງ' : 'ປິດສຽງ'}
        className={`absolute ${
          compact ? 'bottom-1.5 right-1.5 px-2 py-1 text-[10px]' : 'bottom-2.5 right-2.5 px-3 py-1.5 text-xs'
        } inline-flex items-center gap-1.5 rounded-full bg-slate-950/80 hover:bg-slate-900 text-white font-bold border border-white/25 backdrop-blur-xs shadow-md transition-all active:scale-95 cursor-pointer`}
      >
        {isMuted ? (
          <>
            <VolumeX className={compact ? 'w-3 h-3 text-rose-300' : 'w-3.5 h-3.5 text-rose-300'} />
            <span>{compact ? 'ປິດສຽງ' : 'ເປີດສຽງ'}</span>
          </>
        ) : (
          <>
            <Volume2 className={compact ? 'w-3 h-3 text-emerald-300' : 'w-3.5 h-3.5 text-emerald-300'} />
            <span>{compact ? 'ມີສຽງ' : 'ປິດສຽງ'}</span>
          </>
        )}
      </button>
    </div>
  );
};
