import { useState } from 'react';

import type { RuntimeConfig } from '../config/runtime';

export function ChartsPage({ config }: { config: RuntimeConfig }) {
  const rows =
    config.previewMode === 'fixture'
      ? [
          {
            title: 'Monthly revenue gained momentum in Q2',
            type: 'Area',
            mode: 'Flash',
            created: 'Today',
          },
          {
            title: 'Revenue grew 38% as expansion accelerated',
            type: 'Line',
            mode: 'Pro',
            created: 'Yesterday',
          },
        ]
      : [];
  return (
    <main className="account-page">
      <header>
        <h1>Charts</h1>
        <p>Generated charts and their public embed links.</p>
      </header>
      {rows.length ? (
        <div className="data-table">
          <div className="table-row table-head">
            <span>Title</span>
            <span>Type</span>
            <span>Mode</span>
            <span>Created</span>
            <span>Embed</span>
          </div>
          {rows.map((row) => (
            <div className="table-row" key={row.title}>
              <strong>{row.title}</strong>
              <span>{row.type}</span>
              <span>{row.mode}</span>
              <span>{row.created}</span>
              <a href="/e/fixture-revenue">Open</a>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h2>No charts yet</h2>
          <p>Create your first chart in the playground.</p>
        </div>
      )}
    </main>
  );
}

export function ApiKeysPage({ config }: { config: RuntimeConfig }) {
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [keys, setKeys] = useState(
    config.previewMode === 'fixture'
      ? [{ id: 'fixture', name: 'Development', prefix: 'pl_live_…2Q9', created: 'Today' }]
      : [],
  );
  const createKey = () => {
    setCreatedKey('pl_live_fixture_7qJm2K9x');
    setKeys((current) => [
      ...current,
      { id: String(current.length), name: 'New key', prefix: 'pl_live_…K9x', created: 'Just now' },
    ]);
  };
  return (
    <main className="account-page">
      <header>
        <div>
          <h1>API keys</h1>
          <p>Keys are shown once. Store them in a password manager or server secret.</p>
        </div>
        <button className="button primary" onClick={createKey}>
          Create API key
        </button>
      </header>
      {createdKey ? (
        <div className="key-reveal" role="status">
          <strong>Copy this key now</strong>
          <code>{createdKey}</code>
          <button onClick={() => setCreatedKey(null)}>I have saved it</button>
        </div>
      ) : null}
      <div className="data-table">
        <div className="table-row table-head">
          <span>Name</span>
          <span>Key</span>
          <span>Created</span>
          <span>Action</span>
        </div>
        {keys.map((key) => (
          <div className="table-row" key={key.id}>
            <strong>{key.name}</strong>
            <code>{key.prefix}</code>
            <span>{key.created}</span>
            <button
              onClick={() => setKeys((current) => current.filter((item) => item.id !== key.id))}
            >
              Revoke
            </button>
          </div>
        ))}
      </div>
      {!config.clerkPublishableKey && config.previewMode === 'live' ? (
        <p className="config-note">
          Authentication is not configured. Add a Clerk publishable key to manage live keys.
        </p>
      ) : null}
    </main>
  );
}

export function UsagePage() {
  return (
    <main className="account-page">
      <header>
        <h1>Usage</h1>
        <p>Your prepaid balance and recent requests.</p>
      </header>
      <section className="balance-card">
        <span>Available balance</span>
        <strong>48 credits</strong>
        <p>Flash uses fewer credits. Pro uses more credits for deeper chart reasoning.</p>
      </section>
      <div className="data-table">
        <div className="table-row table-head">
          <span>Request</span>
          <span>Mode</span>
          <span>Credits</span>
          <span>Time</span>
        </div>
        <div className="table-row">
          <strong>Monthly revenue</strong>
          <span>Flash</span>
          <span>1</span>
          <span>Today</span>
        </div>
        <div className="table-row">
          <strong>Expansion analysis</strong>
          <span>Pro</span>
          <span>3</span>
          <span>Yesterday</span>
        </div>
      </div>
    </main>
  );
}

const billingPacks = [
  { key: 'starter' as const, price: '$9', credits: '1,000 credits' },
  { key: 'growth' as const, price: '$29', credits: '4,000 credits' },
  { key: 'scale' as const, price: '$79', credits: '12,000 credits' },
];

export function BillingPage({ config }: { config: RuntimeConfig }) {
  const enabled = config.previewMode === 'live' && config.billingEnabled;
  return (
    <main className="account-page">
      <header>
        <h1>Billing</h1>
        <p>Prepaid credits with no recurring plan.</p>
      </header>
      {!enabled ? <p className="config-note">Checkout is disabled in fixture preview.</p> : null}
      <section className="billing-grid">
        {billingPacks.map((pack) => (
          <article key={pack.key}>
            <strong>{pack.price}</strong>
            <span>{pack.credits}</span>
            {enabled && config.checkoutUrls[pack.key] ? (
              <a className="button primary" href={config.checkoutUrls[pack.key]!}>
                Buy credits
              </a>
            ) : (
              <button className="button primary" disabled>
                Buy credits
              </button>
            )}
          </article>
        ))}
      </section>
    </main>
  );
}
