import { useEffect, useMemo, useState } from 'react';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import { groupProjects } from '@/lib/categories';
import ProjectList from '@/components/portfolio/ProjectList';
import ProjectStack from '@/components/portfolio/ProjectStack';

export default function NotFound() {
  const { projects: allProjects, content, loading } = usePortfolioData();
  const projects = useMemo(() => {
    const visible = allProjects.filter((project) => !content.hidden?.includes(project.id));
    return groupProjects(visible, content.categories, content.featured);
  }, [allProjects, content.hidden, content.categories, content.featured]);

  const [activeId, setActiveId] = useState(projects[0]?.id);

  useEffect(() => {
    if (projects.length && !projects.some((project) => project.id === activeId)) {
      setActiveId(projects[0].id);
    }
  }, [projects, activeId]);

  const openProject = (project) => {
    if (!project || (!project.image && !project.video)) return;
    window.location.href = `/?p=${encodeURIComponent(project.id)}`;
  };

  return (
    <main className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden bg-[#0A0A0B] pt-14 md:h-[100dvh] md:overflow-hidden md:pt-10 md:pb-14">
      <div className="flex w-full flex-1 justify-center md:min-h-0 md:items-start">
        <div className="my-16 flex w-full max-w-4xl flex-shrink-0 flex-col items-start gap-8 px-6 md:my-0 md:min-h-[664px] md:flex-row md:px-8">
          <section className="flex w-full flex-shrink-0 flex-col md:w-[44%]">
            <header className="flex items-center gap-2.5">
              {content.profile_image && (
                <img
                  src={content.profile_image}
                  alt="Project Larry"
                  className="h-8 w-8 rounded-full bg-[#1C1C1E] object-cover"
                />
              )}
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-base font-semibold text-[#F5F5F7]">
                    {content.site_name || 'project larry.'}
                  </span>
                  {content.checkmark_image && (
                    <img src={content.checkmark_image} alt="Verified" className="h-4 w-4" />
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[#8E8E93]">Roblox UI Designer</p>
              </div>
            </header>

            {Number(content.slots_total) > 0 && (
              <div className="mt-3 flex items-center gap-2 text-xs text-[#8E8E93]">
                <i
                  className={`bi ${Number(content.slots_open) > 0 ? 'bi-calendar2-check' : 'bi-calendar2-x'} text-[13px] leading-none`}
                  aria-hidden="true"
                />
                {Number(content.slots_open) > 0
                  ? `${content.slots_open} of ${content.slots_total} commission slots open`
                  : 'Commission slots full'}
              </div>
            )}

            <nav className="mt-8 flex gap-5 text-xs" aria-label="Portfolio sections">
              <span className="relative py-1 font-medium text-[#F5F5F7]">
                Work
                <span className="absolute -bottom-0.5 left-0 right-0 h-px bg-white/50" />
              </span>
              <span className="py-1 text-[#636368]">404</span>
            </nav>

            <div className="mt-5">
              <p className="mb-3 font-mono text-[10px] tracking-[0.16em] text-[#636368]">ERROR / 404</p>
              <h1 className="text-3xl font-semibold tracking-tight text-[#F5F5F7] sm:text-4xl">
                Page not found.
              </h1>
              <p className="mt-3 max-w-xs text-sm leading-6 text-[#8E8E93]">
                The page you're looking for doesn't exist.
              </p>
              <a
                href="/"
                className="mt-5 inline-flex items-center gap-2 text-sm text-[#F5F5F7] transition-colors hover:text-white/60"
              >
                <i className="bi bi-arrow-left" aria-hidden="true" />
                Back to portfolio
              </a>
            </div>

            <div className="mt-8">
              <div className="mb-2 flex items-center justify-between px-3">
                <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#636368]">
                  {loading ? 'Loading work' : 'Explore projects'}
                </span>
                <span className="text-[10px] text-[#636368]">{projects.length || ''}</span>
              </div>
              <div className="max-h-[34vh] overflow-y-auto scrollbar-hide md:max-h-[calc(100dvh-470px)]">
                <ProjectList
                  intro={null}
                  projects={projects}
                  featuredId={content.featured}
                  newTags={content.new_tags}
                  activeId={activeId}
                  onSelect={setActiveId}
                  onOpen={openProject}
                />
              </div>
            </div>
          </section>

          {projects.length > 0 && (
            <section className="hidden flex-1 items-start md:mt-10 md:flex">
              <ProjectStack
                projects={projects}
                activeId={activeId || projects[0]?.id}
                onSelect={setActiveId}
                onOpen={openProject}
              />
            </section>
          )}
        </div>
      </div>

      <footer className="fixed bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap">
        {content.discord_icon && (
          <img src={content.discord_icon} alt="Discord" className="h-3.5 w-3.5 object-contain" />
        )}
        <span className="text-xs text-[#F5F5F7]/70">{content.discord_username}</span>
      </footer>
    </main>
  );
}
