export default function TOSPanel({ content }) {
  const terms = content?.terms || [];
  return (
    <div className="mt-8 space-y-5">
      {terms.map((section, i) => (
        <div key={i}>
          <p className="text-[10px] font-mono text-[#8E8E93] tracking-wider uppercase mb-2">
            {section.title}
          </p>
          <p className="text-sm text-[#F5F5F7]/80 leading-relaxed">
            {section.body}
          </p>
        </div>
      ))}
    </div>
  );
}