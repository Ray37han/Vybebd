import { useState, useEffect, useMemo } from 'react';
import {
  LuDownload,
  LuFileText,
  LuCheck,
  LuX,
  LuEye,
  LuSearch,
  LuRefreshCw,
  LuPhone,
  LuMapPin,
} from 'react-icons/lu';
import api from '../../api';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Select from '../../components/ui/Select';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';

const PIPELINE_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

const STATUS_TABS = [
  { key: 'all', label: 'All Orders' },
  { key: 'pending', label: 'Pending Art' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];

export default function AdminCustomOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [selected, setSelected] = useState(null); // { order, item }
  const [rejectionReason, setRejectionReason] = useState('');
  const [nextOrderStatus, setNextOrderStatus] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchCustomOrders = async () => {
    setLoading(true);
    try {
      const res = await api.get('/customizations/orders');
      setOrders(res.data?.orders || []);
    } catch {
      toast.error('Failed to load custom orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomOrders();
  }, []);

  const counts = useMemo(() => {
    const out = { all: orders.length, pending: 0, approved: 0, rejected: 0 };
    orders.forEach((order) => {
      const statuses = (order.customItems || []).map((i) => i.status || 'pending');
      if (statuses.includes('rejected')) out.rejected += 1;
      else if (statuses.every((s) => s === 'approved')) out.approved += 1;
      else out.pending += 1;
    });
    return out;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all') {
        const hasMatch = (order.customItems || []).some((i) => (i.status || 'pending') === statusFilter);
        if (!hasMatch) return false;
      }
      if (!q) return true;
      return (
        order.orderNumber?.toLowerCase().includes(q) ||
        order.customer?.name?.toLowerCase().includes(q) ||
        order.customer?.phone?.toLowerCase().includes(q) ||
        order.customer?.district?.toLowerCase().includes(q) ||
        (order.customItems || []).some((i) => i.productName?.toLowerCase().includes(q))
      );
    });
  }, [orders, statusFilter, search]);

  const openInspector = (order, item) => {
    setSelected({ order, item });
    setRejectionReason(item.rejectionReason || '');
    setNextOrderStatus(order.orderStatus || 'Pending');
    setAdminNote(order.adminNote || '');
  };

  const handleDownloadImage = async (item, orderNumber) => {
    const safeName = `VYBE-${orderNumber}-${(item.size || 'CUSTOM').replace(/\s+/g, '')}.jpg`;
    try {
      if (item.publicId) {
        const res = await api.get(`/customizations/download/${encodeURIComponent(item.publicId)}`);
        if (res.data?.downloadUrl) {
          const link = document.createElement('a');
          link.href = res.data.downloadUrl;
          link.download = safeName;
          link.target = '_blank';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          toast.success('Original image download started');
          return;
        }
      }

      if (item.imageUrl) {
        let downloadHref = item.imageUrl;
        if (downloadHref.includes('res.cloudinary.com') && downloadHref.includes('/upload/')) {
          downloadHref = downloadHref.replace('/upload/', `/upload/fl_attachment:${encodeURIComponent(`VYBE-${orderNumber}`)}/`);
          const link = document.createElement('a');
          link.href = downloadHref;
          link.download = safeName;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          toast.success('Image download started');
          return;
        }

        const resp = await fetch(downloadHref);
        const blob = await resp.blob();
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = safeName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(blobUrl);
        toast.success('Image downloaded');
        return;
      }

      toast.error('No uploaded image URL attached to this item');
    } catch {
      if (item.imageUrl) {
        window.open(item.imageUrl, '_blank', 'noopener,noreferrer');
      } else {
        toast.error('Failed to download image');
      }
    }
  };

  const handleDownloadSpecs = (order) => {
    const lines = [
      '====================================================================',
      `VYBE CUSTOM PRINT PRODUCTION SPECIFICATION — #${order.orderNumber}`,
      '====================================================================',
      `Created At      : ${new Date(order.createdAt).toLocaleString('en-GB')}`,
      `Order Source    : ${order.source === 'pipeline' ? 'Quick Checkout Pipeline' : 'Account Checkout'}`,
      `Order Status    : ${order.orderStatus}`,
      `Payment Method  : ${order.paymentMethod}${order.transactionId ? ` (TrxID: ${order.transactionId})` : ''}`,
      `Subtotal        : BDT ${order.pricing?.subtotal ?? 0}`,
      `Delivery Charge : BDT ${order.pricing?.deliveryCharge ?? 0}`,
      `Grand Total     : BDT ${order.pricing?.total ?? 0}`,
      order.courier ? `Courier         : ${order.courier} (${order.trackingId || 'No tracking yet'})` : '',
      '',
      '--- CUSTOMER & SHIPPING ---',
      `Name            : ${order.customer?.name || 'N/A'}`,
      `Phone           : ${order.customer?.phone || 'N/A'}`,
      `Email           : ${order.customer?.email || 'N/A'}`,
      `District        : ${order.customer?.district || 'N/A'}`,
      `Address         : ${order.customer?.address || 'N/A'}`,
      `Customer Notes  : ${order.orderNotes || 'None'}`,
      `Admin Note      : ${order.adminNote || 'None'}`,
      '',
      '--- CUSTOM ARTWORK ITEMS ---',
    ].filter((l) => l !== '');

    (order.customItems || []).forEach((item, idx) => {
      lines.push(
        `[Item ${idx + 1}]`,
        `  Product       : ${item.productName}`,
        `  Size          : ${item.size} (${item.tier || 'Standard'})`,
        `  Frame         : ${item.frame || 'No Frame'}`,
        `  Quantity      : ${item.quantity}`,
        `  Unit Price    : BDT ${item.price}`,
        `  Print Status  : ${(item.status || 'pending').toUpperCase()}`,
        `  Text Overlay  : ${item.textOverlay || 'None'}`,
        `  Tech Notes    : ${item.adminInstructions || 'None'}`,
        `  Rejection     : ${item.rejectionReason || 'None'}`,
        `  Image URL     : ${item.imageUrl || 'Missing'}`,
        `  Public ID     : ${item.publicId || 'N/A'}`,
        ''
      );
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `VYBE-${order.orderNumber}-SPECS.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Order specification sheet downloaded');
  };

  const handleSaveManage = async (customStatusOverride) => {
    if (!selected) return;
    const { order, item } = selected;

    if (customStatusOverride === 'rejected' && !rejectionReason.trim()) {
      toast.error('Enter a rejection reason');
      return;
    }

    setActionLoading(true);
    try {
      if (order.source === 'pipeline') {
        await api.put(`/customizations/pipeline/${order._id}/status`, {
          itemIndex: item.itemIndex,
          customStatus: customStatusOverride || item.status,
          rejectionReason: rejectionReason.trim(),
          orderStatus: nextOrderStatus,
          adminNote: adminNote.trim(),
        });
      } else {
        const targetStatus = customStatusOverride || (item.status === 'rejected' ? 'rejected' : 'approved');
        await api.put(
          `/customizations/orders/${order._id}/item/${item._id}/status`,
          { status: targetStatus, rejectionReason: rejectionReason.trim() || undefined }
        );
      }

      toast.success('Custom order updated');
      setSelected(null);
      fetchCustomOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Command Header */}
      <div className="border border-subtle bg-surface p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion font-semibold">
            DEDICATED CUSTOM ORDERS OPS · {orders.length} TOTAL
          </p>
          <p className="text-sm text-ink-secondary">
            Manage all customer-uploaded print orders, download original artwork &amp; production spec sheets, and update fulfillment status.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={fetchCustomOrders}>
          <LuRefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh Queue</span>
        </Button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`min-h-[38px] px-3.5 py-1.5 border font-mono text-xs uppercase tracking-wider cursor-pointer transition-colors ${
                  active
                    ? 'bg-ink text-canvas border-ink font-semibold'
                    : 'bg-canvas text-ink-secondary border-subtle hover:border-grid'
                }`}
              >
                {tab.label} ({counts[tab.key]})
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <LuSearch className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, phone, customer..."
            className="w-full min-h-[38px] pl-9 pr-3 bg-canvas border border-subtle text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
          />
        </div>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="p-12 border border-subtle bg-surface text-center font-mono text-xs uppercase tracking-wider text-ink-muted">
          Loading custom orders queue...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="p-12 border border-subtle bg-surface text-center font-mono text-xs uppercase tracking-wider text-ink-muted">
          No matching custom print orders found
        </div>
      ) : (
        <div className="space-y-5">
          {filteredOrders.map((order) => (
            <div key={order._id} className="border border-grid bg-canvas">
              {/* Order Header */}
              <div className="p-4 sm:p-5 bg-surface border-b border-subtle flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-ink">
                      #{order.orderNumber}
                    </span>
                    <Badge variant="info">{order.orderStatus}</Badge>
                    <Badge variant="neutral">
                      {order.source === 'pipeline' ? 'Quick Checkout' : 'Account Order'}
                    </Badge>
                  </div>
                  <p className="font-mono text-[11px] text-ink-muted">
                    {new Date(order.createdAt).toLocaleString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    · {order.paymentMethod}
                    {order.transactionId ? ` (${order.transactionId})` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-right font-mono">
                    <p className="text-[10px] uppercase text-ink-muted">Grand Total</p>
                    <p className="text-lg font-bold tabular-nums text-ink">
                      ৳{Number(order.pricing?.total || 0).toLocaleString('en-BD')}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleDownloadSpecs(order)}
                  >
                    <LuFileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Download Specs</span>
                  </Button>
                </div>
              </div>

              {/* Customer Details Strip */}
              <div className="px-4 sm:px-5 py-3 border-b border-subtle bg-canvas grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">Customer</p>
                  <p className="font-semibold text-ink">{order.customer?.name}</p>
                  {order.customer?.phone && (
                    <p className="font-mono text-ink-secondary inline-flex items-center gap-1 mt-0.5">
                      <LuPhone className="w-3 h-3" aria-hidden="true" />
                      <span>{order.customer.phone}</span>
                    </p>
                  )}
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">Delivery Destination</p>
                  <p className="font-medium text-ink inline-flex items-start gap-1">
                    <LuMapPin className="w-3.5 h-3.5 text-vermilion shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      {order.customer?.district ? `${order.customer.district} — ` : ''}
                      {order.customer?.address || 'No street address recorded'}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">Notes / Pricing Split</p>
                  <p className="font-mono text-ink-secondary tabular-nums">
                    Sub: ৳{order.pricing?.subtotal || 0} · Ship: ৳{order.pricing?.deliveryCharge || 0}
                  </p>
                  {order.orderNotes && (
                    <p className="text-ink-muted truncate mt-0.5">Note: {order.orderNotes}</p>
                  )}
                </div>
              </div>

              {/* Custom Artwork Items */}
              <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
                {(order.customItems || []).map((item) => (
                  <div
                    key={item._id}
                    className="border border-subtle bg-surface p-3.5 flex flex-col sm:flex-row gap-4 justify-between"
                  >
                    <div className="flex gap-3.5 min-w-0">
                      <div className="relative w-20 h-24 bg-muted-bg border border-grid shrink-0 overflow-hidden">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.productName}
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center font-mono text-[9px] uppercase text-ink-muted text-center p-1">
                            No Image
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <p className="font-display font-bold text-sm text-ink truncate">
                          {item.productName}
                        </p>
                        <p className="font-mono text-[11px] text-ink-secondary">
                          Size: {item.size} · Frame: {item.frame || 'No Frame'} · Qty: {item.quantity}
                        </p>
                        <p className="font-mono text-[11px] font-semibold text-ink tabular-nums">
                          Unit: ৳{item.price}
                        </p>
                        {item.textOverlay && (
                          <p className="font-mono text-[11px] text-ink-muted truncate">
                            Text Overlay: “{item.textOverlay}”
                          </p>
                        )}
                        {item.adminInstructions && (
                          <p className="font-mono text-[11px] text-ink-muted line-clamp-2">
                            Tech Notes: {item.adminInstructions}
                          </p>
                        )}
                        <div className="pt-0.5">
                          <Badge
                            variant={
                              item.status === 'approved'
                                ? 'success'
                                : item.status === 'rejected'
                                ? 'danger'
                                : 'warning'
                            }
                          >
                            Artwork: {item.status || 'pending'}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col justify-end gap-2 shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleDownloadImage(item, order.orderNumber)}
                      >
                        <LuDownload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Download Image</span>
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => openInspector(order, item)}
                      >
                        <LuEye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Manage</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Inspector & Fulfillment Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Manage Custom Order — #${selected?.order?.orderNumber || ''}`}
        subtitle="Inspect uploaded customer artwork, download high-res assets, and update order status"
        maxWidth="max-w-4xl"
      >
        {selected && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Artwork Stage */}
            <div className="md:col-span-5 space-y-3">
              <div className="border border-grid bg-surface p-2">
                <div className="relative w-full aspect-[3/4] overflow-hidden bg-muted-bg border border-subtle">
                  {selected.item.imageUrl ? (
                    <img
                      src={selected.item.imageUrl}
                      alt={selected.item.productName}
                      className="absolute inset-0 w-full h-full object-contain"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center font-mono text-xs text-ink-muted">
                      No uploaded artwork attached
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => handleDownloadImage(selected.item, selected.order.orderNumber)}
                >
                  <LuDownload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download Image</span>
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleDownloadSpecs(selected.order)}
                >
                  <LuFileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download Specs</span>
                </Button>
              </div>
            </div>

            {/* Full Details & Controls */}
            <div className="md:col-span-7 space-y-4">
              <div className="border border-subtle bg-surface p-4 space-y-2 text-xs">
                <p className="font-mono text-[10px] uppercase tracking-widest text-vermilion font-semibold">
                  PRODUCT &amp; CUSTOMER DETAILS
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-ink-muted block">Customer</span>
                    <strong className="text-ink">{selected.order.customer?.name}</strong>
                  </div>
                  <div>
                    <span className="text-ink-muted block">Phone</span>
                    <strong className="font-mono text-ink">{selected.order.customer?.phone || 'N/A'}</strong>
                  </div>
                  <div>
                    <span className="text-ink-muted block">District &amp; Address</span>
                    <span className="text-ink">
                      {selected.order.customer?.district}: {selected.order.customer?.address}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted block">Payment</span>
                    <span className="font-mono text-ink">
                      {selected.order.paymentMethod}
                      {selected.order.transactionId ? ` (${selected.order.transactionId})` : ''}
                    </span>
                  </div>
                </div>
                <div className="border-t border-subtle pt-2 grid grid-cols-3 gap-2 font-mono">
                  <div>
                    <span className="text-ink-muted block text-[10px]">SIZE</span>
                    <strong>{selected.item.size}</strong>
                  </div>
                  <div>
                    <span className="text-ink-muted block text-[10px]">FRAME</span>
                    <strong>{selected.item.frame || 'No Frame'}</strong>
                  </div>
                  <div>
                    <span className="text-ink-muted block text-[10px]">QTY / TOTAL</span>
                    <strong>
                      {selected.item.quantity} · ৳{selected.order.pricing?.total || selected.item.price}
                    </strong>
                  </div>
                </div>
                {selected.item.textOverlay && (
                  <p className="pt-1">
                    <strong>Text Overlay:</strong> {selected.item.textOverlay}
                  </p>
                )}
                {selected.item.adminInstructions && (
                  <p>
                    <strong>Technician Instructions:</strong> {selected.item.adminInstructions}
                  </p>
                )}
              </div>

              {selected.order.source === 'pipeline' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Select
                    label="Delivery Pipeline Status"
                    value={nextOrderStatus}
                    onChange={(e) => setNextOrderStatus(e.target.value)}
                  >
                    {PIPELINE_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </Select>
                  <div>
                    <label
                      htmlFor="custom-admin-note"
                      className="block text-xs font-mono uppercase tracking-wider text-ink-secondary mb-1.5"
                    >
                      Internal Admin Note
                    </label>
                    <input
                      id="custom-admin-note"
                      type="text"
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      placeholder="Print queue / courier note..."
                      className="w-full min-h-[44px] px-3 bg-canvas border border-subtle text-sm rounded-control"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="custom-rejection-reason"
                  className="block text-xs font-mono uppercase tracking-wider text-ink-secondary mb-1.5"
                >
                  Rejection Reason (Required if rejecting artwork)
                </label>
                <textarea
                  id="custom-rejection-reason"
                  rows={2}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Low resolution image for A3 print..."
                  className="w-full p-3 bg-canvas border border-subtle text-sm rounded-control"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  variant="primary"
                  loading={actionLoading}
                  onClick={() => handleSaveManage('approved')}
                  className="flex-1"
                >
                  <LuCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Approve Artwork</span>
                </Button>
                <Button
                  variant="danger"
                  loading={actionLoading}
                  onClick={() => handleSaveManage('rejected')}
                  className="flex-1"
                >
                  <LuX className="w-4 h-4" aria-hidden="true" />
                  <span>Reject Artwork</span>
                </Button>
                {selected.order.source === 'pipeline' && (
                  <Button
                    variant="secondary"
                    loading={actionLoading}
                    onClick={() => handleSaveManage()}
                  >
                    Save Status / Note
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
