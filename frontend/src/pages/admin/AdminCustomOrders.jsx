import { useState, useEffect } from 'react';
import { LuDownload, LuCheck, LuX, LuEye } from 'react-icons/lu';
import api from '../../api';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';

export default function AdminCustomOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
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

  const handleViewDetails = async (order, item) => {
    try {
      const res = await api.get(`/customizations/orders/${order._id}/item/${item._id}`);
      setSelectedItem({ ...res.data, orderId: order._id });
      setRejectionReason('');
    } catch {
      toast.error('Failed to load item details');
    }
  };

  const handleDownloadImage = async (publicId) => {
    try {
      const res = await api.get(`/customizations/download/${encodeURIComponent(publicId)}`);
      window.open(res.data.downloadUrl, '_blank');
      toast.success('Download link opened');
    } catch {
      toast.error('Failed to generate download URL');
    }
  };

  const updateItemStatus = async (status) => {
    if (!selectedItem) return;
    if (status === 'rejected' && !rejectionReason.trim()) {
      toast.error('Enter a rejection reason');
      return;
    }
    setActionLoading(true);
    try {
      await api.put(
        `/customizations/orders/${selectedItem.orderId}/item/${selectedItem.item._id}/status`,
        { status, rejectionReason: rejectionReason.trim() || undefined }
      );
      toast.success(`Item marked ${status}`);
      setSelectedItem(null);
      fetchCustomOrders();
    } catch {
      toast.error('Status update failed');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border border-subtle bg-surface p-4 flex items-center justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
            CUSTOM PRINT ITEMS · PRODUCTION QUEUE
          </p>
          <p className="text-sm text-ink-secondary">
            Download original unwatermarked customer uploads and verify print specs.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={fetchCustomOrders}>
          Refresh
        </Button>
      </div>

      {loading ? (
        <div className="p-10 text-center font-mono text-xs text-ink-muted">Loading custom orders...</div>
      ) : orders.length === 0 ? (
        <div className="p-10 border border-subtle bg-surface text-center font-mono text-xs text-ink-muted">
          No custom print orders found
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order._id} className="border border-subtle bg-canvas p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-subtle pb-3">
                <div>
                  <p className="font-mono text-xs font-bold">Order #{order.orderNumber}</p>
                  <p className="text-sm font-semibold">{order.customer?.name}</p>
                </div>
                <Badge variant="info">{order.orderStatus}</Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(order.customItems || []).map((item) => (
                  <div key={item._id} className="border border-subtle bg-surface p-3 flex items-center gap-3">
                    {item.customization?.uploadedImageUrl && (
                      <img
                        src={item.customization.uploadedImageUrl}
                        alt={item.productName}
                        className="w-16 h-20 object-cover border border-grid shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-display font-semibold text-sm truncate">{item.productName}</p>
                      <p className="font-mono text-[11px] text-ink-muted">
                        Size: {item.size} · Frame: {item.customization?.frameColor || 'None'}
                      </p>
                      <Badge
                        variant={
                          item.customization?.status === 'approved'
                            ? 'success'
                            : item.customization?.status === 'rejected'
                            ? 'danger'
                            : 'warning'
                        }
                        className="mt-1.5"
                      >
                        {item.customization?.status || 'pending'}
                      </Badge>
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => handleViewDetails(order, item)}>
                      <LuEye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Inspect</span>
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={`Inspect Custom Item — #${selectedItem?.orderInfo?.orderNumber || ''}`}
        maxWidth="max-w-2xl"
      >
        {selectedItem && (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6">
            <div className="sm:col-span-5 border border-grid p-2 bg-surface">
              {selectedItem.item?.customization?.uploadedImageUrl && (
                <img
                  src={selectedItem.item.customization.uploadedImageUrl}
                  alt="Customer upload"
                  className="w-full aspect-[3/4] object-cover"
                />
              )}
              {selectedItem.item?.customization?.uploadedImagePublicId && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleDownloadImage(selectedItem.item.customization.uploadedImagePublicId)}
                  className="w-full mt-2"
                >
                  <LuDownload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download Original</span>
                </Button>
              )}
            </div>
            <div className="sm:col-span-7 space-y-4">
              <div className="text-sm space-y-1">
                <p><strong>Size:</strong> {selectedItem.item?.size}</p>
                <p><strong>Frame:</strong> {selectedItem.item?.customization?.frameColor || 'No Frame'}</p>
                {selectedItem.item?.customization?.textOverlay && (
                  <p><strong>Overlay:</strong> {selectedItem.item.customization.textOverlay}</p>
                )}
              </div>

              <textarea
                rows={2}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Rejection reason (if rejecting)..."
                className="w-full p-3 bg-canvas border border-subtle text-sm rounded-control"
              />

              <div className="flex gap-2">
                <Button variant="primary" loading={actionLoading} onClick={() => updateItemStatus('approved')} className="flex-1">
                  <LuCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Approve</span>
                </Button>
                <Button variant="danger" loading={actionLoading} onClick={() => updateItemStatus('rejected')} className="flex-1">
                  <LuX className="w-4 h-4" aria-hidden="true" />
                  <span>Reject</span>
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
