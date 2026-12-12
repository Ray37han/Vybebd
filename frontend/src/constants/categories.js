import footballImg from '../components/images/FOOTBALL.webp';
import carsImg from '../components/images/CARS.webp';
import bikesImg from '../components/images/BIKES.webp';
import f1Img from '../components/images/F1.webp';
import seriesImg from '../components/images/SERIES.webp';
import moviesImg from '../components/images/MOVIES.webp';
import musicImg from '../components/images/MUSIC.webp';
import gamesImg from '../components/images/GAMES.webp';
import animeImg from '../components/images/ANIME.webp';
import motivationalImg from '../components/images/MOTIVATIONAL.webp';
import catPostersImg from '../components/images/CAT_POSTERS.webp';
import hyperBeastImg from '../components/images/HYPER_BEAST.webp';
import homeDecorImg from '../components/images/HOME_DECOR.webp';
import solarWobblerImg from '../components/images/SOLAR_WOBBLER.webp';
import geminiImg from '../components/images/gemini.webp';

// All 33 categories from backend/models/Product.js enum
export const ALL_PRODUCT_CATEGORIES = [
  'bikes', 'sports-cars', 'vintage-cars', 'muscle-cars', 'vector-cars',
  'football', 'football-motivational', 'cricket', 'ufc', 'nba', 'f1', 'f1-motivational',
  'marvel', 'dc', 'movies', 'tv-series', 'music', 'games',
  'motivational', 'best-selling', 'sports', 'cars',
  'abstract', 'minimalist', 'nature', 'typography', 'custom',
  'anime', 'vintage', 'modern', 'cat-posters', 'hyper-beast', 'other',
];

export const CATEGORY_LABELS = {
  bikes: 'Bikes',
  'sports-cars': 'Sports Cars',
  'vintage-cars': 'Vintage Cars',
  'muscle-cars': 'Muscle Cars',
  'vector-cars': 'Vector Cars',
  football: 'Football',
  'football-motivational': 'Football Quotes',
  cricket: 'Cricket',
  ufc: 'UFC & MMA',
  nba: 'NBA Basketball',
  f1: 'Formula 1',
  'f1-motivational': 'F1 Quotes',
  marvel: 'Marvel',
  dc: 'DC Comics',
  movies: 'Movies',
  'tv-series': 'TV Series',
  music: 'Music',
  games: 'Gaming',
  motivational: 'Motivational',
  'best-selling': 'Best Selling',
  sports: 'Sports',
  cars: 'Cars',
  abstract: 'Abstract',
  minimalist: 'Minimalist',
  nature: 'Nature',
  typography: 'Typography',
  custom: 'Custom Prints',
  anime: 'Anime',
  vintage: 'Vintage',
  modern: 'Modern',
  'cat-posters': 'Cat Posters',
  'hyper-beast': 'Hyper Beast',
  other: 'Archive & Other',
};

export const MEGA_MENU_GROUPS = [
  {
    group: 'Sports & Motorsport',
    items: [
      { value: 'football', label: 'Football', img: footballImg },
      { value: 'football-motivational', label: 'Football Quotes', img: footballImg },
      { value: 'f1', label: 'Formula 1', img: f1Img },
      { value: 'f1-motivational', label: 'F1 Quotes', img: f1Img },
      { value: 'cricket', label: 'Cricket', img: footballImg },
      { value: 'ufc', label: 'UFC & MMA', img: motivationalImg },
      { value: 'nba', label: 'NBA', img: footballImg },
      { value: 'sports', label: 'All Sports', img: footballImg },
      { value: 'bikes', label: 'Motorcycles', img: bikesImg },
      { value: 'cars', label: 'Cars', img: carsImg },
      { value: 'sports-cars', label: 'Sports Cars', img: carsImg },
      { value: 'vintage-cars', label: 'Vintage Cars', img: carsImg },
      { value: 'muscle-cars', label: 'Muscle Cars', img: carsImg },
      { value: 'vector-cars', label: 'Vector Cars', img: carsImg },
    ],
  },
  {
    group: 'Culture & Cinema',
    items: [
      { value: 'anime', label: 'Anime', img: animeImg },
      { value: 'games', label: 'Gaming', img: gamesImg },
      { value: 'movies', label: 'Movies', img: moviesImg },
      { value: 'tv-series', label: 'TV Series', img: seriesImg },
      { value: 'marvel', label: 'Marvel', img: moviesImg },
      { value: 'dc', label: 'DC Comics', img: moviesImg },
      { value: 'music', label: 'Music', img: musicImg },
    ],
  },
  {
    group: 'Style & Editions',
    items: [
      { value: 'cat-posters', label: 'Cat Posters', img: catPostersImg },
      { value: 'hyper-beast', label: 'Hyper Beast', img: hyperBeastImg },
      { value: 'motivational', label: 'Motivational', img: motivationalImg },
      { value: 'best-selling', label: 'Best Selling', img: moviesImg },
      { value: 'abstract', label: 'Abstract', img: hyperBeastImg },
      { value: 'minimalist', label: 'Minimalist', img: motivationalImg },
      { value: 'nature', label: 'Nature', img: homeDecorImg },
      { value: 'typography', label: 'Typography', img: motivationalImg },
      { value: 'vintage', label: 'Vintage', img: moviesImg },
      { value: 'modern', label: 'Modern', img: homeDecorImg },
      { value: 'custom', label: 'Custom Studio', img: geminiImg },
      { value: 'other', label: 'Archive', img: homeDecorImg },
    ],
  },
];

