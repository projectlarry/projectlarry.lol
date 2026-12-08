export default function FAQPanel({ content }) {
  return (
    <div className="mt-8 space-y-5">
      {(content?.faq || []).map((item, i) => (
        <div key={i}>
          <p className="text-sm font-medium text-[#F5F5F7] mb-1">{item.q}</p>
          <p className="whitespace-pre-line text-sm leading-relaxed text-[#F5F5F7]/70">{item.a}</p>
        </div>
      ))}
    </div>
  );
}
