import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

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

function authorizedPartyOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    const localHttp =
      url.protocol === 'http:' &&
      (url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]');
    if (
      (url.protocol !== 'https:' && !localHttp) ||
      url.username !== '' ||
      url.password !== '' ||
      url.pathname !== '/' ||
      url.search !== '' ||
      url.hash !== ''
    ) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

function parseAuthorizedParties(value: string): ReadonlySet<string> {
  const entries = value
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
  const parties = entries.map(authorizedPartyOrigin);
  if (parties.length === 0 || parties.some((party) => party === null)) return new Set();
  return new Set(parties as string[]);
}

export class ClerkJwtVerifier implements SessionVerifier {
  private readonly jwks: JWTVerifyGetKey;
  private readonly authorizedParties: ReadonlySet<string>;

  constructor(
    jwksUrl: string,
    private readonly issuer: string,
    authorizedParties: string,
    keyResolver?: JWTVerifyGetKey,
  ) {
    this.jwks = keyResolver ?? createRemoteJWKSet(new URL(jwksUrl));
    this.authorizedParties = parseAuthorizedParties(authorizedParties);
  }

  async verify(token: string): Promise<{ sub: string }> {
    const result = await jwtVerify(token, this.jwks, {
      issuer: this.issuer,
      algorithms: ['RS256'],
      clockTolerance: 5,
    });
    if (typeof result.payload.exp !== 'number') throw new Error('JWT expiration is required');
    if (!result.payload.sub) throw new Error('JWT subject is required');
    if (typeof result.payload['azp'] !== 'string') {
      throw new Error('JWT authorized party is required');
    }
    const authorizedParty = authorizedPartyOrigin(result.payload['azp']);
    if (!authorizedParty || !this.authorizedParties.has(authorizedParty)) {
      throw new Error('JWT authorized party is not allowed');
    }
    return { sub: result.payload.sub };
  }
}
