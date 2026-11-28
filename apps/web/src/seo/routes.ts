export interface RouteSeo {
  path: string;
  title: string;
  description: string;
  structuredData: readonly Record<string, unknown>[];
}

import {
  CHART_CATALOG,
  CHART_FAMILY_LABELS,
  CHART_TYPES_V2,
} from '@plotlume/contracts/chart-catalog';

export interface PublicRouteSeo extends RouteSeo {
  contentNeedle: string;
}

const softwareApplication = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Plotlume',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Web',
  url: 'https://plotlume.com',
};

export const PUBLIC_ROUTES: readonly PublicRouteSeo[] = [
  {
    path: '/',
    title: 'Plotlume — Charts you can commit',
    description:
      'Describe a chart, get a validated spec with checked findings, and publish files that render on GitHub Pages, READMEs, docs and agents.',
    contentNeedle: 'Charts you can commit',
    structuredData: [
      softwareApplication,
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Plotlume',
        url: 'https://plotlume.com',
      },
    ],
  },
  {
    path: '/ai-chart-api',
    title: 'AI Chart API for JSON & CSV — Plotlume',
    description:
      'Create an appropriate chart, concise summary, and grounded findings from one validated API request.',
    contentNeedle: 'AI Chart API',
    structuredData: [softwareApplication],
  },
  {
    path: '/json-to-chart',
    title: 'JSON to Chart API — Plotlume',
    description:
      'Send row-oriented JSON and get a clear chart spec, findings, and a hosted responsive embed.',
    contentNeedle: 'JSON to chart',
    structuredData: [softwareApplication],
  },
  {
    path: '/csv-to-chart',
    title: 'CSV to Chart API — Plotlume',
    description:
      'Turn a CSV dataset into an accessible visualization without building a bespoke chart pipeline.',
    contentNeedle: 'CSV to chart',
    structuredData: [softwareApplication],
  },
  {
    path: '/pricing',
    title: 'Pricing — Plotlume',
    description:
      'Free to render. Prepaid Plotlume credit packs for AI generation, with no subscription.',
    contentNeedle: 'Free to render',
    structuredData: [softwareApplication],
  },
  {
    path: '/docs',
    title: 'Docs — Plotlume AI Chart API',
    description: 'Create, retrieve, delete, and embed Plotlume charts.',
    contentNeedle: 'Create clear charts',
    structuredData: [
      softwareApplication,
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'Which data formats does Plotlume accept?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Plotlume accepts JSON rows and CSV content through the create-chart endpoint.',
            },
          },
          {
            '@type': 'Question',
            name: 'Can I expose a Plotlume API key in a browser?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'No. Plotlume API keys are server-side secrets and should be stored outside browser bundles.',
            },
          },
        ],
      },
    ],
  },
] as const;

/** One prerendered page per chart type at /charts/:type. */
export const CHART_TYPE_ROUTES: readonly PublicRouteSeo[] = CHART_TYPES_V2.map((type) => {
  const info = CHART_CATALOG[type];
  return {
    path: `/charts/${type}`,
    title: `${info.label} chart — Plotlume`,
    description: `${info.useWhen}. Make a ${info.label.toLowerCase()} chart from your data, then publish it as SVG, HTML or a web component.`,
    contentNeedle: `${info.label} chart`,
    structuredData: [
      softwareApplication,
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Chart types',
            item: 'https://plotlume.com/gallery',
          },
          { '@type': 'ListItem', position: 2, name: CHART_FAMILY_LABELS[info.family] },
          { '@type': 'ListItem', position: 3, name: `${info.label} chart` },
        ],
      },
    ],
  };
});

/** Every route the build prerenders: the public pages plus one page per chart type. */
export const PRERENDER_ROUTES: readonly PublicRouteSeo[] = [...PUBLIC_ROUTES, ...CHART_TYPE_ROUTES];

const SPA_ONLY_ROUTES: readonly RouteSeo[] = [
  {
    path: '/privacy',
    title: 'Privacy — Plotlume',
    description: 'How Plotlume handles account, billing, and chart generation data.',
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Plotlume Privacy',
        url: 'https://plotlume.com/privacy',
      },
    ],
  },
  {
    path: '/terms',
    title: 'Terms — Plotlume',
    description: 'Terms governing use of the Plotlume website, API, and hosted embeds.',
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Plotlume Terms',
        url: 'https://plotlume.com/terms',
      },
    ],
  },
  {
    path: '/status',
    title: 'Status — Plotlume',
    description: 'Health and availability information for the Plotlume API and hosted charts.',
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Plotlume Status',
        url: 'https://plotlume.com/status',
      },
    ],
  },
] as const;

export function publicRouteSeo(path: string): RouteSeo {
  const route = [...PUBLIC_ROUTES, ...CHART_TYPE_ROUTES, ...SPA_ONLY_ROUTES].find(
    (candidate) => candidate.path === path,
  );
  if (!route) throw new Error(`Missing public SEO configuration for ${path}`);
  return route;
}
