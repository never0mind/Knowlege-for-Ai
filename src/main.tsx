import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initAppearance } from '@/hooks/useAppearance';
import '@/styles/fonts';
import '@/styles/globals.css';
import { App } from '@/App';

initAppearance();

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
