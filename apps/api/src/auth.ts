import { createRemoteJWKSet, jwtVerify } from 'jose';

import type { Account, ApiKeyRecord, D1Repository } from './repository';

const KEY_PREFIX = 'pl_live_';

function base64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export interface CreatedApiKey extends ApiKeyRecord {
  key: string;
}

export class ApiKeyService {
  constructor(private readonly repository: D1Repository) {}

  async create(accountId: string, label: string): Promise<CreatedApiKey> {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const key = `${KEY_PREFIX}${base64Url(bytes)}`;
    const record = await this.repository.insertApiKey({
      id: crypto.randomUUID(),
      accountId,
      prefix: key.slice(0, 16),
      hash: await sha256Hex(key),
      label,
    });
    return { ...record, key };
  }

  list(accountId: string): Promise<ApiKeyRecord[]> {
    return this.repository.listApiKeys(accountId);
  }

  async authenticate(rawKey: string): Promise<Account | null> {
    if (!rawKey.startsWith(KEY_PREFIX)) return null;
    return this.repository.findAccountByApiKeyHash(await sha256Hex(rawKey));
  }

  revoke(accountId: string, keyId: string): Promise<boolean> {
    return this.repository.revokeApiKey(accountId, keyId);
  }
}

export interface SessionVerifier {
  verify(token: string): Promise<{ sub: string }>;
}

export class ClerkJwtVerifier implements SessionVerifier {
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(
    jwksUrl: string,
    private readonly issuer: string,
    private readonly audience: string,
  ) {
    this.jwks = createRemoteJWKSet(new URL(jwksUrl));
  }

  async verify(token: string): Promise<{ sub: string }> {
    const result = await jwtVerify(token, this.jwks, {
      issuer: this.issuer,
      audience: this.audience,
    });
    if (!result.payload.sub) throw new Error('JWT subject is required');
    return { sub: result.payload.sub };
  }
}
