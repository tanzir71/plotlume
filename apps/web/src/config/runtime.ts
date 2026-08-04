export interface PublicRuntimeEnvironment {
  VITE_PREVIEW_MODE: string | undefined;
  VITE_API_BASE_URL: string | undefined;
  VITE_BILLING_ENABLED: string | undefined;
}

export interface RuntimeConfig {
  previewMode: 'fixture' | 'live';
  apiBaseUrl: string | null;
  billingEnabled: boolean;
}

export function resolveRuntimeConfig(environment: PublicRuntimeEnvironment): RuntimeConfig {
  const fixturePreview = environment.VITE_PREVIEW_MODE === 'fixture';

  return {
    previewMode: fixturePreview ? 'fixture' : 'live',
    apiBaseUrl: fixturePreview ? null : environment.VITE_API_BASE_URL?.trim() || null,
    billingEnabled: !fixturePreview && environment.VITE_BILLING_ENABLED === 'true',
  };
}

export const runtimeConfig = resolveRuntimeConfig({
  VITE_PREVIEW_MODE: import.meta.env['VITE_PREVIEW_MODE'],
  VITE_API_BASE_URL: import.meta.env['VITE_API_BASE_URL'],
  VITE_BILLING_ENABLED: import.meta.env['VITE_BILLING_ENABLED'],
});
