import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

import { App } from './App';
import { prepareClientRender } from './client-render';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './styles.css';
import './design/tokens.css';
import './design/ui.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Missing #root element');
}

const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

if (prepareClientRender(document, rootElement, window.location.pathname) === 'hydrate') {
  hydrateRoot(rootElement, app);
} else {
  createRoot(rootElement).render(app);
}
