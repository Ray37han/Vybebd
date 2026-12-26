import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  LuFilter,
  LuSearch,
  LuX,
  LuChevronLeft,
  LuChevronRight,
  LuPanelLeftClose,
  LuPanelLeftOpen,
  LuRotateCcw,
} from 'react-icons/lu';
import { productsAPI, categoriesAPI } from '../api';
import { useCartStore } from '../store';
import {
  CATEGORY_SEO_MAP,
  getCategoryLabel,
} from '../constants/categories';
import { PosterCard3D, useFlyToCart } from '../motion';
import SEOHead from '../components/SEOHead';
import { PosterSkeletonCard } from '../components/ui/Skeleton';
import Drawer from '../components/ui/Drawer';
import Button from '../components/ui/Button';
import RegistrationCrosshair from '../components/ui/RegistrationCrosshair';
import toast from 'react-hot-toast';
import { optimizeCloudinaryUrl } from '../utils/optimizeImage';
import { getDefaultQuickAddVariant } from '../utils/pricing';

const SORT_OPTIONS = [
  { value: 'mixed', label: 'Curated Mix' },
  { value: '-sold', label: 'Trending / Best Selling' },
  { value: '-createdAt', label: 'Newest Drops' },
  { value: 'basePrice', label: 'Price: Low to High' },
  { value: '-basePrice', label: 'Price: High to Low' },
  { value: '-rating.average', label: 'Top Rated' },
];

const SIZE_FILTERS = ['A5', 'A4', 'A3', '12x18', '16x20', '18x24', '24x36'];

