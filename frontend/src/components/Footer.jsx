import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaFacebook, FaInstagram, FaWhatsapp } from 'react-icons/fa';
import { FiTruck, FiPhone, FiShield } from 'react-icons/fi';

/**
 * Footer — VYBE 2.0
 * 4 columns: Shop / Support / VYBE / Payment & Delivery
 * No newsletter form (single newsletter section is on homepage before footer).
 */

export default function Footer() {
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    const applyTheme = () => {
      const saved = localStorage.getItem('theme');
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      setDarkMode(saved ? saved === 'dark' : prefersDark);
    };
    applyTheme();
    window.addEventListener('storage', applyTheme);
    window.addEventListener('themeChange', applyTheme);
    return () => {
      window.removeEventListener('storage', applyTheme);
      window.removeEventListener('themeChange', applyTheme);
    };
  }, []);

  const dk = darkMode;
  const bg   = dk ? '#0B0B10' : '#F4F4F5';
  const text  = dk ? '#C4C0D2' : '#4B5563';
  const head  = dk ? '#F0EDE8' : '#0B0B10';
  const accentHead = dk ? '#A78BFA' : '#6D28D9';
  const divBorder = dk ? 'border-white/[0.06]' : 'border-black/[0.06]';
  const linkHover = dk ? 'hover:text-white' : 'hover:text-[#0B0B10]';

  return (
    <footer style={{ backgroundColor: bg }} className={`transition-colors duration-300 pt-14 pb-10`}>
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-12">

          {/* ── Column 1: Shop ── */}
          <div>
            <h2 className="text-[11px] font-bold uppercase tracking-widest mb-5" style={{ color: accentHead }}>Shop</h2>
            <ul className="space-y-0.5">
              {[
                { label: 'All Posters',     to: '/products' },
                { label: 'Cat Posters',     to: '/products?category=cat-posters' },
                { label: 'Hyper Beast',     to: '/products?category=hyper-beast' },
                { label: 'Custom Posters',  to: '/customize' },
                { label: 'Home Decor',      to: '/home-decor' },
                { label: 'Solar Wobbler',   to: '/solar-wobbler' },
                { label: 'Bundles',         to: '/products?tag=bundle' },
                { label: 'New Arrivals',    to: '/products?sort=newest' },
              ].map(l => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className={`block py-2 min-h-[44px] text-[14px] transition-colors ${linkHover}`}
                    style={{ color: text }}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* ── Column 2: Support ── */}
          <div>
            <h2 className="text-[11px] font-bold uppercase tracking-widest mb-5" style={{ color: accentHead }}>Support</h2>
            <ul className="space-y-0.5">
              {[
                { label: 'Track My Order',     to: '/my-orders' },
                { label: 'Shipping Info',       to: '/shipping' },
                { label: 'Returns & Exchange',  to: '/returns' },
                { label: 'FAQ',                 to: '/faq' },
                { label: 'Privacy Policy',      to: '/privacy-policy' },
                { label: 'Terms of Service',    to: '/terms-of-service' },
              ].map(l => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className={`block py-2 min-h-[44px] text-[14px] transition-colors ${linkHover}`}
                    style={{ color: text }}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* ── Column 3: VYBE ── */}
          <div>
            <h2 className="text-[11px] font-bold uppercase tracking-widest mb-5" style={{ color: accentHead }}>VYBE</h2>
            {/* Brand blurb */}
            <p className="text-[13px] leading-relaxed mb-6" style={{ color: text }}>
              Premium wall art for what you&apos;re into. Sports, anime, gaming, custom prints — made in Bangladesh.
            </p>
            {/* Socials */}
            <div className="flex gap-3">
              {[
                { href: 'https://www.facebook.com/profile.php?id=61580594942475', icon: <FaFacebook className="w-4 h-4" />, label: 'Facebook' },
                { href: 'https://www.instagram.com/vybe.bd/', icon: <FaInstagram className="w-4 h-4" />, label: 'Instagram' },
                { href: 'https://wa.me/8801410809138', icon: <FaWhatsapp className="w-4 h-4" />, label: 'WhatsApp' },
              ].map(s => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className={`inline-flex items-center justify-center w-11 h-11 rounded-full border transition-colors ${
                    dk
                      ? 'border-white/15 text-[#C4C0D2] hover:text-white hover:border-white/30 hover:bg-white/[0.06]'
                      : 'border-black/15 text-[#4B5563] hover:text-[#0B0B10] hover:border-black/25 hover:bg-black/[0.04]'
                  }`}
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          {/* ── Column 4: Payment & Delivery ── */}
          <div>
            <h2 className="text-[11px] font-bold uppercase tracking-widest mb-5" style={{ color: accentHead }}>Payment &amp; Delivery</h2>

            {/* Payment methods */}
            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#E2136E] text-white leading-none">bKash</span>
                <span className="text-[13px]" style={{ color: text }}>Accepted</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#F7941D] text-gray-950 leading-none">Nagad</span>
                <span className="text-[13px]" style={{ color: text }}>Accepted</span>
              </div>
              <div className="flex items-center gap-2.5">
                <FiShield className="w-4 h-4 flex-shrink-0" style={{ color: accentHead }} />
                <span className="text-[13px]" style={{ color: text }}>Cash on Delivery</span>
              </div>
            </div>

            {/* Delivery info */}
            <div className={`p-3.5 rounded-xl border text-[12px] space-y-1.5 ${dk ? 'border-white/[0.06] bg-white/[0.03]' : 'border-black/[0.06] bg-black/[0.02]'}`}>
              <div className="flex items-center gap-2 font-semibold" style={{ color: head }}>
                <FiTruck className="w-3.5 h-3.5" style={{ color: accentHead }} />
                Delivery Charges
              </div>
              <p style={{ color: text }}>Inside Dhaka — <strong style={{ color: head }}>৳100</strong></p>
              <p style={{ color: text }}>Outside Dhaka — <strong style={{ color: head }}>৳140</strong></p>
            </div>

            {/* Contact */}
            <a
              href="https://wa.me/8801410809138"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 min-h-[44px] inline-flex items-center gap-2 text-[13px] transition-colors hover:text-[#A78BFA]"
              style={{ color: text }}
            >
              <FiPhone className="w-3.5 h-3.5" />
              WhatsApp Support
            </a>
          </div>
        </div>

        {/* ── Bottom bar ── */}
        <div className={`pt-8 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] ${divBorder}`} style={{ color: text }}>
          <p>© {new Date().getFullYear()} VYBE. All rights reserved. Made with ♥ in Bangladesh.</p>
          <p>
            Made by{' '}
            <a
              href="https://www.linkedin.com/in/rakibul-hasan-rayhan/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block py-2 transition-colors hover:text-[#A78BFA] underline underline-offset-2"
            >
              Rakibul Hasan Rayhan
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
