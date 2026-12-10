import { useState } from 'react';

const DEFAULT_METHODS = [
  { name: 'CashApp', icon: 'https://media.db.com/images/public/6a549286fe10d0f8e00f032d/130d58b47_Vector.png' },
  { name: 'Robux', icon: 'https://media.db.com/images/public/6a549286fe10d0f8e00f032d/809216a90_icons8-robux-100.png' }
];

const MAX_FRAMES = 50;

// Same buttons as the zoom controls, a size down.
const stepButton = 'flex h-7 w-7 items-center justify-center rounded-lg text-[#F5F5F7] transition-colors hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-transparent';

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
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold text-[#F5F5F7]">${min + imported}</span>
          <span className="text-sm text-[#8E8E93]">-</span>
          <span className="text-2xl font-semibold text-[#F5F5F7]">${max + imported}</span>
          <span className="text-xs text-[#8E8E93] ml-1">per frame</span>
        </div>
        <p className="text-xs text-[#8E8E93] mt-1.5">
          Price depends on complexity and style.
        </p>
      </div>

      {/* Quote estimate: same per-frame prices as above, times the number of frames */}
      <details className="group">
        <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#8E8E93] transition-colors hover:text-[#F5F5F7] group-open:text-[#F5F5F7] [&::-webkit-details-marker]:hidden">
          Quote Estimate
          <i className="bi bi-plus text-xs leading-none transition-transform duration-200 group-open:rotate-45" aria-hidden="true" />
        </summary>
        <div className="mt-2 flex items-center justify-between gap-3 rounded-lg bg-white/[0.04] py-1.5 pl-3 pr-1.5">
          <p className="flex min-w-0 items-baseline gap-2" aria-live="polite">
            <span className="text-sm font-semibold tabular-nums text-[#F5F5F7]">
              ${(min + imported) * frames} - ${(max + imported) * frames}
            </span>
            <span className="truncate text-xs text-[#8E8E93]">for {frames} {frames === 1 ? 'frame' : 'frames'}</span>
          </p>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setFrames((n) => Math.max(1, n - 1))}
              disabled={frames <= 1}
              aria-label="Fewer frames"
              className={stepButton}
            >
              <i className="bi bi-dash-lg text-xs" aria-hidden="true" />
            </button>
            <span className="w-5 text-center text-xs tabular-nums text-[#F5F5F7]">{frames}</span>
            <button
              type="button"
              onClick={() => setFrames((n) => Math.min(MAX_FRAMES, n + 1))}
              disabled={frames >= MAX_FRAMES}
              aria-label="More frames"
              className={stepButton}
            >
              <i className="bi bi-plus-lg text-xs" aria-hidden="true" />
            </button>
          </div>
        </div>
        <p className="text-xs text-[#8E8E93] mt-1.5">
          Estimate only. Message me on Discord for an exact quote.
        </p>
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
