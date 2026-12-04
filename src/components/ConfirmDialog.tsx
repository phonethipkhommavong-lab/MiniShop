import React from 'react';
import { ShieldAlert, X } from 'lucide-react';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  details: string[];
  confirmLabel: string;
  cancelLabel?: string;
  isProcessing?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  details,
  confirmLabel,
  cancelLabel = 'ຍົກເລີກ',
  isProcessing = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C4A6E]/35 backdrop-blur-xs p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white border border-sky-200 shadow-xl overflow-hidden max-h-[calc(100dvh-1.75rem)] sm:max-h-[90dvh] flex flex-col my-auto">
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-5 sm:pt-6 pb-4 border-b border-sky-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3
                id="confirm-dialog-title"
                className="text-lg font-semibold text-slate-900"
              >
                {title}
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isProcessing}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-sky-50 transition-colors"
            aria-label="ປິດໜ້າຕ່າງ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 sm:px-6 py-5 bg-[#F8FCFF] flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
          <p className="text-xs font-medium text-sky-900 mb-3">
            ລາຍລະອຽດຂໍ້ມູນທີ່ຈະດຳເນີນການກັບບັນຊີ Google ຂອງທ່ານ:
          </p>
          <ul className="space-y-2.5 text-sm text-slate-700">
            {details.map((line, index) => (
              <li
                key={index}
                className="flex items-start gap-2.5 bg-white border border-sky-100 rounded-xl px-3.5 py-2.5"
              >
                <span className="text-sky-600 font-semibold font-mono-tabular text-xs mt-0.5">
                  0{index + 1}.
                </span>
                <span className="leading-relaxed">{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-white border-t border-sky-100">
          <button
            type="button"
            onClick={onCancel}
            disabled={isProcessing}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isProcessing}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-xl hover:bg-sky-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            {isProcessing ? 'ກຳລັງດຳເນີນການ...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
