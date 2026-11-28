import { renderToReadableStream } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { AppContent } from './App';
import { runtimeConfig } from './config/runtime';

const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

export async function render(path: string): Promise<string> {
  const entry = routerBasename === '/' ? path : `${routerBasename}${path === '/' ? '' : path}`;
  const stream = await renderToReadableStream(
    <MemoryRouter basename={routerBasename} initialEntries={[entry]}>
      <AppContent config={{ ...runtimeConfig, clerkPublishableKey: null }} />
    </MemoryRouter>,
  );
  await stream.allReady;
  return new Response(stream).text();
}
