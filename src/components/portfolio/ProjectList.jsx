import { Fragment } from 'react';
import { newTimeLeft } from '@/lib/newTag';

// intro: 'wait' keeps rows invisible behind the welcome screen, 'play' fades them in one by one.
export default function ProjectList({ intro, projects, featuredId, newTags, activeId, onSelect, onOpen, favoriteIds = [], compareIds = [], onFavorite, onCompare }) {
  const introClass = intro === 'play' ? 'list-in' : intro === 'wait' ? 'opacity-0' : '';
  const introStyle = (i) => (intro === 'play' ? { animationDelay: `${250 + Math.min(i, 14) * 55}ms` } : undefined);
  return (
    <div className="flex flex-col gap-0.5">
      {projects.map((project, i) => {
        const isActive = activeId === project.id;
        return (
          <Fragment key={project.id}>
          {project.group && project.group !== projects[i - 1]?.group && (
            <div style={introStyle(i)} className={`flex items-center gap-3 px-3 pb-1.5 pt-5 first:pt-0 ${introClass}`}>
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#636368]">{project.group}</span>
              <span className="h-px flex-1 bg-white/[0.06]" />
            </div>
          )}
          {!project.group && i > 0 && projects[i - 1].id === featuredId && (
            <div role="separator" className="mx-3 my-2 h-px bg-white/10" />
          )}
          <div onMouseEnter={() => onSelect(project.id)} style={introStyle(i)} className={introClass + " flex items-center gap-1 rounded-lg px-1.5 py-1.5 transition-colors duration-150 " + (isActive ? "bg-[#1C1C1E]" : "hover:bg-[#2C2C2E]/70")}>
            <button onClick={() => { onSelect(project.id); onOpen?.(project); }} className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-md px-1.5 py-1 text-left">
              <span className={"flex min-w-0 items-center gap-2 text-sm leading-5 transition-colors " + (isActive ? "text-[#F5F5F7]" : "text-[#F5F5F7]/50")}>
                {project.id === featuredId && <i className="bi bi-pin-angle-fill shrink-0 text-xs" data-tip="Featured" data-tip-text="Pinned to the top." aria-label="Featured" />}
                <span className="truncate">{project.title}</span>
                {newTimeLeft(newTags?.[project.id]) > 0 && <span className="shrink-0 rounded-full bg-[#F5F5F7] px-1.5 text-[10px] font-semibold leading-4 text-[#0A0A0B]">New</span>}
                {project.video && <i className={"bi " + (isActive ? "bi-file-earmark-play-fill" : "bi-file-earmark-play") + " flex shrink-0 items-center text-[14px] leading-none [&::before]:!align-top"} data-tip="Has video" data-tip-text="Open it to watch the UI in action." aria-label="Has video" />}
              </span>
              <span className="shrink-0 text-xs text-[#8E8E93]">{project.year}</span>
            </button>
            <button onClick={() => onFavorite?.(project.id)} aria-label={favoriteIds.includes(project.id) ? "Remove favorite" : "Add favorite"} data-tip={favoriteIds.includes(project.id) ? "Favorited" : "Add to favorites"} className={"flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition hover:bg-white/[0.08] " + (favoriteIds.includes(project.id) ? "text-white" : "text-[#626269] hover:text-white")}><i className={"bi " + (favoriteIds.includes(project.id) ? "bi-heart-fill" : "bi-heart") + " text-xs"} /></button>
            <button onClick={() => onCompare?.(project.id)} aria-label={compareIds.includes(project.id) ? "Remove from comparison" : "Add to comparison"} data-tip={compareIds.includes(project.id) ? "In comparison" : "Compare project"} className={"flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition hover:bg-white/[0.08] " + (compareIds.includes(project.id) ? "bg-white/[0.12] text-white" : "text-[#626269] hover:text-white")}><i className="bi bi-columns-gap text-xs" /></button>
          </div>
          </Fragment>
        );
      })}
    </div>
  );
}
