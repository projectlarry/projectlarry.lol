
import { useState, useEffect, useRef, useLayoutEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import ProjectList from '@/components/portfolio/ProjectList';
import ScrollArea from '@/components/ScrollArea';
import ProjectStack from '@/components/portfolio/ProjectStack';
import AboutPanel from '@/components/portfolio/AboutPanel';
import PricingPanel from '@/components/portfolio/PricingPanel';
import TOSPanel from '@/components/portfolio/TOSPanel';
import FAQPanel from '@/components/portfolio/FAQPanel';
import { countView } from '@/lib/views';
import { groupProjects } from '@/lib/categories';
import Lightbox from '@/components/portfolio/Lightbox';
import ProjectThumb from '@/components/portfolio/ProjectThumb';
import { peekVideoThumb } from '@/lib/videoThumb';
import IntroOverlay from '@/components/portfolio/IntroOverlay';
import DiscordStatus from '@/components/portfolio/DiscordStatus';
import LocalTime from '@/components/portfolio/LocalTime';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import { createFader } from '@/lib/audioFade';
import { preloadImage } from '@/lib/preload';
import { lastUpdated } from '@/lib/updated';
import AvailabilityNotifications from '@/components/portfolio/AvailabilityNotifications';

function ProjectComparisonView({ projects, onClose, onRemove, onOpen }) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Project comparison"
      className="fixed inset-0 z-[80] flex flex-col bg-[#0A0A0B] px-5 py-5 md:px-10 md:py-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <header className="mb-5 flex shrink-0 items-center justify-between">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#77777D]">Work / Compare</p>
          <h2 className="mt-1 text-sm font-medium text-[#F5F5F7]">Project comparison</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close comparison" data-tip="Close" data-tip-text="Return to your project list." className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1C1C1E] text-[#C7C7CC] transition hover:bg-[#2C2C2E] hover:text-white">
          <i className="bi bi-x-lg text-xs" aria-hidden="true" />
        </button>
      </header>
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-7 overflow-y-auto md:grid-cols-2 md:gap-10 md:overflow-hidden">
        {projects.map((project, index) => (
          <section key={project.id} className="flex min-h-[42vh] min-w-0 flex-col md:min-h-0">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <div className="min-w-0">
                <p className="mb-1 text-[10px] font-mono uppercase tracking-wider text-[#636368]">Project {index + 1}</p>
                <h3 className="truncate text-sm font-medium text-[#F5F5F7]" title={project.title}>{project.title}</h3>
              </div>
              <span className="shrink-0 text-xs text-[#77777D]">{project.year || ""}</span>
            </div>
            <button type="button" onClick={() => onOpen(project)} aria-label={`Open ${project.title}`} className="group relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-xl bg-[#111113] focus-visible:outline focus-visible:outline-1 focus-visible:outline-white/60">
              {project.image ? (
                <img src={project.image} alt={project.title} className="h-full max-h-[68vh] w-full object-contain" />
              ) : project.video ? (
                <ProjectThumb image={project.image} video={project.video} title={project.title} />
              ) : (
                <span className="px-6 text-center text-xs text-[#77777D]">{project.video ? "Video preview unavailable" : "No preview available"}</span>
              )}
              <span className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg bg-black/65 px-2.5 py-1.5 text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100">
                <i className="bi bi-arrows-angle-expand" aria-hidden="true" /> Open
              </span>
            </button>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] text-[#636368]">{project.video ? "Includes video" : "Image preview"}</span>
              <button type="button" onClick={() => onRemove(project.id)} className="text-[11px] text-[#77777D] transition hover:text-white">Remove</button>
            </div>
          </section>
        ))}
      </div>
    </motion.div>
  );
}

function useFitToHeight() {
  const boxRef = useRef(null);
  const contentRef = useRef(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const content = contentRef.current;
    const update = () => {
      const desktop = window.innerWidth >= 768;
      setScale(desktop ? Math.min(1, box.clientHeight / content.offsetHeight) : 1);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(box);
    ro.observe(content);
    return () => ro.disconnect();
  }, []);

  return [boxRef, contentRef, scale];
}

