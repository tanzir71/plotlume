declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    TEST_MIGRATIONS: import('cloudflare:test').D1Migration[];
    ENVIRONMENT: string;
    APP_URL: string;
    ALLOWED_ORIGINS: string;
  }
}
