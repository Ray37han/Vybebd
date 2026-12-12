import { useState, useEffect } from 'react';
import { LuPlus, LuPencil, LuTrash2, LuEye, LuEyeOff } from 'react-icons/lu';
import { adminAPI, productsAPI } from '../../api';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import { optimizeCloudinaryUrl } from '../../utils/optimizeImage';
import toast from 'react-hot-toast';

export default function FeaturedPosters() {
  const [posters, setPosters] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPoster, setEditingPoster] = useState(null);
  const [draggedIdx, setDraggedIdx] = useState(null);

  const [formData, setFormData] = useState({
    productId: '',
    title: '',
    category: '',
    image: '',
    basePrice: '',
    originalPrice: '',
    colorGradient: 'from-ink to-ink',
    isActive: true,
  });

  const fetchPosters = async () => {
    try {
      const res = await adminAPI.get('/featured-posters/admin/all');
      setPosters(Array.isArray(res.data) ? res.data : res.data?.data || []);
    } catch {
      toast.error('Failed to load featured posters');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosters();
    productsAPI
      .getAll({ limit: 500 })
      .then((res) => setProducts(res.data || res.products || []))
      .catch(() => {});
  }, []);

  const resetForm = () => {
    setFormData({
      productId: '',
      title: '',
      category: '',
      image: '',
      basePrice: '',
      originalPrice: '',
      colorGradient: 'from-ink to-ink',
      isActive: true,
    });
    setEditingPoster(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingPoster) {
        await adminAPI.put(`/featured-posters/${editingPoster._id}`, formData);
        toast.success('Featured poster updated');
      } else {
        await adminAPI.post('/featured-posters', formData);
        toast.success('Featured poster added');
      }
      setModalOpen(false);
      resetForm();
      fetchPosters();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (poster) => {
    setEditingPoster(poster);
    setFormData({
      productId: poster.productId?._id || poster.productId || '',
      title: poster.title || '',
      category: poster.category || '',
      image: poster.image || '',
      basePrice: poster.basePrice || poster.productId?.basePrice || '',
      originalPrice: poster.originalPrice || poster.productId?.originalPrice || '',
      colorGradient: poster.colorGradient || 'from-ink to-ink',
      isActive: poster.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleToggleActive = async (poster) => {
    try {
      await adminAPI.put(`/featured-posters/${poster._id}`, { isActive: !poster.isActive });
      toast.success(poster.isActive ? 'Hidden' : 'Activated');
      fetchPosters();
    } catch {
      toast.error('Status update failed');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Remove this featured poster?')) return;
    try {
      await adminAPI.delete(`/featured-posters/${id}`);
      toast.success('Deleted');
      fetchPosters();
    } catch {
      toast.error('Delete failed');
    }
  };

  const handleDragEnd = async () => {
    if (draggedIdx === null) return;
    const payload = posters.map((p, i) => ({ id: p._id, order: i }));
    setDraggedIdx(null);
    try {
      await adminAPI.put('/featured-posters/reorder/bulk', { posters: payload });
      toast.success('Order saved');
    } catch {
      toast.error('Failed to save order');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border border-subtle bg-surface p-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
            TRENDING DROPS CURATION · DRAG TO REORDER
          </p>
          <p className="text-sm text-ink-secondary">
            Controls the Trending Drops grid on the homepage.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            resetForm();
            setModalOpen(true);
          }}
        >
          <LuPlus className="w-4 h-4" aria-hidden="true" />
          <span>Add Featured Poster</span>
        </Button>
      </div>

      {loading ? (
        <div className="p-10 text-center font-mono text-xs text-ink-muted">Loading...</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {posters.map((poster, idx) => (
            <div
              key={poster._id}
              draggable
              onDragStart={() => setDraggedIdx(idx)}
              onDragOver={(e) => {
                e.preventDefault();
                if (draggedIdx === null || draggedIdx === idx) return;
                const copy = [...posters];
                const [moved] = copy.splice(draggedIdx, 1);
                copy.splice(idx, 0, moved);
                setDraggedIdx(idx);
                setPosters(copy);
              }}
              onDragEnd={handleDragEnd}
              className="border border-subtle bg-canvas flex flex-col cursor-move"
            >
              <div className="aspect-[3/4] bg-surface border-b border-subtle relative overflow-hidden">
                <img
                  src={optimizeCloudinaryUrl(poster.image || poster.productId?.images?.[0]?.url || '', 'medium')}
                  alt={poster.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2 left-2 flex gap-1">
                  <Badge variant={poster.isActive ? 'success' : 'neutral'}>
                    {poster.isActive ? 'Live' : 'Hidden'}
                  </Badge>
                  <Badge variant="ink">#{idx + 1}</Badge>
                </div>
              </div>
              <div className="p-3 space-y-2">
                <p className="font-display text-sm font-bold truncate">{poster.title}</p>
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="tabular-nums font-semibold">৳{poster.basePrice || 0}</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(poster)}
                      aria-label="Toggle visibility"
                      className="min-w-[32px] min-h-[32px] border border-subtle hover:border-grid inline-flex items-center justify-center cursor-pointer"
                    >
                      {poster.isActive ? <LuEye className="w-3.5 h-3.5" /> : <LuEyeOff className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(poster)}
                      aria-label="Edit featured poster"
                      className="min-w-[32px] min-h-[32px] border border-subtle hover:border-grid inline-flex items-center justify-center cursor-pointer"
                    >
                      <LuPencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(poster._id)}
                      aria-label="Delete featured poster"
                      className="min-w-[32px] min-h-[32px] border border-subtle hover:border-status-danger hover:text-status-danger inline-flex items-center justify-center cursor-pointer"
                    >
                      <LuTrash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPoster ? 'Edit Featured Poster' : 'Add Featured Poster'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label="Link Catalog Product"
            required
            value={formData.productId}
            onChange={(e) => {
              const p = products.find((x) => x._id === e.target.value);
              if (!p) return;
              setFormData({
                ...formData,
                productId: p._id,
                title: p.name,
                category: p.category,
                image: p.images?.[0]?.url || '',
                basePrice: p.basePrice || '',
                originalPrice: p.originalPrice || '',
              });
            }}
          >
            <option value="">— Select product —</option>
            {products.map((p) => (
              <option key={p._id} value={p._id}>{p.name} ({p.category})</option>
            ))}
          </Select>

          <Input
            label="Display Title"
            required
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Base Price (৳)"
              type="number"
              value={formData.basePrice}
              onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
            />
            <Input
              label="Original Price (৳)"
              type="number"
              value={formData.originalPrice}
              onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={loading}>Save Poster</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
