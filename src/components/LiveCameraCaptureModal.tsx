import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  RefreshCw,
  RotateCcw,
  SwitchCamera,
  Upload,
  X,
  AlertTriangle,
} from 'lucide-react';
import { compressImageFileToDataUrl } from '../utils/safeImage';

export interface LiveCameraCaptureModalProps {
  isOpen: boolean;
  title: string;
  instructionText: string;
  guideType?: 'card' | 'face' | 'proof';
  initialFacingMode?: 'user' | 'environment';
  allowCameraSwitch?: boolean;
  allowFileUpload?: boolean;
  onCapture: (dataUrl: string) => void;
  onClose: () => void;
}

/**
 * Camera capture modal with optional device photo upload (when allowFileUpload=true).
 * Supports front/rear camera switching when allowCameraSwitch is true,
 * live framing overlays (card / face / proof), and JPEG compression.
 */
export const LiveCameraCaptureModal: React.FC<LiveCameraCaptureModalProps> = ({
  isOpen,
  title,
  instructionText,
  guideType = 'card',
  initialFacingMode = 'environment',
  allowCameraSwitch = false,
  allowFileUpload = false,
  onCapture,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>(
    initialFacingMode
  );
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isUploadingFile, setIsUploadingFile] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(
    async (mode: 'user' | 'environment') => {
      stopStream();
      setCameraError(null);
      setIsStarting(true);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setIsStarting(false);
        setCameraError(
          'ອຸປະກອນ ຫຼື ບຣາວເຊີນີ້ບໍ່ຮອງຮັບການເປີດກ້ອງສົດ ກະລຸນາໃຊ້ງານຜ່ານ HTTPS ຫຼື ອຸປະກອນທີ່ມີກ້ອງ'
        );
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: mode },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch {
          // Fallback to any available camera if exact facingMode fails (e.g. desktop webcam)
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraReady(true);
      } catch {
        setCameraError(
          'ບໍ່ສາມາດເປີດກ້ອງໄດ້ ກະລຸນາອະນຸຍາດສິດການເຂົ້າເຖິງກ້ອງໃນບຣາວເຊີແລ້ວກົດລອງໃໝ່'
        );
      } finally {
        setIsStarting(false);
      }
    },
    [stopStream]
  );

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      setCapturedUrl(null);
      setCameraError(null);
      return;
    }
    setFacingMode(initialFacingMode);
    setCapturedUrl(null);
    startCamera(initialFacingMode);

    return () => {
      stopStream();
    };
  }, [isOpen, initialFacingMode, startCamera, stopStream]);

  if (!isOpen) return null;

  const handleToggleCamera = () => {
    if (!allowCameraSwitch) return;
    const nextMode: 'user' | 'environment' =
      facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    setCapturedUrl(null);
    startCamera(nextMode);
  };

  const handleTakePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const maxEdge = 960;
    const scale = Math.min(1, maxEdge / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
    setCapturedUrl(dataUrl);
    stopStream();
  };

  const handleRetake = () => {
    setCapturedUrl(null);
    startCamera(facingMode);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploadingFile(true);
    setCameraError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file, 960, 0.84);
      stopStream();
      setCapturedUrl(compressed);
    } catch {
      setCameraError('ບໍ່ສາມາດອັບໂຫຼດຮູບພາບໄດ້ ກະລຸນາເລືອກໄຟລ໌ຮູບພາບອື່ນ');
    } finally {
      setIsUploadingFile(false);
    }
  };

  const handleConfirm = () => {
    if (!capturedUrl) return;
    const finalImage = capturedUrl;
    stopStream();
    setCapturedUrl(null);
    onCapture(finalImage);
  };

  const handleClose = () => {
    stopStream();
    setCapturedUrl(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[calc(100dvh-1.75rem)] sm:max-h-[92dvh] my-auto">
        {/* Header */}
        <div className="px-4 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-sm sm:text-base font-bold text-white truncate flex items-center gap-2">
              <Camera className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="truncate">{title}</span>
            </h3>
            <p className="text-[11px] text-sky-300 mt-0.5">
              {allowFileUpload
                ? 'ຖ່າຍຮູບສົດ ຫຼື ອັບໂຫຼດຮູບພາບຫຼັກຖານຈາກເຄື່ອງໄດ້'
                : `${facingMode === 'user' ? 'ກຳລັງໃຊ້ກ້ອງໜ້າ' : 'ກຳລັງໃຊ້ກ້ອງຫຼັງ'} · ຖ່າຍຮູບສົດເທົ່ານັ້ນ`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors shrink-0"
            aria-label="ປິດກ້ອງ"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Instruction Banner */}
        <div className="px-4 py-2.5 bg-sky-950/80 border-b border-sky-800/70 text-center">
          <p className="text-xs sm:text-sm font-bold text-sky-100 leading-relaxed">
            {instructionText}
          </p>
        </div>

        {/* Camera Viewport / Captured Preview */}
        <div className="relative bg-black flex items-center justify-center overflow-hidden aspect-[4/3] w-full">
          {capturedUrl ? (
            <img
              src={capturedUrl}
              alt={title}
              className="w-full h-full object-contain bg-black"
            />
          ) : cameraError ? (
            <div className="p-6 text-center space-y-3 max-w-sm">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 mx-auto flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <p className="text-xs sm:text-sm text-rose-200 leading-relaxed">
                {cameraError}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => startCamera(facingMode)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>ລອງເປີດກ້ອງໃໝ່</span>
                </button>
                {allowFileUpload ? (
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {isUploadingFile ? 'ກຳລັງອັບໂຫຼດ...' : 'ອັບໂຫຼດຮູບຈາກເຄື່ອງ'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isUploadingFile}
                      onChange={(e) => void handleFileUpload(e)}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer">
                    <Camera className="w-3.5 h-3.5" />
                    <span>
                      {isUploadingFile ? 'ກຳລັງປະມວນຜົນ...' : 'ເປີດກ້ອງມືຖືໂດຍກົງ'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      capture={facingMode === 'user' ? 'user' : 'environment'}
                      disabled={isUploadingFile}
                      onChange={(e) => void handleFileUpload(e)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${
                  facingMode === 'user' ? 'scale-x-[-1]' : ''
                }`}
              />

              {/* Framing Guide Overlay */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-5">
                {guideType === 'face' ? (
                  <div className="w-48 h-60 sm:w-56 sm:h-72 rounded-[999px] border-[3px] border-dashed border-sky-400/95 shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]" />
                ) : guideType === 'card' ? (
                  <div className="w-[88%] max-w-[360px] aspect-[1.58/1] rounded-2xl border-[3px] border-dashed border-sky-400/95 shadow-[0_0_0_9999px_rgba(2,6,23,0.42)]" />
                ) : (
                  <div className="w-[90%] h-[82%] rounded-2xl border-2 border-dashed border-emerald-400/90 shadow-[0_0_0_9999px_rgba(2,6,23,0.3)]" />
                )}
              </div>

              {isStarting && (
                <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center">
                  <p className="text-xs font-bold text-sky-200">
                    ກຳລັງເປີດກ້ອງຖ່າຍຮູບ...
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Bottom Controls */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 space-y-2.5">
          {capturedUrl ? (
            <div className="space-y-2.5">
              <div className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-center">
                <p className="text-xs sm:text-sm font-extrabold text-amber-200">
                  ຕ້ອງການໃຊ້ຮູບນີ້ ຫຼື ຖ່າຍໃໝ່? · ต้องการใช้รูปนี้ หรือ ถ่ายใหม่?
                </p>
                {!allowFileUpload && (
                  <p className="text-[11px] text-amber-100/80 mt-0.5">
                    ເມື່ອກົດຢືນຢັນແລ້ວ ຈະບໍ່ສາມາດປ່ຽນແປງ ຫຼື ເພີ່ມຮູບຫຼັກຖານພາຍຫຼັງໄດ້ອີກ
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleRetake}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs sm:text-sm font-bold border border-slate-700 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{allowFileUpload ? 'ເລືອກ / ຖ່າຍໃໝ່' : 'ຖ່າຍໃໝ່ / ถ่ายใหม่'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>ໃຊ້ຮູບນີ້ / ใช้รูปนี้</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {allowCameraSwitch && (
                <button
                  type="button"
                  onClick={handleToggleCamera}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-200 text-xs font-bold border border-slate-700 cursor-pointer"
                >
                  <SwitchCamera className="w-4 h-4 shrink-0" />
                  <span>ສະຫຼັບກ້ອງ</span>
                </button>
              )}
              {allowFileUpload && (
                <label className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold shadow-md cursor-pointer">
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>
                    {isUploadingFile ? 'ກຳລັງອັບໂຫຼດ...' : 'ອັບໂຫຼດຮູບ'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={isUploadingFile}
                    onChange={(e) => void handleFileUpload(e)}
                    className="hidden"
                  />
                </label>
              )}
              <button
                type="button"
                disabled={!cameraReady || isStarting}
                onClick={handleTakePhoto}
                className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-400 text-white text-sm font-extrabold shadow-md cursor-pointer"
              >
                <Camera className="w-5 h-5" />
                <span>ຖ່າຍຮູບ</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
