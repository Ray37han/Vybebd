/**
 * One-shot Category Cleanup, Re-normalization & Category Collection Sync
 *
 * Dry-run by default:
 *   cd backend && node scripts/fixCategoriesAndSort.js
 * Apply writes to MongoDB:
 *   cd backend && node scripts/fixCategoriesAndSort.js --apply
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { computeNormalizedFields, PARENT_CATEGORY_MAP } from '../utils/normalizer.js';

const APPLY = process.argv.includes('--apply');

const DISPLAY_OVERRIDES = {
  f1: 'Formula 1',
  'f1-motivational': 'F1 Quotes',
  'football-motivational': 'Football Quotes',
  ufc: 'UFC & MMA',
  nba: 'NBA Basketball',
  dc: 'DC Comics',
  'tv-series': 'TV Series',
  games: 'Gaming',
  'solar-wobbler': 'Solar Wobbler',
  'cat-posters': 'Cat Posters',
  'hyper-beast': 'Hyper Beast',
  poster: 'General Posters',
  custom: 'Custom Prints',
};

const toDisplay = (slug) =>
  DISPLAY_OVERRIDES[slug] ||
  slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

function detectTargetCategory(product) {
  const cat = String(product.category || '').toLowerCase();
  const name = String(product.name || '').toLowerCase();
  const tags = (product.tags || []).map((t) => String(t).toLowerCase()).join(' ');

  // 1. MONKEY 2 (Solar wobbler placed in motivational)
  if (cat === 'motivational' && (tags.includes('wobbler') || tags.includes('solar'))) {
    return { category: 'solar-wobbler', productType: 'wobbler', reason: 'solar-wobbler tags' };
  }

  // 2. Cars parked inside "other"
  if (cat === 'other' && /\b(ford|honda|mazda)\b/.test(name)) {
    return { category: 'cars', reason: 'car inside other' };
  }

  // 3. Tagged items stored inside "abstract"
  if (cat === 'abstract') {
    if (tags.includes('marvel')) return { category: 'marvel', reason: 'abstract + marvel tag' };
    if (tags.includes('music')) return { category: 'music', reason: 'abstract + music tag' };
    if (tags.includes('anime')) return { category: 'anime', reason: 'abstract + anime tag' };
    if (tags.includes('movies')) return { category: 'movies', reason: 'abstract + movies tag' };
    if (tags.includes('sports car') || /\bbmw m4\b/.test(name)) {
      return { category: 'sports-cars', reason: 'abstract + sports car' };
    }
    if (tags.includes('bikes') || /\bbmw m1000r\b/.test(name)) {
      return { category: 'bikes', reason: 'abstract + bike tag' };
    }
  }

  // 4. Tagged items stored inside "custom"
  if (cat === 'custom') {
    if (tags.includes('vintage')) return { category: 'vintage-cars', reason: 'custom + vintage car tag' };
    if (tags.includes('muscle')) return { category: 'muscle-cars', reason: 'custom + muscle car tag' };
    if (tags.includes('sports car') || /\b(ferrari|lamborghini|porsche|bmw m3)\b/.test(name)) {
      return { category: 'sports-cars', reason: 'custom + sports car' };
    }
    if (tags.includes('football') || /messi|ronaldo|neymar|νeυmar|νeymar|νευμar|kak|ronaldinho|barcelona|guler|beckham/i.test(product.name)) {
      return { category: 'football', reason: 'custom + football player/club' };
    }
    if (tags.includes('music') || /travis scott|weeknd|weekend/.test(name)) {
      return { category: 'music', reason: 'custom + music artist' };
    }
    if (tags.includes('formula 1') || /senna/.test(name)) {
      return { category: 'f1', reason: 'custom + F1 driver' };
    }
    if (tags.includes('dc') || /batman/.test(name)) {
      return { category: 'dc', reason: 'custom + DC hero' };
    }
    if (/kawasaki|ninja/.test(name)) {
      return { category: 'bikes', reason: 'custom + motorcycle' };
    }
  }

  // 5. Clear TV Series / Marvel / DC / Anime placed in "movies"
  if (cat === 'movies') {
    if (/\b(peaky blinders|better call saul|walking dead|the rookie|gravity falls)\b/.test(name)) {
      return { category: 'tv-series', reason: 'TV series inside movies' };
    }
    if (/\b(batman|dark knight)\b/.test(name)) {
      return { category: 'dc', reason: 'DC title inside movies' };
    }
    if (/\b(avengers|spider man|doctor strange|venom)\b/.test(name)) {
      return { category: 'marvel', reason: 'Marvel title inside movies' };
    }
    if (/demon slayer/.test(name)) {
      return { category: 'anime', reason: 'Anime movie inside movies' };
    }
  }

  // 6. Avengers cartoon stored inside "anime"
  if (cat === 'anime' && /avengers earths mightiest heroes/.test(name)) {
    return { category: 'marvel', reason: 'Marvel Avengers inside anime' };
  }

  return null;
}

await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });

const products = await Product.find().lean();
const moves = [];
const ops = [];
const finalCounts = new Map();

for (const p of products) {
  const recat = detectTargetCategory(p);
  const nextCategory = recat ? recat.category : String(p.category || 'other').trim().toLowerCase();
  const nextType = recat?.productType || p.productType;

  if (recat) {
    moves.push({
      id: String(p._id),
      name: p.name,
      from: p.category,
      to: nextCategory,
      reason: recat.reason,
    });
  }

  finalCounts.set(nextCategory, (finalCounts.get(nextCategory) || 0) + (p.isActive !== false ? 1 : 0));

  const updatedView = { ...p, category: nextCategory, productType: nextType };
  const normalized = computeNormalizedFields(updatedView);

  const needsUpdate =
    Boolean(recat) ||
    p.normalizedCategory !== normalized.normalizedCategory ||
    p.normalizedName !== normalized.normalizedName ||
    JSON.stringify(p.normalizedTags || []) !== JSON.stringify(normalized.normalizedTags) ||
    JSON.stringify(p.searchKeywords || []) !== JSON.stringify(normalized.searchKeywords) ||
    p.groupKey !== normalized.groupKey;

  if (needsUpdate) {
    const setFields = {
      normalizedName: normalized.normalizedName,
      normalizedCategory: normalized.normalizedCategory,
      normalizedTags: normalized.normalizedTags,
      searchKeywords: normalized.searchKeywords,
      groupKey: normalized.groupKey,
    };
    if (recat) setFields.category = nextCategory;
    if (recat?.productType) setFields.productType = recat.productType;

    ops.push({
      updateOne: {
        filter: { _id: p._id },
        update: { $set: setFields },
      },
    });
  }
}

console.log(`Mode: ${APPLY ? 'LIVE APPLY' : 'DRY RUN'}`);
console.log(`Total scanned: ${products.length}`);
console.log(`Category moves: ${moves.length}`);
moves.forEach((m) => console.log(`  [${m.from.padEnd(14)} -> ${m.to.padEnd(14)}] ${m.name} (${m.reason})`));
console.log(`Total docs requiring $set (moves + normalization): ${ops.length}`);

console.log('\nResulting active product counts per category:');
[...finalCounts.entries()]
  .filter(([, c]) => c > 0)
  .sort((a, b) => b[1] - a[1])
  .forEach(([slug, cnt]) => console.log(`  ${slug.padEnd(24)} ${cnt}`));

if (APPLY && ops.length > 0) {
  const res = await Product.bulkWrite(ops);
  console.log('\nProduct.bulkWrite result:', { modified: res.modifiedCount, matched: res.matchedCount });

  // Sync Category collection: remove empty non-custom rows, upsert live categories
  const existingCats = await Category.find().lean();
  let pruned = 0;
  for (const c of existingCats) {
    if (!c.isCustom && !(finalCounts.get(c.slug) > 0)) {
      await Category.deleteOne({ _id: c._id });
      pruned += 1;
    }
  }

  let order = 1;
  const sorted = [...finalCounts.entries()].filter(([, cnt]) => cnt > 0).sort((a, b) => b[1] - a[1]);
  for (const [slug, cnt] of sorted) {
    const prev = existingCats.find((c) => c.slug === slug);
    await Category.findOneAndUpdate(
      { slug },
      {
        $set: {
          name: prev?.name || toDisplay(slug),
          displayName: prev?.displayName || toDisplay(slug),
          parent: prev?.parent ?? PARENT_CATEGORY_MAP[slug] ?? null,
          productCount: cnt,
          isActive: true,
          sortOrder: prev?.sortOrder && prev.sortOrder < 90 ? prev.sortOrder : order,
        },
      },
      { upsert: true }
    );
    order += 1;
  }

  console.log(`Category sync complete: ${sorted.length} active categories, ${pruned} stale empty rows pruned.`);
}

await mongoose.disconnect();
