import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LuUpload,
  LuCheck,
  LuTriangleAlert,
  LuSparkles,
  LuShoppingBag,
  LuZap,
  LuMessageCircle,
  LuImage,
} from 'react-icons/lu';
import { FaWhatsapp } from 'react-icons/fa';
import api from '../api';
import { useCartStore } from '../store';
import { useMotionSafe } from '../motion';
import SEOHead from '../components/SEOHead';
import Button from '../components/ui/Button';
import RegistrationCrosshair from '../components/ui/RegistrationCrosshair';
import toast from 'react-hot-toast';

const CUSTOM_SIZES = [
  { name: 'A5', dims: '5.8 × 8.3 in', price: 249, recPx: 1200 },
  { name: 'A4', dims: '8.3 × 11.7 in', price: 349, recPx: 1800 },
  { name: 'A3', dims: '11.7 × 16.5 in', price: 549, recPx: 2400 },
];

const FRAME_BEZELS = [
  { id: 'No Frame', label: 'No Frame', price: 0, borderClass: 'border border-grid/25 p-0', swatch: 'transparent' },
  { id: 'Black', label: 'Black Frame', price: 250, borderClass: 'border-[12px] border-[#111111] p-3 bg-white', swatch: '#111111' },
  { id: 'White', label: 'White Frame', price: 250, borderClass: 'border-[12px] border-[#EFECE6] p-3 bg-white', swatch: '#EFECE6' },
  { id: 'Woody', label: 'Woody Oak', price: 300, borderClass: 'border-[12px] border-[#8B5E3C] p-3 bg-[#FAF8F4]', swatch: '#8B5E3C' },
];

const CUSTOM_FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'How do custom posters work at VYBE Bangladesh?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Upload your high-resolution artwork or photo in our Custom Studio, choose size (A5–A3) and frame color (Black, White, Woody, or Unframed), and order directly for 64-district delivery.',
      },
    },
    {
      '@type': 'Question',
      name: 'What paper quality is used for custom prints?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Every custom print uses 300 GSM acid-free archival matte stock with fade-resistant pigment inks and rigid protective packaging.',
      },
    },
  ],
};

