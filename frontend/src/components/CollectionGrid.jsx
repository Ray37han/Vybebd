import { Link } from 'react-router-dom';
import { m } from 'framer-motion';

// Import optimized images (modern WebP format)
import footballImg from './images/FOOTBALL.webp';
import carsImg from './images/CARS.webp';
import bikesImg from './images/BIKES.webp';
import f1Img from './images/F1.webp';
import seriesImg from './images/SERIES.webp';
import moviesImg from './images/MOVIES.webp';
import musicImg from './images/MUSIC.webp';
import gamesImg from './images/GAMES.webp';
import animeImg from './images/ANIME.webp';
import motivationalImg from './images/MOTIVATIONAL.webp';
import catPostersImg from './images/CAT_POSTERS.webp';
import hyperBeastImg from './images/HYPER_BEAST.webp';
// New product lines
import homeDecorImg from './images/HOME_DECOR.webp';
import solarWobblerImg from './images/SOLAR_WOBBLER.webp';

/**
 * CollectionGrid Component - "Shop by Passion" Category Grid
 * 
 * WHY THIS INCREASES SALES:
 * - Sells identity, not just paper ("I'm an Anime fan")
 * - Reduces decision fatigue by guiding users
 * - 2x2 mobile grid is thumb-friendly
 * - Hover zoom creates premium "want" feeling
 * - Each category tells a story
 */

const collections = [
  {
    id: 'football',
    name: 'Football',
    tagline: 'Icons of the Beautiful Game',
    image: footballImg,
    categories: ['football', 'football-motivational'],
    color: 'from-green-500 to-emerald-700',
    emoji: '⚽',
  },
  {
    id: 'cars',
    name: 'Cars',
    tagline: 'Dream Machines on Walls',
    image: carsImg,
    categories: ['cars', 'sports-cars', 'vintage-cars', 'muscle-cars', 'vector-cars'],
    color: 'from-red-600 to-orange-600',
    emoji: '🚗',
  },
  {
    id: 'bikes',
    name: 'Bikes',
    tagline: 'Ride the Wall Art',
    image: bikesImg,
    categories: ['bikes'],
    color: 'from-gray-700 to-gray-900',
    emoji: '🏍️',
  },
  {
    id: 'f1',
    name: 'F1',
    tagline: 'Speed Legends & Racing Icons',
    image: f1Img,
    categories: ['f1', 'f1-motivational'],
    color: 'from-red-500 to-red-800',
    emoji: '🏁',
  },
  {
    id: 'series',
    name: 'Series',
    tagline: 'Your Favourite Shows',
    image: seriesImg,
    categories: ['tv-series'],
    color: 'from-blue-600 to-indigo-800',
    emoji: '📺',
  },
  {
    id: 'movies',
    name: 'Movies',
    tagline: 'Cinema on Your Wall',
    image: moviesImg,
    categories: ['movies', 'marvel', 'dc'],
    color: 'from-yellow-600 to-red-700',
    emoji: '🎬',
  },
  {
    id: 'music',
    name: 'Music',
    tagline: 'Feel the Beat Every Day',
    image: musicImg,
    categories: ['music'],
    color: 'from-purple-600 to-pink-600',
    emoji: '🎵',
  },
  {
    id: 'games',
    name: 'Games',
    tagline: 'Level Up Your Room',
    image: gamesImg,
    categories: ['games'],
    color: 'from-cyan-500 to-blue-700',
    emoji: '🎮',
  },
  {
    id: 'anime',
    name: 'Anime',
    tagline: 'Unleash Your Inner Otaku',
    image: animeImg,
    categories: ['anime'],
    color: 'from-violet-600 to-fuchsia-700',
    emoji: '⚡',
  },
  {
    id: 'motivational',
    name: 'Motivational',
    tagline: 'Fuel Your Hustle',
    image: motivationalImg,
    categories: ['motivational', 'football-motivational', 'f1-motivational'],
    color: 'from-amber-500 to-orange-700',
    emoji: '💪',
  },
  {
    id: 'cat-posters',
    name: 'Cat Posters',
    tagline: 'Purr-fect Aesthetic Wall Art',
    image: catPostersImg,
    categories: ['cat-posters'],
    color: 'from-amber-500 to-pink-600',
    emoji: '🐱',
  },
  {
    id: 'hyper-beast',
    name: 'Hyper Beast',
    tagline: 'Neon Psychedelic Beast Art',
    image: hyperBeastImg,
    categories: ['hyper-beast'],
    color: 'from-fuchsia-600 to-cyan-500',
    emoji: '👾',
  },
  // ── New Product Lines ──────────────────────────────────────────────────
  {
    id: 'home-decor',
    name: 'Home Decor',
    tagline: 'Transform Your Living Space',
    image: homeDecorImg,
    categories: ['home-decor', 'cushion-cover', 'wall-clock', 'photo-frame', 'canvas-print'],
    link: '/home-decor',              // dedicated landing page
    color: 'from-amber-600 to-rose-700',
    emoji: '🏠',
  },
  {
    id: 'solar-wobbler',
    name: 'Solar Wobbler',
    tagline: 'Kinetic Art, Powered by Sun',
    image: solarWobblerImg,
    categories: ['solar-wobbler', 'wobbler'],
    link: '/solar-wobbler',           // dedicated landing page
    color: 'from-yellow-400 to-orange-600',
    emoji: '☀️',
  },
];

