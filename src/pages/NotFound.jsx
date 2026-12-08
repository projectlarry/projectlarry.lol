import { useMemo } from 'react';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import ProjectThumb from '@/components/portfolio/ProjectThumb';

function SuggestionSkeleton() {
  return (
    <div className="flex items-center gap-4 border-b border-white/[0.07] py-3.5">
      <div className="shimmer h-14 w-[72px] shrink-0 rounded-md" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="shimmer h-3 w-2/3 rounded" />
        <div className="shimmer h-2 w-1/4 rounded" />
      </div>
      <div className="shimmer h-3 w-3 rounded-full" />
    </div>
  );
}

export default function NotFound() {
  const { projects: allProjects, content, loading } = usePortfolioData();

  const suggestions = useMemo(
    () => allProjects
      .filter((project) =>
        !content.hidden?.includes(project.id) &&
        (project.image || project.video)
      )
      .slice(0, 3),
    [allProjects, content.hidden]
  );

  return (
    <main className="min-h-[100dvh] bg-[#0A0A0B] px-6 py-8 text-[#F5F5F7] sm:px-10 sm:py-10">
      <div className="mx-auto flex min-h-[calc(100dvh-5rem)] w-full max-w-6xl flex-col">
        <header className="flex items-center gap-2.5">
          {content.profile_image && (
            <img src={content.profile_image} alt="" className="h-8 w-8 rounded-full object-cover" />
          )}
          <span className="text-sm font-semibold">{content.site_name || 'project larry.'}</span>
        </header>

        <div className="grid flex-1 content-center gap-16 py-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-24">
          <section className="max-w-xl">
            <p className="font-mono text-[11px] tracking-[0.18em] text-[#77777D]">ERROR / 404</p>
            <h1 className="mt-5 text-4xl font-semibold tracking-[-0.045em] sm:text-6xl">
              This page went missing.
            </h1>
            <p className="mt-5 max-w-md text-sm leading-7 text-[#8E8E93]">
              Looks like this link doesn't lead anywhere. The work is still here, though.
            </p>
            <a
              href="/"
              className="mt-8 inline-flex items-center gap-2 border-b border-white/25 pb-1.5 text-sm text-[#F5F5F7] transition-colors hover:border-white hover:text-white"
            >
              <i className="bi bi-arrow-left" aria-hidden="true" />
              Back to portfolio
            </a>
          </section>

          <section className="w-full max-w-xl lg:justify-self-end">
            <div className="mb-2 flex items-center justify-between gap-4">
              <h2 className="text-xs text-[#8E8E93]">A few projects worth exploring</h2>
              <span className="font-mono text-[10px] tracking-wider text-[#55555B]">SELECTED WORK</span>
            </div>

            {loading ? (
              <div>
                <SuggestionSkeleton />
                <SuggestionSkeleton />
                <SuggestionSkeleton />
              </div>
            ) : suggestions.length ? (
              <div>
                {suggestions.map((project, index) => (
                  <a
                    key={project.id}
                    href={`/?p=${encodeURIComponent(project.id)}`}
                    className="group flex items-center gap-4 border-b border-white/[0.07] py-3.5 transition-colors hover:border-white/20"
                  >
                    <div className="h-14 w-[72px] shrink-0 overflow-hidden rounded-md bg-[#171719]">
                      <ProjectThumb image={project.image} video={project.video} title={project.title} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-[#F5F5F7]/85 transition-colors group-hover:text-white">
                        {project.title}
                      </p>
                      <p className="mt-1 text-[11px] text-[#636368]">
                        {project.year || 'Project'} <span className="px-1">/</span> 0{index + 1}
                      </p>
                    </div>
                    <i className="bi bi-arrow-up-right shrink-0 text-xs text-[#636368] transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" aria-hidden="true" />
                  </a>
                ))}
              </div>
            ) : (
              <p className="border-b border-white/[0.07] py-4 text-xs text-[#636368]">
                No project suggestions available right now.
              </p>
            )}
          </section>
        </div>

        <footer className="flex items-center justify-between border-t border-white/[0.07] pt-4 text-[11px] text-[#55555B]">
          <span>{content.site_name || 'project larry.'}</span>
          <span>Nothing to see here. Except the work.</span>
        </footer>
      </div>
    </main>
  );
}
