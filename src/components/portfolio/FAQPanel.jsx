export default function FAQPanel({ content }) {
  return (
    <div className="mt-8 divide-y divide-white/[0.06]">
      {(content?.faq || []).map((item, i) => (
        <details key={i} className="group py-3.5 first:pt-0">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm text-[#F5F5F7]/75 transition-colors hover:text-[#F5F5F7] group-open:text-[#F5F5F7] [&::-webkit-details-marker]:hidden">
            {item.q}
            <i className="bi bi-plus shrink-0 text-base text-[#8E8E93] transition-transform duration-200 group-open:rotate-45" aria-hidden="true" />
          </summary>
          <p className="mt-2.5 max-w-md whitespace-pre-line text-sm leading-relaxed text-[#F5F5F7]/60">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
