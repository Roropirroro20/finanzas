import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppPreferencesProvider } from './contexts/AppPreferencesContext';
import './styles/tokens.css';
import './styles/global.css';
import './styles/modals.css';
import './styles/print.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppPreferencesProvider>
      <App />
    </AppPreferencesProvider>
  </StrictMode>
);
