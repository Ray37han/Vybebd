import express from 'express';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { protect, authorize } from '../middleware/auth.js';
import { cacheMiddleware, invalidateCache } from '../middleware/cache.js';
import { normalizeCategory, PARENT_CATEGORY_MAP } from '../utils/normalizer.js';

const router = express.Router();

const CACHE_TTL = parseInt(process.env.CACHE_TTL) || 60;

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

function slugToDisplayName(slug = '') {
  if (DISPLAY_OVERRIDES[slug]) return DISPLAY_OVERRIDES[slug];
  return String(slug)
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function toSlug(input = '') {
  return String(input)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Merge DB Category documents with live active Product counts.
 * Public calls return categories that actually have active products OR
 * categories explicitly created by an admin (`isCustom: true`).
 */
export async function buildLiveCategories({ includeEmpty = false, includeInactive = false } = {}) {
  const catQuery = includeInactive ? {} : { isActive: true };
  const [dbCats, countRows] = await Promise.all([
    Category.find(catQuery).sort({ sortOrder: 1, displayName: 1 }).lean(),
    Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);

  const counts = {};
  for (const row of countRows) {
    if (!row._id) continue;
    const key = String(row._id).trim().toLowerCase();
    counts[key] = (counts[key] || 0) + row.count;
  }

  const bySlug = new Map();

  for (const cat of dbCats) {
    const slug = cat.slug;
    const liveCount = counts[slug] ?? 0;
    if (!includeEmpty && liveCount === 0 && !cat.isCustom) continue;
    bySlug.set(slug, {
      ...cat,
      productCount: liveCount,
    });
  }

  // Synthesize any active Product.category not yet present in Category collection
  for (const [slug, liveCount] of Object.entries(counts)) {
    if (!bySlug.has(slug) && (liveCount > 0 || includeEmpty)) {
      bySlug.set(slug, {
        _id: slug,
        slug,
        name: slugToDisplayName(slug),
        displayName: slugToDisplayName(slug),
        parent: PARENT_CATEGORY_MAP[slug] || null,
        productCount: liveCount,
        isActive: true,
        isCustom: false,
        sortOrder: 50,
      });
    }
  }

  return Array.from(bySlug.values()).sort((a, b) => {
    const orderDiff = (a.sortOrder ?? 99) - (b.sortOrder ?? 99);
    if (orderDiff !== 0) return orderDiff;
    const countDiff = (b.productCount || 0) - (a.productCount || 0);
    if (countDiff !== 0) return countDiff;
    return String(a.displayName).localeCompare(String(b.displayName));
  });
}

// @route   GET /api/categories
// @desc    Get live categories with active product counts + admin-created categories
// @access  Public
router.get('/', cacheMiddleware(CACHE_TTL), async (req, res) => {
  try {
    const includeEmpty = req.query.includeEmpty === 'true' || req.query.includeEmpty === '1';
    const categories = await buildLiveCategories({ includeEmpty });

    res.json({
      success: true,
      data: categories,
      count: categories.length,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/categories/admin/all
// @desc    Get ALL categories (including 0-count & inactive) with live product counts
// @access  Private/Admin
router.get('/admin/all', protect, authorize('admin'), async (req, res) => {
  try {
    const categories = await buildLiveCategories({ includeEmpty: true, includeInactive: true });
    res.json({
      success: true,
      data: categories,
      count: categories.length,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/categories/sync
// @desc    Sync Category collection with active products and prune empty stale seeded rows
// @access  Private/Admin
router.post('/sync', protect, authorize('admin'), async (req, res) => {
  try {
    const countRows = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    const liveCounts = new Map();
    for (const r of countRows) {
      if (r._id) liveCounts.set(String(r._id).trim().toLowerCase(), r.count);
    }

    // Remove stale non-custom 0-count seeded categories
    const allCats = await Category.find().lean();
    let removedEmpty = 0;
    for (const c of allCats) {
      if (!c.isCustom && !liveCounts.has(c.slug)) {
        await Category.deleteOne({ _id: c._id });
        removedEmpty += 1;
      }
    }

    let orderIdx = 1;
    const sortedSlugs = [...liveCounts.entries()].sort((a, b) => b[1] - a[1]);
    for (const [slug, count] of sortedSlugs) {
      const existing = await Category.findOne({ slug }).lean();
      await Category.findOneAndUpdate(
        { slug },
        {
          $set: {
            name: existing?.name || slugToDisplayName(slug),
            displayName: existing?.displayName || slugToDisplayName(slug),
            parent: existing?.parent ?? PARENT_CATEGORY_MAP[slug] ?? null,
            productCount: count,
            isActive: existing ? existing.isActive : true,
            sortOrder: existing?.sortOrder && existing.sortOrder < 90 ? existing.sortOrder : orderIdx,
          },
        },
        { upsert: true }
      );
      orderIdx += 1;
    }

    await invalidateCache('cache:/api/categories*');
    const synced = await buildLiveCategories({ includeEmpty: true, includeInactive: true });

    res.json({
      success: true,
      message: `Synced ${synced.length} categories (pruned ${removedEmpty} empty stale presets)`,
      data: synced,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/categories
// @desc    Create a new category (Admin only)
// @access  Private/Admin
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { displayName, slug: rawSlug, parent = null, description = '', sortOrder = 0, isActive = true } = req.body;
    const cleanName = String(displayName || '').trim();
    const slug = toSlug(rawSlug || cleanName);

    if (!cleanName || !slug) {
      return res.status(400).json({ success: false, message: 'Category name and slug are required' });
    }

    const exists = await Category.findOne({ $or: [{ slug }, { name: cleanName }] });
    if (exists) {
      return res.status(400).json({ success: false, message: `Category "${slug}" already exists` });
    }

    const category = await Category.create({
      name: cleanName,
      slug,
      displayName: cleanName,
      parent: parent ? String(parent).trim() : null,
      description: String(description || '').trim(),
      sortOrder: Number.isFinite(Number(sortOrder)) ? Number(sortOrder) : 0,
      isActive: Boolean(isActive),
      isCustom: true,
      productCount: await Product.countDocuments({ isActive: true, category: slug }),
    });

    await invalidateCache('cache:/api/categories*');
    await invalidateCache('cache:/api/products*');

    res.status(201).json({ success: true, data: category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/categories/:id
// @desc    Update a category (supports cascading slug rename on products)
// @access  Private/Admin
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const { displayName, slug: rawSlug, parent, description, sortOrder, isActive } = req.body;
    const oldSlug = category.slug;
    const nextSlug = rawSlug ? toSlug(rawSlug) : oldSlug;

    if (displayName && String(displayName).trim()) {
      category.displayName = String(displayName).trim();
      category.name = String(displayName).trim();
    }
    if (nextSlug && nextSlug !== oldSlug) {
      const collision = await Category.findOne({ slug: nextSlug, _id: { $ne: category._id } });
      if (collision) {
        return res.status(400).json({ success: false, message: `Slug "${nextSlug}" already exists` });
      }
      category.slug = nextSlug;
    }
    if (parent !== undefined) category.parent = parent ? String(parent).trim() : null;
    if (description !== undefined) category.description = String(description).trim();
    if (sortOrder !== undefined && Number.isFinite(Number(sortOrder))) {
      category.sortOrder = Number(sortOrder);
    }
    if (isActive !== undefined) category.isActive = Boolean(isActive);

    await category.save();

    if (nextSlug && nextSlug !== oldSlug) {
      await Product.updateMany(
        { category: oldSlug },
        { $set: { category: nextSlug, normalizedCategory: normalizeCategory(nextSlug) } }
      );
    }

    await invalidateCache('cache:/api/categories*');
    await invalidateCache('cache:/api/products*');

    res.json({ success: true, data: category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   DELETE /api/categories/:id
// @desc    Delete a category (with optional product reassignment)
// @access  Private/Admin
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const reassignTo = req.query.reassignTo ? toSlug(req.query.reassignTo) : '';
    const count = await Product.countDocuments({ category: category.slug });

    if (count > 0 && !reassignTo) {
      return res.status(400).json({
        success: false,
        message: `${count} product(s) still use "${category.displayName}". Pass reassignTo or move them first.`,
      });
    }

    if (count > 0 && reassignTo) {
      await Product.updateMany(
        { category: category.slug },
        { $set: { category: reassignTo, normalizedCategory: normalizeCategory(reassignTo) } }
      );
    }

    await category.deleteOne();
    await invalidateCache('cache:/api/categories*');
    await invalidateCache('cache:/api/products*');

    res.json({
      success: true,
      message: reassignTo
        ? `Category deleted and ${count} product(s) moved to ${reassignTo}`
        : 'Category deleted',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/categories/tree
// @desc    Get categories as a hierarchical tree
// @access  Public
router.get('/tree', cacheMiddleware(CACHE_TTL * 5), async (req, res) => {
  try {
    const categories = await buildLiveCategories();

    const parentMap = {};
    const roots = [];

    for (const cat of categories) {
      if (cat.parent) {
        if (!parentMap[cat.parent]) parentMap[cat.parent] = [];
        parentMap[cat.parent].push(cat);
      } else {
        roots.push(cat);
      }
    }

    const tree = roots.map(root => ({
      ...root,
      children: parentMap[root.slug] || [],
    }));

    const parentSlugs = [...new Set(categories.filter(c => c.parent).map(c => c.parent))];
    for (const parentSlug of parentSlugs) {
      if (!roots.find(r => r.slug === parentSlug)) {
        tree.push({
          slug: parentSlug,
          name: slugToDisplayName(parentSlug),
          displayName: slugToDisplayName(parentSlug),
          isGroup: true,
          children: parentMap[parentSlug] || [],
        });
      }
    }

    res.json({
      success: true,
      data: tree,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/categories/stats/trending
// @desc    Get trending categories based on recent sales
// @access  Public
router.get('/stats/trending', cacheMiddleware(CACHE_TTL * 3), async (req, res) => {
  try {
    const result = await Product.aggregate([
      { $match: { isActive: true, category: { $ne: '' } } },
      {
        $group: {
          _id: '$category',
          totalSold: { $sum: '$sold' },
          productCount: { $sum: 1 },
          avgRating: { $avg: '$rating.average' },
        },
      },
      { $sort: { totalSold: -1 } },
      { $limit: 10 },
    ]);

    const enriched = await Promise.all(result.map(async (r) => {
      const cat = await Category.findOne({ slug: r._id }).lean();
      return {
        slug: r._id,
        displayName: cat?.displayName || slugToDisplayName(r._id),
        totalSold: r.totalSold,
        productCount: r.productCount,
        avgRating: Math.round((r.avgRating || 0) * 10) / 10,
      };
    }));

    res.json({ success: true, data: enriched });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/categories/:slug/tags
// @desc    Get unique tags for products in a category (for dynamic filter UI)
// @access  Public
router.get('/:slug/tags', cacheMiddleware(CACHE_TTL * 2), async (req, res) => {
  try {
    const slugs = req.params.slug
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const result = await Product.aggregate([
      {
        $match: {
          isActive: true,
          $or: [
            { normalizedCategory: { $in: slugs } },
            { category: { $in: slugs } },
          ],
        },
      },
      { $unwind: '$normalizedTags' },
      { $group: { _id: '$normalizedTags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 50 },
    ]);

    const tags = result.map(r => ({ tag: r._id, count: r.count }));

    res.json({ success: true, data: tags });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/categories/:slug
// @desc    Get single category by slug
// @access  Public
router.get('/:slug', cacheMiddleware(CACHE_TTL * 5), async (req, res) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug, isActive: true }).lean();

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    res.json({ success: true, data: category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
