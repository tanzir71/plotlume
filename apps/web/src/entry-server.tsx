import { renderToReadableStream } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { AppContent } from './App';
import { runtimeConfig } from './config/runtime';

export async function render(path: string): Promise<string> {
  const stream = await renderToReadableStream(
    <MemoryRouter initialEntries={[path]}>
      <AppContent config={{ ...runtimeConfig, clerkPublishableKey: null }} />
    </MemoryRouter>,
  );
  await stream.allReady;
  return new Response(stream).text();
}
