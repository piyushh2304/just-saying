import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { TooltipProvider } from './components/ui';
import { applyThemeClass, useSettingsStore } from './store/useSettingsStore';

// Ensure initial theme class matches stored preference before first paint
applyThemeClass(useSettingsStore.getState().theme);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TooltipProvider>
      <App />
    </TooltipProvider>
  </StrictMode>
);
