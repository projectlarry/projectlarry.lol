import { useState } from 'react';

const DEFAULT_METHODS = [
  { name: 'CashApp', icon: 'https://media.db.com/images/public/6a549286fe10d0f8e00f032d/130d58b47_Vector.png' },
  { name: 'Robux', icon: 'https://media.db.com/images/public/6a549286fe10d0f8e00f032d/809216a90_icons8-robux-100.png' }
];

const MAX_FRAMES = 50;

function PriceRange({ low, high, unit }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-2xl font-semibold text-[#F5F5F7]">${low}</span>
      <span className="text-sm text-[#8E8E93]">-</span>
      <span className="text-2xl font-semibold text-[#F5F5F7]">${high}</span>
      <span className="text-xs text-[#8E8E93] ml-1">{unit}</span>
    </div>
  );
}

const stepButton = 'flex h-6 w-6 items-center justify-center rounded-md text-[#8E8E93] transition-colors hover:bg-[#1C1C1E] hover:text-[#F5F5F7] disabled:pointer-events-none disabled:opacity-40';

export default function PricingPanel({ content }) {
  const min = content?.pricing_custom_min ?? 20;
  const max = content?.pricing_custom_max ?? 60;
  const imported = content?.pricing_imported ?? 15;
  const methods = content?.payment_methods?.length ? content.payment_methods : DEFAULT_METHODS;
  const [frames, setFrames] = useState(1);

  return (
    <div className="mt-8 space-y-6">
      {/* Custom Frames */}
      <div>
        <p className="text-[10px] font-mono text-[#8E8E93] tracking-wider uppercase mb-2">
          Custom Frames
        </p>
        <PriceRange low={min + imported} high={max + imported} unit="per frame" />
        <p className="text-xs text-[#8E8E93] mt-1.5">
          Price depends on complexity and style.
        </p>
      </div>

      {/* Quote estimate, uses the same per-frame prices as above */}
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm text-[#F5F5F7]/75 transition-colors hover:text-[#F5F5F7] group-open:text-[#F5F5F7] [&::-webkit-details-marker]:hidden">
          Estimate a quote
          <i className="bi bi-plus shrink-0 text-base text-[#8E8E93] transition-transform duration-200 group-open:rotate-45" aria-hidden="true" />
        </summary>
        <div className="mt-2.5">
          <div className="flex items-center justify-between gap-2.5 rounded-lg bg-white/[0.04] px-3 py-2 text-sm">
            <span className="text-[#F5F5F7]/60" id="quote-frames-label">Frames</span>
            <div className="flex items-center gap-1" role="group" aria-labelledby="quote-frames-label">
              <button
                type="button"
                onClick={() => setFrames((n) => Math.max(1, n - 1))}
                disabled={frames <= 1}
                aria-label="Fewer frames"
                className={stepButton}
              >
                <i className="bi bi-dash text-sm" aria-hidden="true" />
              </button>
              <span className="w-6 text-center tabular-nums text-[#F5F5F7]" aria-live="polite">{frames}</span>
              <button
                type="button"
                onClick={() => setFrames((n) => Math.min(MAX_FRAMES, n + 1))}
                disabled={frames >= MAX_FRAMES}
                aria-label="More frames"
                className={stepButton}
              >
                <i className="bi bi-plus text-sm" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="mt-3">
            <PriceRange low={(min + imported) * frames} high={(max + imported) * frames} unit="total" />
            <p className="text-xs text-[#8E8E93] mt-1.5">
              Estimate only. Message me on Discord for an exact quote.
            </p>
          </div>
        </div>
      </details>

      {/* Payment Methods */}
      <div>
        <p className="text-[10px] font-mono text-[#8E8E93] tracking-wider uppercase mb-3">
          Payment Methods
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {methods.map((m, i) => (
            <div key={i} className="flex items-center gap-2 rounded-lg py-1">
              {m.icon && <img src={m.icon} alt={m.name} className="h-5 w-5 object-contain rounded-sm" />}
              <span className="text-xs text-[#F5F5F7]">{m.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
