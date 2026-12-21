import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { LuRefreshCw } from 'react-icons/lu';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';

const FALLBACK_API_URL = 'https://vybe-backend-93eu.onrender.com/api';

function resolveApiBase() {
  if (import.meta.env.PROD) return FALLBACK_API_URL;
  const envUrl = (import.meta.env.VITE_API_URL || '').trim();
  if (!envUrl || envUrl.startsWith('/') || envUrl.includes('vybebd.store') || envUrl.includes('vybe.bd')) return FALLBACK_API_URL;
  return envUrl;
}

const RAW_API_URL = resolveApiBase();
const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL || '').trim() || RAW_API_URL.replace(/\/api$/, '');
const SERIES_COLORS = ['#E10600', '#111111', '#0E7A42', '#1D4ED8', '#B45309', '#6E6E6A'];

function formatCurrency(n) {
  return `৳${Number(n || 0).toLocaleString('en-BD')}`;
}

async function fetchJSON(path) {
  const token = localStorage.getItem('token');
  const res = await fetch(`${RAW_API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    credentials: 'include',
  });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

export default function AnalyticsDashboard() {
  const [activeCount, setActiveCount] = useState(0);
  const [visitors, setVisitors] = useState(null);
  const [devices, setDevices] = useState(null);
  const [geo, setGeo] = useState(null);
  const [products, setProducts] = useState(null);
  const [sales, setSales] = useState(null);
  const [pages, setPages] = useState(null);
  const [loading, setLoading] = useState(true);
  const [socketStatus, setSocketStatus] = useState('connecting');
  const socketRef = useRef(null);

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ['polling', 'websocket'],
      upgrade: true,
      reconnectionDelay: 2000,
    });
    socketRef.current = socket;
    socket.on('connect', () => {
      setSocketStatus('connected');
      socket.emit('join-admin');
    });
    socket.on('disconnect', () => setSocketStatus('disconnected'));
    socket.on('active-visitors', ({ count }) => setActiveCount(count));
    return () => socket.disconnect();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [v, d, g, p, s, pg] = await Promise.all([
        fetchJSON('/analytics/visitors'),
        fetchJSON('/analytics/devices'),
        fetchJSON('/analytics/geo'),
        fetchJSON('/analytics/products'),
        fetchJSON('/analytics/sales'),
        fetchJSON('/analytics/pages'),
      ]);
      setVisitors(v.data);
      setDevices(d.data);
      setGeo(g.data);
      setProducts(p.data);
      setSales(s.data);
      setPages(pg.data);
    } catch (err) {
      console.error('[Analytics]', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between border border-subtle bg-surface p-4">
        <div className="flex items-center gap-3">
          <Badge variant={socketStatus === 'connected' ? 'success' : 'warning'}>
            Socket: {socketStatus}
          </Badge>
          <span className="font-mono text-xs text-ink-muted">Real-time traffic &amp; conversion telemetry</span>
        </div>
        <Button variant="secondary" size="sm" loading={loading} onClick={loadAll}>
          <LuRefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-grid bg-canvas p-5">
          <p className="font-mono text-[10px] uppercase tracking-widest text-vermilion">Active Now</p>
          <p className="font-display text-3xl font-bold tabular-nums mt-1">{activeCount}</p>
        </div>
        <div className="border border-subtle bg-surface p-5">
          <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">Visitors Today</p>
          <p className="font-display text-3xl font-bold tabular-nums mt-1">{visitors?.today ?? '–'}</p>
        </div>
        <div className="border border-subtle bg-surface p-5">
          <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">Revenue Today</p>
          <p className="font-display text-3xl font-bold tabular-nums mt-1">{formatCurrency(sales?.daily?.revenue)}</p>
        </div>
        <div className="border border-subtle bg-surface p-5">
          <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">Monthly Revenue</p>
          <p className="font-display text-3xl font-bold tabular-nums mt-1">{formatCurrency(sales?.monthly?.revenue)}</p>
        </div>
      </div>

      {/* Traffic & Sales Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border border-subtle bg-canvas p-5">
          <h2 className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-4">
            Daily Visitor Trend
          </h2>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={visitors?.dailyTrend ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--ink-muted)' }} tickFormatter={(d) => d.slice(5)} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--ink-muted)' }} />
              <Tooltip
                contentStyle={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-grid)',
                  color: 'var(--ink-primary)',
                }}
              />
              <Line type="monotone" dataKey="visitors" stroke="#E10600" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="border border-subtle bg-canvas p-5">
          <h2 className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-4">
            Daily Revenue &amp; Orders
          </h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={sales?.dailyTrend ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--ink-muted)' }} tickFormatter={(d) => d.slice(5)} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--ink-muted)' }} />
              <Tooltip
                contentStyle={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-grid)',
                  color: 'var(--ink-primary)',
                }}
              />
              <Legend />
              <Bar dataKey="revenue" fill="#0E7A42" name="Revenue (BDT)" />
              <Bar dataKey="orders" fill="#E10600" name="Orders" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Product Funnel & Device Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="border border-subtle bg-canvas p-5">
          <h2 className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-4">
            Most Viewed Products
          </h2>
          <div className="divide-y divide-subtle text-xs">
            {(products?.mostViewed ?? []).slice(0, 7).map((p, i) => (
              <div key={i} className="py-2 flex justify-between gap-2">
                <span className="truncate">{p.name || 'Product'}</span>
                <span className="font-mono font-bold tabular-nums shrink-0">{p.views} views</span>
              </div>
            ))}
          </div>
        </div>

        <div className="border border-subtle bg-canvas p-5">
          <h2 className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-4">
            Most Added to Bag
          </h2>
          <div className="divide-y divide-subtle text-xs">
            {(products?.mostCarted ?? []).slice(0, 7).map((p, i) => (
              <div key={i} className="py-2 flex justify-between gap-2">
                <span className="truncate">{p.name || 'Product'}</span>
                <span className="font-mono font-bold text-vermilion tabular-nums shrink-0">{p.cartAdds} adds</span>
              </div>
            ))}
          </div>
        </div>

        <div className="border border-subtle bg-canvas p-5">
          <h2 className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-4">
            Devices &amp; Top Pages
          </h2>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={devices?.devices ?? []} dataKey="count" nameKey="type" cx="50%" cy="50%" outerRadius={65}>
                {(devices?.devices ?? []).map((entry, idx) => (
                  <Cell key={entry.type} fill={SERIES_COLORS[idx % SERIES_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-2 space-y-1 text-xs font-mono">
            {(pages ?? []).slice(0, 3).map((pg) => (
              <div key={pg.path} className="flex justify-between text-ink-secondary">
                <span className="truncate max-w-[160px]">{pg.path}</span>
                <span className="tabular-nums">{pg.views}</span>
              </div>
            ))}
          </div>
          {geo?.countries?.length > 0 && (
            <p className="font-mono text-[10px] text-ink-muted mt-3">
              Top Geo: {geo.countries[0].country} ({geo.countries[0].count})
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
