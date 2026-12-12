import { LuTruck, LuShieldCheck, LuLayers, LuCreditCard } from 'react-icons/lu';

const GUARANTEES = [
  {
    code: '01',
    icon: LuLayers,
    title: '300 GSM Archival Stock',
    desc: 'Heavyweight pigment matte paper engineered for deep blacks and zero wall glare.',
  },
  {
    code: '02',
    icon: LuTruck,
    title: '64-District Delivery',
    desc: '৳100 inside Dhaka · ৳140 nationwide via Pathao, Steadfast, and RedX.',
  },
  {
    code: '03',
    icon: LuShieldCheck,
    title: 'Rigid Tube & Board Armor',
    desc: 'Every poster ships crease-proof in reinforced packaging with transit replacement.',
  },
  {
    code: '04',
    icon: LuCreditCard,
    title: 'COD · bKash · Nagad',
    desc: 'Pay cash at your doorstep or settle instantly with verified mobile wallets.',
  },
];

export default function TrustBadges() {
  return (
    <section className="bg-surface border-b border-grid" aria-label="Fulfillment guarantees">
      <div className="max-w-rail mx-auto border-x border-subtle grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-subtle">
        {GUARANTEES.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.code} className="p-6 sm:p-8 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <Icon className="w-5 h-5 text-vermilion" aria-hidden="true" />
                <span className="font-mono text-xs text-ink-muted tabular-nums">{item.code}</span>
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-ink mb-1.5">{item.title}</h3>
                <p className="text-sm text-ink-secondary leading-relaxed">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
