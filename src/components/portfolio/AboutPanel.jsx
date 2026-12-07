export default function AboutPanel({ content }) {
  return (
    <div className="mt-8 max-w-md whitespace-pre-line text-sm leading-relaxed text-[#F5F5F7]/75">
      {content?.about || 'Roblox UI Designer.'}
    </div>
  );
}
