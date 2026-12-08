export default function FAQPanel({ content }) {
  return (
    <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
      {(content?.faq || []).map((item, i) => (
        <details key={i} className="group py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-[#F5F5F7] [&::-webkit-details-marker]:hidden">
            {item.q}
            <i className="bi bi-plus-lg shrink-0 text-xs text-[#8E8E93] transition-transform duration-200 group-open:rotate-45" aria-hidden="true" />
          </summary>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#F5F5F7]/70">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
