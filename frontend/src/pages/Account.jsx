import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  LuUser,
  LuShield,
  LuPackage,
  LuPencil,
  LuSave,
  LuX,
  LuLogOut,
  LuLayoutDashboard,
  LuMapPin,
  LuLock,
  LuMonitorSmartphone,
  LuTrash2,
  LuArrowRight,
} from 'react-icons/lu';
import { FaWhatsapp } from 'react-icons/fa';
import { useAuthStore } from '../store';
import { authAPI, ordersAPI } from '../api';
import SEOHead from '../components/SEOHead';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import {
  BD_DISTRICTS,
  BD_PHONE_RE,
  STAGE_LABEL,
  STATUS_BADGE,
  loadCustomerOrders,
  orderStats,
  whatsappLink,
} from '../utils/customerOrders';
import toast from 'react-hot-toast';

const TABS = [
  { key: 'overview', label: 'Overview', icon: LuLayoutDashboard },
  { key: 'profile', label: 'Profile & Address', icon: LuUser },
  { key: 'security', label: 'Security', icon: LuLock },
];

const taka = (n) => `৳${Number(n || 0).toLocaleString('en-BD')}`;

const buildForm = (user) => ({
  name: user?.name || '',
  phone: user?.phone || '',
  street: user?.address?.street || '',
  city: user?.address?.city || '',
  zipCode: user?.address?.zipCode || '',
});