export default function CollectionGrid({ darkMode = false }) {
  return (
    <section className={`py-12 sm:py-16 transition-colors duration-300 ${
      darkMode 
        ? 'bg-gradient-to-br from-moon-midnight/50 via-moon-space/50 to-moon-midnight/50' 
        : 'bg-white'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <m.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          className="text-center mb-8 sm:mb-12"
        >
          <h2 className={`text-2xl sm:text-3xl lg:text-4xl font-bold mb-3 ${
            darkMode ? 'text-white' : 'text-gray-900'
          }`}>
            Shop by <span className={darkMode ? 'text-moon-gold' : 'text-purple-700'}>Passion</span>
          </h2>
          <p className={`max-w-2xl mx-auto ${
            darkMode ? 'text-gray-300' : 'text-gray-700'
          }`}>
            Find art that speaks to your soul. Every collection tells a story.
          </p>
        </m.div>

        {/* Grid: 2 cols mobile, 4 cols tablet, 7 cols desktop (14 items = 2 clean rows) */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-4 lg:gap-5">
          {collections.map((collection, index) => (
            <m.div
              key={collection.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ delay: Math.min(index * 0.03, 0.25) }}
            >
              <Link
                to={collection.link || `/products?category=${collection.categories[0]}`}
                className="group block relative overflow-hidden rounded-2xl aspect-[3/4] sm:aspect-square"
              >
                {/* Background Image with Zoom Effect */}
                <div className="absolute inset-0 overflow-hidden">
                  <img
                    src={collection.image}
                    alt={collection.name}
                    width="400"
                    height="400"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                  />
                </div>

                {/* Gradient Overlay + bottom scrim for accessible white text contrast */}
                <div className={`absolute inset-0 bg-gradient-to-t ${collection.color} opacity-55 group-hover:opacity-65 transition-opacity duration-300`} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />

                {/* Content */}
                <div className="absolute inset-0 flex flex-col justify-end p-4 sm:p-5">
                  {/* Emoji Badge */}
                  <span
                    className="absolute top-3 right-3 text-2xl sm:text-3xl filter drop-shadow-lg"
                    aria-hidden="true"
                  >
                    {collection.emoji}
                  </span>

                  {/* Title & Tagline */}
                  <div className="transform transition-transform duration-300 group-hover:-translate-y-2">
                    <h3 className="text-white font-bold text-base sm:text-lg lg:text-xl mb-1 drop-shadow-lg">
                      {collection.name}
                    </h3>
                    <p className="text-white/90 text-xs sm:text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      {collection.tagline}
                    </p>
                  </div>

                  {/* Explore Arrow */}
                  <div className="flex items-center gap-1 mt-2 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0">
                    <span className="text-white text-xs font-medium">Explore</span>
                    <svg 
                      className="w-4 h-4 text-white transform transition-transform duration-300 group-hover:translate-x-1" 
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>

                {/* Border Glow on Hover */}
                <div className="absolute inset-0 rounded-2xl border-2 border-white/0 group-hover:border-white/30 transition-all duration-300" />
              </Link>
            </m.div>
          ))}
        </div>

        {/* View All Link */}
        <m.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          className="text-center mt-8 sm:mt-10"
        >
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gray-900 text-white font-semibold rounded-full hover:bg-gray-800 transition-colors"
          >
            <span>View All Collections</span>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </m.div>
      </div>
    </section>
  );
}

/**
 * CSS for extra hover effects (add to your stylesheet):
 * 
 * .collection-card::before {
 *   content: '';
 *   position: absolute;
 *   inset: 0;
 *   background: linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.8) 100%);
 *   z-index: 1;
 * }
 * 
 * .collection-card:hover img {
 *   transform: scale(1.1);
 * }
 */
