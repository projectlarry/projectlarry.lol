import { useState } from 'react';

const DEFAULT_METHODS = [
  { name: 'CashApp', icon: 'https://media.db.com/images/public/6a549286fe10d0f8e00f032d/130d58b47_Vector.png' },
  { name: 'Robux', icon: 'https://media.db.com/images/public/6a549286fe10d0f8e00f032d/809216a90_icons8-robux-100.png' }
];

export default function PricingPanel({ content }) {
  const min = content?.pricing_custom_min ?? 20;
  const max = content?.pricing_custom_max ?? 60;
  const imported = content?.pricing_imported ?? 15;
  const methods = content?.payment_methods?.length ? content.payment_methods : DEFAULT_METHODS;
  const [frames, setFrames] = useState(1);
  const [type, setType] = useState('custom');
  const [estimateOpen, setEstimateOpen] = useState(false);

  const perFrameMin = type === 'custom' ? min + imported : imported;
  const perFrameMax = type === 'custom' ? max + imported : imported;
  const totalMin = perFrameMin * frames;
  const totalMax = perFrameMax * frames;

  return (
    <div className="mt-8 space-y-6">
      <div>
        <p className="mb-2 text-[10px] font-mono uppercase tracking-wider text-[#8E8E93]">
          Custom Frames
        </p>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold text-[#F5F5F7]">${min + imported}</span>
          <span className="text-sm text-[#8E8E93]">-</span>
          <span className="text-2xl font-semibold text-[#F5F5F7]">${max + imported}</span>
          <span className="ml-1 text-xs text-[#8E8E93]">per frame</span>
        </div>
        <p className="mt-1.5 text-xs text-[#8E8E93]">
          Price depends on complexity and style.
        </p>
      </div>

      <div className="border-t border-white/[0.08] pt-4">
        <button
          type="button"
          onClick={() => setEstimateOpen(open => !open)}
          aria-expanded={estimateOpen}
          className="flex items-center gap-2 text-xs text-[#8E8E93] transition hover:text-[#F5F5F7]"
        >
          <i className="bi bi-calculator text-[11px]" aria-hidden="true" />
          Estimate a commission
          <i className={`bi ${estimateOpen ? 'bi-chevron-up' : 'bi-chevron-down'} ml-1 text-[9px]`} aria-hidden="true" />
        </button>
        {estimateOpen && (
          <div className="mt-4 max-w-sm">
            <div className="mb-4 flex items-center gap-4">
              <button
                type="button"
                onClick={() => setType('custom')}
                aria-pressed={type === 'custom'}
                className={`relative pb-1 text-xs transition ${type === 'custom' ? 'text-[#F5F5F7]' : 'text-[#77777D] hover:text-white'}`}
              >
                Custom
                {type === 'custom' && <span className="absolute inset-x-0 bottom-0 h-px bg-white/60" />}
              </button>
              <button
                type="button"
                onClick={() => setType('imported')}
                aria-pressed={type === 'imported'}
                className={`relative pb-1 text-xs transition ${type === 'imported' ? 'text-[#F5F5F7]' : 'text-[#77777D] hover:text-white'}`}
              >
                Imported
                {type === 'imported' && <span className="absolute inset-x-0 bottom-0 h-px bg-white/60" />}
              </button>
            </div>
            <div className="flex items-center justify-between gap-4">
              <label className="text-xs text-[#8E8E93]" htmlFor="quote-frames">Frames</label>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => setFrames(value => Math.max(1, value - 1))} disabled={frames <= 1} aria-label="Remove one frame" className="flex h-7 w-7 items-center justify-center rounded-md text-[#8E8E93] transition hover:bg-white/[0.07] hover:text-white disabled:opacity-30">
                  <i className="bi bi-dash" aria-hidden="true" />
                </button>
                <output id="quote-frames" aria-live="polite" className="min-w-5 text-center text-sm tabular-nums text-[#F5F5F7]">{frames}</output>
                <button type="button" onClick={() => setFrames(value => Math.min(100, value + 1))} disabled={frames >= 100} aria-label="Add one frame" className="flex h-7 w-7 items-center justify-center rounded-md text-[#8E8E93] transition hover:bg-white/[0.07] hover:text-white disabled:opacity-30">
                  <i className="bi bi-plus" aria-hidden="true" />
                </button>
              </div>
            </div>
            <p className="mt-3 text-xs text-[#8E8E93]">
              Estimated total: <span className="font-medium tabular-nums text-[#F5F5F7]">{totalMin === totalMax ? `$${totalMin}` : `$${totalMin} – $${totalMax}`}</span>
            </p>
            <p className="mt-1 text-[10px] text-[#636368]">Estimate only. Final price depends on complexity and style.</p>
          </div>
        )}
      </div>

      <div>
        <p className="mb-3 text-[10px] font-mono uppercase tracking-wider text-[#8E8E93]">
          Payment Methods
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {methods.map((method, index) => (
            <div key={index} className="flex items-center gap-2 rounded-lg py-1">
              {method.icon && <img src={method.icon} alt={method.name} className="h-5 w-5 rounded-sm object-contain" />}
              <span className="text-xs text-[#F5F5F7]">{method.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
