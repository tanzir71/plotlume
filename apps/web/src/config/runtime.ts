export interface PublicRuntimeEnvironment {
  VITE_PREVIEW_MODE: string | undefined;
  VITE_API_BASE_URL: string | undefined;
  VITE_BILLING_ENABLED: string | undefined;
  VITE_CLERK_PUBLISHABLE_KEY?: string | undefined;
  VITE_CHECKOUT_STARTER_URL?: string | undefined;
  VITE_CHECKOUT_GROWTH_URL?: string | undefined;
  VITE_CHECKOUT_SCALE_URL?: string | undefined;
}

export interface RuntimeConfig {
  previewMode: 'fixture' | 'live';
  apiBaseUrl: string | null;
  billingEnabled: boolean;
  clerkPublishableKey: string | null;
  checkoutUrls: {
    starter: string | null;
    growth: string | null;
    scale: string | null;
  };
}

function publicValue(value: string | undefined): string | null {
  return value?.trim() || null;
}

export function resolveRuntimeConfig(environment: PublicRuntimeEnvironment): RuntimeConfig {
  const fixturePreview = environment.VITE_PREVIEW_MODE === 'fixture';

  return {
    previewMode: fixturePreview ? 'fixture' : 'live',
    apiBaseUrl: fixturePreview ? null : environment.VITE_API_BASE_URL?.trim() || null,
    billingEnabled: !fixturePreview && environment.VITE_BILLING_ENABLED === 'true',
    clerkPublishableKey: fixturePreview
      ? null
      : publicValue(environment.VITE_CLERK_PUBLISHABLE_KEY),
    checkoutUrls: fixturePreview
      ? { starter: null, growth: null, scale: null }
      : {
          starter: publicValue(environment.VITE_CHECKOUT_STARTER_URL),
          growth: publicValue(environment.VITE_CHECKOUT_GROWTH_URL),
          scale: publicValue(environment.VITE_CHECKOUT_SCALE_URL),
        },
  };
}

export const runtimeConfig = resolveRuntimeConfig({
  VITE_PREVIEW_MODE: import.meta.env['VITE_PREVIEW_MODE'],
  VITE_API_BASE_URL: import.meta.env['VITE_API_BASE_URL'],
  VITE_BILLING_ENABLED: import.meta.env['VITE_BILLING_ENABLED'],
  VITE_CLERK_PUBLISHABLE_KEY: import.meta.env['VITE_CLERK_PUBLISHABLE_KEY'],
  VITE_CHECKOUT_STARTER_URL: import.meta.env['VITE_CHECKOUT_STARTER_URL'],
  VITE_CHECKOUT_GROWTH_URL: import.meta.env['VITE_CHECKOUT_GROWTH_URL'],
  VITE_CHECKOUT_SCALE_URL: import.meta.env['VITE_CHECKOUT_SCALE_URL'],
});
