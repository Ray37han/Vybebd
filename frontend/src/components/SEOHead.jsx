import { Helmet } from 'react-helmet-async';

const SITE_URL = 'https://vybebd.store';
const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.jpg`;

export default function SEOHead({
  title,
  description,
  canonicalPath = '/',
  ogImage = DEFAULT_OG_IMAGE,
  ogType = 'website',
  keywords,
  noIndex = false,
  jsonLd = [],
  preloadImage,
}) {
  const fullTitle = title || 'VYBE — Archival Wall Art, Custom Posters & Kinetic Decor Bangladesh | vybebd.store';
  const fullDesc =
    description ||
    'Shop 300 GSM archival posters, custom framed prints & Solar Wobbler kinetic decor in Bangladesh. Fast 64-district delivery via COD, bKash & Nagad.';
  const cleanPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
  const canonicalUrl = `${SITE_URL}${cleanPath === '/' ? '' : cleanPath}`;
  const ldList = Array.isArray(jsonLd) ? jsonLd.filter(Boolean) : [jsonLd].filter(Boolean);

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={fullDesc} />
      {keywords && <meta name="keywords" content={keywords} />}

      {noIndex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <>
          <meta
            name="robots"
            content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
          />
          <link rel="canonical" href={canonicalUrl} />
        </>
      )}

      {preloadImage && <link rel="preload" as="image" href={preloadImage} fetchpriority="high" />}

      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content="VYBE" />
      <meta property="og:locale" content="en_BD" />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={fullDesc} />
      <meta property="og:image" content={ogImage} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={fullDesc} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:image:alt" content={fullTitle} />

      {ldList.map((schema, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
}
