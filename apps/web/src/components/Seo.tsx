interface SeoProps {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
}

const origin = 'https://plotlume.com';

export function Seo({ title, description, path, noindex = false }: SeoProps) {
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} data-plotlume-meta />
      <link rel="canonical" href={`${origin}${path}`} data-plotlume-meta />
      <meta property="og:title" content={title} data-plotlume-meta />
      <meta property="og:description" content={description} data-plotlume-meta />
      <meta property="og:type" content="website" data-plotlume-meta />
      <meta property="og:url" content={`${origin}${path}`} data-plotlume-meta />
      <meta name="twitter:card" content="summary_large_image" data-plotlume-meta />
      <meta name="twitter:title" content={title} data-plotlume-meta />
      <meta name="twitter:description" content={description} data-plotlume-meta />
      <meta
        name="robots"
        content={noindex ? 'noindex,nofollow' : 'index,follow'}
        data-plotlume-meta
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: 'Plotlume',
            applicationCategory: 'DeveloperApplication',
            description,
          }),
        }}
      />
    </>
  );
}
