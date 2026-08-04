interface SeoProps {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  structuredData?: readonly Record<string, unknown>[];
}

const origin = 'https://plotlume.com';

const defaultStructuredData = (description: string): readonly Record<string, unknown>[] => [
  {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Plotlume',
    applicationCategory: 'DeveloperApplication',
    description,
  },
];

export function Seo({
  title,
  description,
  path,
  noindex = false,
  structuredData = defaultStructuredData(description),
}: SeoProps) {
  const socialImage = `${origin}/og/plotlume.svg`;
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} data-plotlume-meta />
      <link rel="canonical" href={`${origin}${path}`} data-plotlume-meta />
      <meta property="og:title" content={title} data-plotlume-meta />
      <meta property="og:description" content={description} data-plotlume-meta />
      <meta property="og:type" content="website" data-plotlume-meta />
      <meta property="og:url" content={`${origin}${path}`} data-plotlume-meta />
      <meta property="og:image" content={socialImage} data-plotlume-meta />
      <meta name="twitter:card" content="summary_large_image" data-plotlume-meta />
      <meta name="twitter:title" content={title} data-plotlume-meta />
      <meta name="twitter:description" content={description} data-plotlume-meta />
      <meta name="twitter:image" content={socialImage} data-plotlume-meta />
      <meta
        name="robots"
        content={noindex ? 'noindex,nofollow' : 'index,follow'}
        data-plotlume-meta
      />
      {structuredData.map((entry, index) => (
        <script
          key={`${String(entry['@type'])}-${index}`}
          type="application/ld+json"
          data-plotlume-meta
          dangerouslySetInnerHTML={{ __html: JSON.stringify(entry).replaceAll('<', '\\u003c') }}
        />
      ))}
    </>
  );
}