export default function Account() {
  const navigate = useNavigate();
  const { user, setUser, logout } = useAuthStore();

  const [tab, setTab] = useState('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(() => buildForm(user));
  const [errors, setErrors] = useState({});

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  const [devices, setDevices] = useState([]);
  const [devicesLoading, setDevicesLoading] = useState(false);

  useEffect(() => {
    if (!user) navigate('/login', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    if (user && !isEditing) setForm(buildForm(user));
  }, [user, isEditing]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    loadCustomerOrders(ordersAPI)
      .then((rows) => active && setOrders(rows))
      .catch(() => {})
      .finally(() => active && setOrdersLoading(false));
    return () => {
      active = false;
    };
  }, [user]);

  const loadDevices = useCallback(async () => {
    setDevicesLoading(true);
    try {
      const res = await authAPI.getTrustedDevices();
      setDevices(res.data?.devices || []);
    } catch {
      setDevices([]);
    } finally {
      setDevicesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'security' && user) loadDevices();
  }, [tab, user, loadDevices]);

  const stats = useMemo(() => orderStats(orders), [orders]);

  const dirty = useMemo(() => {
    const base = buildForm(user);
    return Object.keys(base).some((k) => base[k] !== form[k]);
  }, [user, form]);

  const districtOptions = useMemo(() => {
    const set = new Set(BD_DISTRICTS);
    if (form.city && !set.has(form.city)) return [form.city, ...BD_DISTRICTS];
    return BD_DISTRICTS;
  }, [form.city]);

  if (!user) return null;

  const setField = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (form.phone.trim() && !BD_PHONE_RE.test(form.phone.replace(/[\s-]/g, ''))) {
      errs.phone = 'Use a valid BD number: 01XXXXXXXXX';
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    try {
      const { data } = await authAPI.updateProfile({
        name: form.name.trim(),
        phone: form.phone.replace(/[\s-]/g, ''),
        address: {
          ...(user.address || {}),
          street: form.street.trim(),
          city: form.city,
          zipCode: form.zipCode.trim(),
          country: 'Bangladesh',
        },
      });
      setUser(data.data);
      toast.success('Profile updated');
      setIsEditing(false);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const cancelEdit = () => {
    setForm(buildForm(user));
    setErrors({});
    setIsEditing(false);
  };

  const removeDevice = async (deviceId) => {
    try {
      await authAPI.removeTrustedDevice(deviceId);
      toast.success('Device removed');
      loadDevices();
    } catch {
      toast.error('Could not remove device');
    }
  };

  const signOut = () => {
    authAPI.logout().catch(() => {});
    logout();
    navigate('/');
  };

  const provider =
    user.authProvider === 'google' ? 'Google' : user.email ? 'Email & password' : 'Phone OTP';
  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
    : null;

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
          {/* Identity header */}
          <header className="p-6 sm:p-10 border-b border-grid bg-surface flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 object-cover border border-grid shrink-0"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-16 h-16 bg-ink text-canvas font-display font-bold text-2xl flex items-center justify-center border border-grid shrink-0"
                >
                  {(user.name?.charAt(0) || 'V').toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold truncate">{user.name}</h1>
                  {user.role === 'admin' && <Badge variant="vermilion">Admin</Badge>}
                </div>
                <p className="font-mono text-xs text-ink-muted truncate mt-0.5">
                  {user.email || user.phone}
                  {memberSince ? ` · Member since ${memberSince}` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="min-h-[44px] px-4 bg-vermilion text-white hover:bg-vermilion-hover font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 transition-colors"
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
              <Button variant="secondary" onClick={signOut}>
                <LuLogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign Out</span>
              </Button>
            </div>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Tab rail */}
            <nav
              aria-label="Account sections"
              className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-subtle"
            >
              <div role="tablist" aria-orientation="vertical" className="flex lg:flex-col overflow-x-auto">
                {TABS.map(({ key, label, icon: Icon }) => {
                  const active = tab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      id={`tab-${key}`}
                      aria-selected={active}
                      aria-controls={`panel-${key}`}
                      onClick={() => setTab(key)}
                      className={`min-h-[52px] px-5 flex items-center gap-3 font-mono text-xs uppercase tracking-wider whitespace-nowrap border-b-2 lg:border-b-0 lg:border-l-2 cursor-pointer transition-colors ${
                        active
                          ? 'border-vermilion bg-surface text-ink font-semibold'
                          : 'border-transparent text-ink-secondary hover:bg-surface'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </nav>

            {/* Panels */}
            <div className="lg:col-span-9 p-6 sm:p-10 min-w-0">
              {tab === 'overview' && (
                <section id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" className="space-y-8">
                  <div className="grid grid-cols-2 md:grid-cols-4 border border-subtle divide-x divide-subtle">
                    {[
                      { label: 'Orders', value: stats.total },
                      { label: 'In progress', value: stats.active },
                      { label: 'Delivered', value: stats.delivered },
                      { label: 'Spend', value: taka(stats.spend) },
                    ].map((s) => (
                      <div key={s.label} className="p-4">
                        <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                          {s.label}
                        </p>
                        <p className="font-mono text-xl font-bold tabular-nums mt-1">
                          {ordersLoading ? '—' : s.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-subtle">
                      <h2 className="font-mono text-xs uppercase tracking-widest font-semibold">
                        Recent orders
                      </h2>
                      <Link
                        to="/my-orders"
                        className="font-mono text-[11px] uppercase tracking-wider text-vermilion hover:underline inline-flex items-center gap-1"
                      >
                        <span>View all</span>
                        <LuArrowRight className="w-3 h-3" aria-hidden="true" />
                      </Link>
                    </div>

                    {ordersLoading ? (
                      <div className="h-24 bg-surface border border-subtle animate-pulse" />
                    ) : orders.length === 0 ? (
                      <div className="p-8 border border-subtle bg-surface text-center">
                        <p className="text-sm text-ink-secondary mb-4">You haven’t placed an order yet.</p>
                        <Link to="/products">
                          <Button variant="primary" size="sm">
                            Browse Catalog
                          </Button>
                        </Link>
                      </div>
                    ) : (
                      <ul className="divide-y divide-subtle border border-subtle">
                        {orders.slice(0, 3).map((o) => (
                          <li
                            key={o.key}
                            className="p-4 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="font-mono text-sm font-bold truncate">#{o.number}</p>
                              <p className="font-mono text-[11px] text-ink-muted">
                                {new Date(o.createdAt).toLocaleDateString('en-GB', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })}{' '}
                                · {o.items.length} item{o.items.length > 1 ? 's' : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              <Badge variant={STATUS_BADGE[o.status]}>{STAGE_LABEL[o.status]}</Badge>
                              <span className="font-mono font-bold tabular-nums">{taka(o.total)}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Link
                      to="/customize"
                      className="min-h-[56px] p-4 border border-grid hover:bg-ink hover:text-canvas transition-colors font-mono text-xs uppercase tracking-wider font-semibold flex items-center justify-between"
                    >
                      <span>Custom Studio</span>
                      <LuArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/products"
                      className="min-h-[56px] p-4 border border-grid hover:bg-ink hover:text-canvas transition-colors font-mono text-xs uppercase tracking-wider font-semibold flex items-center justify-between"
                    >
                      <span>All Posters</span>
                      <LuArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <a
                      href={whatsappLink('Hi VYBE! I need help with my account.')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[56px] p-4 border border-grid hover:bg-ink hover:text-canvas transition-colors font-mono text-xs uppercase tracking-wider font-semibold flex items-center justify-between gap-2"
                    >
                      <span className="inline-flex items-center gap-2">
                        <FaWhatsapp className="w-4 h-4 text-status-success" aria-hidden="true" />
                        <span>WhatsApp Support</span>
                      </span>
                      <LuArrowRight className="w-4 h-4" aria-hidden="true" />
                    </a>
                  </div>
                </section>
              )}

              {tab === 'profile' && (
                <section id="panel-profile" role="tabpanel" aria-labelledby="tab-profile" className="max-w-2xl">
                  <div className="flex items-center justify-between mb-6 pb-3 border-b border-subtle">
                    <h2 className="font-mono text-xs uppercase tracking-widest font-semibold flex items-center gap-2">
                      <LuMapPin className="w-4 h-4 text-vermilion" aria-hidden="true" />
                      <span>Profile &amp; Delivery Address</span>
                    </h2>
                    {!isEditing && (
                      <Button variant="secondary" size="sm" onClick={() => setIsEditing(true)}>
                        <LuPencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </Button>
                    )}
                  </div>

                  <form onSubmit={handleSubmit} noValidate className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Full Name"
                        required
                        value={form.name}
                        disabled={!isEditing}
                        onChange={setField('name')}
                        error={errors.name}
                        autoComplete="name"
                      />
                      <Input
                        label="Email"
                        value={user.email || ''}
                        disabled
                        hint={user.email ? undefined : 'No email linked to this account'}
                      />
                    </div>

                    <Input
                      label="Phone"
                      type="tel"
                      inputMode="tel"
                      placeholder="01XXXXXXXXX"
                      value={form.phone}
                      disabled={!isEditing}
                      onChange={setField('phone')}
                      error={errors.phone}
                      hint="Used to match your Quick Checkout orders in My Orders."
                      autoComplete="tel"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Select
                        label="District"
                        value={form.city}
                        disabled={!isEditing}
                        onChange={setField('city')}
                      >
                        <option value="">Select district</option>
                        {districtOptions.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </Select>
                      <Input
                        label="Postal Code"
                        inputMode="numeric"
                        value={form.zipCode}
                        disabled={!isEditing}
                        onChange={setField('zipCode')}
                        autoComplete="postal-code"
                      />
                    </div>

                    <Input
                      label="Street Address"
                      value={form.street}
                      disabled={!isEditing}
                      onChange={setField('street')}
                      placeholder="House, road, area"
                      autoComplete="street-address"
                    />

                    {isEditing && (
                      <div className="flex items-center gap-3 pt-2">
                        <Button type="submit" variant="primary" loading={saving} disabled={!dirty}>
                          <LuSave className="w-4 h-4" aria-hidden="true" />
                          <span>Save Changes</span>
                        </Button>
                        <Button type="button" variant="secondary" onClick={cancelEdit}>
                          <LuX className="w-4 h-4" aria-hidden="true" />
                          <span>Cancel</span>
                        </Button>
                      </div>
                    )}
                  </form>
                </section>
              )}

              {tab === 'security' && (
                <section id="panel-security" role="tabpanel" aria-labelledby="tab-security" className="max-w-2xl space-y-8">
                  <div>
                    <h2 className="font-mono text-xs uppercase tracking-widest font-semibold mb-3 pb-2 border-b border-subtle">
                      Sign-in
                    </h2>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <dt className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                          Method
                        </dt>
                        <dd className="mt-1 font-semibold">{provider}</dd>
                      </div>
                      <div>
                        <dt className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                          Email status
                        </dt>
                        <dd className="mt-1">
                          {user.email ? (
                            <Badge variant={user.emailVerified === false ? 'warning' : 'success'}>
                              {user.emailVerified === false ? 'Unverified' : 'Verified'}
                            </Badge>
                          ) : (
                            <span className="text-ink-muted">—</span>
                          )}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div>
                    <h2 className="font-mono text-xs uppercase tracking-widest font-semibold mb-3 pb-2 border-b border-subtle flex items-center gap-2">
                      <LuMonitorSmartphone className="w-4 h-4 text-vermilion" aria-hidden="true" />
                      <span>Trusted devices</span>
                    </h2>

                    {devicesLoading ? (
                      <div className="h-16 bg-surface border border-subtle animate-pulse" />
                    ) : devices.length === 0 ? (
                      <p className="text-sm text-ink-secondary p-4 border border-subtle bg-surface">
                        No trusted devices saved.
                      </p>
                    ) : (
                      <ul className="divide-y divide-subtle border border-subtle">
                        {devices.map((d) => (
                          <li
                            key={d.deviceId}
                            className="p-4 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold truncate">
                                {d.deviceName || 'Unknown device'}
                              </p>
                              <p className="font-mono text-[11px] text-ink-muted">
                                Last used{' '}
                                {d.lastUsed
                                  ? new Date(d.lastUsed).toLocaleDateString('en-GB', {
                                      day: '2-digit',
                                      month: 'short',
                                      year: 'numeric',
                                    })
                                  : '—'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeDevice(d.deviceId)}
                              aria-label={`Remove ${d.deviceName || 'device'}`}
                              className="min-w-[44px] min-h-[44px] border border-subtle hover:border-status-danger hover:text-status-danger inline-flex items-center justify-center cursor-pointer"
                            >
                              <LuTrash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <Button variant="secondary" onClick={signOut}>
                    <LuLogOut className="w-4 h-4" aria-hidden="true" />
                    <span>Sign out of this device</span>
                  </Button>
                </section>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