export default function Home() {
  useLayoutEffect(() => {
    const root = document.getElementById('root');
    if (root) root.style.visibility = 'visible';
  }, []);


  const { projects: allProjects, content, loading } = usePortfolioData();
  // Hidden projects are left out, and the featured one goes first.
  const projects = useMemo(() => {
    const visible = allProjects.filter((p) => !content.hidden?.includes(p.id));
    return groupProjects(visible, content.categories, content.featured);
  }, [allProjects, content.hidden, content.featured, content.categories]);
  const [fitBoxRef, fitContentRef, fitScale] = useFitToHeight();

  useEffect(() => {
    if (!loading) document.title = content.site_title || document.title;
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

        if (Number(content.slots_total) > 0) {
          const open = Number(content.slots_open) > 0;
          ctx.beginPath();
          ctx.arc(49, 49, 14, 0, Math.PI * 2);
          ctx.fillStyle = '#0A0A0B';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(49, 49, 10, 0, Math.PI * 2);
          ctx.fillStyle = open ? '#23A55A' : '#F23F43';
          ctx.fill();
        }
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
  }, [content.site_icon, content.slots_open, content.slots_total, loading]);

  const [tab, setTab] = useState('work');
  const [activeId, setActiveId] = useState(projects[0]?.id);
  const [favoriteIds, setFavoriteIds] = useState(() => { try { return JSON.parse(localStorage.getItem('larry-favorites') || '[]'); } catch { return []; } });
  const [compareIds, setCompareIds] = useState([]);
  const [compareMode, setCompareMode] = useState(false);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  useEffect(() => { try { localStorage.setItem('larry-favorites', JSON.stringify(favoriteIds)); } catch {} }, [favoriteIds]);
  const toggleFavorite = (id) => setFavoriteIds(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]);
  const toggleCompare = (id) => setCompareIds(ids => ids.includes(id) ? ids.filter(item => item !== id) : ids.length < 2 ? [...ids, id] : ids);
  const comparedProjects = compareIds.map(id => projects.find(project => project.id === id)).filter(Boolean);
  const openComparedProject = (project) => {
    setActiveId(project.id);
    openProject(project);
  };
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

  // Fade the music out while a video is open or the tab is in the background, then bring it back.
  const [tabHidden, setTabHidden] = useState(() => document.hidden);
  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const quiet = !!lightbox?.video || tabHidden;
  const musicWasPlaying = useRef(false);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !entered) return;
    if (quiet) {
      musicWasPlaying.current = !audio.paused;
      if (audio.paused) return;
      return fadeMusic(0, 450, () => audio.pause());
    }
    if (!musicWasPlaying.current) return;
    musicWasPlaying.current = false;
    audio.play().catch(() => {});
    return fadeMusic(1, 1400);
  }, [quiet, entered]);

  useEffect(() => {
    if (projects.length && !projects.find((p) => p.id === activeId)) {
      setActiveId(projects[0].id);
    }
  }, [projects]);

  useEffect(() => {
    if (!loading) setActiveId(projects[0]?.id);
  }, [loading]);

  // Quick filter: press / or just start typing on the Work tab.
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);
  const pageRef = useRef(null);
  const listScrollRef = useRef(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const q = query.trim().toLowerCase();
  const shown = useMemo(
    () => projects.filter((p) => (!q || (p.title || '').toLowerCase().includes(q)) && (!favoritesOnly || favoriteIds.includes(p.id))),
    [projects, q, favoritesOnly, favoriteIds]
  );
  const closeSearch = () => {
    setSearchOpen(false);
    setQuery('');
  };

  useEffect(() => {
    if (shown.length && !shown.some((p) => p.id === activeId)) setActiveId(shown[0].id);
  }, [shown]);

  useEffect(() => {
    if (tab !== 'work') closeSearch();
  }, [tab]);

  useEffect(() => {
    const onKey = (e) => {
      if (tab !== 'work' || lightbox || !entered) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.key === 'Escape' && comparisonOpen) setComparisonOpen(false);
      else if (e.key === 'Escape' && searchOpen) closeSearch();
      else if (e.key === 'Escape' && compareMode) { setCompareMode(false); setCompareIds([]); }
      else if (e.key === '/') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key.length === 1 && e.key.trim()) {
        e.preventDefault();
        setSearchOpen(true);
        setQuery((prev) => prev + e.key);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, lightbox, entered, searchOpen, compareMode, compareIds.length, comparisonOpen]);

  useEffect(() => {
    const page = pageRef.current;
    const list = listScrollRef.current;
    const update = () => setShowBackToTop(
      (page?.scrollTop || 0) > 180 || (list?.scrollTop || 0) > 180
    );
    update();
    page?.addEventListener('scroll', update, { passive: true });
    list?.addEventListener('scroll', update, { passive: true });
    return () => {
      page?.removeEventListener('scroll', update);
      list?.removeEventListener('scroll', update);
    };
  }, []);

  useEffect(() => {
    const onHomeShortcut = (e) => {
      if (e.key !== 'Home' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const target = e.target;
      if (target instanceof HTMLElement &&
          (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      if (lightbox || !entered) return;
      e.preventDefault();
      pageRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      listScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('keydown', onHomeShortcut);
    return () => window.removeEventListener('keydown', onHomeShortcut);
  }, [lightbox, entered]);

  useEffect(() => {
    const el = searchRef.current;
    if (searchOpen && el && document.activeElement !== el) {
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }
  }, [searchOpen, query]);

  const activeProject = projects.find((p) => p.id === activeId) || projects[0];

  // Get the selected project's full image ready, so it opens without a loading flash.
  useEffect(() => preloadImage(activeProject?.image), [activeProject?.image]);

  // Project names fade in one after another, only the first time the page is entered.
  const [introDone, setIntroDone] = useState(false);
  useEffect(() => {
    if (!entered) return;
    const timer = setTimeout(() => setIntroDone(true), 1800);
    return () => clearTimeout(timer);
  }, [entered]);
  const intro = introDone ? null : entered ? 'play' : 'wait';

  const updated = loading ? null : lastUpdated(projects);

  const openProject = (p) => {
    if (!p) return;
    if (!p.image && !p.video) return;
    const el = document.querySelector(`[data-stack-card="${p.id}"]`);
    const r = el?.getBoundingClientRect();
    const origin = r && r.width > 0 ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
    setLightbox({ id: p.id, image: p.image || peekVideoThumb(p.video), title: p.title, origin, video: p.video });
    countView(p.id);
  };

  // Previous/next inside the fullscreen view, skipping projects with nothing to show.
  const viewable = projects.filter((p) => p.image || p.video);
  const stepProject = (dir, auto = false) => {
    const i = viewable.findIndex((p) => p.id === lightbox?.id);
    if (i < 0) return;
    const p = viewable[(i + dir + viewable.length) % viewable.length];
    setActiveId(p.id);
    setLightbox({ id: p.id, image: p.image || peekVideoThumb(p.video), title: p.title, origin: null, video: p.video });
    if (!auto) countView(p.id);
  };

  // Slideshow: images stay 4 seconds, videos 10.
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing || !lightbox) return;
    const timer = setTimeout(() => stepProject(1, true), lightbox.video ? 10000 : 4000);
    return () => clearTimeout(timer);
  }, [playing, lightbox?.id]);

  const closeLightbox = () => {
    setLightbox(null);
    setPlaying(false);
    const url = new URL(window.location.href);
    if (url.searchParams.has('p')) {
      url.searchParams.delete('p');
      window.history.replaceState(null, '', url);
    }
  };

  // A shared link (?p=project-id) opens that project once the visitor is in.
  const openedShared = useRef(false);
  useEffect(() => {
    if (!entered || loading || openedShared.current) return;
    openedShared.current = true;
    const id = new URLSearchParams(window.location.search).get('p');
    const p = projects.find((item) => item.id === id);
    if (!p) return;
    setActiveId(p.id);
    openProject(p);
  }, [entered, loading, projects]);

  const [shared, setShared] = useState(false);
  useEffect(() => setShared(false), [lightbox?.id]);
  const shareProject = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set('p', lightbox.id);
    try {
      await navigator.clipboard.writeText(url.href);
      setShared(true);
    } catch {
      window.prompt('Copy this link:', url.href);
    }
  };

  // Preload the images either side of the open one, so flipping through is quick.
  useEffect(() => {
    if (!lightbox) return;
    const list = projects.filter((p) => p.image || p.video);
    const i = list.findIndex((p) => p.id === lightbox.id);
    if (i < 0) return;
    [-1, 1].forEach((dir) => {
      const src = list[(i + dir + list.length) % list.length].image;
      if (src) new Image().src = src;
    });
  }, [lightbox?.id, projects]);

  const [copied, setCopied] = useState(false);
  const copyTimer = useRef(null);
  const copyDiscord = async () => {
    try {
      await navigator.clipboard.writeText(content.discord_username);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 1500);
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
    <div ref={pageRef} className="relative min-h-[100dvh] md:h-[100dvh] w-full overflow-y-auto md:overflow-hidden bg-[#0A0A0B] flex flex-col pt-14 md:pt-10 md:pb-14">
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

      <div ref={fitBoxRef} className="flex w-full justify-center md:min-h-0 md:flex-1 md:items-start">
      <div
        ref={fitContentRef}
        style={{ transform: fitScale < 1 ? `scale(${fitScale})` : undefined }}
        className="flex w-full max-w-4xl origin-top flex-shrink-0 flex-col md:flex-row items-start gap-8 md:px-8 px-6 my-16 md:my-0 md:min-h-[664px]"
      >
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

          {Number(content.slots_total) > 0 && (
            <div className="mt-3 flex items-center gap-2 text-xs text-[#8E8E93]">
              <i className={`bi ${Number(content.slots_open) > 0 ? 'bi-calendar2-check' : 'bi-calendar2-x'} text-[13px] leading-none`} aria-hidden="true" />
              {Number(content.slots_open) > 0
                ? `${content.slots_open} of ${content.slots_total} commission slots open`
                : 'Commission slots full'}
            </div>
          )}
          {Number(content.slots_total) > 0 && Number(content.slots_open) <= 0 && <AvailabilityNotifications />}

          {/* Navigation */}
          <nav className="mt-8 flex gap-5 text-xs" aria-label="Portfolio sections">
            {[
              ['work', 'Work'],
              ['about', 'About'],
              ['pricing', 'Pricing'],
              ['tos', 'Terms'],
              ...(content.faq?.length ? [['faq', 'FAQ']] : []),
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
            {tab === 'work' && (
              <button
                onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
                aria-label="Search projects"
                data-tip="Search" data-tip-text="Or press / (or just start typing)."
                className={`ml-auto py-1 transition-colors duration-200 ${searchOpen ? 'text-[#F5F5F7]' : 'text-[#636368] hover:text-white/80'}`}
              >
                <i className="bi bi-search text-[11px]" aria-hidden="true" />
              </button>
            )}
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
                <div>
                  <div className="mb-2 flex min-h-7 items-center gap-3 px-1">
                    <button
                      type="button"
                      onClick={() => setFavoritesOnly(value => !value)}
                      aria-pressed={favoritesOnly}
                      className={"flex items-center gap-1.5 text-[11px] transition " + (favoritesOnly ? "text-[#F5F5F7]" : "text-[#77777D] hover:text-[#F5F5F7]")}
                    >
                      <i className="bi bi-heart-fill text-[10px]" /> Favorites{favoriteIds.length ? " (" + favoriteIds.length + ")" : ""}
                    </button>
                    <span className="text-[#38383D]">·</span>
                    {compareMode ? (
                      <>
                        <span className="text-[11px] text-[#77777D]">{compareIds.length === 2 ? "2 of 2 selected" : compareIds.length === 0 ? "Select two projects · 0/2" : "Select one more · 1/2"}</span>
                        {compareIds.length === 2 && <button type="button" onClick={() => { setCompareMode(false); setComparisonOpen(true); }} className="text-[11px] text-[#F5F5F7] hover:text-white">View comparison</button>}
                        <button type="button" onClick={() => { setCompareMode(false); setCompareIds([]); }} className="ml-auto text-[11px] text-[#77777D] transition hover:text-white">Cancel</button>
                      </>
                    ) : compareIds.length === 2 ? (
                      <>
                        <span className="text-[11px] text-[#77777D]">2 projects selected</span>
                        <button type="button" onClick={() => setComparisonOpen(true)} className="text-[11px] text-[#F5F5F7] transition hover:text-white">View comparison</button>
                        <button type="button" onClick={() => setCompareMode(true)} className="text-[11px] text-[#77777D] transition hover:text-white">Edit</button>
                        <button type="button" onClick={() => setCompareIds([])} className="ml-auto text-[11px] text-[#77777D] transition hover:text-white">Clear</button>
                      </>
                    ) : (
                      <button type="button" onClick={() => { setCompareMode(true); setCompareIds([]); }} className="flex items-center gap-1.5 text-[11px] text-[#77777D] transition hover:text-[#F5F5F7]">
                        <i className="bi bi-columns-gap text-[10px]" /> Compare projects
                      </button>
                    )}
                  </div>
                  {compareMode && (
                    <p className="mb-2 px-1 text-[10px] text-[#636368]">Select two projects from the list. The comparison opens in a focused full-screen view.</p>
                  )}
                  {searchOpen && (
                    <div className="mb-3 flex items-center gap-2.5 rounded-lg bg-white/[0.04] px-3 py-2 text-sm">
                      <i className="bi bi-search text-[11px] text-[#636368]" aria-hidden="true" />
                      <input
                        ref={searchRef}
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            closeSearch();
                          } else if (e.key === 'Enter' && shown[0]) {
                            e.preventDefault();
                            setActiveId(shown[0].id);
                            closeSearch();
                            e.currentTarget.blur();
                          }
                        }}
                        placeholder="Filter projects"
                        spellCheck={false}
                        autoComplete="off"
                        className="min-w-0 flex-1 bg-transparent text-[#F5F5F7] outline-none placeholder:text-[#636368]"
                      />
                      <button
                        onClick={closeSearch}
                        aria-label="Close search"
                        className="text-[#636368] transition-colors hover:text-white/80"
                      >
                        <i className="bi bi-x-lg text-[10px]" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                  <ScrollArea scrollRef={listScrollRef} className="md:max-h-[calc(100dvh-300px)]">
                    {shown.length === 0 && (q || favoritesOnly) && (
                      <p className="px-3 py-6 text-sm text-[#636368]">
                        {favoritesOnly && favoriteIds.length === 0
                          ? "You haven’t saved any favorites yet."
                          : q ? `No projects match “${query.trim()}”.` : "No saved favorites are available in this list."}
                      </p>
                    )}
                    <ProjectList intro={intro} projects={shown} featuredId={content.featured} newTags={content.new_tags} activeId={activeId} onSelect={setActiveId} onOpen={openProject} compareIds={compareIds} compareMode={compareMode} onCompare={toggleCompare} />
                  </ScrollArea>
                  {updated && <p className="mt-2 px-3 text-[11px] text-[#636368] md:hidden">Updated {updated}</p>}
                  {compareMode && compareIds.length < 2 && (
                    <p className="mt-3 px-1 text-[11px] text-[#77777D] md:hidden">{compareIds.length === 0 ? "Select two projects to compare." : "Select one more project to compare."}</p>
                  )}
                  {activeProject && shown.length > 0 && (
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
                        <div className="pointer-events-none absolute inset-0">
                          <div className="absolute inset-0 bg-[radial-gradient(circle_at_0%_100%,rgba(0,0,0,0.65),transparent_40%)]" />
                          <i className="bi bi-play-fill absolute bottom-2.5 left-3 text-2xl text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)]" aria-hidden="true" />
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>
              )}
              {tab !== 'work' && (
                <ScrollArea className="md:max-h-[calc(100dvh-300px)]">
                  {tab === 'about' && <AboutPanel content={content} />}
                  {tab === 'pricing' && <PricingPanel content={content} />}
                  {tab === 'tos' && <TOSPanel content={content} />}
                  {tab === 'faq' && <FAQPanel content={content} />}
                </ScrollArea>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right Column — Stacked Preview (work tab only) */}
        <AnimatePresence mode="wait" initial={false}>
          {tab === 'work' && shown.length > 0 && (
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
                projects={shown}
                activeId={activeId}
                onSelect={setActiveId}
                onOpen={openProject}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      </div>

      {/* Bottom-left corner on wider screens; phones show it under the list instead. */}
      {tab === 'work' && updated && (
        <p className="absolute bottom-6 left-6 hidden text-[11px] text-[#636368] md:block">Updated {updated}</p>
      )}

      <AnimatePresence>
        {showBackToTop && entered && !lightbox && (
          <motion.button
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              pageRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
              listScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-label="Back to top"
            data-tip="Back to top"
            data-tip-text="Or press the Home key."
            className="fixed bottom-6 right-6 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-[#1C1C1E]/90 text-white/75 shadow-lg shadow-black/20 backdrop-blur-md transition-colors hover:bg-[#2C2C2E] hover:text-white"
          >
            <i className="bi bi-arrow-up text-sm" aria-hidden="true" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="absolute bottom-4 md:bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2 whitespace-nowrap">
        <a
          href={content.discord_link}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 transition-opacity hover:opacity-80">
          <img src={content.discord_icon} alt="Discord" className="h-3.5 w-3.5 object-contain" />
          <span className="text-xs text-[#F5F5F7]/70">{content.discord_username}</span>
          <DiscordStatus discordLink={content.discord_link} />
        </a>
        <button
          onClick={copyDiscord}
          aria-label={copied ? 'Copied' : 'Copy Discord username'}
          data-tip={copied ? 'Copied' : 'Copy username'}
          data-tip-text="Add me from your Discord app."
          className="flex h-6 w-6 items-center justify-center rounded-md text-[#8E8E93] transition-colors hover:bg-[#1C1C1E] hover:text-[#F5F5F7]"
        >
          <i className={`bi ${copied ? 'bi-check2' : 'bi-copy'} text-xs`} aria-hidden="true" />
        </button>
        <LocalTime />
      </footer>

      <AnimatePresence>
        {comparisonOpen && comparedProjects.length === 2 && (
          <ProjectComparisonView
            projects={comparedProjects}
            onClose={() => setComparisonOpen(false)}
            onRemove={(id) => {
              setCompareIds(ids => ids.filter(item => item !== id));
              setComparisonOpen(false);
            }}
            onOpen={(project) => {
              setComparisonOpen(false);
              openComparedProject(project);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {lightbox && (
          <Lightbox
            {...lightbox}
            onClose={closeLightbox}
            onShare={shareProject}
            shared={shared}
            isFavorite={favoriteIds.includes(lightbox.id)}
            onToggleFavorite={() => toggleFavorite(lightbox.id)}
            playing={playing}
            onPlayingChange={viewable.length > 1 ? setPlaying : undefined}
            onPrev={viewable.length > 1 ? () => stepProject(-1) : undefined}
            onNext={viewable.length > 1 ? () => stepProject(1) : undefined}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
