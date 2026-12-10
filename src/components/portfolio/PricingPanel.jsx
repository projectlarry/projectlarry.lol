import { useMemo, useState } from 'react';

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

  const estimate = useMemo(() => {
    const perFrameMin = type === 'custom' ? min + imported : imported;
    const perFrameMax = type === 'custom' ? max + imported : imported;
    return { min: perFrameMin * frames, max: perFrameMax * frames };
  }, [type, frames, min, max, imported]);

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
          <i className="bi bi-calculator text-[11px]" />
          Estimate a commission
          <i className={"bi " + (estimateOpen ? "bi-chevron-up" : "bi-chevron-down") + " ml-1 text-[9px]"} />
        </button>
        {estimateOpen && (
          <div className="mt-4 max-w-sm">
            <div className="mb-3 flex items-center gap-4">
              <button type="button" onClick={() => setType('custom')} className={"text-xs transition " + (type === 'custom' ? "text-[#F5F5F7]" : "text-[#77777D] hover:text-white")}>Custom</button>
              <button type="button" onClick={() => setType('imported')} className={"text-xs transition " + (type === 'imported' ? "text-[#F5F5F7]" : "text-[#77777D] hover:text-white")}>Imported</button>
            </div>
            <div className="flex items-center justify-between gap-4">
              <label className="text-xs text-[#8E8E93]" htmlFor="quote-frames">Number of frames</label>
              <input
                id="quote-frames"
                type="number"
                min="1"
                max="100"
                value={frames}
                onChange={event => setFrames(Math.min(100, Math.max(1, Number(event.target.value) || 1)))}
                className="w-16 border-b border-white/[0.16] bg-transparent px-1 py-1 text-right text-sm text-[#F5F5F7] outline-none focus:border-white/50"
              />
            </div>
            <p className="mt-3 text-xs text-[#8E8E93]">
              Estimated total: <span className="font-medium text-[#F5F5F7]">{estimate.min === estimate.max ? `$${estimate.min}` : `$${estimate.min} – $${estimate.max}`}</span>
            </p>
            <p className="mt-1 text-[10px] text-[#636368]">Final price depends on complexity and style.</p>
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
