export interface PublicRouteSeo {
  path: string;
  title: string;
  description: string;
  structuredData: readonly Record<string, unknown>[];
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
    title: 'Plotlume — AI Chart API for JSON & CSV',
    description:
      'Turn JSON and CSV into clear charts, grounded findings, and hosted embeds with one API request.',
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
    path: '/pricing',
    title: 'Pricing — Plotlume',
    description: 'Simple prepaid Plotlume credits with no subscription.',
    structuredData: [softwareApplication],
  },
  {
    path: '/docs',
    title: 'Docs — Plotlume AI Chart API',
    description: 'Create, retrieve, delete, and embed Plotlume charts.',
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

export function publicRouteSeo(path: string): PublicRouteSeo {
  const route = PUBLIC_ROUTES.find((candidate) => candidate.path === path);
  if (!route) throw new Error(`Missing public SEO configuration for ${path}`);
  return route;
}
