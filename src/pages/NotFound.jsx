import { useMemo, useLayoutEffect } from 'react';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import ProjectThumb from '@/components/portfolio/ProjectThumb';

export default function NotFound() {
  useLayoutEffect(() => {
    const root = document.getElementById('root');
    if (root) root.style.visibility = 'visible';
  }, []);

  const { projects: allProjects, content, loading } = usePortfolioData();
  const suggestions = useMemo(
    () => allProjects.filter((project) =>
      !content.hidden?.includes(project.id) && (project.image || project.video)
    ).slice(0, 3),
    [allProjects, content.hidden]
  );

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[#0A0A0B] px-6 py-16 text-[#F5F5F7]">
      <div className="w-full max-w-2xl">
        <div className="mb-10 flex items-center gap-2.5">
          {content.profile_image && (
            <img src={content.profile_image} alt="" className="h-8 w-8 rounded-full bg-[#1C1C1E] object-cover" />
          )}
          <div>
            <p className="text-sm font-semibold">{content.site_name || 'project larry.'}</p>
            <p className="mt-0.5 text-xs text-[#8E8E93]">Roblox UI Designer</p>
          </div>
        </div>

        <div className="border-b border-white/[0.07] pb-8">
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-[#8E8E93]">404 / Page not found</p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Looks like you're lost.</h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-[#8E8E93]">
            This page doesn't exist or may have been moved. You can head back to the portfolio or explore some of the work below.
          </p>
          <a href="/" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#F5F5F7] px-4 py-2.5 text-xs font-semibold text-[#0A0A0B] transition-opacity hover:opacity-85">
            <i className="bi bi-arrow-left" aria-hidden="true" />
            Back to portfolio
          </a>
        </div>

        <div className="mt-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xs font-medium text-white/75">You might like these</h2>
            <span className="text-[10px] text-[#636368]">Selected projects</span>
          </div>
          {loading ? (
            <div className="h-28 animate-pulse rounded-xl bg-white/[0.04]" />
          ) : suggestions.length ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {suggestions.map((project) => (
                <a
                  key={project.id}
                  href={`/?p=${encodeURIComponent(project.id)}`}
                  className="group overflow-hidden rounded-xl bg-white/[0.035] transition-colors hover:bg-white/[0.07]"
                >
                  <div className="aspect-[5/4] overflow-hidden bg-[#1C1C1E]">
                    <ProjectThumb image={project.image} video={project.video} title={project.title} />
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                    <span className="truncate text-xs text-white/75 group-hover:text-white">{project.title}</span>
                    <i className="bi bi-arrow-up-right shrink-0 text-[10px] text-[#636368]" aria-hidden="true" />
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#636368]">There aren't any featured previews available right now.</p>
          )}
        </div>
      </div>
    </main>
  );
}
