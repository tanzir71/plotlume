import { useEffect, useState } from 'react';

import {
  bootstrapAccount,
  createApiKey,
  deleteChart,
  getChart,
  getUsage,
  listApiKeys,
  revokeApiKey,
  sanitizeApiError,
  type ApiKeyRecord,
  type UsageResponse,
} from '../api/client';
import { readChartHistory, writeChartHistory, type ChartHistoryItem } from '../api/history';
import { useAuthToken } from '../auth/token';
import type { RuntimeConfig } from '../config/runtime';

const fixtureCharts: ChartHistoryItem[] = [
  {
    id: 'fixture-q2',
    title: 'Monthly revenue gained momentum in Q2',
    type: 'area',
    mode: 'flash',
    createdAt: 1,
    embedUrl: '/e/fixture-revenue',
  },
  {
    id: 'fixture-growth',
    title: 'Revenue grew 38% as expansion accelerated',
    type: 'line',
    mode: 'pro',
    createdAt: 2,
    embedUrl: '/e/fixture-revenue',
  },
];

export function ChartsPage({ config }: { config: RuntimeConfig }) {
  const [rows, setRows] = useState<ChartHistoryItem[]>(() =>
    config.previewMode === 'fixture' ? fixtureCharts : readChartHistory(),
  );
  const [message, setMessage] = useState<string | null>(null);
  const apiKey = config.previewMode === 'live' ? sessionStorage.getItem('plotlume-api-key') : null;

  const refresh = async (item: ChartHistoryItem) => {
    if (!config.apiBaseUrl || !apiKey) return;
    setMessage(null);
    try {
      const response = await getChart(config.apiBaseUrl, apiKey, item.id);
      const next = rows.map((row) =>
        row.id === item.id
          ? {
              ...row,
              title: response.card.title,
              type: response.chart.type,
              embedUrl: response.embed_url,
              createdAt: response.created_at,
            }
          : row,
      );
      setRows(next);
      writeChartHistory(next);
    } catch (error) {
      setMessage(sanitizeApiError(error));
    }
  };

  const remove = async (item: ChartHistoryItem) => {
    if (config.previewMode === 'live') {
      if (!config.apiBaseUrl || !apiKey) return;
      try {
        await deleteChart(config.apiBaseUrl, apiKey, item.id);
      } catch (error) {
        setMessage(sanitizeApiError(error));
        return;
      }
    }
    const next = rows.filter((row) => row.id !== item.id);
    setRows(next);
    if (config.previewMode === 'live') writeChartHistory(next);
  };

  return (
    <main className="account-page">
      <header>
        <div>
          <h1>Charts</h1>
          <p>Charts generated in this browser session and their public embed links.</p>
        </div>
      </header>
      {config.previewMode === 'live' && !apiKey ? (
        <p className="config-note">
          Keep an API key for this browser session in the playground to refresh or delete charts.
        </p>
      ) : null}
      {message ? (
        <p className="form-error" role="alert">
          {message}
        </p>
      ) : null}
      {rows.length ? (
        <div className="data-table chart-history-table">
          <div className="table-row table-head">
            <span>Title</span>
            <span>Type</span>
            <span>Mode</span>
            <span>Created</span>
            <span>Actions</span>
          </div>
          {rows.map((row) => (
            <div className="table-row" key={row.id}>
              <strong>{row.title}</strong>
              <span>{row.type}</span>
              <span>{row.mode}</span>
              <span>
                {row.createdAt <= 2
                  ? row.createdAt === 1
                    ? 'Today'
                    : 'Yesterday'
                  : new Date(row.createdAt).toLocaleDateString()}
              </span>
              <span className="table-actions">
                <a href={row.embedUrl}>Open</a>
                {config.previewMode === 'live' ? (
                  <>
                    <button
                      onClick={() => refresh(row)}
                      disabled={!apiKey}
                      aria-label={`Refresh ${row.title}`}
                    >
                      Refresh
                    </button>
                    <button
                      onClick={() => remove(row)}
                      disabled={!apiKey}
                      aria-label={`Delete ${row.title}`}
                    >
                      Delete
                    </button>
                  </>
                ) : null}
              </span>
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
  const getToken = useAuthToken();
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [keys, setKeys] = useState<ApiKeyRecord[]>(() =>
    config.previewMode === 'fixture'
      ? [
          {
            id: 'fixture',
            label: 'Development',
            prefix: 'pl_live_…2Q9',
            createdAt: 1,
            revokedAt: null,
          },
        ]
      : [],
  );
  const [status, setStatus] = useState<
    'ready' | 'loading' | 'configuration' | 'authentication' | 'error'
  >(() => (config.previewMode === 'fixture' ? 'ready' : 'loading'));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (config.previewMode === 'fixture') return;
    if (!config.apiBaseUrl || !config.clerkPublishableKey) {
      setStatus('configuration');
      return;
    }
    let active = true;
    void (async () => {
      try {
        const token = await getToken();
        if (!token) {
          if (active) setStatus('authentication');
          return;
        }
        await bootstrapAccount(config.apiBaseUrl!, token);
        const listed = await listApiKeys(config.apiBaseUrl!, token);
        if (active) {
          setKeys(listed);
          setStatus('ready');
        }
      } catch (caught) {
        if (active) {
          setError(sanitizeApiError(caught));
          setStatus('error');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [config.apiBaseUrl, config.clerkPublishableKey, config.previewMode, getToken]);

  const create = async () => {
    if (config.previewMode === 'fixture') {
      setCreatedKey('pl_live_fixture_7qJm2K9x');
      setKeys((current) => [
        ...current,
        {
          id: 'fixture-new',
          label: 'Production',
          prefix: 'pl_live_…K9x',
          createdAt: Date.now(),
          revokedAt: null,
        },
      ]);
      return;
    }
    if (!config.apiBaseUrl) return;
    try {
      const token = await getToken();
      if (!token) {
        setStatus('authentication');
        return;
      }
      const created = await createApiKey(config.apiBaseUrl, token, 'Production');
      setCreatedKey(created.key);
      setKeys((current) => [...current, created]);
    } catch (caught) {
      setError(sanitizeApiError(caught));
    }
  };

  const revoke = async (key: ApiKeyRecord) => {
    if (config.previewMode === 'live') {
      if (!config.apiBaseUrl) return;
      try {
        const token = await getToken();
        if (!token) {
          setStatus('authentication');
          return;
        }
        await revokeApiKey(config.apiBaseUrl, token, key.id);
      } catch (caught) {
        setError(sanitizeApiError(caught));
        return;
      }
    }
    setKeys((current) => current.filter((item) => item.id !== key.id));
  };

  const enabled = config.previewMode === 'fixture' || status === 'ready';
  return (
    <main className="account-page">
      <header>
        <div>
          <h1>API keys</h1>
          <p>Keys are shown once. Store them in a password manager or server secret.</p>
        </div>
        <button className="button primary" onClick={create} disabled={!enabled}>
          Create API key
        </button>
      </header>
      {status === 'loading' ? <p role="status">Loading API keys…</p> : null}
      {status === 'configuration' ? (
        <p className="config-note">
          Authentication is not configured. Add a Clerk publishable key to manage live keys.
        </p>
      ) : null}
      {status === 'authentication' ? (
        <p className="config-note">Sign in to manage live API keys.</p>
      ) : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {createdKey ? (
        <div className="key-reveal" role="status">
          <strong>Copy this key now</strong>
          <code>{createdKey}</code>
          <button onClick={() => setCreatedKey(null)}>I have saved it</button>
        </div>
      ) : null}
      {enabled ? (
        <div className="data-table">
          <div className="table-row table-head">
            <span>Name</span>
            <span>Key</span>
            <span>Created</span>
            <span>Action</span>
          </div>
          {keys.map((key) => (
            <div className="table-row" key={key.id}>
              <strong>{key.label}</strong>
              <code>{key.prefix}</code>
              <span>
                {key.createdAt === 1 ? 'Today' : new Date(key.createdAt).toLocaleDateString()}
              </span>
              <button onClick={() => revoke(key)}>Revoke</button>
            </div>
          ))}
        </div>
      ) : null}
    </main>
  );
}

const fixtureUsage: UsageResponse = {
  credits: 48,
  reservedCredits: 0,
  totalCreditsCharged: 2,
  generations: 2,
};

export function UsagePage({ config }: { config: RuntimeConfig }) {
  const [usage, setUsage] = useState<UsageResponse | null>(() =>
    config.previewMode === 'fixture' ? fixtureUsage : null,
  );
  const [status, setStatus] = useState<'ready' | 'loading' | 'configuration' | 'error'>(() =>
    config.previewMode === 'fixture' ? 'ready' : 'loading',
  );

  useEffect(() => {
    if (config.previewMode === 'fixture') return;
    const apiKey = sessionStorage.getItem('plotlume-api-key');
    if (!config.apiBaseUrl || !apiKey) {
      setStatus('configuration');
      return;
    }
    let active = true;
    getUsage(config.apiBaseUrl, apiKey)
      .then((value) => {
        if (active) {
          setUsage(value);
          setStatus('ready');
        }
      })
      .catch(() => {
        if (active) setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [config.apiBaseUrl, config.previewMode]);

  return (
    <main className="account-page">
      <header>
        <div>
          <h1>Usage</h1>
          <p>Your prepaid balance and aggregate request usage.</p>
        </div>
      </header>
      {status === 'loading' ? <p role="status">Loading usage…</p> : null}
      {status === 'configuration' ? (
        <p className="config-note">
          Keep an API key for this browser session in the playground to load live usage.
        </p>
      ) : null}
      {status === 'error' ? (
        <p className="form-error" role="alert">
          Usage is unavailable. Check the session API key and try again.
        </p>
      ) : null}
      {usage ? (
        <>
          <section className="balance-card">
            <span>Available balance</span>
            <strong>{usage.credits} credits</strong>
            <p>
              {usage.reservedCredits} reserved. Flash uses fewer credits; Pro uses more for deeper
              chart reasoning.
            </p>
          </section>
          <div className="data-table usage-table">
            <div className="table-row table-head">
              <span>Generations</span>
              <span>Credits charged</span>
            </div>
            <div className="table-row">
              <strong>{usage.generations}</strong>
              <span>{usage.totalCreditsCharged}</span>
            </div>
          </div>
        </>
      ) : null}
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
        <div>
          <h1>Billing</h1>
          <p>Prepaid credits with no recurring plan.</p>
        </div>
      </header>
      {!enabled ? (
        <p className="config-note">
          {config.previewMode === 'fixture'
            ? 'Checkout is disabled in fixture preview.'
            : 'Checkout is not configured.'}
        </p>
      ) : null}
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
