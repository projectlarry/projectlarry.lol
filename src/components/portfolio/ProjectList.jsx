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
              {project.video && (
                <i className="bi bi-camera-video-fill shrink-0 text-[13px] leading-none" title="Has video" aria-label="Has video" />
              )}
              <span className="truncate">{project.title}</span>
            </span>
            <span className="shrink-0 text-xs text-[#8E8E93]">{project.year}</span>
          </button>
        );
      })}
    </div>
  );
}