export default function Customize() {
  const navigate = useNavigate();
  const addItem = useCartStore((s) => s.addItem);
  const { allow3D } = useMotionSafe();

  const fileInputRef = useRef(null);
  const stageRef = useRef(null);

  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadedMeta, setUploadedMeta] = useState(null);
  const [imgDims, setImgDims] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [selectedSize, setSelectedSize] = useState(CUSTOM_SIZES[2]); // A3 default
  const [selectedFrame, setSelectedFrame] = useState(FRAME_BEZELS[1]); // Black default
  const [textOverlay, setTextOverlay] = useState('');
  const [instructions, setInstructions] = useState('');
  const [wallLight, setWallLight] = useState(85);

  const totalPrice = selectedSize.price + selectedFrame.price;

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (JPG, PNG, WebP)');
      return;
    }

    const localObjUrl = URL.createObjectURL(file);
    setPreviewUrl(localObjUrl);

    const probe = new Image();
    probe.onload = () => {
      setImgDims({ width: probe.naturalWidth, height: probe.naturalHeight });
    };
    probe.src = localObjUrl;

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.post('/customizations/upload-image', fd);
      if (res.data?.success) {
        setUploadedMeta({
          url: res.data.url,
          publicId: res.data.publicId,
          width: res.data.width,
          height: res.data.height,
        });
        setImgDims({ width: res.data.width, height: res.data.height });
        toast.success('Artwork uploaded to studio');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed — try a higher-res file (min 300×300px)');
      setUploadedMeta(null);
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  };

  const dpiStatus = (() => {
    if (!imgDims) return null;
    const maxDim = Math.max(imgDims.width, imgDims.height);
    if (maxDim >= selectedSize.recPx) {
      return { label: 'ARCHIVAL PRINT READY', variant: 'text-status-success', ok: true };
    }
    if (maxDim >= 800) {
      return { label: 'GOOD QUALITY (UPSCALED SAFELY)', variant: 'text-status-warning', ok: true };
    }
    return { label: 'LOW RESOLUTION — SMALLER SIZE ADVISED', variant: 'text-status-danger', ok: false };
  })();

  const buildCustomProductItem = () => {
    const finalImg = uploadedMeta?.url || previewUrl;
    return {
      product: {
        _id: `custom_${Date.now()}`,
        name: `Custom Print — ${selectedSize.name} (${selectedFrame.label})`,
        category: 'custom',
        productType: 'poster',
        basePrice: totalPrice,
        images: finalImg ? [{ url: finalImg, urls: { thumbnail: finalImg, medium: finalImg, large: finalImg } }] : [],
        sizes: [{ name: selectedSize.name, tier: 'Standard', price: totalPrice }],
      },
      size: selectedSize.name,
      tier: 'Standard',
      frame: selectedFrame.id,
      quantity: 1,
      customization: {
        uploadedImageUrl: uploadedMeta?.url || finalImg,
        uploadedImagePublicId: uploadedMeta?.publicId || '',
        textOverlay: textOverlay.trim(),
        frameColor: selectedFrame.id,
        adminInstructions: instructions.trim(),
        status: 'pending',
      },
    };
  };

  const handleAddToBag = () => {
    if (uploading) {
      toast.error('Please wait for image upload to finish');
      return;
    }
    if (!uploadedMeta?.url) {
      toast.error('Upload your artwork first');
      return;
    }
    addItem(buildCustomProductItem());
    toast.success('Custom poster added to bag');
    navigate('/cart');
  };

  const handleDirectOrder = () => {
    if (uploading) {
      toast.error('Please wait for image upload to finish');
      return;
    }
    if (!uploadedMeta?.url) {
      toast.error('Upload your artwork first');
      return;
    }
    const qs = new URLSearchParams({
      isCustom: '1',
      productId: uploadedMeta.publicId || 'custom-studio',
      name: `Custom Poster – ${selectedSize.name} (${selectedFrame.label})${textOverlay ? ` [${textOverlay.slice(0, 24)}]` : ''}`,
      price: String(totalPrice),
      qty: '1',
      size: selectedSize.name,
      frame: selectedFrame.id,
      image: uploadedMeta.url,
    });
    if (uploadedMeta.publicId) qs.set('publicId', uploadedMeta.publicId);
    if (textOverlay.trim()) qs.set('textOverlay', textOverlay.trim());
    if (instructions.trim()) qs.set('instructions', instructions.trim());
    navigate(`/quick-checkout?${qs.toString()}`);
  };

  const handleStageMove = (e) => {
    if (!allow3D || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    stageRef.current.style.setProperty('--c-rx', `${(-y * 8).toFixed(2)}deg`);
    stageRef.current.style.setProperty('--c-ry', `${(x * 8).toFixed(2)}deg`);
  };

  return (
    <>
      <SEOHead
        title="Custom Posters Studio Bangladesh — Upload & Frame Your Art | VYBE"
        description="Design custom 300 GSM archival posters & framed wall art in Bangladesh. Upload your photo, preview in Black/White/Woody frames & order nationwide."
        canonicalPath="/customize"
        jsonLd={[CUSTOM_FAQ_SCHEMA]}
      />

      <div className="min-h-screen bg-canvas text-ink border-b border-grid">
        <div className="max-w-rail mx-auto border-x border-subtle">
          <div className="p-6 sm:p-10 border-b border-grid bg-surface relative">
            <RegistrationCrosshair position="top-left" accent />
            <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-2">
              CUSTOM PRINT STUDIO · 300 GSM ARCHIVAL
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-ink">
              Upload, Frame &amp; Preview in Real Time
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left 60%: 3-Plane Interactive Framing Stage */}
            <div
              className="lg:col-span-7 p-6 sm:p-10 border-b lg:border-b-0 lg:border-r border-subtle flex flex-col justify-between gap-6 transition-colors"
              style={{
                backgroundColor: `rgba(245, 245, 244, ${wallLight / 100})`,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
                  LIVE 3D STAGE · {selectedSize.name} ({selectedSize.dims})
                </span>
                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <label htmlFor="studio-wall-light" className="text-ink-muted uppercase">
                    Room Light
                  </label>
                  <input
                    id="studio-wall-light"
                    type="range"
                    min="20"
                    max="100"
                    value={wallLight}
                    onChange={(e) => setWallLight(Number(e.target.value))}
                    className="w-24 accent-[#E10600] cursor-pointer"
                  />
                </div>
              </div>

              {/* 3D Tiltable Custom Poster Frame */}
              <div
                ref={stageRef}
                onPointerMove={handleStageMove}
                onPointerLeave={() => {
                  if (stageRef.current) {
                    stageRef.current.style.setProperty('--c-rx', '0deg');
                    stageRef.current.style.setProperty('--c-ry', '0deg');
                  }
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                style={{ '--c-rx': '0deg', '--c-ry': '0deg' }}
                className="py-6 flex items-center justify-center perspective-1400"
              >
                <div
                  className="relative w-full max-w-[380px] aspect-[3/4] shadow-frame transition-transform duration-200 ease-expo-out"
                  style={
                    allow3D
                      ? { transform: 'rotateX(var(--c-rx)) rotateY(var(--c-ry))' }
                      : undefined
                  }
                >
                  <div className={`absolute inset-0 overflow-hidden flex ${selectedFrame.borderClass}`}>
                    <div className="relative flex-1 min-w-0 min-h-0 bg-surface border border-subtle overflow-hidden flex items-center justify-center">
                      {previewUrl ? (
                        <>
                          <img
                            src={previewUrl}
                            alt="Custom poster preview"
                            className="absolute inset-0 block w-full h-full object-cover"
                          />
                          {textOverlay.trim() && (
                            <div className="absolute bottom-4 left-4 right-4 bg-black/75 text-white px-3 py-2 text-center font-display text-sm tracking-wide">
                              {textOverlay}
                            </div>
                          )}
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="p-8 text-center flex flex-col items-center gap-3 cursor-pointer hover:bg-muted-bg/50 w-full h-full justify-center transition-colors"
                        >
                          <LuImage className="w-10 h-10 text-vermilion" aria-hidden="true" />
                          <span className="font-display text-lg font-bold text-ink">
                            Drop Artwork or Click to Upload
                          </span>
                          <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                            JPG · PNG · WEBP · MIN 300×300PX
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Resolution / DPI Telemetry */}
              <div className="border-t border-subtle pt-4 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                {imgDims ? (
                  <span className="tabular-nums text-ink-secondary">
                    DIMENSIONS: {imgDims.width} × {imgDims.height}px
                  </span>
                ) : (
                  <span className="text-ink-muted">NO ARTWORK LOADED YET</span>
                )}
                {dpiStatus && (
                  <span className={`font-semibold inline-flex items-center gap-1.5 ${dpiStatus.variant}`}>
                    {dpiStatus.ok ? (
                      <LuCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <LuTriangleAlert className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{dpiStatus.label}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Right 40%: Controls & Ordering */}
            <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 space-y-6 bg-canvas">
              {/* Upload Action */}
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFile(e.target.files?.[0])}
                />
                <Button
                  variant="secondary"
                  loading={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full"
                >
                  <LuUpload className="w-4 h-4" aria-hidden="true" />
                  <span>{previewUrl ? 'Replace Artwork File' : 'Select Artwork Image'}</span>
                </Button>
              </div>

              {/* Size Matrix */}
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted mb-2">
                  1. Format &amp; Scale
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 gap-2">
                  {CUSTOM_SIZES.map((sz) => {
                    const active = selectedSize.name === sz.name;
                    return (
                      <button
                        key={sz.name}
                        type="button"
                        onClick={() => setSelectedSize(sz)}
                        className={`p-2.5 border text-left rounded-control cursor-pointer transition-colors ${
                          active
                            ? 'bg-vermilion text-white border-vermilion'
                            : 'bg-surface text-ink border-subtle hover:border-grid'
                        }`}
                      >
                        <span className="block font-mono text-xs font-bold">{sz.name}</span>
                        <span className={`block font-mono text-[11px] tabular-nums ${active ? 'text-white/90' : 'text-ink-muted'}`}>
                          ৳{sz.price}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Frame Selector */}
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted mb-2">
                  2. Frame Bezel
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {FRAME_BEZELS.map((frame) => {
                    const active = selectedFrame.id === frame.id;
                    return (
                      <button
                        key={frame.id}
                        type="button"
                        onClick={() => setSelectedFrame(frame)}
                        className={`p-3 border text-left rounded-control cursor-pointer transition-colors flex items-center justify-between ${
                          active
                            ? 'bg-ink text-canvas border-ink'
                            : 'bg-surface text-ink border-subtle hover:border-grid'
                        }`}
                      >
                        <span className="flex items-center gap-2 font-mono text-xs">
                          <span
                            className="w-3 h-3 border border-grid/50 shrink-0"
                            style={{ backgroundColor: frame.swatch }}
                            aria-hidden="true"
                          />
                          <span>{frame.label}</span>
                        </span>
                        <span className="font-mono text-[11px] tabular-nums opacity-80">
                          {frame.price ? `+৳${frame.price}` : '৳0'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Caption & Instructions */}
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="custom-text-overlay"
                    className="block font-mono text-[11px] uppercase tracking-widest text-ink-muted mb-1.5"
                  >
                    Caption / Text Overlay (Optional)
                  </label>
                  <input
                    id="custom-text-overlay"
                    type="text"
                    maxLength={80}
                    value={textOverlay}
                    onChange={(e) => setTextOverlay(e.target.value)}
                    placeholder="e.g. Dhaka · 23.8103° N"
                    className="w-full min-h-[44px] px-3.5 bg-canvas border border-subtle text-sm rounded-control"
                  />
                </div>

                <div>
                  <label
                    htmlFor="custom-instructions"
                    className="block font-mono text-[11px] uppercase tracking-widest text-ink-muted mb-1.5"
                  >
                    Print Technician Notes (Optional)
                  </label>
                  <textarea
                    id="custom-instructions"
                    rows={2}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="White border margin, color boost, cropping notes..."
                    className="w-full p-3 bg-canvas border border-subtle text-sm rounded-control resize-none"
                  />
                </div>
              </div>

              {/* Total & CTAs */}
              <div className="border-t border-subtle pt-4 space-y-3">
                <div className="flex items-baseline justify-between font-mono">
                  <span className="text-xs uppercase tracking-wider text-ink-muted">
                    Total Print &amp; Frame
                  </span>
                  <span className="text-2xl font-bold tabular-nums text-ink">
                    ৳{totalPrice.toLocaleString('en-BD')}
                  </span>
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  disabled={uploading}
                  onClick={handleDirectOrder}
                  className="w-full"
                >
                  <LuZap className="w-4 h-4" aria-hidden="true" />
                  <span>Order Custom Print Now</span>
                </Button>

                <Button
                  variant="secondary"
                  size="lg"
                  disabled={uploading}
                  onClick={handleAddToBag}
                  className="w-full"
                >
                  <LuShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span>Add to Bag</span>
                </Button>

                <a
                  href={`https://wa.me/8801410809138?text=${encodeURIComponent(
                    `Hi VYBE! I need more details about a custom ${selectedSize.name} (${selectedFrame.label}) poster order.${
                      textOverlay.trim() ? ` Text note: "${textOverlay.trim()}"` : ''
                    }`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[44px] px-4 border border-grid bg-surface hover:bg-ink hover:text-canvas inline-flex items-center justify-center gap-2 font-mono text-xs uppercase tracking-wider font-semibold text-ink transition-colors"
                >
                  <FaWhatsapp className="w-4 h-4 text-status-success shrink-0" aria-hidden="true" />
                  <span>For more details, contact our WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
