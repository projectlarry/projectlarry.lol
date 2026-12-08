
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play } from 'lucide-react';
import ProjectList from '@/components/portfolio/ProjectList';
import ProjectStack from '@/components/portfolio/ProjectStack';
import AboutPanel from '@/components/portfolio/AboutPanel';
import PricingPanel from '@/components/portfolio/PricingPanel';
import TOSPanel from '@/components/portfolio/TOSPanel';
import Lightbox from '@/components/portfolio/Lightbox';
import IntroOverlay from '@/components/portfolio/IntroOverlay';
import DiscordStatus from '@/components/portfolio/DiscordStatus';
import { usePortfolioData } from '@/hooks/usePortfolioData';

export default function Home() {
  const { projects, content, loading } = usePortfolioData();

  useEffect(() => {
    document.title = content.site_title || 'project larry.';
  }, [content.site_title]);

  useEffect(() => {
    if (!content.site_icon) return;

    let favicon = document.querySelector('link[rel~="icon"]');
    if (!favicon) {
      favicon = document.createElement('link');
      favicon.rel = 'icon';
      document.head.appendChild(favicon);
    }

    favicon.href = content.site_icon;
  }, [content.site_icon]);

  const [tab, setTab] = useState('work');
  const [activeId, setActiveId] = useState(projects[0]?.id);
  const [lightbox, setLightbox] = useState(null);
  const [entered, setEntered] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    if (projects.length && !projects.find((p) => p.id === activeId)) {
      setActiveId(projects[0].id);
    }
  }, [projects]);

  const activeProject = projects.find((p) => p.id === activeId) || projects[0];

  const openProject = (p) => {
    if (!p) return;
    if (!p.image) return;
    const el = document.querySelector(`[data-stack-card="${p.id}"]`);
    const r = el?.getBoundingClientRect();
    const origin = r && r.width > 0 ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
    setLightbox({ image: p.image, title: p.title, origin, video: p.video });
  };

  const handleEnter = () => {
    setEntered(true);
    const audio = audioRef.current;
    if (audio) {
      audio.volume = (content.music_volume ?? 2) / 100;
      audio.loop = true;
      audio.play().catch(() => {});
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-y-auto md:overflow-hidden bg-[#0A0A0B] flex items-start justify-center pt-14 md:pt-20">
      <audio ref={audioRef} src={content.music_url} loop preload="auto" />

      <AnimatePresence>
        {!entered && <IntroOverlay content={content} loading={loading} onEnter={handleEnter} />}
      </AnimatePresence>

      <div className="flex w-full max-w-4xl flex-col md:flex-row items-start gap-8 md:px-8 px-6 my-16">
        {/* Left Column */}
        <div className="w-full md:w-[44%] flex-shrink-0 flex flex-col">
          {/* Header */}
          <div className={`flex items-center gap-2.5 transition-opacity duration-300 ${profileLoaded ? 'opacity-100' : 'opacity-0'}`}>
            <img
              src={content.profile_image}
              alt="Project Larry"
              onLoad={() => setProfileLoaded(true)}
              onError={() => setProfileLoaded(true)}
              className="h-8 w-8 rounded-full bg-[#1C1C1E] object-cover"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-semibold text-[#F5F5F7]">{content.site_name || 'project larry.'}</span>
                <img src={content.checkmark_image} alt="Verified" className="h-4 w-4" />
              </div>
              <p className="text-xs text-[#8E8E93] mt-0.5">Roblox UI Designer</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="mt-8 flex gap-5 text-xs">
            <button onClick={() => setTab('work')} className={`relative ${tab === 'work' ? 'text-[#F5F5F7] font-medium' : 'text-[#8E8E93]'}`}>
              Work
              {tab === 'work' && <span className="absolute -bottom-1 left-0 right-0 h-px bg-white/30" />}
            </button>
            <button onClick={() => setTab('about')} className={`relative ${tab === 'about' ? 'text-[#F5F5F7] font-medium' : 'text-[#8E8E93]'}`}>
              About
              {tab === 'about' && <span className="absolute -bottom-1 left-0 right-0 h-px bg-white/30" />}
            </button>
            <button onClick={() => setTab('pricing')} className={`relative ${tab === 'pricing' ? 'text-[#F5F5F7] font-medium' : 'text-[#8E8E93]'}`}>
              Pricing
              {tab === 'pricing' && <span className="absolute -bottom-1 left-0 right-0 h-px bg-white/30" />}
            </button>
            <button onClick={() => setTab('tos')} className={`relative ${tab === 'tos' ? 'text-[#F5F5F7] font-medium' : 'text-[#8E8E93]'}`}>
              Terms
              {tab === 'tos' && <span className="absolute -bottom-1 left-0 right-0 h-px bg-white/30" />}
            </button>
          </nav>

          {/* Content */}
          {tab === 'work' && (
            <div className="mt-5 md:max-h-[55vh] md:overflow-y-auto md:pr-1 scrollbar-hide">
              <ProjectList projects={projects} activeId={activeId} onSelect={setActiveId} onOpen={openProject} />
              {activeProject && (
                <motion.div
                  key={`m-${activeId}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  onClick={() => openProject(activeProject)}
                  className="md:hidden mt-4 relative w-full aspect-[5/4] rounded-2xl overflow-hidden bg-[#1C1C1E] cursor-pointer"
                >
                  {activeProject.image ? (
                    <img src={activeProject.image} alt={activeProject.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#242428] to-[#111113] p-8 text-center text-sm text-white/45">{activeProject.title}</div>
                  )}
                {activeProject.video && (
                  <div className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                    <Play className="ml-0.5 h-4 w-4 fill-white text-white" />
                  </div>
                )}
                </motion.div>
              )}
            </div>
          )}
          {tab === 'about' && <AboutPanel content={content} />}
          {tab === 'pricing' && <PricingPanel content={content} />}
          {tab === 'tos' && <TOSPanel content={content} />}
        </div>

        {/* Right Column — Stacked Preview (work tab only) */}
        {tab === 'work' && projects.length > 0 && (
          <div className="hidden md:flex flex-1 items-start mt-10">
            <ProjectStack
              projects={projects}
              activeId={activeId}
              onSelect={setActiveId}
              onOpen={openProject}
            />
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="absolute bottom-4 md:bottom-5 left-1/2 -translate-x-1/2">
        <a
          href={content.discord_link}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 transition-opacity hover:opacity-80">
          <img src={content.discord_icon} alt="Discord" className="h-3.5 w-3.5 object-contain" />
          <span className="text-xs text-[#F5F5F7]/70">{content.discord_username}</span>
          <DiscordStatus discordLink={content.discord_link} />
        </a>
      </footer>

      <AnimatePresence>
        {lightbox && (
          <Lightbox image={lightbox.image} title={lightbox.title} origin={lightbox.origin} onClose={() => setLightbox(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
