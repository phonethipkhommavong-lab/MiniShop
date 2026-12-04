import React, { useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Sparkles,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ProductReviewVideo } from '../types/shop';

interface ProductReviewVideoPlayerProps {
  video: ProductReviewVideo;
  productImage: string;
  productName: string;
}

export const ProductReviewVideoPlayer: React.FC<ProductReviewVideoPlayerProps> = ({
  video,
  productImage,
  productName,
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [viewMode, setViewMode] = useState<'normal' | 'fullscreen' | 'minimized' | 'closed'>('normal');
  const [elapsedSec, setElapsedSec] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const oscTimerRef = useRef<number | null>(null);

  // Preload product image for canvas rendering (without forcing CORS errors on third-party origins)
  useEffect(() => {
    let active = true;
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      if (active) {
        imgRef.current = img;
      }
    };
    img.onerror = () => {
      if (active) {
        imgRef.current = null;
      }
    };
    img.src = productImage;
    return () => {
      active = false;
    };
  }, [productImage]);

  // Close AudioContext cleanly on unmount so Chrome never hits the hardware AudioContext limit
  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  // Subtle ambient audio synth when unmuted & playing
  useEffect(() => {
    const cleanupAudio = () => {
      if (oscTimerRef.current) {
        window.clearInterval(oscTimerRef.current);
        oscTimerRef.current = null;
      }
      if (gainNodeRef.current) {
        try {
          gainNodeRef.current.gain.value = 0;
        } catch {
          // ignore
        }
      }
    };

    if (!isPlaying || isMuted || viewMode === 'closed') {
      cleanupAudio();
      return cleanupAudio;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current && AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (!ctx) return cleanupAudio;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 739.99];
      let step = 0;
      const playTone = () => {
        if (!ctx || ctx.state !== 'running') return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        gainNodeRef.current = gain;
        osc.type = 'sine';
        osc.frequency.value = notes[step % notes.length];
        step += 1;
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.52);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.55);
      };
      playTone();
      oscTimerRef.current = window.setInterval(playTone, 650);
    } catch {
      // AudioContext blocked or unsupported
    }

    return cleanupAudio;
  }, [isPlaying, isMuted, viewMode]);

  // Animated 3–10s AI unboxing & hands-on reel canvas loop
  useEffect(() => {
    if (viewMode === 'closed') return;
    let rafId = 0;
    let lastTs = performance.now();
    let progress = elapsedSec;
    let lastDisplayedDeci = -1;

    const draw = (ts: number) => {
      const dt = Math.min(0.1, (ts - lastTs) / 1000);
      lastTs = ts;
      if (isPlaying) {
        progress = (progress + dt) % video.durationSec;
        const deci = Math.floor(progress * 5);
        if (deci !== lastDisplayedDeci) {
          lastDisplayedDeci = deci;
          setElapsedSec(progress);
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const pct = progress / video.durationSec;

          // Studio gradient backdrop
          const grad = ctx.createLinearGradient(0, 0, w, h);
          grad.addColorStop(0, '#0C4A6E');
          grad.addColorStop(0.55, '#0284C7');
          grad.addColorStop(1, '#0F172A');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Soft ambient bokeh ring
          const ringX = w * (0.25 + 0.5 * Math.sin(pct * Math.PI * 2));
          const ringY = h * 0.25;
          const radial = ctx.createRadialGradient(ringX, ringY, 10, ringX, ringY, 120);
          radial.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
          radial.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = radial;
          ctx.fillRect(0, 0, w, h);

          // Smooth zoom & gentle pan showcasing product unboxing
          const img = imgRef.current;
          if (img && img.complete && img.naturalWidth > 0) {
            const scale = 1.04 + Math.sin(pct * Math.PI) * 0.14;
            const panX = Math.sin(pct * Math.PI * 2) * 14;
            const panY = Math.cos(pct * Math.PI * 2) * 8;
            const drawW = w * 0.72 * scale;
            const drawH = h * 0.62 * scale;
            const x = (w - drawW) / 2 + panX;
            const y = (h - drawH) / 2 - 10 + panY;

            ctx.save();
            ctx.beginPath();
            if (typeof ctx.roundRect === 'function') {
              ctx.roundRect(x, y, drawW, drawH, 18);
            } else {
              ctx.rect(x, y, drawW, drawH);
            }
            ctx.clip();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x, y, drawW, drawH);
            ctx.drawImage(img, x, y, drawW, drawH);
            ctx.restore();
          }

          // Dynamic highlight subtitle pill rotating across clip segments
          const hlIndex = Math.min(
            video.highlights.length - 1,
            Math.floor(pct * video.highlights.length)
          );
          const highlightText = video.highlights[hlIndex] || video.title;

          ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.beginPath();
          ctx.roundRect(14, h - 56, w - 28, 38, 12);
          ctx.fill();

          ctx.fillStyle = '#E0F2FE';
          ctx.font = 'bold 13px sans-serif';
          ctx.fillText(`★ ${highlightText}`, 24, h - 32);
        }
      }
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, video, viewMode]);

  if (viewMode === 'closed') {
    return (
      <button
        type="button"
        onClick={() => {
          setViewMode('normal');
          setIsPlaying(true);
        }}
        className="w-full py-2.5 px-3 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-xs font-bold text-sky-800 flex items-center justify-center gap-2 transition-colors"
      >
        <Video className="w-4 h-4 text-sky-600" />
        <span>ເປີດວິດີໂອຣີວິວສິນຄ້າອີກຄັ້ງ ({video.durationSec} ວິນາທີ)</span>
      </button>
    );
  }

  const progressPct = Math.min(100, (elapsedSec / video.durationSec) * 100);
  const timeDisplay = `0:0${Math.floor(elapsedSec)} / 0:${video.durationSec >= 10 ? video.durationSec : `0${video.durationSec}`}`;

  const playerInner = (
    <div
      className={`relative rounded-2xl overflow-hidden bg-slate-950 border border-sky-300/60 shadow-lg flex flex-col ${
        viewMode === 'fullscreen'
          ? 'w-full max-w-xl aspect-square'
          : viewMode === 'minimized'
          ? 'w-full h-24'
          : 'w-full aspect-square'
      }`}
    >
      <canvas
        ref={canvasRef}
        width={420}
        height={315}
        className={`w-full h-full object-cover ${
          viewMode === 'minimized' ? 'opacity-40' : 'opacity-100'
        }`}
      />

      {/* Top Overlay: AI Review badge + Expand / Minimize / Close controls */}
      <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1.5 z-10">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-950/70 backdrop-blur-xs text-[10px] font-bold text-cyan-300 border border-white/15 truncate">
          <Sparkles className="w-3 h-3 shrink-0" />
          <span className="truncate">
            ຣີວິວແກະກ່ອງ · {video.reviewerName}
          </span>
        </span>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              setViewMode((m) => (m === 'minimized' ? 'normal' : 'minimized'))
            }
            title={viewMode === 'minimized' ? 'ຂະຫຍາຍຂະໜາດປົກກະຕິ' : 'ຫຍໍ້ວິດີໂອ'}
            className="w-7 h-7 rounded-lg bg-slate-950/70 hover:bg-slate-900 text-white flex items-center justify-center border border-white/15 transition-colors"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() =>
              setViewMode((m) => (m === 'fullscreen' ? 'normal' : 'fullscreen'))
            }
            title={viewMode === 'fullscreen' ? 'ອອກຈາກເຕັມໜ້າຈໍ' : 'ຂະຫຍາຍເຕັມໜ້າຈໍ'}
            className="w-7 h-7 rounded-lg bg-slate-950/70 hover:bg-slate-900 text-white flex items-center justify-center border border-white/15 transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setViewMode('closed');
            }}
            title="ປິດວິດີໂອ"
            className="w-7 h-7 rounded-lg bg-rose-600/85 hover:bg-rose-600 text-white flex items-center justify-center border border-white/20 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom Controls: Play/Pause, Sound Toggle, Progress */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-transparent px-2.5 pt-4 pb-2 space-y-1.5 z-10">
        <div className="h-1 w-full bg-white/25 rounded-full overflow-hidden">
          <div
            className="h-full bg-cyan-400 transition-all duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-[10px] text-white">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-bold transition-colors"
            >
              {isPlaying ? (
                <Pause className="w-3 h-3" />
              ) : (
                <Play className="w-3 h-3" />
              )}
              <span>{isPlaying ? 'ຢຸດ' : 'ຫຼິ້ນ'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg font-bold transition-colors ${
                isMuted
                  ? 'bg-white/15 hover:bg-white/25 text-white/85'
                  : 'bg-cyan-500 text-slate-950'
              }`}
            >
              {isMuted ? (
                <VolumeX className="w-3 h-3" />
              ) : (
                <Volume2 className="w-3 h-3" />
              )}
              <span>{isMuted ? 'ປິດສຽງວິດີໂອ' : 'ເປີດສຽງວິດີໂອ'}</span>
            </button>
          </div>

          <span className="font-mono-tabular text-white/85 shrink-0">
            {timeDisplay}
          </span>
        </div>
      </div>
    </div>
  );

  if (viewMode === 'fullscreen') {
    return (
      <div
        className="fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-sm p-4 flex flex-col items-center justify-center gap-3"
        onClick={() => setViewMode('normal')}
      >
        <div
          className="w-full max-w-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {playerInner}
          <p className="text-center text-xs text-sky-200 mt-2 font-medium">
            {video.title} — {productName}
          </p>
        </div>
      </div>
    );
  }

  return playerInner;
};
