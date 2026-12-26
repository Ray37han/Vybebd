import { Link } from 'react-router-dom';
import { LuArrowUpRight, LuTruck, LuShieldCheck, LuMessageCircle } from 'react-icons/lu';
import { FaFacebook, FaInstagram, FaWhatsapp } from 'react-icons/fa';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-surface text-ink border-t border-grid pb-20 md:pb-0">
      <div className="max-w-rail mx-auto border-x border-subtle">
        {/* Top Swiss Ledger Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 border-b border-subtle">
          {/* Brand Manifesto */}
          <div className="md:col-span-4 p-6 md:p-8 border-b md:border-b-0 md:border-r border-subtle flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                <span className="w-7 h-7 bg-ink text-canvas font-display font-bold text-sm inline-flex items-center justify-center">
                  V
                </span>
                <span className="font-display font-bold text-xl tracking-tight">VYBE</span>
              </div>
              <p className="text-sm text-ink-secondary max-w-sm leading-relaxed">
                Swiss architectural precision meets archival wall art in Bangladesh. 300 GSM matte
                pigment prints, custom framing, and zero-battery Solar Wobbler kinetic decor.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="https://www.instagram.com/vybe.bd/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="VYBE Instagram"
                className="min-w-[44px] min-h-[44px] border border-subtle bg-canvas hover:border-grid inline-flex items-center justify-center text-ink transition-colors"
              >
                <FaInstagram className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href="https://www.facebook.com/profile.php?id=61580594942475"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="VYBE Facebook"
                className="min-w-[44px] min-h-[44px] border border-subtle bg-canvas hover:border-grid inline-flex items-center justify-center text-ink transition-colors"
              >
                <FaFacebook className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href="https://wa.me/8801410809138"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="VYBE WhatsApp Support"
                className="min-h-[44px] px-3.5 border border-grid bg-ink text-canvas hover:bg-vermilion hover:border-vermilion inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider transition-colors"
              >
                <FaWhatsapp className="w-4 h-4" aria-hidden="true" />
                <span>WhatsApp Support</span>
              </a>
            </div>
          </div>

          {/* Collections */}
          <div className="md:col-span-3 p-6 md:p-8 border-b md:border-b-0 md:border-r border-subtle">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-vermilion mb-4">
              Collections
            </h2>
            <ul className="space-y-1">
              {[
                { label: 'All Posters', to: '/products' },
                { label: 'Anime Archive', to: '/products?category=anime' },
                { label: 'Football & F1', to: '/products?category=football' },
                { label: 'Cat Posters', to: '/products?category=cat-posters' },
                { label: 'Hyper Beast', to: '/products?category=hyper-beast' },
                { label: 'Custom Studio', to: '/customize' },
                { label: 'Solar Wobbler', to: '/solar-wobbler' },
                { label: 'Home Decor', to: '/home-decor' },
              ].map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="py-1.5 text-sm text-ink-secondary hover:text-ink inline-flex items-center gap-1 transition-colors"
                  >
                    <span>{item.label}</span>
                    <LuArrowUpRight className="w-3 h-3 text-ink-muted" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Client Support & Policies */}
          <div className="md:col-span-2 p-6 md:p-8 border-b md:border-b-0 md:border-r border-subtle">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-vermilion mb-4">
              Support
            </h2>
            <ul className="space-y-1">
              {[
                { label: 'Track My Order', to: '/my-orders' },
                { label: 'Shopping Bag', to: '/cart' },
                { label: 'Account', to: '/account' },
                { label: 'Privacy Policy', to: '/privacy-policy' },
                { label: 'Terms of Service', to: '/terms-of-service' },
              ].map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="py-1.5 text-sm text-ink-secondary hover:text-ink inline-block transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href="mailto:support@vybe.bd"
                  className="py-1.5 text-sm text-ink-secondary hover:text-ink inline-block transition-colors"
                >
                  support@vybe.bd
                </a>
              </li>
            </ul>
          </div>

          {/* Fulfillment & Payment */}
          <div className="md:col-span-3 p-6 md:p-8 flex flex-col justify-between gap-5">
            <div>
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-vermilion mb-4">
                Bangladesh Fulfillment
              </h2>
              <div className="space-y-2.5 text-sm text-ink-secondary">
                <p className="flex items-center gap-2">
                  <LuTruck className="w-4 h-4 text-ink shrink-0" aria-hidden="true" />
                  <span className="font-mono text-xs tabular-nums">
                    Dhaka ৳100 · Outside Dhaka ৳140
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <LuShieldCheck className="w-4 h-4 text-ink shrink-0" aria-hidden="true" />
                  <span className="text-xs">Rigid protective tube & board packaging</span>
                </p>
                <p className="flex items-center gap-2">
                  <LuMessageCircle className="w-4 h-4 text-ink shrink-0" aria-hidden="true" />
                  <span className="text-xs">64 Districts via Pathao, Steadfast, RedX</span>
                </p>
              </div>
            </div>

            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted mb-2">
                Accepted Payments
              </p>
              <div className="flex flex-wrap gap-1.5">
                <span className="px-2.5 py-1 bg-canvas border border-grid font-mono text-[11px] font-semibold uppercase tracking-wider">
                  Cash on Delivery
                </span>
                <span className="px-2.5 py-1 bg-canvas border border-grid font-mono text-[11px] font-semibold uppercase tracking-wider">
                  bKash
                </span>
                <span className="px-2.5 py-1 bg-canvas border border-grid font-mono text-[11px] font-semibold uppercase tracking-wider">
                  Nagad
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="px-6 md:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-mono text-ink-muted">
          <span>© {year} VYBE BANGLADESH · VYBE.BD</span>
          <span>ALL PRINTS ARCHIVAL 300 GSM MATTE · BDT</span>
        </div>
      </div>
    </footer>
  );
}
