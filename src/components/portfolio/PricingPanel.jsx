
const DEFAULT_METHODS = [
  { name: 'CashApp', icon: 'https://media.db.com/images/public/6a549286fe10d0f8e00f032d/130d58b47_Vector.png' },
  { name: 'Robux', icon: 'https://media.db.com/images/public/6a549286fe10d0f8e00f032d/809216a90_icons8-robux-100.png' }
];

import { useMemo, useState } from 'react';

export default function PricingPanel({ content }) {
  const min = content?.pricing_custom_min ?? 20;
  const max = content?.pricing_custom_max ?? 60;
  const imported = content?.pricing_imported ?? 15;
  const methods = content?.payment_methods?.length ? content.payment_methods : DEFAULT_METHODS;
  const [frames, setFrames] = useState(1);
  const [type, setType] = useState('custom');
  const estimate = useMemo(() => ({ min: (type === 'custom' ? min + imported : imported) * frames, max: (type === 'custom' ? max + imported : imported) * frames }), [type, frames, min, max, imported]);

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

      <div className="border-t border-white/[0.08] pt-5">
        <p className="mb-3 text-[10px] font-mono uppercase tracking-wider text-[#8E8E93]">Estimate a commission</p>
        <div className="mb-3 flex gap-2">
          <button type="button" onClick={() => setType('custom')} className={"rounded-lg px-3 py-2 text-xs transition " + (type === 'custom' ? 'bg-white text-[#0A0A0B]' : 'bg-white/[0.05] text-[#8E8E93] hover:bg-white/[0.09]')}>Custom UI</button>
          <button type="button" onClick={() => setType('imported')} className={"rounded-lg px-3 py-2 text-xs transition " + (type === 'imported' ? 'bg-white text-[#0A0A0B]' : 'bg-white/[0.05] text-[#8E8E93] hover:bg-white/[0.09]')}>Imported UI</button>
        </div>
        <label className="mb-2 block text-xs text-[#8E8E93]" htmlFor="quote-frames">Number of frames</label>
        <input id="quote-frames" type="number" min="1" max="100" value={frames} onChange={e => setFrames(Math.min(100, Math.max(1, Number(e.target.value) || 1)))} className="w-20 rounded-lg border border-white/[0.09] bg-[#111113] px-3 py-2 text-sm text-white outline-none focus:border-white/30" />
        <div className="mt-4 rounded-xl bg-white/[0.04] p-3">
          <p className="text-[10px] font-mono uppercase tracking-wider text-[#8E8E93]">Estimated total</p>
          <p className="mt-1 text-xl font-semibold text-[#F5F5F7]">{estimate.min === estimate.max ? '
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
} + estimate.min : '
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
} + estimate.min + ' – 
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
} + estimate.max}</p>
          <p className="mt-1 text-[10px] text-[#626269]">Based on listed per-frame rates. Final price depends on complexity and style.</p>
        </div>
      </div>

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