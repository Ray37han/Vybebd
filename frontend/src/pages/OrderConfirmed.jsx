/**
 * OrderConfirmed – Pipeline Order Success Page
 * Preserves trackPurchase(orderId, products, total) deduplication contract.
 */
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { LuCheck, LuCopy, LuArrowRight, LuMail } from 'react-icons/lu';
import { FaWhatsapp } from 'react-icons/fa';
import { trackPurchase } from '../utils/metaPixel';
import { useMotionSafe } from '../motion';
import SEOHead from '../components/SEOHead';
import RegistrationCrosshair from '../components/ui/RegistrationCrosshair';
import toast from 'react-hot-toast';

const ORDER_STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

function burstConfetti(canvas) {
  const ctx = canvas.getContext('2d');
  const W = (canvas.width = window.innerWidth);
  const H = (canvas.height = window.innerHeight);
  const colors = ['#E10600', '#111111', '#6E6E6A', '#F5F5F4', '#0E7A42'];
  const pieces = Array.from({ length: 90 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H - H,
    r: Math.random() * 5 + 3,
    d: Math.random() * 8 + 2,
    color: colors[Math.floor(Math.random() * colors.length)],
    tilt: Math.random() * 10 - 5,
    tiltAngle: 0,
    tiltAngleInc: Math.random() * 0.1 + 0.04,
  }));

  let frame;
  let tick = 0;

  function draw() {
    ctx.clearRect(0, 0, W, H);
    pieces.forEach((p) => {
      ctx.beginPath();
      ctx.lineWidth = p.r / 2;
      ctx.strokeStyle = p.color;
      ctx.moveTo(p.x + p.tilt + p.r / 4, p.y);
      ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 4);
      ctx.stroke();

      p.tiltAngle += p.tiltAngleInc;
      p.y += (Math.cos(p.d) + 1 + p.r / 2) * 1.5;
      p.tilt = Math.sin(p.tiltAngle) * 15;
    });

    tick++;
    if (tick < 160) frame = requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, W, H);
  }

  draw();
  return () => cancelAnimationFrame(frame);
}

export default function OrderConfirmed() {
  const location = useLocation();
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const { reduced } = useMotionSafe();
  const [copied, setCopied] = useState(false);

  const state = location.state;

  useEffect(() => {
    if (!state?.orderId) {
      navigate('/', { replace: true });
    }
  }, [state, navigate]);

  useEffect(() => {
    if (!canvasRef.current || !state?.orderId || reduced) return;
    return burstConfetti(canvasRef.current);
  }, [state, reduced]);

  // Meta Pixel Purchase event — fires once per orderId
  useEffect(() => {
    if (!state?.orderId) return;
    const products =
      state.products?.length > 0
        ? state.products.map((p) => ({
            productId: p.productId || p.id || '',
            quantity: p.quantity || 1,
            price: p.price || 0,
          }))
        : [
            {
              productId: state.productId || '',
              quantity: state.quantity || 1,
              price: state.total ? Number(state.total) - (state.deliveryCharge || 0) : 0,
            },
          ];
    trackPurchase(state.orderId, products, state.total || 0);
  }, [state]);

  if (!state?.orderId) return null;

  const { orderId, customerName, email, productName, quantity, total, paymentMethod } = state;

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopied(true);
      toast.success('Order ID copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restriction
    }
  };

  return (
    <>
      <SEOHead
        title={`Order Confirmed ${orderId} | VYBE Bangladesh`}
        description="Your VYBE Bangladesh order has been confirmed."
        canonicalPath="/order-confirmed"
        noIndex
      />

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-50"
      />

      <div className="min-h-screen bg-canvas text-ink py-10 sm:py-16 px-4 border-b border-grid">
        <div className="max-w-2xl mx-auto border border-grid bg-surface p-6 sm:p-10 relative shadow-frame">
          <RegistrationCrosshair position="top-left" accent />
          <RegistrationCrosshair position="bottom-right" />

          <div className="flex items-center gap-3 mb-6">
            <span className="w-10 h-10 bg-status-success text-white inline-flex items-center justify-center">
              <LuCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-status-success font-semibold">
                ORDER REGISTERED · PIPELINE CONFIRMED
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                Thank You{customerName ? `, ${customerName}` : ''}
              </h1>
            </div>
          </div>

          {/* Atomic Order ID Box */}
          <div className="p-4 bg-canvas border border-grid flex items-center justify-between gap-4 mb-6">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                Order Reference ID
              </p>
              <p className="font-mono text-lg sm:text-xl font-bold tabular-nums text-ink">
                {orderId}
              </p>
            </div>
            <button
              type="button"
              onClick={copyId}
              className="min-h-[40px] px-3.5 border border-grid hover:bg-ink hover:text-canvas font-mono text-xs uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <LuCopy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copied ? 'Copied' : 'Copy ID'}</span>
            </button>
          </div>

          {email && (
            <div className="px-4 py-3 bg-canvas border border-subtle flex items-center gap-2.5 mb-6 font-mono text-xs text-ink-secondary">
              <LuMail className="w-4 h-4 text-status-success shrink-0" aria-hidden="true" />
              <span>
                Confirmation receipt sent to <span className="text-ink font-semibold">{email}</span> (from confirmation@vybe.bd)
              </span>
            </div>
          )}

          {/* Stepper */}
          <div className="mb-8">
            <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted mb-3">
              Fulfillment Timeline
            </p>
            <div className="grid grid-cols-5 gap-1">
              {ORDER_STEPS.map((step, idx) => (
                <div key={step} className="text-center">
                  <div
                    className={`h-1.5 mb-2 ${idx === 0 ? 'bg-vermilion' : 'bg-subtle'}`}
                  />
                  <span
                    className={`font-mono text-[10px] uppercase tracking-wider ${
                      idx === 0 ? 'text-vermilion font-bold' : 'text-ink-muted'
                    }`}
                  >
                    {step}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Receipt Breakdown */}
          <div className="border-y border-subtle py-4 space-y-2.5 font-mono text-sm mb-8">
            <div className="flex justify-between gap-4">
              <span className="text-ink-muted">Items</span>
              <span className="text-ink text-right">{productName} × {quantity}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-ink-muted">Payment Method</span>
              <span className="text-ink">{paymentMethod}</span>
            </div>
            <div className="flex justify-between gap-4 text-base font-bold pt-2 border-t border-subtle">
              <span>Total Amount</span>
              <span className="tabular-nums">৳{Number(total || 0).toLocaleString('en-BD')}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              to="/products"
              className="min-h-[48px] px-5 bg-vermilion text-white hover:bg-vermilion-hover font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center justify-center gap-2 rounded-control"
            >
              <span>Continue Shopping</span>
              <LuArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <a
              href={`https://wa.me/8801410809138?text=${encodeURIComponent(
                `Hi VYBE, checking on my order ${orderId}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-5 border border-grid bg-canvas hover:bg-ink hover:text-canvas font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <FaWhatsapp className="w-4 h-4" aria-hidden="true" />
              <span>WhatsApp Support</span>
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
