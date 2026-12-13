import { useState, useEffect, useMemo, useRef } from 'react';
import {
  LuPlus,
  LuPencil,
  LuTrash2,
  LuArrowUp,
  LuArrowDown,
  LuUpload,
  LuX,
  LuExternalLink,
  LuSearch,
  LuSparkles,
  LuImage,
} from 'react-icons/lu';
import api, { productsAPI } from '../../api';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import { optimizeCloudinaryUrl } from '../../utils/optimizeImage';
import heroSwissGalleryImg from '../../components/images/hero-swiss-gallery.webp';
import solarWobblerMonkeyImg from '../../components/images/SOLAR_WOBBLER_MONKEY.webp';
import toast from 'react-hot-toast';

const SLIDE_TYPES = [
  { value: 'product', label: 'Product Showcase (Catalog Print)' },
  { value: 'general', label: 'Generalized Flagship Hero (Website Theme)' },
  { value: 'solar-wobbler', label: 'Solar Wobbler Kinetic Edition' },
];

const EMPTY_FORM = {
  slideType: 'product',
  productId: '',
  title: '',
  highlight: 'Gallery Edition.',
  eyebrow: '',
  subtitle: '',
  customImage: { url: '', publicId: '' },
  imageIndex: 0,
  frameTitle: '',
  frameSpec: '300 GSM Archival Pigment',
  priceTag: '',
  ctaText: 'Inspect Print',
  ctaLink: '',
  secondaryCtaText: 'Explore Catalog',
  secondaryCtaLink: '/products',
  position: 'center',
  order: 0,
  isActive: true,
};

function resolveSlideRawImage(item, productOverride) {
  const customUrl = item?.customImage?.url;
  if (customUrl) return customUrl;
  const prod = productOverride || item?.product;
  const imgs = prod?.images || [];
  const chosen = imgs[item?.imageIndex || 0] || imgs[0];
  const prodUrl = chosen?.urls?.large || chosen?.urls?.medium || chosen?.url || '';
  if (prodUrl) return prodUrl;
  if (item?.slideType === 'solar-wobbler') return solarWobblerMonkeyImg;
  if (item?.slideType === 'general') return heroSwissGalleryImg;
  return '';
}

