import { lazy, Suspense } from 'react';
import SEOHead from '../components/SEOHead';
import HeroCarousel from '../components/HeroCarousel';
import CollectionGrid from '../components/CollectionGrid';
import roomAnimeImg from '../components/images/room-anime.webp';

// Below-the-fold homepage sections: lazy-loaded to slim initial hydration
const FeaturedProducts = lazy(() => import('../components/FeaturedProducts'));
const CustomPosterChapter = lazy(() => import('../components/CustomPosterChapter'));
const SolarWobblerChapter = lazy(() => import('../components/SolarWobblerChapter'));
const TrustBadges = lazy(() => import('../components/TrustBadges'));
const BundleSection = lazy(() => import('../components/BundleSection'));
const InstagramFeed = lazy(() => import('../components/InstagramFeed'));

const ORG_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'VYBE',
  url: 'https://vybebd.store',
  logo: 'https://vybebd.store/vybe-logo.svg',
  description:
    'Archival 300 GSM wall art posters, custom framed prints & Solar Wobbler kinetic decor in Bangladesh.',
  sameAs: [
    'https://www.facebook.com/profile.php?id=61580594942475',
    'https://www.instagram.com/vybe.bd/',
  ],
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer service',
    availableLanguage: ['Bengali', 'English'],
  },
};

const WEBSITE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'VYBE',
  url: 'https://vybebd.store',
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: 'https://vybebd.store/products?search={search_term_string}',
    },
    'query-input': 'required name=search_term_string',
  },
};

export default function Home() {
  return (
    <>
      <SEOHead
        title="VYBE — Archival Wall Art, Custom Posters & Kinetic Decor Bangladesh | vybebd.store"
        description="Shop 300 GSM archival wall art posters, custom framed prints & Solar Wobbler kinetic decor in Bangladesh. Fast 64-district delivery via COD, bKash & Nagad."
        keywords="posters bangladesh, wall art bd, home decor dhaka, solar wobbler, anime posters, football posters, f1 posters, cat posters, hyper beast, vybebd"
        canonicalPath="/"
        preloadImage={roomAnimeImg}
        jsonLd={[ORG_SCHEMA, WEBSITE_SCHEMA]}
      />

      <div className="min-h-screen bg-canvas text-ink">
        <HeroCarousel />
        <CollectionGrid />

        <Suspense fallback={<div className="min-h-[320px] bg-canvas" aria-hidden="true" />}>
          <FeaturedProducts />
          <CustomPosterChapter />
          <SolarWobblerChapter />
          <BundleSection />
          <TrustBadges />
          <InstagramFeed />
        </Suspense>
      </div>
    </>
  );
}
