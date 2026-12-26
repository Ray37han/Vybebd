import SEOHead from '../components/SEOHead';

export default function PrivacyPolicy() {
  return (
    <>
      <SEOHead
        title="Privacy Policy | VYBE — vybe.bd"
        description="How VYBE Bangladesh collects, uses, and protects your order and account information."
        canonicalPath="/privacy-policy"
      />

      <div className="min-h-screen bg-canvas text-ink border-b border-grid">
        <div className="max-w-rail mx-auto border-x border-subtle">
          <div className="p-6 sm:p-12 border-b border-grid bg-surface">
            <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-2">
              LEGAL · DATA GOVERNANCE
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
              Privacy Policy
            </h1>
            <p className="font-mono text-xs text-ink-muted mt-2">LAST UPDATED: MARCH 2026</p>
          </div>

          <div className="p-6 sm:p-12 max-w-3xl space-y-6 text-ink-secondary leading-relaxed">
            <p>
              Welcome to VYBE (<strong>vybe.bd</strong>). This policy outlines how we collect,
              process, and safeguard information when you browse our catalog or place an order across
              Bangladesh.
            </p>
            <section className="space-y-2">
              <h2 className="font-display text-xl font-bold text-ink">1. Information We Collect</h2>
              <p>
                We collect delivery contact details (name, Bangladeshi phone number, district,
                street address), optional email addresses, payment verification references (bKash/Nagad
                Transaction IDs), and artwork files uploaded through Custom Studio.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl font-bold text-ink">2. How We Use Information</h2>
              <p>
                Data is strictly used to print, frame, dispatch orders via our courier partners
                (Pathao, Steadfast, RedX), confirm deliveries by phone/WhatsApp, and maintain order
                records.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl font-bold text-ink">3. Data Protection &amp; Contact</h2>
              <p>
                We never sell customer data to third parties. For data inquiries or deletion requests,
                contact VYBE support at{' '}
                <a
                  href="mailto:support@vybe.bd"
                  className="underline text-ink hover:text-vermilion"
                >
                  support@vybe.bd
                </a>
                , via WhatsApp (+880 1410-809138), or Instagram (@vybe.bd).
              </p>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