export default function HeroItemsManager() {
  const [heroItems, setHeroItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [reordering, setReordering] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [productSearch, setProductSearch] = useState('');
  const [formData, setFormData] = useState(EMPTY_FORM);

  const fileInputRef = useRef(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [prodRes, heroRes] = await Promise.all([
        productsAPI.getAll({ limit: 500 }),
        api.get('/hero-items/admin').catch(() => api.get('/hero-items')),
      ]);
      setProducts(prodRes.data || prodRes.products || []);
      setHeroItems(heroRes.data?.data || []);
    } catch {
      toast.error('Failed to load hero items');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const selectedProduct = useMemo(
    () => products.find((p) => p._id === formData.productId) || null,
    [products, formData.productId]
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const activeCount = useMemo(
    () => heroItems.filter((item) => item.isActive).length,
    [heroItems]
  );

  const openCreateModal = (presetType = 'product') => {
    setEditingItem(null);
    setProductSearch('');
    const usedPositions = new Set(heroItems.filter((h) => h.isActive).map((h) => h.position));
    const freePos = ['center', 'left', 'right', 'bottom'].find((pos) => !usedPositions.has(pos)) || 'center';

    if (presetType === 'general') {
      setFormData({
        ...EMPTY_FORM,
        slideType: 'general',
        position: freePos,
        order: 0,
        eyebrow: '300 GSM ARCHIVAL MATTE · 64 DISTRICTS DELIVERY',
        title: 'Museum-Grade Wall Art.',
        highlight: 'Delivered Across Bangladesh.',
        subtitle:
          'Transform blank walls into curated architectural galleries. Framed & unframed Anime, Football, Formula 1, Cinema, and Custom Studio prints — Cash on Delivery & bKash nationwide.',
        frameTitle: 'VYBE Archival Wall Gallery',
        frameSpec: 'A5–A3 · Matte Black, White & Oak Frames',
        priceTag: 'From ৳149 · Bundle Save',
        ctaText: 'Shop All Posters',
        ctaLink: '/products',
        secondaryCtaText: 'Design Custom Poster',
        secondaryCtaLink: '/customize',
      });
    } else if (presetType === 'solar-wobbler') {
      setFormData({
        ...EMPTY_FORM,
        slideType: 'solar-wobbler',
        position: freePos,
        order: heroItems.length,
        eyebrow: '100% LIGHT-POWERED · ZERO BATTERIES',
        title: 'Solar Wobbler.',
        highlight: 'Kinetic Desk Calm.',
        subtitle:
          'Zero-battery solar desk companion powered effortlessly by window sunlight or study lamp light. Instant Bangladesh Cash on Delivery.',
        frameTitle: 'Solar Kinetic Object',
        frameSpec: 'Dual Edition: Monkey & Sunny Bear',
        priceTag: 'Kinetic Series',
        ctaText: 'Discover Wobbler',
        ctaLink: '/solar-wobbler',
        secondaryCtaText: 'Order Direct',
        secondaryCtaLink: '/solar-wobbler#models',
      });
    } else {
      setFormData({
        ...EMPTY_FORM,
        slideType: 'product',
        position: freePos,
        order: heroItems.length,
      });
    }
    setModalOpen(true);
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setProductSearch('');
    setFormData({
      slideType: item.slideType || 'product',
      productId: item.product?._id || '',
      title: item.title || '',
      highlight: item.highlight ?? 'Gallery Edition.',
      eyebrow: item.eyebrow || '',
      subtitle: item.subtitle || '',
      customImage: {
        url: item.customImage?.url || '',
        publicId: item.customImage?.publicId || '',
      },
      imageIndex: item.imageIndex ?? 0,
      frameTitle: item.frameTitle || '',
      frameSpec: item.frameSpec ?? '300 GSM Archival Pigment',
      priceTag: item.priceTag || '',
      ctaText: item.ctaText ?? 'Inspect Print',
      ctaLink: item.ctaLink || '',
      secondaryCtaText: item.secondaryCtaText ?? 'Explore Catalog',
      secondaryCtaLink: item.secondaryCtaLink ?? '/products',
      position: item.position || 'center',
      order: item.order ?? 0,
      isActive: item.isActive !== undefined ? item.isActive : true,
    });
    setModalOpen(true);
  };

  const handleProductChange = (newProductId) => {
    const p = products.find((x) => x._id === newProductId) || null;
    setFormData((prev) => ({
      ...prev,
      productId: newProductId,
      imageIndex: 0,
      title: prev.title || p?.name || '',
      frameTitle: prev.frameTitle || p?.name || '',
      eyebrow:
        prev.eyebrow ||
        (p?.category ? `${p.category.toUpperCase().replace(/-/g, ' ')} · CURATED DROP` : ''),
      priceTag:
        prev.priceTag ||
        (p?.basePrice ? `From ৳${p.basePrice}` : ''),
      ctaLink: p?._id ? `/products/${p._id}` : prev.ctaLink,
      secondaryCtaLink: p?.category ? `/products?category=${p.category}` : prev.secondaryCtaLink,
    }));
  };

  const handleCustomImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.post('/hero-items/upload-image', fd);
      const uploaded = res.data?.data;
      if (uploaded?.url) {
        setFormData((prev) => ({
          ...prev,
          customImage: { url: uploaded.url, publicId: uploaded.publicId || '' },
        }));
        toast.success('Hero artwork uploaded');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const allowsFallback = formData.slideType === 'general' || formData.slideType === 'solar-wobbler';
    if (!formData.productId && !formData.customImage?.url?.trim() && !allowsFallback) {
      toast.error('Select a product or upload/paste a hero image URL');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...formData,
        position: formData.position || 'center',
        customImage: {
          url: formData.customImage?.url?.trim() || '',
          publicId: formData.customImage?.publicId || '',
        },
      };

      if (editingItem) {
        await api.put(`/hero-items/${editingItem._id}`, payload);
        toast.success('Hero slide updated');
      } else {
        await api.post('/hero-items', payload);
        toast.success('Hero slide added');
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save hero item');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (item) => {
    try {
      await api.put(`/hero-items/${item._id}`, { isActive: !item.isActive });
      toast.success(item.isActive ? 'Slide paused' : 'Slide activated');
      fetchData();
    } catch {
      toast.error('Failed to toggle slide status');
    }
  };

  const moveSlide = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= heroItems.length || reordering) return;

    const next = [...heroItems];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);

    const payloadItems = next.map((item, idx) => ({ id: item._id, order: idx }));
    setHeroItems(next.map((item, idx) => ({ ...item, order: idx })));
    setReordering(true);

    try {
      const res = await api.put('/hero-items/reorder', { items: payloadItems });
      if (res.data?.data) setHeroItems(res.data.data);
      toast.success('Slide order updated');
    } catch {
      toast.error('Reorder failed');
      fetchData();
    } finally {
      setReordering(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Remove this hero slide permanently?')) return;
    try {
      await api.delete(`/hero-items/${id}`);
      toast.success('Hero slide removed');
      fetchData();
    } catch {
      toast.error('Delete failed');
    }
  };

  // Live preview computed values for modal
  const previewRawUrl = resolveSlideRawImage(formData, selectedProduct);
  const previewImageUrl =
    typeof previewRawUrl === 'string' && previewRawUrl.includes('cloudinary.com')
      ? optimizeCloudinaryUrl(previewRawUrl, 'large')
      : previewRawUrl;
  const previewTitle = formData.title || selectedProduct?.name || 'Your Headline Here';
  const previewHighlight = formData.highlight || 'Gallery Edition.';
  const previewEyebrow =
    formData.eyebrow ||
    (selectedProduct?.category
      ? `${selectedProduct.category.toUpperCase().replace(/-/g, ' ')} · CURATED DROP`
      : '300 GSM ARCHIVAL PIGMENT MATTE');
  const previewFrameTitle = formData.frameTitle || selectedProduct?.name || previewTitle;
  const previewPriceTag =
    formData.priceTag ||
    (selectedProduct?.basePrice ? `From ৳${selectedProduct.basePrice}` : 'Studio Print');

  return (
    <div className="space-y-6">
      {/* Command Header */}
      <div className="border border-subtle bg-surface p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion font-semibold">
              HOMEPAGE EXHIBITION DECK · UNLIMITED SLIDES
            </p>
            <Badge variant="success">{activeCount} Active</Badge>
            <Badge variant="neutral">{heroItems.length} Total</Badge>
          </div>
          <p className="text-sm text-ink-secondary">
            Homepage displays all active slides in exact order. Add any number of products or custom artwork slides, swap images, and reorder freely.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-3.5 border border-grid bg-canvas hover:bg-ink hover:text-canvas font-mono text-[11px] uppercase tracking-wider font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <span>View Live Hero</span>
            <LuExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
          <Button variant="secondary" size="sm" onClick={() => openCreateModal('general')}>
            <span>+ Flagship Hero</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => openCreateModal('solar-wobbler')}>
            <span>+ Solar Wobbler</span>
          </Button>
          <Button variant="primary" size="sm" onClick={() => openCreateModal('product')}>
            <LuPlus className="w-4 h-4" aria-hidden="true" />
            <span>Add Product Slide</span>
          </Button>
        </div>
      </div>

      {/* Slide Deck Grid */}
      {loading ? (
        <div className="p-12 border border-subtle bg-surface text-center font-mono text-xs uppercase tracking-wider text-ink-muted">
          Loading hero exhibition deck...
        </div>
      ) : heroItems.length === 0 ? (
        <div className="p-12 border border-subtle bg-surface text-center space-y-4">
          <p className="font-mono text-xs uppercase tracking-wider text-ink-muted">
            No admin hero slides configured. Homepage currently shows built-in curated fallback slides.
          </p>
          <Button variant="primary" size="sm" onClick={() => openCreateModal('product')}>
            <LuPlus className="w-4 h-4" aria-hidden="true" />
            <span>Create First Hero Slide</span>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {heroItems.map((item, idx) => {
            const rawThumb = resolveSlideRawImage(item);
            const thumb =
              typeof rawThumb === 'string' && rawThumb.includes('cloudinary.com')
                ? optimizeCloudinaryUrl(rawThumb, 'medium')
                : rawThumb;
            const hasCustomImg = Boolean(item.customImage?.url);
            const typeBadgeLabel =
              item.slideType === 'solar-wobbler'
                ? 'Solar Wobbler'
                : item.slideType === 'general'
                ? 'Flagship Theme'
                : hasCustomImg
                ? 'Custom Image'
                : 'Product Photo';

            return (
              <div
                key={item._id}
                className="border border-grid bg-canvas flex flex-col justify-between"
              >
                {/* Museum Framed Thumbnail */}
                <div className="p-4 bg-surface border-b border-subtle">
                  <div className="bg-[#111111] dark:bg-[#1C1C20] border border-grid p-2 shadow-gallery">
                    <div className="bg-canvas border border-subtle p-1.5 space-y-2">
                      <div className="aspect-[4/3] bg-muted-bg relative overflow-hidden border border-subtle">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={item.title}
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center font-mono text-xs text-ink-muted">
                            No Image
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 px-0.5">
                        <div className="flex flex-wrap items-center gap-1">
                          <Badge variant={item.isActive ? 'success' : 'neutral'}>
                            {item.isActive ? 'Active' : 'Paused'}
                          </Badge>
                          <Badge variant={hasCustomImg ? 'vermilion' : 'ink'}>
                            {typeBadgeLabel}
                          </Badge>
                        </div>
                        <span className="font-mono text-[11px] font-bold tabular-nums text-ink-muted">
                          #{String(idx + 1).padStart(2, '0')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Slide Info & Controls */}
                <div className="p-4 space-y-4">
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-vermilion truncate">
                      {item.eyebrow || item.product?.category || 'EXHIBITION SLIDE'}
                    </p>
                    <h3 className="font-display font-bold text-base text-ink truncate mt-0.5">
                      {item.title}
                    </h3>
                    <p className="font-mono text-[11px] text-ink-muted truncate mt-0.5">
                      {item.product?.name
                        ? `Linked: ${item.product.name}`
                        : 'Editorial / Custom Destination'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-subtle">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0 || reordering}
                        onClick={() => moveSlide(idx, -1)}
                        aria-label={`Move ${item.title} up`}
                        className="min-w-[34px] min-h-[34px] border border-subtle hover:border-grid disabled:opacity-30 inline-flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                      >
                        <LuArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === heroItems.length - 1 || reordering}
                        onClick={() => moveSlide(idx, 1)}
                        aria-label={`Move ${item.title} down`}
                        className="min-w-[34px] min-h-[34px] border border-subtle hover:border-grid disabled:opacity-30 inline-flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                      >
                        <LuArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button variant="secondary" size="sm" onClick={() => toggleActive(item)}>
                        {item.isActive ? 'Pause' : 'Enable'}
                      </Button>
                      <button
                        type="button"
                        onClick={() => handleEdit(item)}
                        aria-label={`Edit ${item.title}`}
                        className="min-w-[34px] min-h-[34px] px-2 border border-subtle hover:border-grid inline-flex items-center justify-center gap-1 font-mono text-[11px] uppercase cursor-pointer"
                      >
                        <LuPencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item._id)}
                        aria-label={`Delete ${item.title}`}
                        className="min-w-[34px] min-h-[34px] border border-subtle hover:border-status-danger hover:text-status-danger inline-flex items-center justify-center cursor-pointer"
                      >
                        <LuTrash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Rich Split Editor Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit Hero Exhibition Slide' : 'Create Hero Exhibition Slide'}
        subtitle="Control linked product, upload custom artwork, customize framing placard & CTAs"
        maxWidth="max-w-5xl"
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Form Column */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. Slide Type & Product Linking */}
            <div className="p-4 border border-subtle bg-surface space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-widest text-ink font-semibold">
                1 · Slide Type & Product Link
              </p>

              <Select
                label="Slide Role"
                value={formData.slideType}
                onChange={(e) => setFormData({ ...formData, slideType: e.target.value })}
              >
                {SLIDE_TYPES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </Select>

              <div className="relative">
                <LuSearch
                  className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Filter products by name or category..."
                  className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm bg-canvas border border-subtle text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
                />
              </div>

              <Select
                label="Linked Catalog Product"
                value={formData.productId}
                onChange={(e) => handleProductChange(e.target.value)}
              >
                <option value="">— Custom Editorial Slide (No Linked Product) —</option>
                {filteredProducts.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.category}) · ৳{p.basePrice}
                  </option>
                ))}
              </Select>
            </div>

            {/* 2. Image Controls */}
            <div className="p-4 border border-subtle bg-surface space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[11px] uppercase tracking-widest text-ink font-semibold flex items-center gap-1.5">
                  <LuImage className="w-3.5 h-3.5 text-vermilion" aria-hidden="true" />
                  <span>2 · Slide Artwork Image</span>
                </p>

                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handleCustomImageUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    loading={uploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <LuUpload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Upload Custom Image</span>
                  </Button>
                  {formData.customImage?.url && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          customImage: { url: '', publicId: '' },
                        }))
                      }
                      className="min-h-[34px] px-2.5 border border-subtle hover:border-status-danger text-status-danger font-mono text-[10px] uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
                    >
                      <LuX className="w-3 h-3" aria-hidden="true" />
                      <span>Use Product Photo</span>
                    </button>
                  )}
                </div>
              </div>

              {selectedProduct?.images?.length > 0 && (
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-2">
                    Or pick from linked product gallery ({selectedProduct.images.length} available):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedProduct.images.map((imgObj, idx) => {
                      const raw = imgObj?.urls?.thumbnail || imgObj?.urls?.medium || imgObj?.url;
                      const thumbUrl = raw ? optimizeCloudinaryUrl(raw, 'thumbnail') : '';
                      const isChosen =
                        !formData.customImage?.url && Number(formData.imageIndex) === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({
                              ...prev,
                              imageIndex: idx,
                              customImage: { url: '', publicId: '' },
                            }))
                          }
                          className={`relative w-14 h-16 border-2 overflow-hidden bg-muted-bg cursor-pointer transition-colors ${
                            isChosen ? 'border-vermilion' : 'border-subtle hover:border-grid'
                          }`}
                          title={`Product image #${idx + 1}`}
                        >
                          {thumbUrl && (
                            <img
                              src={thumbUrl}
                              alt={`Gallery option ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <Input
                label="Custom Image URL Override"
                placeholder="https://res.cloudinary.com/... (leave blank to use linked product photo)"
                value={formData.customImage?.url || ''}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    customImage: { url: e.target.value, publicId: '' },
                  }))
                }
              />
            </div>

            {/* 3. Slide Copy & Typography */}
            <div className="p-4 border border-subtle bg-surface space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-widest text-ink font-semibold">
                3 · Exhibition Copy & Placard
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Main Headline"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
                <Input
                  label="Vermilion Accent Line"
                  value={formData.highlight}
                  onChange={(e) => setFormData({ ...formData, highlight: e.target.value })}
                />
              </div>

              <Input
                label="Top Eyebrow Tag"
                placeholder="e.g. 300 GSM ARCHIVAL PIGMENT MATTE"
                value={formData.eyebrow}
                onChange={(e) => setFormData({ ...formData, eyebrow: e.target.value })}
              />

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="hero-subtitle-input"
                  className="text-xs font-mono uppercase tracking-wider text-ink-secondary"
                >
                  Slide Subtitle
                </label>
                <textarea
                  id="hero-subtitle-input"
                  rows={2}
                  value={formData.subtitle}
                  onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                  placeholder="Optional museum description shown below the headline..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-control bg-canvas text-ink placeholder:text-ink-muted border border-subtle hover:border-grid focus:border-ink focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Frame Placard Title"
                  placeholder="Auto from product"
                  value={formData.frameTitle}
                  onChange={(e) => setFormData({ ...formData, frameTitle: e.target.value })}
                />
                <Input
                  label="Frame Spec"
                  value={formData.frameSpec}
                  onChange={(e) => setFormData({ ...formData, frameSpec: e.target.value })}
                />
                <Input
                  label="Price / Series Tag"
                  placeholder="e.g. From ৳149"
                  value={formData.priceTag}
                  onChange={(e) => setFormData({ ...formData, priceTag: e.target.value })}
                />
              </div>
            </div>

            {/* 4. CTAs & Ordering */}
            <div className="p-4 border border-subtle bg-surface space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-widest text-ink font-semibold">
                4 · Buttons & Display Order
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Primary CTA Label"
                  value={formData.ctaText}
                  onChange={(e) => setFormData({ ...formData, ctaText: e.target.value })}
                />
                <Input
                  label="Primary CTA Route"
                  placeholder="/products/..."
                  value={formData.ctaLink}
                  onChange={(e) => setFormData({ ...formData, ctaLink: e.target.value })}
                />
                <Input
                  label="Secondary CTA Label"
                  value={formData.secondaryCtaText}
                  onChange={(e) => setFormData({ ...formData, secondaryCtaText: e.target.value })}
                />
                <Input
                  label="Secondary CTA Route"
                  placeholder="/products"
                  value={formData.secondaryCtaLink}
                  onChange={(e) => setFormData({ ...formData, secondaryCtaLink: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 items-end pt-1">
                <Input
                  label="Sort Order Index"
                  type="number"
                  value={formData.order}
                  onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) })}
                />
                <label className="min-h-[44px] px-3 border border-subtle bg-canvas flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={Boolean(formData.isActive)}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 accent-[#E10600]"
                  />
                  <span className="font-mono text-xs uppercase tracking-wider text-ink">
                    Publish Live on Homepage
                  </span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={saving}>
                {editingItem ? 'Save Slide Changes' : 'Publish Hero Slide'}
              </Button>
            </div>
          </div>

          {/* Right Live Preview Column */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-4 border border-grid bg-surface p-4 space-y-4">
              <div className="flex items-center justify-between border-b border-subtle pb-2">
                <span className="font-mono text-[10px] uppercase tracking-widest text-vermilion font-semibold">
                  LIVE THEME-ADAPTIVE PREVIEW
                </span>
                <span className="font-mono text-[10px] text-ink-muted">
                  ORDER #{String((formData.order ?? 0) + 1).padStart(2, '0')}
                </span>
              </div>

              {/* Mini Headline Preview */}
              <div className="space-y-1.5">
                <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted truncate">
                  {previewEyebrow}
                </p>
                <p className="font-display text-2xl font-bold leading-tight text-ink">
                  {previewTitle}
                  <span className="block text-vermilion">{previewHighlight}</span>
                </p>
              </div>

              {/* Museum Frame Preview (Matches HeroCarousel.jsx exactly) */}
              <div className="bg-[#111111] dark:bg-[#1C1C20] border border-grid p-2.5 shadow-frame">
                <div className="bg-canvas border border-subtle p-2 flex flex-col gap-2">
                  <div className="relative w-full aspect-[4/5] overflow-hidden bg-muted-bg border border-subtle">
                    {previewImageUrl ? (
                      <img
                        src={previewImageUrl}
                        alt={previewFrameTitle}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center font-mono text-xs text-ink-muted p-4 text-center">
                        Select a product or upload custom artwork to preview
                      </div>
                    )}
                  </div>

                  <div className="border-t border-subtle pt-2 px-1 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] uppercase tracking-widest text-vermilion inline-flex items-center gap-1 font-semibold">
                        <LuSparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{previewPriceTag}</span>
                      </span>
                      <p className="font-display text-xs font-bold text-ink truncate">
                        {previewFrameTitle}
                      </p>
                      <p className="font-mono text-[10px] text-ink-muted truncate">
                        {formData.frameSpec || '300 GSM Archival Pigment'}
                      </p>
                    </div>
                    <span className="font-mono text-[10px] text-ink-muted tabular-nums border border-subtle bg-surface px-1.5 py-0.5 shrink-0">
                      {String((formData.order ?? 0) + 1).padStart(2, '0')} /{' '}
                      {String(Math.max(1, heroItems.length + (editingItem ? 0 : 1))).padStart(2, '0')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
