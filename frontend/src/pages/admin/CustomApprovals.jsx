import { useState, useEffect, useCallback } from 'react';
import { LuCheck, LuX, LuZoomIn } from 'react-icons/lu';
import api from '../../api';
import Tabs from '../../components/ui/Tabs';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';

export default function CustomApprovals() {
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending_admin_review');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const [zoomImg, setZoomImg] = useState(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/custom-approvals', { params: { status: statusFilter } });
      setOrders(res.data?.orders || []);
    } catch {
      toast.error('Failed to load custom approvals');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get('/admin/custom-approvals/stats/overview');
      setStats(res.data?.stats || { pending: 0, approved: 0, rejected: 0, total: 0 });
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    fetchStats();
  }, [fetchOrders, fetchStats]);

  const handleApprove = async () => {
    if (!selectedOrder) return;
    setProcessing(true);
    try {
      await api.put(`/admin/custom-approvals/${selectedOrder._id}/approve`, {});
      toast.success('Custom order approved');
      setSelectedOrder(null);
      fetchOrders();
      fetchStats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Approval failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedOrder) return;
    if (!rejectionReason.trim()) {
      toast.error('Provide a rejection reason');
      return;
    }
    setProcessing(true);
    try {
      await api.put(`/admin/custom-approvals/${selectedOrder._id}/reject`, {
        rejectionReason: rejectionReason.trim(),
      });
      toast.success('Order rejected');
      setSelectedOrder(null);
      fetchOrders();
      fetchStats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Rejection failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Pending Review', val: stats.pending, accent: true },
          { label: 'Approved', val: stats.approved },
          { label: 'Rejected', val: stats.rejected },
          { label: 'Total Custom', val: stats.total },
        ].map((s) => (
          <div key={s.label} className="border border-subtle bg-surface p-4">
            <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">{s.label}</p>
            <p className={`font-display text-2xl font-bold tabular-nums mt-1 ${s.accent ? 'text-vermilion' : ''}`}>
              {s.val}
            </p>
          </div>
        ))}
      </div>

      <Tabs
        active={statusFilter}
        onChange={setStatusFilter}
        tabs={[
          { value: 'pending_admin_review', label: 'Pending Review', count: stats.pending },
          { value: 'processing', label: 'Approved', count: stats.approved },
          { value: 'rejected', label: 'Rejected', count: stats.rejected },
          { value: 'all', label: 'All', count: stats.total },
        ]}
      />

      {loading ? (
        <div className="p-10 text-center font-mono text-xs text-ink-muted">Loading review queue...</div>
      ) : orders.length === 0 ? (
        <div className="p-10 border border-subtle bg-surface text-center font-mono text-xs text-ink-muted">
          No custom orders in this queue
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {orders.map((ord) => {
            const customItem = ord.items?.find((i) => i.customization) || ord.items?.[0];
            const imgUrl = customItem?.customization?.uploadedImageUrl || customItem?.image || '';
            return (
              <div key={ord._id} className="border border-subtle bg-canvas p-4 flex gap-4">
                <button
                  type="button"
                  onClick={() => imgUrl && setZoomImg(imgUrl)}
                  className="w-24 aspect-[3/4] border border-grid bg-surface shrink-0 overflow-hidden relative group cursor-zoom-in"
                >
                  {imgUrl && <img src={imgUrl} alt="Uploaded custom artwork" className="w-full h-full object-cover" />}
                  <span className="absolute bottom-1 right-1 bg-canvas/90 p-1 opacity-0 group-hover:opacity-100">
                    <LuZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-xs font-bold">#{ord.orderNumber || ord._id.slice(-6)}</p>
                      <Badge variant={ord.orderStatus === 'rejected' ? 'danger' : 'warning'}>
                        {ord.orderStatus}
                      </Badge>
                    </div>
                    <p className="font-display font-semibold text-sm mt-1 truncate">
                      {ord.user?.name || ord.shippingAddress?.name}
                    </p>
                    <p className="font-mono text-[11px] text-ink-muted">
                      {customItem?.size} · Frame: {customItem?.customization?.frameColor || 'No Frame'}
                    </p>
                    {customItem?.customization?.textOverlay && (
                      <p className="text-xs text-ink-secondary mt-1 truncate">
                        Text: &ldquo;{customItem.customization.textOverlay}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="pt-3 flex gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setSelectedOrder(ord);
                        setRejectionReason('');
                      }}
                    >
                      Inspect &amp; Decide
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Inspection Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Review Custom Order #${selectedOrder?.orderNumber || ''}`}
        maxWidth="max-w-2xl"
      >
        {selectedOrder && (() => {
          const item = selectedOrder.items?.find((i) => i.customization) || selectedOrder.items?.[0];
          const img = item?.customization?.uploadedImageUrl || item?.image || '';
          return (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6">
              <div className="sm:col-span-5 border border-grid p-2 bg-surface">
                {img && <img src={img} alt="Customer artwork" className="w-full aspect-[3/4] object-cover" />}
              </div>
              <div className="sm:col-span-7 space-y-4">
                <div className="text-sm space-y-1">
                  <p><strong>Customer:</strong> {selectedOrder.user?.name || selectedOrder.shippingAddress?.name}</p>
                  <p><strong>Size:</strong> {item?.size}</p>
                  <p><strong>Frame:</strong> {item?.customization?.frameColor || 'No Frame'}</p>
                  {item?.customization?.textOverlay && (
                    <p><strong>Text Overlay:</strong> {item.customization.textOverlay}</p>
                  )}
                  {item?.customization?.adminInstructions && (
                    <p><strong>Notes:</strong> {item.customization.adminInstructions}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="reject-reason" className="block font-mono text-xs uppercase text-ink-muted mb-1">
                    Rejection Reason (required if rejecting)
                  </label>
                  <textarea
                    id="reject-reason"
                    rows={2}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g. Low resolution image for A3 print..."
                    className="w-full p-3 bg-canvas border border-subtle text-sm rounded-control"
                  />
                </div>

                <div className="flex gap-2">
                  <Button variant="primary" loading={processing} onClick={handleApprove} className="flex-1">
                    <LuCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Approve</span>
                  </Button>
                  <Button variant="danger" loading={processing} onClick={handleReject} className="flex-1">
                    <LuX className="w-4 h-4" aria-hidden="true" />
                    <span>Reject</span>
                  </Button>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Lightbox */}
      <Modal open={Boolean(zoomImg)} onClose={() => setZoomImg(null)} title="Artwork Inspection" maxWidth="max-w-3xl">
        {zoomImg && <img src={zoomImg} alt="High-resolution preview" className="max-h-[75vh] mx-auto object-contain" />}
      </Modal>
    </div>
  );
}
