export default function ProjectList({ projects, activeId, onSelect, onOpen }) {
  return (
    <div className="flex flex-col gap-0.5">
      {projects.map((project) => {
        const isActive = activeId === project.id;
        return (
          <button
            key={project.id}
            onMouseEnter={() => onSelect(project.id)}
            onClick={() => { onSelect(project.id); onOpen?.(project); }}
            className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-150 ${
              isActive ? 'bg-[#1C1C1E]' : 'hover:bg-[#2C2C2E]/70'
            }`}
          >
            <span className={`flex min-w-0 items-center gap-2 text-sm transition-colors ${isActive ? 'text-[#F5F5F7]' : 'text-[#F5F5F7]/50'}`}>
              <span className="truncate">{project.title}</span>
              {project.video && (
                <span
                  title="Has video"
                  className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full transition-colors ${
                    isActive ? 'bg-white/15 text-[#F5F5F7]' : 'bg-white/[0.07] text-[#F5F5F7]/50'
                  }`}
                >
                  <i className="bi bi-play-fill ml-px text-[11px] leading-none" aria-hidden="true" />
                  <span className="sr-only">(video)</span>
                </span>
              )}
            </span>
            <span className="text-xs text-[#8E8E93]">{project.year}</span>
          </button>
        );
      })}
    </div>
  );
}