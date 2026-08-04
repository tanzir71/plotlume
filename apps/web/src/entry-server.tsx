import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { AppContent } from './App';
import { runtimeConfig } from './config/runtime';

export function render(path: string): string {
  return renderToString(
    <MemoryRouter initialEntries={[path]}>
      <AppContent config={{ ...runtimeConfig, clerkPublishableKey: null }} />
    </MemoryRouter>,
  );
}
