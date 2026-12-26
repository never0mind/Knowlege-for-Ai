import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initTheme } from '@/hooks/useTheme';
import { initSerifFont } from '@/hooks/useSerifFont';
import '@/styles/fonts';
import '@/styles/globals.css';
import { App } from '@/App';

initTheme();
initSerifFont();

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
