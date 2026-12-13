import { useState, useEffect, useMemo } from 'react';
import {
  LuPlus,
  LuRefreshCw,
  LuPencil,
  LuTrash2,
  LuExternalLink,
  LuTags,
} from 'react-icons/lu';
import { categoriesAPI } from '../../api';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import toast from 'react-hot-toast';

const PARENT_OPTIONS = [
  { value: '', label: 'Top Level (None)' },
  { value: 'sports', label: 'Sports' },
  { value: 'motorsport', label: 'Motorsport' },
  { value: 'cars', label: 'Cars' },
  { value: 'vehicles', label: 'Vehicles' },
  { value: 'entertainment', label: 'Entertainment' },
  { value: 'art', label: 'Art & Design' },
  { value: 'lifestyle', label: 'Lifestyle' },
];

const EMPTY_FORM = {
  displayName: '',
  slug: '',
  parent: '',
  description: '',
  sortOrder: 0,
  isActive: true,
};

function toSlug(val = '') {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [reassignTo, setReassignTo] = useState('');
  const [deleting, setDeleting] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const res = await categoriesAPI.getAdminAll();
      setCategories(res.data || []);
    } catch {
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const stats = useMemo(() => {
    const active = categories.filter((c) => c.isActive && (c.productCount > 0 || c.isCustom)).length;
    const custom = categories.filter((c) => c.isCustom).length;
    const totalProducts = categories.reduce((s, c) => s + Number(c.productCount || 0), 0);
    return { total: categories.length, active, custom, totalProducts };
  }, [categories]);

  const openCreate = () => {
    setEditing(null);
    setSlugTouched(false);
    setForm({ ...EMPTY_FORM, sortOrder: categories.length + 1 });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditing(cat);
    setSlugTouched(true);
    setForm({
      displayName: cat.displayName || cat.name || '',
      slug: cat.slug || '',
      parent: cat.parent || '',
      description: cat.description || '',
      sortOrder: cat.sortOrder ?? 0,
      isActive: cat.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.displayName.trim()) {
      toast.error('Category name is required');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        displayName: form.displayName.trim(),
        slug: toSlug(form.slug || form.displayName),
        parent: form.parent || null,
        description: form.description.trim(),
        sortOrder: Number(form.sortOrder) || 0,
        isActive: Boolean(form.isActive),
      };

      if (editing && typeof editing._id === 'string' && editing._id.length === 24) {
        await categoriesAPI.update(editing._id, payload);
        toast.success('Category updated');
      } else {
        await categoriesAPI.create(payload);
        toast.success('Category created');
      }

      setModalOpen(false);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await categoriesAPI.sync();
      toast.success(res.message || 'Category counts synced with DB');
      fetchAll();
    } catch {
      toast.error('Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  const openDelete = (cat) => {
    setDeleteTarget(cat);
    const alt = categories.find((c) => c.slug !== cat.slug && c._id?.length === 24);
    setReassignTo(alt?.slug || 'other');
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await categoriesAPI.remove(
        deleteTarget._id,
        deleteTarget.productCount > 0 ? reassignTo : undefined
      );
      toast.success('Category deleted');
      setDeleteTarget(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border border-subtle bg-surface p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion font-semibold flex items-center gap-1.5">
            <LuTags className="w-3.5 h-3.5" aria-hidden="true" />
            <span>CATALOG CATEGORY LEDGER</span>
          </p>
          <p className="text-sm text-ink-secondary mt-0.5">
            Create custom storefront categories, rename slugs across products, and keep filter counts synced with MongoDB.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <Button variant="secondary" size="sm" loading={syncing} onClick={handleSync}>
            <LuRefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sync DB Counts</span>
          </Button>
          <Button variant="primary" size="sm" onClick={openCreate}>
            <LuPlus className="w-4 h-4" aria-hidden="true" />
            <span>New Category</span>
          </Button>
        </div>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-subtle bg-canvas divide-x divide-subtle">
        {[
          { label: 'Live Filter Categories', value: stats.active },
          { label: 'Total DB Records', value: stats.total },
          { label: 'Admin-Created', value: stats.custom },
          { label: 'Active Products', value: stats.totalProducts },
        ].map((s) => (
          <div key={s.label} className="p-4">
            <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
              {s.label}
            </p>
            <p className="font-mono text-2xl font-bold tabular-nums mt-1">
              {loading ? '—' : s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Category Table */}
      <div className="border border-subtle bg-canvas overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface border-b border-grid font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Parent</th>
              <th className="px-4 py-3">Products</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle text-sm">
            {loading ? (
              <tr>
                <td colSpan={8} className="p-10 text-center font-mono text-xs text-ink-muted">
                  Loading categories...
                </td>
              </tr>
            ) : categories.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-10 text-center font-mono text-xs text-ink-muted">
                  No categories found. Click Sync DB Counts.
                </td>
              </tr>
            ) : (
              categories.map((cat) => {
                const isPersisted = typeof cat._id === 'string' && cat._id.length === 24;
                return (
                  <tr key={cat.slug} className="hover:bg-surface/60">
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-ink-muted">
                      #{cat.sortOrder ?? 0}
                    </td>
                    <td className="px-4 py-3 font-display font-semibold text-ink">
                      {cat.displayName || cat.name}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-secondary">{cat.slug}</td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-muted">
                      {cat.parent || '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold tabular-nums">
                      {cat.productCount ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={cat.isCustom ? 'vermilion' : 'neutral'}>
                        {cat.isCustom ? 'Admin Custom' : 'Catalog'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={cat.isActive ? 'success' : 'neutral'}>
                        {cat.isActive ? 'Active' : 'Hidden'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <a
                          href={`/products?category=${encodeURIComponent(cat.slug)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`View ${cat.displayName} in catalog`}
                          className="min-w-[34px] min-h-[34px] border border-subtle hover:border-grid inline-flex items-center justify-center"
                        >
                          <LuExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={() => openEdit(cat)}
                          aria-label={`Edit ${cat.displayName}`}
                          className="min-w-[34px] min-h-[34px] border border-subtle hover:border-grid inline-flex items-center justify-center cursor-pointer"
                        >
                          <LuPencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        {isPersisted && (
                          <button
                            type="button"
                            onClick={() => openDelete(cat)}
                            aria-label={`Delete ${cat.displayName}`}
                            className="min-w-[34px] min-h-[34px] border border-subtle hover:border-status-danger hover:text-status-danger inline-flex items-center justify-center cursor-pointer"
                          >
                            <LuTrash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Category' : 'Create Custom Category'}
        subtitle="New categories appear in Catalog Filters, Admin Product dropdowns, and Sitemap"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Display Name"
            required
            placeholder="e.g. Cyberpunk Editions"
            value={form.displayName}
            onChange={(e) => {
              const val = e.target.value;
              setForm((prev) => ({
                ...prev,
                displayName: val,
                slug: slugTouched ? prev.slug : toSlug(val),
              }));
            }}
          />

          <Input
            label="URL Slug"
            required
            placeholder="e.g. cyberpunk-editions"
            value={form.slug}
            hint={
              editing
                ? 'Changing slug automatically updates matching products in the database.'
                : 'Used in ?category=slug URLs.'
            }
            onChange={(e) => {
              setSlugTouched(true);
              setForm({ ...form, slug: toSlug(e.target.value) });
            }}
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Parent Group"
              value={form.parent}
              onChange={(e) => setForm({ ...form, parent: e.target.value })}
            >
              {PARENT_OPTIONS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </Select>
            <Input
              label="Sort Order"
              type="number"
              value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
            />
          </div>

          <Input
            label="Description (Optional)"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          <label className="min-h-[44px] px-3 border border-subtle bg-surface flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={Boolean(form.isActive)}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="w-4 h-4 accent-[#E10600]"
            />
            <span className="font-mono text-xs uppercase tracking-wider text-ink">
              Visible in Storefront Filters
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editing ? 'Save Category' : 'Create Category'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete / Reassign Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Delete Category — ${deleteTarget?.displayName || ''}`}
        maxWidth="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-4">
            {deleteTarget.productCount > 0 ? (
              <>
                <p className="text-sm text-ink-secondary">
                  <strong>{deleteTarget.productCount}</strong> product(s) currently belong to{' '}
                  <span className="font-mono">{deleteTarget.slug}</span>. Select which category should receive them before deletion:
                </p>
                <Select
                  label="Reassign Products To"
                  value={reassignTo}
                  onChange={(e) => setReassignTo(e.target.value)}
                >
                  {categories
                    .filter((c) => c.slug !== deleteTarget.slug)
                    .map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.displayName} ({c.productCount})
                      </option>
                    ))}
                </Select>
              </>
            ) : (
              <p className="text-sm text-ink-secondary">
                No products are assigned to <span className="font-mono">{deleteTarget.slug}</span>. Delete this category?
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
                Cancel
              </Button>
              <Button variant="danger" loading={deleting} onClick={confirmDelete}>
                Confirm Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
