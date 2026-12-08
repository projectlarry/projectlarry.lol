import { Fragment } from 'react';
import { newTimeLeft } from '@/lib/newTag';

export default function ProjectList({ projects, featuredId, newTags, activeId, onSelect, onOpen }) {
  return (
    <div className="flex flex-col gap-0.5">
      {projects.map((project, i) => {
        const isActive = activeId === project.id;
        return (
          <Fragment key={project.id}>
          {project.group && project.group !== projects[i - 1]?.group && (
            <div className="flex items-center gap-3 px-3 pb-1.5 pt-5 first:pt-0">
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#636368]">{project.group}</span>
              <span className="h-px flex-1 bg-white/[0.06]" />
            </div>
          )}
          {!project.group && i > 0 && projects[i - 1].id === featuredId && (
            <div role="separator" className="mx-3 my-2 h-px bg-white/10" />
          )}
          <button
            onMouseEnter={() => onSelect(project.id)}
            onClick={() => { onSelect(project.id); onOpen?.(project); }}
            className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-150 ${
              isActive ? 'bg-[#1C1C1E]' : 'hover:bg-[#2C2C2E]/70'
            }`}
          >
            <span className={`flex min-w-0 items-center gap-2 text-sm leading-5 transition-colors ${isActive ? 'text-[#F5F5F7]' : 'text-[#F5F5F7]/50'}`}>
              {project.id === featuredId && (
                <i className="bi bi-pin-angle-fill shrink-0 text-xs" data-tip="Featured" data-tip-text="Pinned to the top." aria-label="Featured" />
              )}
              <span className="truncate">{project.title}</span>
              {newTimeLeft(newTags?.[project.id]) > 0 && (
                <span className="shrink-0 rounded-full bg-[#F5F5F7] px-1.5 text-[10px] font-semibold leading-4 text-[#0A0A0B]">New</span>
              )}
              {project.video && (
                <i
                  className={`bi ${isActive ? 'bi-file-earmark-play-fill' : 'bi-file-earmark-play'} flex shrink-0 items-center text-[14px] leading-none [&::before]:!align-top`}
                  data-tip="Has video" data-tip-text="Open it to watch the UI in action."
                  aria-label="Has video"
                />
              )}
            </span>
            <span className="shrink-0 text-xs text-[#8E8E93]">{project.year}</span>
          </button>
          </Fragment>
        );
      })}
    </div>
  );
}