// Parent slug expansion so choosing "Cars" or "Football" returns all sub-categories cleanly
const CATEGORY_EXPANSION = {
  cars: 'cars,sports-cars,vintage-cars,muscle-cars,vector-cars',
  football: 'football,football-motivational',
  f1: 'f1,f1-motivational',
  movies: 'movies,marvel,dc',
  sports: 'sports,football,football-motivational,cricket,ufc,nba,f1,f1-motivational',
  'home-decor': 'home-decor,cushion-cover,throw-pillow,wall-clock,photo-frame,canvas-print,table-decor',
  'solar-wobbler': 'solar-wobbler,wobbler',
};

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const addItem = useCartStore((s) => s.addItem);
  const flyToCart = useFlyToCart();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [liveCategories, setLiveCategories] = useState([]);
  const [desktopRailOpen, setDesktopRailOpen] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const activeCategory = searchParams.get('category') || '';
  const activeSearch = searchParams.get('search') || '';
  const activeTag = searchParams.get('tag') || '';
  const activeSize = searchParams.get('size') || '';
  const activeMinPrice = searchParams.get('minPrice') || '';
  const activeMaxPrice = searchParams.get('maxPrice') || '';
  const activeInStock = searchParams.get('inStock') === 'true';
  const activeSort = searchParams.get('sort') || 'mixed';
  const activePage = Number(searchParams.get('page') || 1);

  const [searchInput, setSearchInput] = useState(activeSearch);
  const [minPriceDraft, setMinPriceDraft] = useState(activeMinPrice);
  const [maxPriceDraft, setMaxPriceDraft] = useState(activeMaxPrice);

  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestTimer = useRef(null);
  const priceTimer = useRef(null);

  const [availableTags, setAvailableTags] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    itemsPerPage: 12,
  });

  useEffect(() => {
    setSearchInput(activeSearch);
  }, [activeSearch]);

  useEffect(() => {
    setMinPriceDraft(activeMinPrice);
  }, [activeMinPrice]);

  useEffect(() => {
    setMaxPriceDraft(activeMaxPrice);
  }, [activeMaxPrice]);

  useEffect(() => {
    let active = true;
    categoriesAPI
      .getAll()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        setLiveCategories(rows);
      })
      .catch(() => {
        // leave empty on error
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (activeCategory) {
      const targetSlug = CATEGORY_EXPANSION[activeCategory] || activeCategory;
      categoriesAPI
        .getTags(targetSlug)
        .then((res) => {
          const rows = Array.isArray(res?.data) ? res.data : [];
          // Normalize { tag, count } or string items so React never renders an object child
          const normalized = rows
            .map((item) => {
              if (typeof item === 'string') return { tag: item, count: null };
              if (item && typeof item === 'object' && item.tag) {
                return { tag: String(item.tag), count: item.count ?? null };
              }
              return null;
            })
            .filter(Boolean);
          setAvailableTags(normalized);
        })
        .catch(() => setAvailableTags([]));
    } else {
      setAvailableTags([]);
    }
  }, [activeCategory]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(searchParams);
      params.limit = params.limit || 12;
      params.page = params.page || 1;

      if (params.category && CATEGORY_EXPANSION[params.category]) {
        params.category = CATEGORY_EXPANSION[params.category];
      }

      const sortMap = {
        mixed: 'mixed',
        '-createdAt': 'newest',
        basePrice: 'price_asc',
        '-basePrice': 'price_desc',
        '-rating.average': 'rating',
        '-sold': 'trending',
      };
      if (params.sort && sortMap[params.sort]) {
        params.sort = sortMap[params.sort];
      }

      let res;
      if (params.search) {
        const searchSort = params.sort === 'mixed' ? undefined : params.sort;
        res = await productsAPI.search({
          q: params.search,
          page: params.page,
          limit: params.limit,
          sort: searchSort,
          category: params.category,
          tag: params.tag,
          size: params.size,
          minPrice: params.minPrice,
          maxPrice: params.maxPrice,
        });
      } else {
        res = await productsAPI.getAll(params);
      }

      const list = res.data || res.products || (Array.isArray(res) ? res : []);
      setProducts(list);

      if (res.pagination) {
        setPagination(res.pagination);
      } else if (res.pages) {
        setPagination({
          currentPage: res.page || 1,
          totalPages: res.pages || 1,
          totalItems: res.totalProducts || list.length,
          itemsPerPage: Number(params.limit) || 12,
        });
      } else {
        setPagination({
          currentPage: 1,
          totalPages: 1,
          totalItems: list.length,
          itemsPerPage: 12,
        });
      }
    } catch {
      toast.error('Failed to load catalog');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const updateFilter = useCallback(
    (key, value) => {
      const next = new URLSearchParams(searchParams);
      if (value) next.set(key, String(value));
      else next.delete(key);
      if (key !== 'page') next.set('page', '1');
      if (key === 'category') next.delete('tag');
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const handlePriceDraft = (field, val) => {
    if (field === 'minPrice') setMinPriceDraft(val);
    else setMaxPriceDraft(val);

    if (priceTimer.current) clearTimeout(priceTimer.current);
    priceTimer.current = setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (val) next.set(field, val);
      else next.delete(field);
      next.set('page', '1');
      setSearchParams(next);
    }, 350);
  };

  const resetAllFilters = () => {
    setSearchInput('');
    setMinPriceDraft('');
    setMaxPriceDraft('');
    setSearchParams({});
  };

  const handleSearchInput = (val) => {
    setSearchInput(val);
    if (suggestTimer.current) clearTimeout(suggestTimer.current);
    if (!val || val.trim().length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    suggestTimer.current = setTimeout(async () => {
      try {
        const res = await productsAPI.searchSuggestions(val.trim());
        setSuggestions(res.data || []);
        setShowSuggestions(true);
      } catch {
        setShowSuggestions(false);
      }
    }, 260);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    updateFilter('search', searchInput.trim());
  };

  const handleQuickAdd = (product, sourceEl) => {
    const { size: firstSize, tier: firstTier, unitPrice } = getDefaultQuickAddVariant(product);
    addItem({
      product,
      size: firstSize,
      tier: firstTier,
      unitPrice,
      frame: 'No Frame',
      quantity: 1,
    });
    const thumb = optimizeCloudinaryUrl(
      product.images?.[0]?.urls?.thumbnail || product.images?.[0]?.url || '',
      'thumbnail'
    );
    flyToCart(sourceEl, thumb);
    toast.success(`Added ${product.name} (${firstSize})`);
  };

  const filterCategories = useMemo(() => {
    const map = new Map();
    liveCategories.forEach((cat) => {
      if (!cat?.slug) return;
      map.set(cat.slug, {
        slug: cat.slug,
        label: cat.displayName || getCategoryLabel(cat.slug),
        count: Number(cat.productCount || 0),
        isCustom: Boolean(cat.isCustom),
      });
    });
    if (activeCategory && !map.has(activeCategory)) {
      map.set(activeCategory, {
        slug: activeCategory,
        label: getCategoryLabel(activeCategory),
        count: null,
        isCustom: false,
      });
    }
    return Array.from(map.values());
  }, [liveCategories, activeCategory]);

  const categoryLabel = useMemo(() => {
    if (!activeCategory) return 'All Posters';
    const match = liveCategories.find((c) => c.slug === activeCategory);
    return match?.displayName || getCategoryLabel(activeCategory);
  }, [liveCategories, activeCategory]);
  const seoInfo = CATEGORY_SEO_MAP[activeCategory] || {
    title: activeCategory
      ? `${categoryLabel} Posters in Bangladesh | Archival 300 GSM Prints — VYBE`
      : 'All Posters & Wall Art Catalog Bangladesh | VYBE',
    description: activeCategory
      ? `Browse ${categoryLabel} archival 300 GSM matte posters & framed wall art in Bangladesh. Fast 64-district Cash on Delivery, bKash & Nagad.`
      : 'Explore 180+ archival wall art posters across 33 categories in Bangladesh — Anime, Football, F1, Cat Posters, Hyper Beast, Cars, Movies & Custom Prints.',
  };

  const canonicalPath = activeCategory
    ? `/products?category=${encodeURIComponent(activeCategory)}`
    : '/products';

  const jsonLd = useMemo(() => {
    const breadcrumb = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://vybe.bd' },
        { '@type': 'ListItem', position: 2, name: 'Catalog', item: 'https://vybe.bd/products' },
        ...(activeCategory
          ? [
              {
                '@type': 'ListItem',
                position: 3,
                name: categoryLabel,
                item: `https://vybe.bd/products?category=${activeCategory}`,
              },
            ]
          : []),
      ],
    };

    const collection = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: seoInfo.title,
      description: seoInfo.description,
      url: `https://vybe.bd${canonicalPath}`,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: products.length,
        itemListElement: products.slice(0, 12).map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `https://vybe.bd/products/${p._id}`,
          name: p.name,
        })),
      },
    };
    return [breadcrumb, collection];
  }, [activeCategory, canonicalPath, categoryLabel, products, seoInfo.description, seoInfo.title]);

  const activeChips = [
    activeCategory && { key: 'category', label: `Category: ${categoryLabel}` },
    activeSearch && { key: 'search', label: `Query: "${activeSearch}"` },
    activeSize && { key: 'size', label: `Size: ${activeSize}` },
    activeTag && { key: 'tag', label: `Tag: #${activeTag}` },
    activeInStock && { key: 'inStock', label: 'In Stock Only' },
    (activeMinPrice || activeMaxPrice) && {
      key: 'price',
      label: `৳${activeMinPrice || 0} – ৳${activeMaxPrice || '∞'}`,
    },
  ].filter(Boolean);

  const FilterPanelContent = () => (
    <div className="space-y-6">
      {/* Categories (Live DB + Admin-Created) */}
      <div>
        <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion font-semibold mb-3">
          Categories ({filterCategories.length})
        </p>
        <div className="flex flex-wrap gap-1.5 max-h-[320px] overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => {
              updateFilter('category', '');
              setMobileFilterOpen(false);
            }}
            className={`px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider border rounded-control cursor-pointer transition-colors ${
              !activeCategory
                ? 'bg-ink text-canvas border-ink'
                : 'bg-canvas text-ink-secondary border-subtle hover:border-grid'
            }`}
          >
            All Prints
          </button>
          {filterCategories.map((cat) => {
            const selected = activeCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => {
                  updateFilter('category', cat.slug);
                  setMobileFilterOpen(false);
                }}
                className={`px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider border rounded-control cursor-pointer transition-colors ${
                  selected
                    ? 'bg-vermilion text-white border-vermilion'
                    : 'bg-canvas text-ink-secondary border-subtle hover:border-grid'
                }`}
              >
                {cat.label}
                {cat.count > 0 ? ` (${cat.count})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Availability */}
      <div className="border-t border-subtle pt-5">
        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="font-mono text-[11px] uppercase tracking-widest text-ink-muted font-semibold">
            In Stock Only
          </span>
          <input
            type="checkbox"
            checked={activeInStock}
            onChange={(e) => updateFilter('inStock', e.target.checked ? 'true' : '')}
            className="w-4 h-4 accent-[#E10600] cursor-pointer"
          />
        </label>
      </div>

      {/* Size Filter */}
      <div className="border-t border-subtle pt-5">
        <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted font-semibold mb-3">
          Format / Size
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {SIZE_FILTERS.map((sz) => {
            const selected = activeSize === sz;
            return (
              <button
                key={sz}
                type="button"
                onClick={() => updateFilter('size', selected ? '' : sz)}
                className={`min-h-[36px] font-mono text-xs border rounded-control cursor-pointer transition-colors ${
                  selected
                    ? 'bg-ink text-canvas border-ink'
                    : 'bg-canvas text-ink border-subtle hover:border-grid'
                }`}
              >
                {sz}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Bounds */}
      <div className="border-t border-subtle pt-5">
        <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted font-semibold mb-3">
          Price Range (BDT)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min ৳"
            aria-label="Minimum price"
            value={minPriceDraft}
            onChange={(e) => handlePriceDraft('minPrice', e.target.value)}
            className="min-h-[40px] px-3 bg-canvas border border-subtle text-sm font-mono tabular-nums"
          />
          <input
            type="number"
            min="0"
            placeholder="Max ৳"
            aria-label="Maximum price"
            value={maxPriceDraft}
            onChange={(e) => handlePriceDraft('maxPrice', e.target.value)}
            className="min-h-[40px] px-3 bg-canvas border border-subtle text-sm font-mono tabular-nums"
          />
        </div>
      </div>

      {/* Dynamic Category Tags — safely rendered strings */}
      {availableTags.length > 0 && (
        <div className="border-t border-subtle pt-5">
          <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted font-semibold mb-3">
            Tags
          </p>
          <div className="flex flex-wrap gap-1.5">
            {availableTags.slice(0, 14).map((item) => {
              const selected = activeTag === item.tag;
              return (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => updateFilter('tag', selected ? '' : item.tag)}
                  className={`px-2.5 py-1 font-mono text-[11px] border rounded-control cursor-pointer ${
                    selected
                      ? 'bg-ink text-canvas border-ink'
                      : 'bg-surface text-ink-secondary border-subtle hover:border-grid'
                  }`}
                >
                  #{item.tag}
                  {item.count ? ` (${item.count})` : ''}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {activeChips.length > 0 && (
        <Button variant="secondary" onClick={resetAllFilters} className="w-full">
          <LuRotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset All Filters</span>
        </Button>
      )}
    </div>
  );

  return (
    <>
      <SEOHead
        title={seoInfo.title}
        description={seoInfo.description}
        canonicalPath={canonicalPath}
        jsonLd={jsonLd}
      />

      <div className="min-h-screen bg-canvas text-ink border-b border-grid">
        <div className="max-w-rail mx-auto border-x border-subtle">
          <div className="p-6 sm:p-10 border-b border-grid bg-surface relative">
            <RegistrationCrosshair position="top-left" accent />

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-2">
                  CATALOG ARCHIVE · {pagination.totalItems || products.length} EDITIONS
                </p>
                <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-ink">
                  {activeCategory ? categoryLabel : 'All Wall Art & Prints'}
                </h1>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
                <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:w-72">
                  <LuSearch
                    className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => handleSearchInput(e.target.value)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                    placeholder="Search prints, artists, teams..."
                    aria-label="Search catalog"
                    className="w-full min-h-[44px] pl-10 pr-4 bg-canvas border border-grid text-sm text-ink placeholder:text-ink-muted rounded-control"
                  />
                  {showSuggestions && suggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-elevated border border-grid shadow-frame z-30 divide-y divide-subtle">
                      {suggestions.slice(0, 5).map((item, i) => {
                        const text = typeof item === 'string' ? item : item.name;
                        return (
                          <button
                            key={i}
                            type="button"
                            onMouseDown={() => {
                              setSearchInput(text);
                              setShowSuggestions(false);
                              updateFilter('search', text);
                            }}
                            className="w-full text-left px-3.5 py-2.5 text-sm hover:bg-surface cursor-pointer"
                          >
                            {text}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </form>

                <select
                  value={activeSort}
                  onChange={(e) => updateFilter('sort', e.target.value)}
                  aria-label="Sort products"
                  className="min-h-[44px] px-3.5 bg-canvas border border-grid text-sm font-mono rounded-control cursor-pointer"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setDesktopRailOpen((v) => !v)}
                  className="hidden lg:inline-flex min-h-[44px] px-3.5 bg-canvas border border-grid hover:bg-ink hover:text-canvas items-center gap-2 font-mono text-xs uppercase tracking-wider cursor-pointer transition-colors"
                >
                  {desktopRailOpen ? (
                    <LuPanelLeftClose className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <LuPanelLeftOpen className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>Filters</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="lg:hidden min-h-[44px] px-4 bg-ink text-canvas inline-flex items-center justify-center gap-2 font-mono text-xs uppercase tracking-wider cursor-pointer"
                >
                  <LuFilter className="w-4 h-4" aria-hidden="true" />
                  <span>Filter ({activeChips.length})</span>
                </button>
              </div>
            </div>

            {activeChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mt-5 pt-4 border-t border-subtle">
                <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted mr-1">
                  Active:
                </span>
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => {
                      if (chip.key === 'price') {
                        setMinPriceDraft('');
                        setMaxPriceDraft('');
                        const next = new URLSearchParams(searchParams);
                        next.delete('minPrice');
                        next.delete('maxPrice');
                        setSearchParams(next);
                      } else {
                        updateFilter(chip.key, '');
                      }
                    }}
                    className="min-h-[32px] px-2.5 py-1 bg-canvas border border-grid font-mono text-xs inline-flex items-center gap-1.5 hover:border-vermilion cursor-pointer"
                  >
                    <span>{chip.label}</span>
                    <LuX className="w-3.5 h-3.5 text-vermilion" aria-hidden="true" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="font-mono text-xs uppercase tracking-wider text-vermilion underline ml-2 cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {desktopRailOpen && (
              <aside
                aria-label="Catalog filters"
                className="hidden lg:block lg:col-span-3 p-6 border-r border-subtle bg-surface/40"
              >
                <div className="sticky top-24">
                  <FilterPanelContent />
                </div>
              </aside>
            )}

            <div className={desktopRailOpen ? 'lg:col-span-9 p-4 sm:p-6' : 'lg:col-span-12 p-4 sm:p-6'}>
              {loading ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <PosterSkeletonCard key={idx} />
                  ))}
                </div>
              ) : products.length === 0 ? (
                <div className="border border-subtle bg-surface p-10 sm:p-16 text-center max-w-xl mx-auto my-8">
                  <p className="font-mono text-xs uppercase tracking-widest text-vermilion mb-2">
                    0 RESULTS IN ARCHIVE
                  </p>
                  <h2 className="font-display text-2xl font-bold text-ink mb-2">
                    No prints matched your current filter
                  </h2>
                  <p className="text-sm text-ink-secondary mb-6">
                    Reset your filters or explore trending Anime, Football, and Cat Posters drops.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    <Button variant="primary" onClick={resetAllFilters}>
                      Reset Filters
                    </Button>
                    <Link
                      to="/customize"
                      className="min-h-[44px] px-5 py-2.5 border border-grid font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center"
                    >
                      Order Custom Print
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  <div
                    className={`grid grid-cols-2 ${
                      desktopRailOpen ? 'md:grid-cols-3' : 'md:grid-cols-4'
                    } gap-3 sm:gap-5`}
                  >
                    {products.map((product, idx) => (
                      <PosterCard3D
                        key={product._id}
                        product={product}
                        index={(activePage - 1) * 12 + idx}
                        onQuickAdd={handleQuickAdd}
                      />
                    ))}
                  </div>

                  {pagination.totalPages > 1 && (
                    <div className="mt-10 pt-6 border-t border-subtle flex items-center justify-between gap-4">
                      <span className="font-mono text-xs text-ink-muted tabular-nums">
                        PAGE {pagination.currentPage} OF {pagination.totalPages}
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={pagination.currentPage <= 1}
                          onClick={() => updateFilter('page', pagination.currentPage - 1)}
                        >
                          <LuChevronLeft className="w-4 h-4" aria-hidden="true" />
                          <span>Prev</span>
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={pagination.currentPage >= pagination.totalPages}
                          onClick={() => updateFilter('page', pagination.currentPage + 1)}
                        >
                          <span>Next</span>
                          <LuChevronRight className="w-4 h-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <Drawer
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        title="Filter Archive"
        subtitle="Live Categories · Formats · Price"
        side="left"
      >
        <FilterPanelContent />
      </Drawer>
    </>
  );
}
