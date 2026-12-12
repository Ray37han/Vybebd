import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LuUser, LuShield, LuPackage, LuPencil, LuSave, LuX, LuLogOut } from 'react-icons/lu';
import { useAuthStore } from '../store';
import { authAPI } from '../api';
import SEOHead from '../components/SEOHead';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import toast from 'react-hot-toast';

export default function Account() {
  const navigate = useNavigate();
  const { user, setUser, logout } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: { street: '', city: '', state: '', zipCode: '', country: 'Bangladesh' },
  });

  useEffect(() => {
    if (!user) return;
    setFormData({
      name: user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      address: {
        street: user.address?.street || '',
        city: user.address?.city || '',
        state: user.address?.state || '',
        zipCode: user.address?.zipCode || '',
        country: user.address?.country || 'Bangladesh',
      },
    });
  }, [user]);

  if (!user) {
    navigate('/login');
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await authAPI.updateProfile({
        name: formData.name,
        phone: formData.phone,
        address: formData.address,
      });
      setUser(data.data);
      toast.success('Profile updated');
      setIsEditing(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEOHead
        title="My Account | VYBE Bangladesh"
        description="Manage your VYBE profile and saved Bangladesh shipping details."
        canonicalPath="/account"
        noIndex
      />

      <div className="min-h-screen bg-canvas text-ink border-b border-grid">
        <div className="max-w-rail mx-auto border-x border-subtle">
          <div className="p-6 sm:p-10 border-b border-grid bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-ink text-canvas font-display font-bold text-xl flex items-center justify-center border border-grid">
                {(user.name?.charAt(0) || 'V').toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold">{user.name}</h1>
                  {user.role === 'admin' && <Badge variant="vermilion">Admin</Badge>}
                </div>
                <p className="font-mono text-xs text-ink-muted">{user.email || user.phone}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="min-h-[44px] px-4 bg-vermilion text-white font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2"
                >
                  <LuShield className="w-4 h-4" aria-hidden="true" />
                  <span>Admin Ops</span>
                </Link>
              )}
              <Link
                to="/my-orders"
                className="min-h-[44px] px-4 border border-grid bg-canvas hover:bg-ink hover:text-canvas font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <LuPackage className="w-4 h-4" aria-hidden="true" />
                <span>My Orders</span>
              </Link>
              <Button
                variant="secondary"
                onClick={() => {
                  authAPI.logout().catch(() => {});
                  logout();
                  navigate('/');
                }}
              >
                <LuLogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign Out</span>
              </Button>
            </div>
          </div>

          <div className="p-6 sm:p-10 max-w-3xl">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-subtle">
              <h2 className="font-mono text-xs uppercase tracking-widest text-ink font-semibold flex items-center gap-2">
                <LuUser className="w-4 h-4 text-vermilion" aria-hidden="true" />
                <span>Collector Profile &amp; Address</span>
              </h2>
              {!isEditing && (
                <Button variant="secondary" size="sm" onClick={() => setIsEditing(true)}>
                  <LuPencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </Button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  value={formData.name}
                  disabled={!isEditing}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
                <Input label="Email" value={formData.email} disabled />
              </div>

              <Input
                label="Phone"
                value={formData.phone}
                disabled={!isEditing}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <Input
                  label="Street Address"
                  value={formData.address.street}
                  disabled={!isEditing}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      address: { ...formData.address, street: e.target.value },
                    })
                  }
                />
                <Input
                  label="District / City"
                  value={formData.address.city}
                  disabled={!isEditing}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      address: { ...formData.address, city: e.target.value },
                    })
                  }
                />
              </div>

              {isEditing && (
                <div className="flex items-center gap-3 pt-4">
                  <Button type="submit" variant="primary" loading={loading}>
                    <LuSave className="w-4 h-4" aria-hidden="true" />
                    <span>Save Changes</span>
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => setIsEditing(false)}>
                    <LuX className="w-4 h-4" aria-hidden="true" />
                    <span>Cancel</span>
                  </Button>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
