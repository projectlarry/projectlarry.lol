import { useMemo } from 'react';
import { usePortfolioData } from '@/hooks/usePortfolioData';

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
    <main className="min-h-[100dvh] bg-[#0A0A0B] px-6 py-10 text-[#F5F5F7]">
      <div className="mx-auto w-full max-w-4xl">
        <header className="flex items-center gap-2.5">
          {content.profile_image && (
            <img src={content.profile_image} alt="" className="h-8 w-8 rounded-full object-cover" />
          )}
          <span className="text-sm font-semibold">{content.site_name || 'project larry.'}</span>
        </header>

        <section className="mt-24 max-w-xl sm:mt-32">
          <p className="font-mono text-xs tracking-[0.16em] text-[#77777D]">404</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">Page not found.</h1>
          <p className="mt-4 text-sm leading-6 text-[#8E8E93]">
            The page you're looking for doesn't exist.
          </p>
          <a href="/" className="mt-7 inline-flex items-center gap-2 text-sm text-[#F5F5F7] transition-colors hover:text-white/60">
            <i className="bi bi-arrow-left" aria-hidden="true" />
            Back to portfolio
          </a>
        </section>

        <section className="mt-20 max-w-xl border-t border-white/[0.09] pt-5">
          <h2 className="text-xs text-[#8E8E93]">Or take a look at</h2>
          {loading ? (
            <p className="mt-4 text-xs text-[#636368]">Loading projects...</p>
          ) : suggestions.length ? (
            <div className="mt-3">
              {suggestions.map((project) => (
                <a
                  key={project.id}
                  href={`/?p=${encodeURIComponent(project.id)}`}
                  className="flex items-center justify-between gap-4 border-b border-white/[0.07] py-3 text-sm transition-colors hover:text-white/60"
                >
                  <span>{project.title}</span>
                  <span className="flex shrink-0 items-center gap-3 text-xs text-[#636368]">
                    {project.year}
                    <i className="bi bi-arrow-up-right" aria-hidden="true" />
                  </span>
                </a>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-xs text-[#636368]">No project suggestions available.</p>
          )}
        </section>
      </div>
    </main>
  );
}
