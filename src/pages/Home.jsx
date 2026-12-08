
import { useState, useEffect, useRef, useLayoutEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import ProjectList from '@/components/portfolio/ProjectList';
import ProjectStack from '@/components/portfolio/ProjectStack';
import AboutPanel from '@/components/portfolio/AboutPanel';
import PricingPanel from '@/components/portfolio/PricingPanel';
import TOSPanel from '@/components/portfolio/TOSPanel';
import Lightbox from '@/components/portfolio/Lightbox';
import ProjectThumb from '@/components/portfolio/ProjectThumb';
import { peekVideoThumb } from '@/lib/videoThumb';
import IntroOverlay from '@/components/portfolio/IntroOverlay';
import DiscordStatus from '@/components/portfolio/DiscordStatus';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import { createFader } from '@/lib/audioFade';

// Fades the top/bottom edge of a scroll area only when there is more content that way.
function useScrollFade() {
  const [fade, setFade] = useState({ top: false, bottom: false });
  const cleanup = useRef(null);
  const ref = useCallback((el) => {
    cleanup.current?.();
    cleanup.current = null;
    if (!el) return;
    const update = () => {
      const top = el.scrollTop > 2;
      const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 2;
      setFade((f) => (f.top === top && f.bottom === bottom ? f : { top, bottom }));
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    Array.from(el.children).forEach((c) => ro.observe(c));
    cleanup.current = () => {
      el.removeEventListener('scroll', update);
      ro.disconnect();
    };
  }, []);
  const mask = `linear-gradient(to bottom, ${fade.top ? 'transparent' : '#000'} 0, #000 40px, #000 calc(100% - 72px), ${
    fade.bottom ? 'transparent' : '#000'
  } 100%)`;
  return [ref, { maskImage: mask, WebkitMaskImage: mask }];
}

export default function Home() {
  const [listRef, listFadeStyle] = useScrollFade();
  useLayoutEffect(() => {
    const root = document.getElementById('root');
    if (root) root.style.visibility = 'visible';
  }, []);


  const { projects, content, loading } = usePortfolioData();

  useEffect(() => {
    if (!loading) document.title = content.site_title || '';
  }, [content.site_title, loading]);

  useEffect(() => {
    if (loading || !content.site_icon) return;

    let favicon = document.querySelector('link[rel~="icon"]');
    if (!favicon) {
      favicon = document.createElement('link');
      favicon.rel = 'icon';
      document.head.appendChild(favicon);
    }

    favicon.href = content.site_icon;

    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        const scale = Math.min(64 / image.naturalWidth, 64 / image.naturalHeight);
        const width = image.naturalWidth * scale;
        const height = image.naturalHeight * scale;

        ctx.drawImage(image, (64 - width) / 2, (64 - height) / 2, width, height);
        favicon.href = canvas.toDataURL('image/png');
        favicon.type = 'image/png';
      } catch {
        favicon.href = content.site_icon;
      }
    };
    image.onerror = () => {
      favicon.href = content.site_icon;
    };
    image.src = content.site_icon;

    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, [content.site_icon, loading]);

  const [tab, setTab] = useState('work');
  const [activeId, setActiveId] = useState(projects[0]?.id);
  const [lightbox, setLightbox] = useState(null);
  const [entered, setEntered] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const audioRef = useRef(null);

  // Music fades go through src/lib/audioFade (smooth Web Audio ramps when the host allows CORS).
  const [musicCors, setMusicCors] = useState(true);
  const musicGraph = useRef(null);
  const contentRef = useRef(content);
  contentRef.current = content;
  const musicVol = () => Math.min(1, Math.max(0, (contentRef.current.music_volume ?? 2) / 100));

  const getMusicFader = () => {
    const audio = audioRef.current;
    if (!audio) return null;
    if (!musicGraph.current || musicGraph.current.el !== audio) {
      musicGraph.current = createFader(audio, musicVol);
    }
    return musicGraph.current;
  };
  const setupMusicGraph = () => {
    getMusicFader();
  };
  const fadeMusic = (level, ms, done) => getMusicFader()?.fade(level, ms, done);

  // If the music host doesn't allow CORS, reload it as a plain element and keep it playing.
  useEffect(() => {
    if (musicCors || !entered) return;
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = musicVol();
    audio.play().catch(() => {});
  }, [musicCors]);

  // Fade the music out while a video is open, and back in when it closes.
  const videoOpen = !!lightbox?.video;
  const musicWasPlaying = useRef(false);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !entered) return;
    if (videoOpen) {
      musicWasPlaying.current = !audio.paused;
      if (audio.paused) return;
      return fadeMusic(0, 450, () => audio.pause());
    }
    if (!musicWasPlaying.current) return;
    musicWasPlaying.current = false;
    audio.play().catch(() => {});
    return fadeMusic(1, 1400);
  }, [videoOpen, entered]);

  useEffect(() => {
    if (projects.length && !projects.find((p) => p.id === activeId)) {
      setActiveId(projects[0].id);
    }
  }, [projects]);

  const activeProject = projects.find((p) => p.id === activeId) || projects[0];

  const openProject = (p) => {
    if (!p) return;
    if (!p.image && !p.video) return;
    const el = document.querySelector(`[data-stack-card="${p.id}"]`);
    const r = el?.getBoundingClientRect();
    const origin = r && r.width > 0 ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
    setLightbox({ image: p.image || peekVideoThumb(p.video), title: p.title, origin, video: p.video });
  };

  const handleEnter = () => {
    setEntered(true);
    const audio = audioRef.current;
    if (audio) {
      audio.volume = (content.music_volume ?? 2) / 100;
      audio.loop = true;
      audio.play().catch(() => {});
      setupMusicGraph();
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-y-auto md:overflow-hidden bg-[#0A0A0B] flex items-start justify-center pt-14 md:pt-20">
      <audio
        key={musicCors ? 'music-cors' : 'music-plain'}
        ref={audioRef}
        src={content.music_url}
        crossOrigin={musicCors ? 'anonymous' : undefined}
        onError={() => {
          if (musicCors) {
            musicGraph.current = null;
            setMusicCors(false);
          }
        }}
        loop
        preload="auto"
      />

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
          <nav className="mt-8 flex gap-5 text-xs" aria-label="Portfolio sections">
            {[
              ['work', 'Work'],
              ['about', 'About'],
              ['pricing', 'Pricing'],
              ['tos', 'Terms'],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => setTab(value)}
                className={`relative py-1 transition-colors duration-200 ${
                  tab === value ? 'text-[#F5F5F7] font-medium' : 'text-[#8E8E93] hover:text-white/80'
                }`}
              >
                {label}
                {tab === value && (
                  <motion.span
                    layoutId="active-tab-indicator"
                    className="absolute -bottom-0.5 left-0 right-0 h-px bg-white/50"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                  />
                )}
              </button>
            ))}
          </nav>

          {/* Content */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              style={{ willChange: 'transform, opacity' }}
              className="mt-5"
            >
              {tab === 'work' && (
                <div ref={listRef} style={listFadeStyle} className="md:max-h-[55vh] md:overflow-y-auto md:pr-1 scrollbar-hide">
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
                      {activeProject.image || activeProject.video ? (
                        <ProjectThumb image={activeProject.image} video={activeProject.video} title={activeProject.title} />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#242428] to-[#111113] p-8 text-center text-sm text-white/45">{activeProject.title}</div>
                      )}
                      {activeProject.video && (
                        <div className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                          <i className="bi bi-play-fill text-base text-white" aria-hidden="true" />
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>
              )}
              {tab === 'about' && <AboutPanel content={content} />}
              {tab === 'pricing' && <PricingPanel content={content} />}
              {tab === 'tos' && <TOSPanel content={content} />}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right Column — Stacked Preview (work tab only) */}
        <AnimatePresence mode="wait" initial={false}>
          {tab === 'work' && projects.length > 0 && (
            <motion.div
              key="work-preview"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              style={{ willChange: 'transform, opacity' }}
              className="hidden md:flex flex-1 items-start mt-10"
            >
              <ProjectStack
                projects={projects}
                activeId={activeId}
                onSelect={setActiveId}
                onOpen={openProject}
              />
            </motion.div>
          )}
        </AnimatePresence>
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
          <Lightbox image={lightbox.image} title={lightbox.title} video={lightbox.video} origin={lightbox.origin} onClose={() => setLightbox(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
