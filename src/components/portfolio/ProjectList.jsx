import { newTimeLeft } from '@/lib/newTag';

export default function ProjectList({ projects, featuredId, newTags, activeId, onSelect, onOpen }) {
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
            <span className={`flex min-w-0 items-center gap-2 text-sm leading-5 transition-colors ${isActive ? 'text-[#F5F5F7]' : 'text-[#F5F5F7]/50'}`}>
              {project.id === featuredId && (
                <i className="bi bi-pin-angle-fill shrink-0 text-xs" title="Featured" aria-label="Featured" />
              )}
              <span className="truncate">{project.title}</span>
              {newTimeLeft(newTags?.[project.id]) > 0 && (
                <span className="shrink-0 rounded-full bg-[#F5F5F7] px-1.5 text-[10px] font-semibold leading-4 text-[#0A0A0B]">New</span>
              )}
              {project.video && (
                <i
                  className={`bi ${isActive ? 'bi-file-earmark-play-fill' : 'bi-file-earmark-play'} flex shrink-0 items-center text-[14px] leading-none [&::before]:!align-top`}
                  title="Has video"
                  aria-label="Has video"
                />
              )}
            </span>
            <span className="shrink-0 text-xs text-[#8E8E93]">{project.year}</span>
          </button>
        );
      })}
    </div>
  );
}
