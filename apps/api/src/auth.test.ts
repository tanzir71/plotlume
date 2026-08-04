import { env } from 'cloudflare:workers';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type KeyLike } from 'jose';
import { describe, expect, it } from 'vitest';

import { ApiKeyService, ClerkJwtVerifier } from './auth';
import { D1Repository } from './repository';

const clerkIssuer = 'https://clerk.plotlume.test';

async function clerkSigningContext() {
  const { publicKey, privateKey } = await generateKeyPair('RS256', { extractable: true });
  const publicJwk = await exportJWK(publicKey);
  publicJwk.kid = 'clerk-test-key';
  publicJwk.alg = 'RS256';
  publicJwk.use = 'sig';
  return {
    privateKey,
    keyResolver: createLocalJWKSet({ keys: [publicJwk] }),
  };
}

async function defaultClerkToken(
  privateKey: KeyLike | CryptoKey,
  options: { azp?: string; sub?: string; expires?: boolean } = {},
): Promise<string> {
  const token = new SignJWT({
    sid: 'sess_default',
    ...(options.azp === undefined ? {} : { azp: options.azp }),
  })
    .setProtectedHeader({ alg: 'RS256', kid: 'clerk-test-key', typ: 'JWT' })
    .setIssuer(clerkIssuer)
    .setIssuedAt()
    .setNotBefore(Math.floor(Date.now() / 1_000) - 1);
  if (options.sub !== undefined) token.setSubject(options.sub);
  if (options.expires !== false) token.setExpirationTime('5m');
  return token.sign(privateKey);
}

describe('ApiKeyService', () => {
  it('returns a pl_live key once and stores only its SHA-256 hash', async () => {
    const repository = new D1Repository(env.DB);
    const account = await repository.bootstrapAccount('key-owner');
    const service = new ApiKeyService(repository);

    const created = await service.create(account.id, 'Production');

    expect(created.key).toMatch(/^pl_live_[A-Za-z0-9_-]{43}$/);
    expect(created.prefix).toBe(created.key.slice(0, 16));
    const row = await env.DB.prepare('SELECT key_hash, prefix FROM api_keys WHERE id = ?')
      .bind(created.id)
      .first<{ key_hash: string; prefix: string }>();
    expect(row?.key_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(row)).not.toContain(created.key);
    expect(await service.list(account.id)).toEqual([
      expect.objectContaining({ id: created.id, prefix: created.prefix, label: 'Production' }),
    ]);
    expect(JSON.stringify(await service.list(account.id))).not.toContain(created.key);
  });

  it('authenticates active keys and rejects them immediately after revocation', async () => {
    const repository = new D1Repository(env.DB);
    const account = await repository.bootstrapAccount('revocation-owner');
    const service = new ApiKeyService(repository);
    const created = await service.create(account.id, 'CLI');

    await expect(service.authenticate(created.key)).resolves.toMatchObject({ id: account.id });
    await expect(service.revoke(account.id, created.id)).resolves.toBe(true);
    await expect(service.authenticate(created.key)).resolves.toBeNull();
  });

  it('does not let one account revoke another account key', async () => {
    const repository = new D1Repository(env.DB);
    const owner = await repository.bootstrapAccount('owner');
    const attacker = await repository.bootstrapAccount('attacker');
    const service = new ApiKeyService(repository);
    const created = await service.create(owner.id, 'Owner key');

    expect(await service.revoke(attacker.id, created.id)).toBe(false);
    expect(await service.authenticate(created.key)).toMatchObject({ id: owner.id });
  });
});

describe('ClerkJwtVerifier', () => {
  it('accepts a signed default Clerk session token without a custom audience claim', async () => {
    const { privateKey, keyResolver } = await clerkSigningContext();
    const verifier = new ClerkJwtVerifier(
      'https://clerk.plotlume.test/.well-known/jwks.json',
      clerkIssuer,
      'https://plotlume.com, http://localhost:5173',
      keyResolver,
    );
    const token = await defaultClerkToken(privateKey, {
      azp: 'https://plotlume.com',
      sub: 'user_default_token',
    });

    await expect(verifier.verify(token)).resolves.toEqual({ sub: 'user_default_token' });
  });

  it('rejects default Clerk tokens with a missing or unapproved authorized party', async () => {
    const { privateKey, keyResolver } = await clerkSigningContext();
    const verifier = new ClerkJwtVerifier(
      'https://clerk.plotlume.test/.well-known/jwks.json',
      clerkIssuer,
      'https://plotlume.com,http://localhost:5173',
      keyResolver,
    );

    await expect(
      verifier.verify(await defaultClerkToken(privateKey, { sub: 'missing-azp' })),
    ).rejects.toThrow('JWT authorized party is required');
    await expect(
      verifier.verify(
        await defaultClerkToken(privateKey, {
          azp: 'https://attacker.example',
          sub: 'wrong-azp',
        }),
      ),
    ).rejects.toThrow('JWT authorized party is not allowed');
  });

  it('requires standard expiration and subject claims', async () => {
    const { privateKey, keyResolver } = await clerkSigningContext();
    const verifier = new ClerkJwtVerifier(
      'https://clerk.plotlume.test/.well-known/jwks.json',
      clerkIssuer,
      'https://plotlume.com',
      keyResolver,
    );

    await expect(
      verifier.verify(
        await defaultClerkToken(privateKey, {
          azp: 'https://plotlume.com',
          sub: 'missing-exp',
          expires: false,
        }),
      ),
    ).rejects.toThrow('JWT expiration is required');
    await expect(
      verifier.verify(
        await defaultClerkToken(privateKey, {
          azp: 'https://plotlume.com',
        }),
      ),
    ).rejects.toThrow('JWT subject is required');
  });
});
