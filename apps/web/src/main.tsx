import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';

import { App } from './App';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './styles.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Missing #root element');
}

const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

if (rootElement.hasChildNodes()) {
  document.head
    .querySelectorAll('title, [data-plotlume-meta]')
    .forEach((element) => element.remove());
  hydrateRoot(rootElement, app);
} else {
  createRoot(rootElement).render(app);
}
