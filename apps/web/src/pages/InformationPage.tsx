import { PublicFooter, PublicShell } from '../components/PublicShell';
import { Seo } from '../components/Seo';
import { publicRouteSeo } from '../seo/routes';

const content = {
  '/privacy': {
    heading: 'Privacy at Plotlume',
    intro:
      'This notice explains the information Plotlume processes to operate the website and API.',
    sections: [
      [
        'Account and billing data',
        'Authentication providers supply account identifiers. Billing providers process payment details; Plotlume stores order references and credit balances, not full card numbers.',
      ],
      [
        'Chart generation data',
        'Successful-request prompts and raw input rows are processed in memory and are not stored in D1 or written to application logs. Only transformed chart data, the chart specification, insight card, and theme are retained for retrieval and embeds until chart deletion scrubs that content. Avoid sending secrets or regulated personal data.',
      ],
      [
        'Operational records',
        'Security, rate-limit, usage, and request records are retained as needed to operate and protect the service.',
      ],
    ],
  },
  '/terms': {
    heading: 'Plotlume terms',
    intro: 'These terms describe the baseline rules for using Plotlume services.',
    sections: [
      [
        'Authorized use',
        'Use the service lawfully, protect your API keys, and do not attempt to bypass quotas, access controls, or service safeguards.',
      ],
      [
        'Generated output',
        'Review generated charts and findings before relying on or publishing them. You remain responsible for the source data and your use of output.',
      ],
      [
        'Credits and availability',
        'Credits are consumed according to the documented mode and usage policy. Service features and availability may change with reasonable notice.',
      ],
    ],
  },
  '/status': {
    heading: 'Plotlume status',
    intro: 'Use these checks to distinguish API, website, and hosted-chart availability.',
    sections: [
      [
        'API health',
        'Request the API /health endpoint. A JSON response with status ok confirms the edge service is responding.',
      ],
      [
        'Website and dashboard',
        'If this page loads but an account action fails, check API health and authentication-provider availability separately.',
      ],
      [
        'Hosted embeds',
        'Embeds depend on both the web client and public chart lookup. An unavailable or deleted opaque chart returns a not-found response.',
      ],
    ],
  },
} as const;

export function InformationPage({ path }: { path: keyof typeof content }) {
  const page = content[path];
  const seo = publicRouteSeo(path);
  return (
    <PublicShell>
      <Seo {...seo} />
      <main className="information-page">
        <header>
          <p className="eyebrow">Plotlume</p>
          <h1>{page.heading}</h1>
          <p>{page.intro}</p>
        </header>
        {page.sections.map(([heading, copy]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <p>{copy}</p>
          </section>
        ))}
      </main>
      <PublicFooter />
    </PublicShell>
  );
}
