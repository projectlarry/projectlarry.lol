
const DEFAULT_METHODS = [
  { name: 'CashApp', icon: 'https://media.db.com/images/public/6a549286fe10d0f8e00f032d/130d58b47_Vector.png' },
  { name: 'Robux', icon: 'https://media.db.com/images/public/6a549286fe10d0f8e00f032d/809216a90_icons8-robux-100.png' }
];

export default function PricingPanel({ content }) {
  const min = content?.pricing_custom_min ?? 20;
  const max = content?.pricing_custom_max ?? 60;
  const imported = content?.pricing_imported ?? 15;
  const methods = content?.payment_methods?.length ? content.payment_methods : DEFAULT_METHODS;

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