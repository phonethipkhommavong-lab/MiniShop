import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { CurrencyProvider } from './context/CurrencyContext';
import { ErrorBoundary, GlobalRecoveryBanner } from './components/ErrorBoundary';
import {
  installGlobalErrorHandlers,
  installGlobalResilientFetch,
} from './services/errorRecoveryService';
import './index.css';

// Install global 3x Auto-Retry fetch shield & uncaught error/rejection guards before React mounts
installGlobalResilientFetch();
installGlobalErrorHandlers();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary variant="page" sectionName="AppRoot">
    <CurrencyProvider>
      <App />
      <GlobalRecoveryBanner />
    </CurrencyProvider>
  </ErrorBoundary>
);

// Optional progressive web-font enhancement after first paint:
// Never blocks initial render on networks without Google access or VPN.
const loadOptionalFonts = () => {
  if (typeof document === 'undefined') return;
  if (document.getElementById('minishop-optional-fonts')) return;
  const link = document.createElement('link');
  link.id = 'minishop-optional-fonts';
  link.rel = 'stylesheet';
  link.href =
    'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Noto+Sans+Lao:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap';
  document.head.appendChild(link);
};

if (typeof window !== 'undefined') {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(loadOptionalFonts, { timeout: 1500 });
  } else {
    setTimeout(loadOptionalFonts, 600);
  }
}
