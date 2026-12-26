import SEOHead from '../components/SEOHead';

export default function TermsOfService() {
  return (
    <>
      <SEOHead
        title="Terms of Service | VYBE — vybe.bd"
        description="Terms and conditions governing orders, custom prints, and nationwide delivery at vybe.bd."
        canonicalPath="/terms-of-service"
      />

      <div className="min-h-screen bg-canvas text-ink border-b border-grid">
        <div className="max-w-rail mx-auto border-x border-subtle">
          <div className="p-6 sm:p-12 border-b border-grid bg-surface">
            <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-2">
              LEGAL · STORE TERMS
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
              Terms of Service
            </h1>
            <p className="font-mono text-xs text-ink-muted mt-2">LAST UPDATED: MARCH 2026</p>
          </div>

          <div className="p-6 sm:p-12 max-w-3xl space-y-6 text-ink-secondary leading-relaxed">
            <p>
              By accessing or placing an order on <strong>vybe.bd</strong>, you agree to the
              operational terms below.
            </p>
            <section className="space-y-2">
              <h2 className="font-display text-xl font-bold text-ink">1. Orders &amp; Verification</h2>
              <p>
                Orders placed via Express Checkout are verified via phone or WhatsApp before studio
                dispatch. Delivery charges apply per destination (Dhaka ৳100, Outside Dhaka ৳140).
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl font-bold text-ink">2. Custom Print Guidelines</h2>
              <p>
                Customers uploading artwork in Custom Studio confirm they hold rights to print the
                submitted file. VYBE reserves the right to reject low-resolution or prohibited
                uploads prior to printing.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl font-bold text-ink">3. Transit Damage Replacement</h2>
              <p>
                Every print ships in rigid protective packaging. If an order arrives damaged in
                transit, share unboxing photos within 24 hours via WhatsApp or email{' '}
                <a
                  href="mailto:support@vybe.bd"
                  className="underline text-ink hover:text-vermilion"
                >
                  support@vybe.bd
                </a>{' '}
                for free replacement.
              </p>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