export const CURATED_COLLECTIONS = [
  { value: 'anime', label: 'Anime', code: 'COL-01', tagline: 'High-contrast otaku & studio prints', img: animeImg, to: '/products?category=anime' },
  { value: 'football', label: 'Football', code: 'COL-02', tagline: 'Club legends & stadium nights', img: footballImg, to: '/products?category=football' },
  { value: 'f1', label: 'Formula 1', code: 'COL-03', tagline: 'Circuit telemetry & racing heritage', img: f1Img, to: '/products?category=f1' },
  { value: 'cars', label: 'Automotive', code: 'COL-04', tagline: 'JDM, hypercars & vintage metal', img: carsImg, to: '/products?category=cars' },
  { value: 'bikes', label: 'Bikes', code: 'COL-05', tagline: 'Two-wheel engineering icons', img: bikesImg, to: '/products?category=bikes' },
  { value: 'games', label: 'Gaming', code: 'COL-06', tagline: 'Battlestation & world-building art', img: gamesImg, to: '/products?category=games' },
  { value: 'movies', label: 'Cinema', code: 'COL-07', tagline: 'Cult classics & theatrical frames', img: moviesImg, to: '/products?category=movies' },
  { value: 'tv-series', label: 'TV Series', code: 'COL-08', tagline: 'Prestige drama & anthology prints', img: seriesImg, to: '/products?category=tv-series' },
  { value: 'music', label: 'Music', code: 'COL-09', tagline: 'Album artwork & sonic legends', img: musicImg, to: '/products?category=music' },
  { value: 'cat-posters', label: 'Cat Posters', code: 'COL-10', tagline: 'Editorial feline illustrations', img: catPostersImg, to: '/products?category=cat-posters' },
  { value: 'hyper-beast', label: 'Hyper Beast', code: 'COL-11', tagline: 'Kinetic neon & brutalist graphics', img: hyperBeastImg, to: '/products?category=hyper-beast' },
  { value: 'solar-wobbler', label: 'Solar Wobbler', code: 'COL-12', tagline: 'Zero-battery light-powered kinetic art', img: solarWobblerImg, to: '/solar-wobbler' },
  { value: 'home-decor', label: 'Home Decor', code: 'COL-13', tagline: 'Framed canvases & gallery styling', img: homeDecorImg, to: '/home-decor' },
  { value: 'motivational', label: 'Motivational', code: 'COL-14', tagline: 'Swiss typographic discipline prints', img: motivationalImg, to: '/products?category=motivational' },
];

export const CATEGORY_SEO_MAP = {
  anime: {
    title: 'Anime Posters in Bangladesh | Archival 300 GSM Framed Prints — VYBE',
    description: 'Buy premium anime wall art & framed posters in Bangladesh. Attack on Titan, Jujutsu Kaisen, One Piece, Naruto on 300 GSM archival matte paper.',
  },
  football: {
    title: 'Football Posters in Bangladesh | Messi, Ronaldo & Club Wall Art — VYBE',
    description: 'Shop iconic football wall art & framed posters in Dhaka and nationwide. Archival 300 GSM prints delivered across 64 districts.',
  },
  f1: {
    title: 'Formula 1 Posters in Bangladesh | F1 Racing Wall Art — VYBE',
    description: 'F1 circuits, cars & driver legacy posters printed on 300 GSM archival stock. Fast Cash on Delivery across Bangladesh.',
  },
  'cat-posters': {
    title: 'Cat Posters & Aesthetic Feline Wall Art Bangladesh — VYBE',
    description: 'Shop curated aesthetic cat posters in Bangladesh. Minimalist, vintage & playful framed prints delivered nationwide.',
  },
  'hyper-beast': {
    title: 'Hyper Beast Streetwear & Neon Posters Bangladesh — VYBE',
    description: 'Bold Hyper Beast aesthetic & graphic wall art prints on 300 GSM archival matte paper. Nationwide delivery across Bangladesh.',
  },
};

export function getCategoryLabel(slug) {
  if (!slug) return 'All Posters';
  return CATEGORY_LABELS[slug] || slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
