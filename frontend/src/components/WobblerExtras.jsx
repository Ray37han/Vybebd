import { useState } from 'react';
import { LuSun, LuZap, LuChevronDown, LuVolumeX, LuBatteryCharging } from 'react-icons/lu';

const SPECS = [
  { label: 'Power Source', value: 'Integrated Solar Cell (Zero Batteries)' },
  { label: 'Motion Engine', value: 'Silent Magnetic Pendulum Actuator' },
  { label: 'Chassis Material', value: 'Weighted Matte ABS Composite' },
  { label: 'Activation Light', value: 'Window Sunlight or Desk Lamp (>=150 Lux)' },
];

const EXTRA_FAQ = [
  {
    q: 'Does it work indoors under a study lamp?',
    a: 'Yes. Any standard LED desk lamp or window daylight triggers smooth continuous motion.',
  },
  {
    q: 'Does the motor make ticking noise?',
    a: 'No. The magnetic drive operates silently so it stays distraction-free on study and work desks.',
  },
];

export default function WobblerExtras() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border border-subtle bg-surface p-6">
        <div className="flex items-start gap-3">
          <LuSun className="w-5 h-5 text-vermilion shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-mono text-xs font-semibold uppercase text-ink">100% Solar Driven</p>
            <p className="text-xs text-ink-secondary mt-1">Converts indoor or window light directly into movement.</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <LuBatteryCharging className="w-5 h-5 text-vermilion shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-mono text-xs font-semibold uppercase text-ink">Zero Charging</p>
            <p className="text-xs text-ink-secondary mt-1">Never requires AA batteries or USB cables.</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <LuVolumeX className="w-5 h-5 text-vermilion shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-mono text-xs font-semibold uppercase text-ink">Silent Motion</p>
            <p className="text-xs text-ink-secondary mt-1">Engineered for quiet workspaces and reading tables.</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border border-subtle bg-canvas p-6">
          <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-4 flex items-center gap-1.5">
            <LuZap className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Technical Specifications</span>
          </p>
          <dl className="divide-y divide-subtle">
            {SPECS.map((s) => (
              <div key={s.label} className="py-3 flex items-center justify-between gap-4 text-sm">
                <dt className="font-mono text-xs uppercase tracking-wider text-ink-muted">{s.label}</dt>
                <dd className="font-medium text-ink text-right">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="border border-subtle bg-canvas p-6">
          <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-4">
            Common Questions
          </p>
          <div className="divide-y divide-subtle">
            {EXTRA_FAQ.map((item, idx) => {
              const open = openIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenIdx(open ? -1 : idx)}
                    className="w-full py-3.5 flex items-center justify-between text-left font-semibold text-sm text-ink cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <LuChevronDown
                      className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  {open && <p className="pb-3.5 text-sm text-ink-secondary">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
