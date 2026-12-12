import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LuPackage,
  LuTruck,
  LuUsers,
  LuTrendingUp,
  LuFileCheck,
  LuLayers,
  LuUpload,
  LuArrowUpRight,
} from 'react-icons/lu';
import { adminAPI, deliveryAPI } from '../../api';
import Badge from '../../components/ui/Badge';
import Skeleton from '../../components/ui/Skeleton';
import toast from 'react-hot-toast';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [pipeline, setPipeline] = useState({ summary: {}, recent: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([adminAPI.getDashboard(), deliveryAPI.getOrders({ page: 1, limit: 6 })])
      .then(([dashRes, pipeRes]) => {
        if (dashRes.status === 'fulfilled') {
          setStats(dashRes.value?.data || dashRes.value || {});
        }
        if (pipeRes.status === 'fulfilled') {
          setPipeline({
            summary: pipeRes.value?.summary || {},
            recent: pipeRes.value?.orders || [],
          });
        }
      })
      .catch(() => toast.error('Failed to load dashboard telemetry'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const kpis = [
    {
      label: 'Total Revenue',
      value: `৳${Number(stats?.totalRevenue || 0).toLocaleString('en-BD')}`,
      sub: 'All-time settled',
      icon: LuTrendingUp,
      accent: true,
    },
    {
      label: "Today's Pipeline",
      value: Number(pipeline.summary?.todayTotal || 0).toLocaleString('en-BD'),
      sub: `${pipeline.summary?.pending || 0} pending review`,
      icon: LuTruck,
    },
    {
      label: 'Catalog Products',
      value: Number(stats?.totalProducts || 0).toLocaleString('en-BD'),
      sub: 'Active SKUs',
      icon: LuLayers,
    },
    {
      label: 'Registered Users',
      value: Number(stats?.totalUsers || 0).toLocaleString('en-BD'),
      sub: 'Collectors & Admins',
      icon: LuUsers,
    },
  ];

  const opsShortcuts = [
    { label: 'Delivery Pipeline', desc: 'Confirm, assign Pathao/Steadfast/RedX & print invoices', to: '/admin/orders', icon: LuTruck },
    { label: 'Products & Pricing', desc: 'Manage 33 categories, Cloudinary uploads & Size×Tier matrix', to: '/admin/products', icon: LuPackage },
    { label: 'Custom Approvals', desc: 'Inspect customer uploaded files for print quality', to: '/admin/custom-approvals', icon: LuFileCheck },
    { label: 'Bulk Import', desc: 'Batch upload & auto-categorize catalog posters', to: '/admin/bulk-import', icon: LuUpload },
  ];

  return (
    <div className="space-y-8">
      {/* 12-Col Swiss KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="border border-grid bg-surface p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
                  {kpi.label}
                </span>
                <Icon
                  className={`w-4 h-4 ${kpi.accent ? 'text-vermilion' : 'text-ink-secondary'}`}
                  aria-hidden="true"
                />
              </div>
              <div>
                <p className="font-display text-3xl font-bold tabular-nums text-ink">{kpi.value}</p>
                <p className="font-mono text-[11px] text-ink-muted mt-1">{kpi.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Ops Grid */}
      <div>
        <h2 className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-3">
          Operational Workflows
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {opsShortcuts.map((s) => {
            const Icon = s.icon;
            return (
              <Link
                key={s.to}
                to={s.to}
                className="border border-subtle hover:border-grid bg-canvas p-5 flex flex-col justify-between gap-3 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <Icon className="w-5 h-5 text-vermilion" aria-hidden="true" />
                  <LuArrowUpRight className="w-4 h-4 text-ink-muted group-hover:text-vermilion" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-display text-base font-bold text-ink">{s.label}</p>
                  <p className="text-xs text-ink-secondary mt-1 leading-relaxed">{s.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recent Quick-Dispatch Queue */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-mono text-xs uppercase tracking-widest text-ink-muted">
            Latest Pipeline Orders
          </h2>
          <Link
            to="/admin/orders"
            className="font-mono text-xs uppercase tracking-wider text-vermilion hover:underline"
          >
            Open Full Pipeline →
          </Link>
        </div>

        <div className="border border-subtle bg-canvas overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface border-b border-grid font-mono text-[11px] uppercase tracking-wider text-ink-secondary">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">District</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-subtle text-sm">
              {pipeline.recent.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center font-mono text-xs text-ink-muted">
                    No recent pipeline orders
                  </td>
                </tr>
              ) : (
                pipeline.recent.map((ord) => (
                  <tr key={ord.orderId || ord._id} className="hover:bg-surface/60">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">{ord.orderId}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{ord.customerName}</p>
                      <p className="font-mono text-[11px] text-ink-muted">{ord.phone}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{ord.district}</td>
                    <td className="px-4 py-3 font-mono text-xs">{ord.paymentMethod}</td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          ord.status === 'Delivered'
                            ? 'success'
                            : ord.status === 'Cancelled'
                            ? 'danger'
                            : ord.status === 'Pending'
                            ? 'warning'
                            : 'info'
                        }
                      >
                        {ord.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                      ৳{Number(ord.total || 0).toLocaleString('en-BD')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
