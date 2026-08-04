import { Hono } from 'hono';

export interface Bindings {
  DB: D1Database;
  ENVIRONMENT: 'local' | 'preview' | 'production';
}

export const app = new Hono<{ Bindings: Bindings }>();

app.get('/', (context) =>
  context.json({
    service: 'plotlume-api',
    status: 'ok',
  }),
);
