import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  LuDownload,
  LuPrinter,
  LuRefreshCw,
  LuSearch,
  LuTruck,
  LuChevronLeft,
  LuChevronRight,
  LuCheck,
  LuFileCheck,
} from 'react-icons/lu';
import { deliveryAPI } from '../../api';
import Tabs from '../../components/ui/Tabs';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Drawer from '../../components/ui/Drawer';
import Modal from '../../components/ui/Modal';
import Select from '../../components/ui/Select';
import Input from '../../components/ui/Input';

const STATUS_TABS = ['All', 'Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const STATUS_OPTIONS = STATUS_TABS.filter((s) => s !== 'All');
const COURIERS = ['Pathao', 'Steadfast', 'RedX'];
const PAGE_SIZE = 20;

const STATUS_BADGE_MAP = {
  Pending: 'warning',
  Confirmed: 'info',
  Processing: 'info',
  Shipped: 'info',
  Delivered: 'success',
  Cancelled: 'danger',
};

function money(val) {
  return `৳${Number(val || 0).toLocaleString('en-BD', { maximumFractionDigits: 0 })}`;
}

function formatDate(val) {
  if (!val) return '-';
  return new Date(val).toLocaleString('en-BD', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isFullUrl(val) {
  return /^https?:\/\//i.test(String(val || '').trim());
}

function getProducts(order) {
  if (Array.isArray(order?.products) && order.products.length > 0) return order.products;
  return [
    {
      name: order?.productName || order?.customer_name || 'Product',
      quantity: Number(order?.quantity || 1),
      price: Number(order?.price || 0),
      image_url: order?.productImageUrl || order?.image_url || '',
    },
  ];
}

function getSubtotal(order) {
  if (Number(order?.subtotal) > 0) return Number(order.subtotal);
  return getProducts(order).reduce((s, item) => s + Number(item.price || 0) * Number(item.quantity || 1), 0);
}

function getDeliveryCharge(order) {
  if (Number.isFinite(Number(order?.deliveryCharge))) return Number(order.deliveryCharge);
  return Math.max(0, Number(order?.total || 0) - getSubtotal(order));
}

function getStatusTimeline(order) {
  const list = Array.isArray(order?.statusTimeline) ? [...order.statusTimeline] : [];
  if (list.length === 0) {
    list.push({
      status: order?.status || 'Pending',
      changedAt: order?.updatedAt || order?.createdAt || new Date().toISOString(),
      note: '',
      changedBy: 'System',
    });
  }
  return list.sort((a, b) => new Date(b.changedAt) - new Date(a.changedAt));
}

function waitForImages(rootNode) {
  if (!rootNode) return Promise.resolve();
  const images = [...rootNode.querySelectorAll('img')];
  return Promise.all(
    images.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise((resolve) => {
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', resolve, { once: true });
      });
    })
  );
}

function InvoiceSheet({ order }) {
  if (!order) return null;
  const products = getProducts(order);
  const subtotal = getSubtotal(order);
  const deliveryCharge = getDeliveryCharge(order);

  return (
    <div className="invoice-sheet w-[780px] max-w-full border border-slate-300 bg-white p-6 text-slate-900">
      <header className="mb-6 flex items-start justify-between gap-4 border-b border-slate-300 pb-4">
        <div>
          <p className="text-xl font-bold tracking-tight">VYBE Delivery Invoice</p>
          <p className="text-xs text-slate-500">vybebd.store · Bangladesh</p>
        </div>
        <div className="text-right">
          <p className="text-xs uppercase text-slate-500">Order ID</p>
          <p className="font-mono text-sm font-semibold">{order.orderId}</p>
          <p className="mt-1 text-xs text-slate-500">{formatDate(order.createdAt)}</p>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-4 mb-5">
        <div className="border border-slate-200 p-3">
          <p className="mb-1.5 text-xs font-semibold uppercase text-slate-500">Customer</p>
          <p className="text-sm font-semibold">{order.customerName || order.customer_name}</p>
          <p className="text-sm">{order.phone}</p>
          <p className="text-sm">{order.address}</p>
          <p className="text-sm font-medium">{order.district}</p>
        </div>
        <div className="border border-slate-200 p-3">
          <p className="mb-1.5 text-xs font-semibold uppercase text-slate-500">Payment</p>
          <p className="text-sm">Method: <strong>{order.paymentMethod || order.payment_method}</strong></p>
          <p className="text-sm">Subtotal: <strong>{money(subtotal)}</strong></p>
          <p className="text-sm">Delivery: <strong>{money(deliveryCharge)}</strong></p>
          <p className="text-sm">Total: <strong>{money(order.total)}</strong></p>
        </div>
      </section>

      <table className="w-full border-collapse border border-slate-200 text-left text-sm">
        <thead className="bg-slate-100 text-xs uppercase text-slate-600">
          <tr>
            <th className="px-3 py-2 border-b border-slate-200">Item</th>
            <th className="px-3 py-2 border-b border-slate-200">Spec</th>
            <th className="px-3 py-2 border-b border-slate-200">Qty</th>
            <th className="px-3 py-2 border-b border-slate-200 text-right">Price</th>
          </tr>
        </thead>
        <tbody>
          {products.map((item, idx) => (
            <tr key={idx} className="border-t border-slate-200">
              <td className="px-3 py-2 font-medium">{item.name}</td>
              <td className="px-3 py-2 text-xs text-slate-600">
                {[item.size, item.tier, item.frame].filter(Boolean).join(' · ') || 'Standard'}
              </td>
              <td className="px-3 py-2">{item.quantity}</td>
              <td className="px-3 py-2 text-right font-mono">{money(item.price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function DeliveryDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: PAGE_SIZE });
  const [summary, setSummary] = useState({ todayTotal: 0, pending: 0, processing: 0, shipped: 0, delivered: 0 });
  const [statusCounts, setStatusCounts] = useState({});

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [districtPool, setDistrictPool] = useState([]);

  const [detailsOrder, setDetailsOrder] = useState(null);
  const [statusDraft, setStatusDraft] = useState('Pending');
  const [statusNote, setStatusNote] = useState('');
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  const [courierOrder, setCourierOrder] = useState(null);
  const [courierForm, setCourierForm] = useState({
    courier: 'Steadfast',
    tracking_id: '',
    delivery_agent: '',
  });
  const [courierSubmitting, setCourierSubmitting] = useState(false);

  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [printOrder, setPrintOrder] = useState(null);
  const [pdfLoadingOrderId, setPdfLoadingOrderId] = useState('');
  const [csvLoading, setCsvLoading] = useState(false);
  const invoiceCaptureRef = useRef(null);

  const fetchOrders = useCallback(
    async ({ soft = false } = {}) => {
      if (soft) setRefreshing(true);
      else setLoading(true);
      try {
        const params = { page, limit: PAGE_SIZE };
        if (statusFilter !== 'All') params.status = statusFilter;
        if (districtFilter !== 'All') params.district = districtFilter;
        if (debouncedSearch) {
          if (/^VYBE-/i.test(debouncedSearch)) params.orderId = debouncedSearch;
          else params.phone = debouncedSearch;
        }
        const data = await deliveryAPI.getOrders(params);
        const nextOrders = data.orders || [];
        setOrders(nextOrders);
        setPagination(data.pagination || { page: 1, totalPages: 1, total: nextOrders.length, limit: PAGE_SIZE });
        setSummary(data.summary || { todayTotal: 0, pending: 0, processing: 0, shipped: 0, delivered: 0 });
        setStatusCounts(data.statusCounts || {});

        const incomingDistricts = nextOrders.map((o) => String(o.district || '').trim()).filter(Boolean);
        setDistrictPool((prev) => [...new Set([...prev, ...incomingDistricts])].sort());
      } catch (err) {
        toast.error(err?.response?.data?.message || 'Failed to load pipeline orders');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, statusFilter, districtFilter, debouncedSearch]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 320);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    const onAfterPrint = () => setPrintOrder(null);
    window.addEventListener('afterprint', onAfterPrint);
    return () => window.removeEventListener('afterprint', onAfterPrint);
  }, []);

  const openInspector = async (order) => {
    setDetailsOrder(order);
    setStatusDraft(order.status || 'Pending');
    setStatusNote(order.adminNote || '');
    try {
      const res = await deliveryAPI.getOrderById(order.orderId);
      if (res?.order) {
        setDetailsOrder(res.order);
        setStatusDraft(res.order.status || 'Pending');
        setStatusNote(res.order.adminNote || '');
      }
    } catch {
      // keep list row data
    }
  };

  const submitStatusUpdate = async () => {
    if (!detailsOrder?.orderId) return;
    setStatusSubmitting(true);
    try {
      const res = await deliveryAPI.updateStatus({
        orderId: detailsOrder.orderId,
        status: statusDraft,
        adminNote: statusNote.trim(),
      });
      const updated = res.order;
      setDetailsOrder(updated);
      setOrders((prev) => prev.map((o) => (o.orderId === updated.orderId ? { ...o, ...updated } : o)));
      toast.success(`Updated to ${statusDraft}`);
      fetchOrders({ soft: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update status');
    } finally {
      setStatusSubmitting(false);
    }
  };

  const openCourierModal = (order) => {
    setCourierOrder(order);
    setCourierForm({
      courier: order.courier || 'Steadfast',
      tracking_id: order.tracking_id || order.trackingId || '',
      delivery_agent: order.delivery_agent || order.deliveryAgent || '',
    });
  };

  const submitCourierAssignment = async (e) => {
    e.preventDefault();
    if (!courierOrder?.orderId) return;
    setCourierSubmitting(true);
    try {
      const res = await deliveryAPI.assignCourier({
        orderId: courierOrder.orderId,
        courier: courierForm.courier,
        tracking_id: courierForm.tracking_id.trim(),
        delivery_agent: courierForm.delivery_agent.trim(),
      });
      const updated = res.order;
      setOrders((prev) => prev.map((o) => (o.orderId === updated.orderId ? { ...o, ...updated } : o)));
      if (detailsOrder?.orderId === updated.orderId) setDetailsOrder(updated);
      toast.success(`Dispatched via ${courierForm.courier}`);
      setCourierOrder(null);
      fetchOrders({ soft: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to assign courier');
    } finally {
      setCourierSubmitting(false);
    }
  };

  const prepareInvoice = async (order) => {
    let full = order;
    try {
      const res = await deliveryAPI.getOrderById(order.orderId);
      if (res?.order) full = res.order;
    } catch {
      // fallback
    }
    setInvoiceOrder(full);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await waitForImages(invoiceCaptureRef.current);
    return full;
  };

  // Preserves dynamic import() for html2canvas & jspdf
  const downloadPdf = async (order) => {
    setPdfLoadingOrderId(order.orderId);
    try {
      const fullOrder = await prepareInvoice(order);
      const node = invoiceCaptureRef.current;
      if (!node) throw new Error('Invoice container not ready');

      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);

      const canvas = await html2canvas(node, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pw = pdf.internal.pageSize.getWidth();
      const ph = pdf.internal.pageSize.getHeight();
      const margin = 8;
      const ratio = Math.min((pw - margin * 2) / canvas.width, (ph - margin * 2) / canvas.height);
      const w = canvas.width * ratio;
      const h = canvas.height * ratio;
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', (pw - w) / 2, margin, w, h);
      pdf.save(`VybeBD-Invoice-${fullOrder.orderId}.pdf`);
      toast.success(`Invoice PDF downloaded`);
    } catch (err) {
      toast.error(err?.message || 'PDF generation failed');
    } finally {
      setPdfLoadingOrderId('');
    }
  };

  const printMemo = async (order) => {
    try {
      const fullOrder = await prepareInvoice(order);
      setPrintOrder(fullOrder);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      window.print();
    } catch {
      toast.error('Print failed');
    }
  };

  const exportCsv = async () => {
    setCsvLoading(true);
    try {
      const baseParams = { limit: 200 };
      if (statusFilter !== 'All') baseParams.status = statusFilter;
      if (districtFilter !== 'All') baseParams.district = districtFilter;
      const firstPage = await deliveryAPI.getOrders({ ...baseParams, page: 1 });
      const rows = (firstPage.orders || []).map((o) =>
        [
          o.orderId,
          o.customerName,
          o.phone,
          o.district,
          o.status,
          o.paymentMethod,
          o.courier || '',
          o.trackingId || '',
          String(o.total || 0),
          formatDate(o.createdAt),
        ]
          .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
          .join(',')
      );
      const csv = `Order ID,Customer,Phone,District,Status,Payment,Courier,Tracking,Total,Created\n${rows.join('\n')}`;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vybe-orders-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('CSV exported');
    } catch {
      toast.error('CSV export failed');
    } finally {
      setCsvLoading(false);
    }
  };

  const tabsData = useMemo(
    () =>
      STATUS_TABS.map((status) => ({
        value: status,
        label: status,
        count: status === 'All' ? Number(pagination.total || 0) : Number(statusCounts[status] || 0),
      })),
    [pagination.total, statusCounts]
  );

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Today', val: summary.todayTotal },
          { label: 'Pending', val: summary.pending, accent: true },
          { label: 'Processing', val: summary.processing },
          { label: 'Shipped', val: summary.shipped },
          { label: 'Delivered', val: summary.delivered },
        ].map((k) => (
          <div key={k.label} className="border border-subtle bg-surface p-4">
            <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">{k.label}</p>
            <p className={`font-display text-2xl font-bold tabular-nums mt-1 ${k.accent ? 'text-vermilion' : 'text-ink'}`}>
              {Number(k.val || 0)}
            </p>
          </div>
        ))}
      </div>

      {/* Controls & Status Tabs */}
      <div className="border border-subtle bg-canvas">
        <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-subtle">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <LuSearch className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search VYBE-ID or 01XXXXXXXXX..."
                aria-label="Search orders"
                className="w-full min-h-[40px] pl-9 pr-3 bg-surface border border-subtle text-sm rounded-control"
              />
            </div>

            <select
              value={districtFilter}
              onChange={(e) => {
                setDistrictFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by district"
              className="min-h-[40px] px-3 bg-surface border border-subtle text-xs font-mono rounded-control cursor-pointer"
            >
              <option value="All">All Districts</option>
              {districtPool.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" loading={csvLoading} onClick={exportCsv}>
              <LuDownload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>CSV</span>
            </Button>
            <Button variant="secondary" size="sm" loading={refreshing} onClick={() => fetchOrders({ soft: true })}>
              <LuRefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Refresh</span>
            </Button>
          </div>
        </div>

        <Tabs
          tabs={tabsData}
          active={statusFilter}
          onChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
        />
      </div>

      {/* High-Density Swiss Order Table */}
      <div className="border border-subtle bg-canvas overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface border-b border-grid font-mono text-[11px] uppercase tracking-wider text-ink-secondary">
            <tr>
              <th className="px-4 py-3">Order ID</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Courier</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-right">Ops</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-subtle text-sm">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center font-mono text-xs text-ink-muted">
                  Loading pipeline orders...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center font-mono text-xs text-ink-muted">
                  No orders matched your current filter
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const items = getProducts(order);
                return (
                  <tr
                    key={order.orderId}
                    onClick={() => openInspector(order)}
                    className="hover:bg-surface/70 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap">
                      <span className="block text-ink">{order.orderId}</span>
                      <span className="text-[10px] text-ink-muted">{formatDate(order.createdAt)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{order.customerName}</p>
                      <p className="font-mono text-xs text-ink-muted">
                        {order.phone} · {order.district}
                      </p>
                    </td>
                    <td className="px-4 py-3 max-w-[240px]">
                      <div className="flex items-center gap-2.5">
                        {isFullUrl(items[0]?.image_url) && (
                          <img
                            src={items[0].image_url}
                            alt={items[0].name}
                            className="w-9 h-11 object-cover border border-subtle shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-medium truncate">{items[0]?.name}</p>
                          <p className="font-mono text-[10px] text-ink-muted">
                            {items.length > 1 ? `+${items.length - 1} more` : `Qty ${items[0]?.quantity || 1}`}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      <span className="block">{order.paymentMethod}</span>
                      {order.transactionId && (
                        <span className="text-[10px] text-vermilion">{order.transactionId}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {order.courier ? (
                        <div>
                          <span className="font-semibold">{order.courier}</span>
                          {order.trackingId && (
                            <span className="block text-[10px] text-ink-muted">{order.trackingId}</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-ink-muted">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={STATUS_BADGE_MAP[order.status] || 'neutral'}>{order.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                      {money(order.total)}
                    </td>
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openCourierModal(order)}
                          title="Assign Courier"
                          aria-label={`Assign courier for ${order.orderId}`}
                          className="min-w-[36px] min-h-[36px] border border-subtle hover:border-grid inline-flex items-center justify-center cursor-pointer"
                        >
                          <LuTruck className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadPdf(order)}
                          disabled={pdfLoadingOrderId === order.orderId}
                          title="Download Invoice PDF"
                          aria-label={`Download PDF invoice for ${order.orderId}`}
                          className="min-w-[36px] min-h-[36px] border border-subtle hover:border-grid inline-flex items-center justify-center cursor-pointer"
                        >
                          <LuDownload className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => printMemo(order)}
                          title="Print Packing Memo"
                          aria-label={`Print memo for ${order.orderId}`}
                          className="min-w-[36px] min-h-[36px] border border-subtle hover:border-grid inline-flex items-center justify-center cursor-pointer"
                        >
                          <LuPrinter className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between font-mono text-xs">
          <span className="text-ink-muted tabular-nums">
            PAGE {page} OF {pagination.totalPages} ({pagination.total} ORDERS)
          </span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <LuChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Prev</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <span>Next</span>
              <LuChevronRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {/* Slide-Over Order Inspector Drawer */}
      <Drawer
        open={Boolean(detailsOrder)}
        onClose={() => setDetailsOrder(null)}
        title={detailsOrder?.orderId || 'Order Inspector'}
        subtitle={`Customer · ${detailsOrder?.district || ''}`}
        widthClass="max-w-xl"
      >
        {detailsOrder && (
          <div className="space-y-6">
            {/* Customer & Sync Telemetry */}
            <div className="border border-subtle bg-surface p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <p className="font-display font-bold text-base">{detailsOrder.customerName}</p>
                <Badge variant={STATUS_BADGE_MAP[detailsOrder.status] || 'neutral'}>
                  {detailsOrder.status}
                </Badge>
              </div>
              <p className="font-mono text-xs text-ink-secondary">{detailsOrder.phone}</p>
              <p className="text-xs text-ink-secondary">{detailsOrder.address}, {detailsOrder.district}</p>
              <div className="flex flex-wrap gap-1.5 pt-2">
                <Badge variant={detailsOrder.syncedToSheets ? 'success' : 'neutral'}>
                  Sheets: {detailsOrder.syncedToSheets ? 'Synced' : 'Pending'}
                </Badge>
                <Badge variant={detailsOrder.whatsappSent ? 'success' : 'neutral'}>
                  WhatsApp: {detailsOrder.whatsappSent ? 'Sent' : 'Not Sent'}
                </Badge>
                {detailsOrder.attribution?.utm_source && (
                  <Badge variant="info">UTM: {detailsOrder.attribution.utm_source}</Badge>
                )}
              </div>
            </div>

            {/* Line Items */}
            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
                Line Items
              </p>
              <div className="divide-y divide-subtle border border-subtle">
                {getProducts(detailsOrder).map((p, idx) => (
                  <div key={idx} className="p-3 flex items-center gap-3">
                    {isFullUrl(p.image_url) && (
                      <img src={p.image_url} alt={p.name} className="w-12 h-14 object-cover border border-subtle" />
                    )}
                    <div className="flex-1 min-w-0">
                      {p.productId ? (
                        <Link
                          to={`/products/${p.productId}`}
                          target="_blank"
                          className="font-semibold text-sm hover:text-vermilion truncate block"
                        >
                          {p.name}
                        </Link>
                      ) : (
                        <p className="font-semibold text-sm truncate">{p.name}</p>
                      )}
                      <p className="font-mono text-[11px] text-ink-muted">
                        {[p.size, p.tier, p.frame, `Qty ${p.quantity}`].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-bold tabular-nums">{money(p.price)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Status Update Form */}
            <div className="border border-grid p-4 bg-surface space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion font-semibold">
                Update Fulfillment Status
              </p>
              <Select label="Pipeline Status" value={statusDraft} onChange={(e) => setStatusDraft(e.target.value)}>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
              <Input
                label="Admin Note"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Verification or dispatch remarks..."
              />
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button variant="primary" loading={statusSubmitting} onClick={submitStatusUpdate}>
                  <LuCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Save Status</span>
                </Button>
                <Button variant="secondary" onClick={() => openCourierModal(detailsOrder)}>
                  <LuTruck className="w-4 h-4" aria-hidden="true" />
                  <span>Dispatch Courier</span>
                </Button>
              </div>
            </div>

            {/* Status Timeline */}
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted mb-2">
                Audit Timeline
              </p>
              <div className="divide-y divide-subtle border border-subtle">
                {getStatusTimeline(detailsOrder).map((t, i) => (
                  <div key={i} className="p-3 text-xs flex justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-ink">{t.status}</span>
                      {t.note && <p className="text-ink-secondary mt-0.5">{t.note}</p>}
                    </div>
                    <span className="font-mono text-[10px] text-ink-muted shrink-0">
                      {formatDate(t.changedAt)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Courier Dispatch Modal */}
      <Modal
        open={Boolean(courierOrder)}
        onClose={() => setCourierOrder(null)}
        title={`Dispatch ${courierOrder?.orderId || ''}`}
        subtitle="Assign Bangladesh Courier Partner"
        maxWidth="max-w-md"
      >
        <form onSubmit={submitCourierAssignment} className="space-y-4">
          <Select
            label="Courier Service"
            value={courierForm.courier}
            onChange={(e) => setCourierForm({ ...courierForm, courier: e.target.value })}
          >
            {COURIERS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>

          <Input
            label="Tracking ID"
            value={courierForm.tracking_id}
            onChange={(e) => setCourierForm({ ...courierForm, tracking_id: e.target.value })}
            placeholder="Auto-generated if left blank (Steadfast/Pathao)"
          />

          <Input
            label="Delivery Agent / Rider (Optional)"
            value={courierForm.delivery_agent}
            onChange={(e) => setCourierForm({ ...courierForm, delivery_agent: e.target.value })}
            placeholder="Rider name or hub"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCourierOrder(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={courierSubmitting}>
              <LuFileCheck className="w-4 h-4" aria-hidden="true" />
              <span>Assign Courier</span>
            </Button>
          </div>
        </form>
      </Modal>

      {/* Offscreen HTML2Canvas capture target for PDF invoices */}
      <div className="fixed -left-[9999px] top-0 pointer-events-none" aria-hidden="true">
        <div ref={invoiceCaptureRef}>
          <InvoiceSheet order={invoiceOrder} />
        </div>
      </div>

      {/* Print view */}
      {printOrder && (
        <div className="hidden print:block fixed inset-0 bg-white z-[9999] p-6">
          <InvoiceSheet order={printOrder} />
        </div>
      )}
    </div>
  );
}
