import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import { shouldRegisterSW, watchForUpdates } from './lib/swUpdate';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// PWA: only on the hosted (http/https) build, never in the single-file HTML.
if (shouldRegisterSW(location, __SINGLE_FILE__, 'serviceWorker' in navigator)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        watchForUpdates(reg, navigator.serviceWorker, (apply) => window.dispatchEvent(new CustomEvent('adp:update', { detail: apply })), () => location.reload());
        // Check for a new version whenever the app comes back to the foreground.
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => undefined); });
      })
      .catch(() => undefined);
  });
}
