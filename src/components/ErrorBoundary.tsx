import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Home,
  RefreshCw,
  RotateCcw,
  Wrench,
  X,
} from 'lucide-react';
import { FRIENDLY_SYSTEM_ERROR_LAO } from '../utils/safeData';
import {
  autoFixClearCacheAndReload,
  dismissGlobalRecoveryBanner,
  isChunkLoadErrorMessage,
  logAndReportError,
  recoverFromStaleChunkError,
  subscribeGlobalRecoveryBanner,
} from '../services/errorRecoveryService';

export interface ErrorBoundaryProps {
  children: React.ReactNode;
  variant?: 'page' | 'section' | 'inline' | 'silent';
  sectionName?: string;
  resetKey?: string | number | boolean | null;
  onRetry?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  isRepairing: boolean;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, isRepairing: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true, isRepairing: false };
  }

  componentDidCatch(error: unknown, errorInfo: React.ErrorInfo) {
    logAndReportError({
      source: 'error_boundary',
      error,
      componentName: this.props.sectionName || this.props.variant || 'AppRoot',
      componentStack: errorInfo?.componentStack || undefined,
    });

    const raw = error instanceof Error ? error.message : String(error || '');
    if (isChunkLoadErrorMessage(raw)) {
      recoverFromStaleChunkError();
    }
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (
      this.state.hasError &&
      this.props.resetKey !== undefined &&
      this.props.resetKey !== prevProps.resetKey
    ) {
      this.setState({ hasError: false, isRepairing: false });
    }
  }

  handleRetrySection = () => {
    this.setState({ hasError: false, isRepairing: false });
    this.props.onRetry?.();
  };

  handleAutoFixReload = () => {
    this.setState({ isRepairing: true });
    void autoFixClearCacheAndReload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, isRepairing: false });
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.location.assign('/');
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const variant = this.props.variant || 'page';

    if (variant === 'silent') {
      return null;
    }

    if (variant === 'inline') {
      return (
        <div
          role="alert"
          className="my-2 px-3.5 py-2.5 rounded-2xl bg-sky-50/90 border border-sky-200 text-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs shadow-xs"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="leading-relaxed">{FRIENDLY_SYSTEM_ERROR_LAO}</span>
          </div>
          <button
            type="button"
            onClick={this.handleRetrySection}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold cursor-pointer shrink-0 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>ລອງໃໝ່</span>
          </button>
        </div>
      );
    }

    if (variant === 'section') {
      return (
        <div
          role="alert"
          className="my-4 mx-auto max-w-xl w-full bg-white/95 border border-sky-200 rounded-3xl p-5 sm:p-6 text-center space-y-3.5 shadow-sm"
        >
          <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 mx-auto flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-slate-700 leading-relaxed">
            {FRIENDLY_SYSTEM_ERROR_LAO}
          </p>
          <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1">
            <button
              type="button"
              onClick={this.handleRetrySection}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>ລອງໃໝ່ອີກຄັ້ງ</span>
            </button>
            <button
              type="button"
              disabled={this.state.isRepairing}
              onClick={this.handleAutoFixReload}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
            >
              <Wrench className="w-4 h-4" />
              <span>
                {this.state.isRepairing
                  ? 'ກຳລັງສ້ອມແປງ...'
                  : 'ໂຫຼດໃໝ່ເພື່ອສ້ອມແປງລະບົບ'}
              </span>
            </button>
          </div>
        </div>
      );
    }

    // Full-page Root Fallback UI (prevents White Screen of Death completely)
    return (
      <div className="min-h-screen bg-[#F6FBFE] flex items-center justify-center p-6">
        <div
          role="alert"
          className="max-w-md w-full bg-white border border-sky-200 rounded-3xl p-6 text-center space-y-4 shadow-sm"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 mx-auto flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-lg font-bold text-slate-900">
              ກຳລັງປັບປຸງການເຊື່ອມຕໍ່
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed break-words">
              {FRIENDLY_SYSTEM_ERROR_LAO}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1">
            <button
              type="button"
              onClick={this.handleGoHome}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>ກັບຄືນໜ້າຫຼັກ</span>
            </button>
            <button
              type="button"
              disabled={this.state.isRepairing}
              onClick={this.handleAutoFixReload}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
            >
              <Wrench className="w-4 h-4" />
              <span>
                {this.state.isRepairing
                  ? 'ກຳລັງລ້າງແຄຊ & ໂຫຼດໃໝ່...'
                  : 'ໂຫຼດໜ້າເວັບໃໝ່ເພື່ອສ້ອມແປງລະບົບ'}
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export const SafeSection: React.FC<{
  name: string;
  variant?: 'section' | 'inline' | 'silent';
  resetKey?: string | number | boolean | null;
  onRetry?: () => void;
  children: React.ReactNode;
}> = ({ name, variant = 'section', resetKey, onRetry, children }) => (
  <ErrorBoundary
    sectionName={name}
    variant={variant}
    resetKey={resetKey}
    onRetry={onRetry}
  >
    {children}
  </ErrorBoundary>
);

export const GlobalRecoveryBanner: React.FC = () => {
  const [degraded, setDegraded] = useState(false);
  const [repairing, setRepairing] = useState(false);

  useEffect(() => {
    return subscribeGlobalRecoveryBanner((state) => {
      setDegraded(state.degraded);
    });
  }, []);

  if (!degraded) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[120] w-[calc(100%-1.5rem)] max-w-lg bg-white/95 backdrop-blur-md border border-sky-200 shadow-lg rounded-2xl p-3.5 flex items-start gap-3"
    >
      <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
        <AlertTriangle className="w-4 h-4" />
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-xs sm:text-sm font-medium text-slate-800 leading-relaxed">
          {FRIENDLY_SYSTEM_ERROR_LAO}
        </p>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            disabled={repairing}
            onClick={() => {
              setRepairing(true);
              void autoFixClearCacheAndReload();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${repairing ? 'animate-spin' : ''}`} />
            <span>
              {repairing ? 'ກຳລັງສ້ອມແປງ...' : 'ໂຫຼດໃໝ່ເພື່ອສ້ອມແປງລະບົບ'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => dismissGlobalRecoveryBanner()}
            className="px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            ປິດ
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={() => dismissGlobalRecoveryBanner()}
        aria-label="ປິດແຈ້ງເຕືອນ"
        className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
