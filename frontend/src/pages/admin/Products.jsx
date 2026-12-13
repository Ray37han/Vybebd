import { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import { LuPlus, LuTrash2, LuPencil, LuDownload, LuSearch, LuX } from 'react-icons/lu';
import { adminAPI, productsAPI, categoriesAPI } from '../../api';
import { ALL_PRODUCT_CATEGORIES } from '../../constants/categories';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Drawer from '../../components/ui/Drawer';
import Badge from '../../components/ui/Badge';
import { optimizeCloudinaryUrl } from '../../utils/optimizeImage';

const HOME_DECOR_CATS = [
  'solar-wobbler',
  'wobbler',
  'home-decor',
  'cushion-cover',
  'throw-pillow',
  'wall-clock',
  'photo-frame',
  'canvas-print',
  'table-decor',
];

const SIZE_DEFAULTS = [
  { name: 'A5', dimensions: '5.8 x 8.3 inches', price: 280, originalPrice: 375 },
  { name: 'A4', dimensions: '8.3 x 11.7 inches', price: 470, originalPrice: 625 },
  { name: 'A3', dimensions: '11.7 x 16.5 inches', price: 780, originalPrice: 1000 },
];

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    productType: 'poster',
    name: '',
    description: '',
    shortDescription: '',
    category: 'anime',
    basePrice: 470,
    originalPrice: 625,
    sizes: [{ name: 'A4', dimensions: '8.3 x 11.7 inches', price: 470, originalPrice: 625, tier: 'Standard' }],
    images: [],
    stock: 25,
    tags: '',
    featured: false,
    newArrival: false,
    bestSelling: false,
    customizable: true,
    isActive: true,
  });
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [dbCategories, setDbCategories] = useState([]);

  const activeCategories = useMemo(() => {
    if (formData.productType === 'wobbler') return ['solar-wobbler', 'wobbler'];
    if (formData.productType === 'home-decor') return HOME_DECOR_CATS;
    const dbSlugs = dbCategories.map((c) => c.slug).filter(Boolean);
    return Array.from(new Set([...dbSlugs, ...ALL_PRODUCT_CATEGORIES]));
  }, [formData.productType, dbCategories]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const [res, catRes] = await Promise.all([
        productsAPI.getAll({ limit: 500 }),
        categoriesAPI.getAdminAll().catch(() => categoriesAPI.getAll()).catch(() => ({ data: [] })),
      ]);
      setProducts(res.data || res.products || []);
      setDbCategories(catRes?.data || []);
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q)
    );
  }, [products, searchTerm]);

  const resetForm = () => {
    setFormData({
      productType: 'poster',
      name: '',
      description: '',
      shortDescription: '',
      category: 'anime',
      basePrice: 470,
      originalPrice: 625,
      sizes: [{ name: 'A4', dimensions: '8.3 x 11.7 inches', price: 470, originalPrice: 625, tier: 'Standard' }],
      images: [],
      stock: 25,
      tags: '',
      featured: false,
      newArrival: false,
      bestSelling: false,
      customizable: true,
      isActive: true,
    });
    setImageFiles([]);
    setImagePreviews([]);
    setEditingProduct(null);
  };

  const openNew = () => {
    resetForm();
    setDrawerOpen(true);
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      productType: product.productType || 'poster',
      name: product.name || '',
      description: product.description || '',
      shortDescription: product.shortDescription || '',
      category: product.category || 'anime',
      basePrice: product.basePrice || '',
      originalPrice: product.originalPrice || '',
      sizes:
        product.sizes?.length > 0
          ? product.sizes
          : [{ name: 'A4', dimensions: '8.3 x 11.7 inches', price: product.basePrice || '', tier: 'Standard' }],
      images: product.images || [],
      stock: product.stock ?? 0,
      tags: product.tags?.join(', ') || '',
      featured: Boolean(product.featured),
      newArrival: Boolean(product.newArrival),
      bestSelling: Boolean(product.bestSelling),
      customizable: product.customizable !== false,
      isActive: product.isActive !== false,
    });
    setImagePreviews(product.images?.map((img) => img.url) || []);
    setImageFiles([]);
    setDrawerOpen(true);
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (files.length + imageFiles.length > 5) {
      toast.error('Maximum 5 images allowed');
      return;
    }
    setImageFiles((prev) => [...prev, ...files]);
    files.forEach((f) => {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreviews((prev) => [...prev, reader.result]);
      reader.readAsDataURL(f);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.description || !formData.basePrice) {
      toast.error('Fill in Name, Description, and Base Price');
      return;
    }
    if (!editingProduct && imageFiles.length === 0) {
      toast.error('Add at least one image');
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      const productData = {
        productType: formData.productType || 'poster',
        name: formData.name,
        description: formData.description,
        shortDescription: formData.shortDescription || '',
        category: formData.category,
        basePrice: Number(formData.basePrice),
        originalPrice: formData.originalPrice ? Number(formData.originalPrice) : undefined,
        stock: Number(formData.stock || 0),
        tags: formData.tags ? formData.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        featured: formData.featured,
        newArrival: formData.newArrival,
        bestSelling: formData.bestSelling,
        customizable: formData.productType === 'poster' ? formData.customizable : false,
        isActive: formData.isActive,
        sizes:
          formData.productType === 'poster'
            ? formData.sizes.map((s) => ({
                name: s.name,
                dimensions: s.dimensions,
                tier: s.tier || 'Standard',
                price: Number(s.price),
                originalPrice: s.originalPrice ? Number(s.originalPrice) : undefined,
              }))
            : [],
      };
      if (editingProduct && imageFiles.length === 0) {
        productData.images = formData.images;
      }
      fd.append('productData', JSON.stringify(productData));
      imageFiles.forEach((file) => fd.append('images', file));

      if (editingProduct) {
        await adminAPI.updateProduct(editingProduct._id, fd);
        toast.success('Product updated');
      } else {
        await adminAPI.createProduct(fd);
        toast.success('Product created');
      }
      setDrawerOpen(false);
      resetForm();
      fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || err.userMessage || 'Save failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return;
    try {
      await adminAPI.deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p._id !== id));
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      toast.success('Deleted');
    } catch {
      toast.error('Delete failed');
    }
  };

  const handleBulkDelete = async () => {
    if (!confirm(`Delete ${selectedIds.length} products?`)) return;
    setLoading(true);
    try {
      await adminAPI.bulkDeleteProducts(selectedIds);
      setProducts((prev) => prev.filter((p) => !selectedIds.includes(p._id)));
      setSelectedIds([]);
      toast.success('Bulk deleted');
    } catch {
      toast.error('Bulk delete failed');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format) => {
    try {
      const token = localStorage.getItem('token');
      const base = import.meta.env.PROD
        ? 'https://vybe-backend-93eu.onrender.com/api'
        : import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
      const res = await fetch(`${base}/admin/products/export?format=${format}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `products-export-${Date.now()}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${format.toUpperCase()}`);
    } catch {
      toast.error('Export failed');
    }
  };

  const addSizeRow = () => {
    const def = SIZE_DEFAULTS[formData.sizes.length % SIZE_DEFAULTS.length];
    setFormData((prev) => ({
      ...prev,
      sizes: [...prev.sizes, { ...def, tier: 'Standard' }],
    }));
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-subtle bg-surface p-4">
        <div className="relative flex-1 max-w-md">
          <LuSearch className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter by product name or category..."
            aria-label="Filter products"
            className="w-full min-h-[40px] pl-9 pr-3 bg-canvas border border-subtle text-sm rounded-control"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 && (
            <Button variant="danger" size="sm" onClick={handleBulkDelete}>
              <LuTrash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Delete ({selectedIds.length})</span>
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={() => handleExport('csv')}>
            <LuDownload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>CSV</span>
          </Button>
          <Button variant="primary" size="sm" onClick={openNew}>
            <LuPlus className="w-4 h-4" aria-hidden="true" />
            <span>New Product</span>
          </Button>
        </div>
      </div>

      {/* Product Ledger Table */}
      <div className="border border-subtle bg-canvas overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface border-b border-grid font-mono text-[11px] uppercase tracking-wider text-ink-secondary">
            <tr>
              <th className="px-4 py-3 w-10">
                <input
                  type="checkbox"
                  aria-label="Select all products"
                  checked={selectedIds.length > 0 && selectedIds.length === filteredProducts.length}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? filteredProducts.map((p) => p._id) : [])
                  }
                />
              </th>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Base Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Flags</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle text-sm">
            {filteredProducts.map((p) => (
              <tr key={p._id} className="hover:bg-surface/60">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label={`Select ${p.name}`}
                    checked={selectedIds.includes(p._id)}
                    onChange={() =>
                      setSelectedIds((prev) =>
                        prev.includes(p._id) ? prev.filter((x) => x !== p._id) : [...prev, p._id]
                      )
                    }
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={optimizeCloudinaryUrl(p.images?.[0]?.urls?.thumbnail || p.images?.[0]?.url || '', 'thumbnail')}
                      alt={p.name}
                      className="w-10 h-12 object-cover border border-subtle bg-muted-bg shrink-0"
                    />
                    <span className="font-semibold text-ink line-clamp-1">{p.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-xs uppercase">{p.category}</td>
                <td className="px-4 py-3 font-mono font-semibold tabular-nums">৳{p.basePrice}</td>
                <td className="px-4 py-3 font-mono text-xs tabular-nums">{p.stock ?? 0}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {p.featured && <Badge variant="vermilion">Featured</Badge>}
                    {p.isActive === false && <Badge variant="danger">Inactive</Badge>}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-1">
                    <button
                      type="button"
                      onClick={() => handleEdit(p)}
                      aria-label={`Edit ${p.name}`}
                      className="min-w-[36px] min-h-[36px] border border-subtle hover:border-grid inline-flex items-center justify-center cursor-pointer"
                    >
                      <LuPencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p._id)}
                      aria-label={`Delete ${p.name}`}
                      className="min-w-[36px] min-h-[36px] border border-subtle hover:border-status-danger hover:text-status-danger inline-flex items-center justify-center cursor-pointer"
                    >
                      <LuTrash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Product Editor Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingProduct ? `Edit: ${editingProduct.name}` : 'Create Catalog Product'}
        subtitle="Cloudinary Media & Size×Tier Pricing Matrix"
        widthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Product Type"
              value={formData.productType}
              onChange={(e) => setFormData({ ...formData, productType: e.target.value })}
            >
              <option value="poster">Poster</option>
              <option value="home-decor">Home Decor</option>
              <option value="wobbler">Solar Wobbler</option>
            </Select>

            <Select
              label="Category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            >
              {activeCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>

          <Input
            label="Product Name"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />

          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Base Price (৳)"
              type="number"
              required
              value={formData.basePrice}
              onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
            />
            <Input
              label="Original Price (৳)"
              type="number"
              value={formData.originalPrice}
              onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })}
            />
            <Input
              label="Stock"
              type="number"
              value={formData.stock}
              onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
            />
          </div>

          <div>
            <label htmlFor="prod-desc" className="block text-xs font-mono uppercase tracking-wider text-ink-secondary mb-1.5">
              Description *
            </label>
            <textarea
              id="prod-desc"
              rows={3}
              required
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full p-3 bg-canvas border border-subtle text-sm rounded-control"
            />
          </div>

          {/* Size x Tier Pricing Matrix */}
          {formData.productType === 'poster' && (
            <div className="border border-subtle p-4 bg-surface space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-wider font-semibold">
                  Size × Tier Pricing Matrix
                </span>
                <Button type="button" variant="secondary" size="sm" onClick={addSizeRow}>
                  <LuPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Row</span>
                </Button>
              </div>
              {formData.sizes.map((sz, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <select
                    value={sz.name}
                    onChange={(e) => {
                      const next = [...formData.sizes];
                      next[idx].name = e.target.value;
                      setFormData({ ...formData, sizes: next });
                    }}
                    className="col-span-3 min-h-[38px] px-2 bg-canvas border border-subtle text-xs font-mono"
                  >
                    {['A5', 'A4', 'A3', '12x18', '16x20', '18x24', '24x36'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <select
                    value={sz.tier || 'Standard'}
                    onChange={(e) => {
                      const next = [...formData.sizes];
                      next[idx].tier = e.target.value;
                      setFormData({ ...formData, sizes: next });
                    }}
                    className="col-span-3 min-h-[38px] px-2 bg-canvas border border-subtle text-xs font-mono"
                  >
                    <option value="Standard">Standard</option>
                    <option value="Premium">Premium</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Price"
                    value={sz.price}
                    onChange={(e) => {
                      const next = [...formData.sizes];
                      next[idx].price = e.target.value;
                      setFormData({ ...formData, sizes: next });
                    }}
                    className="col-span-5 min-h-[38px] px-2.5 bg-canvas border border-subtle text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({ ...formData, sizes: formData.sizes.filter((_, i) => i !== idx) })
                    }
                    className="col-span-1 min-h-[38px] inline-flex items-center justify-center text-status-danger cursor-pointer"
                  >
                    <LuX className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <Input
            label="Tags (comma-separated)"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            placeholder="anime, matte, wall-art"
          />

          {/* Image Upload */}
          <div className="border border-subtle p-4 bg-surface space-y-3">
            <label htmlFor="prod-images" className="block font-mono text-xs uppercase tracking-wider font-semibold">
              Cloudinary Artwork Images (Max 5)
            </label>
            <input
              id="prod-images"
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageChange}
              className="text-xs font-mono"
            />
            {imagePreviews.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {imagePreviews.map((src, i) => (
                  <img key={i} src={src} alt={`Preview ${i + 1}`} className="w-16 h-20 object-cover border border-grid" />
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-4 text-xs font-mono">
            {[
              { key: 'featured', label: 'Featured' },
              { key: 'newArrival', label: 'New Arrival' },
              { key: 'bestSelling', label: 'Best Selling' },
              { key: 'isActive', label: 'Active' },
            ].map((flag) => (
              <label key={flag.key} className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(formData[flag.key])}
                  onChange={(e) => setFormData({ ...formData, [flag.key]: e.target.checked })}
                />
                <span>{flag.label}</span>
              </label>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-subtle">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={loading}>
              {editingProduct ? 'Save Changes' : 'Publish Product'}
            </Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}
