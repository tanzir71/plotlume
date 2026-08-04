import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

import { ApiKeyService } from './auth';
import { D1Repository } from './repository';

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
