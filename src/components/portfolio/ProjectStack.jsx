import { useEffect, useRef, useState, useLayoutEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ProjectThumb from './ProjectThumb';

const EASE = [0.22, 1, 0.36, 1];

// Muted looping preview that plays while the card is hovered. The file is only
// requested the first time it is hovered.
function HoverVideo({ src, play }) {
  const ref = useRef(null);
  const [wanted, setWanted] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (play && !wanted) {
      setWanted(true);
      return;
    }
    const v = ref.current;
    if (!v) return;
    if (play) {
      v.play().catch(() => {});
    } else {
      v.pause();
      v.currentTime = 0;
      setReady(false);
    }
  }, [play, wanted]);

  return (
    <video
      ref={ref}
      src={wanted ? src : undefined}
      muted
      loop
      playsInline
      preload="none"
      onPlaying={() => setReady(true)}
      className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${ready && play ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}

export default function ProjectStack({ projects, activeId, onSelect, onOpen }) {
  const containerRef = useRef(null);
  const firstCardRef = useRef(null);
  const [slot, setSlot] = useState(0);
  const [containerH, setContainerH] = useState(0);
  const [hoverId, setHoverId] = useState(null);

  useLayoutEffect(() => {
    const measure = () => {
      const card = firstCardRef.current;
      const container = containerRef.current;
      if (card && container) {
        setSlot(card.offsetHeight + 16);
        setContainerH(container.offsetHeight);
      }
    };
    measure();
    // re-measure whenever the stack or its cards change size, so the title stays lined up
    const ro = new ResizeObserver(measure);
    if (containerRef.current) ro.observe(containerRef.current);
    if (firstCardRef.current) ro.observe(firstCardRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const activeIdx = Math.max(0, projects.findIndex((p) => p.id === activeId));
  const activeProject = projects[activeIdx];
  const translateY = slot ? containerH / 2 - slot / 2 - activeIdx * slot : 0;

  // Bottom edge of the title = just above the active card's top edge.
  const cardH = Math.max(0, slot - 16);
  const titleBottom = containerH / 2 - cardH / 2 - 14;

  return (
    <div className="relative w-full">
      <div
        ref={containerRef}
        className="relative w-full h-[64vh] md:h-[600px] overflow-hidden"
        style={{
          maskImage: 'linear-gradient(to bottom, transparent 0%, black 16%, black 84%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 16%, black 84%, transparent 100%)',
        }}
      >
        <div
          className="flex flex-col items-center gap-4"
          style={{
            transform: `translateY(${translateY}px)`,
            transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
            willChange: 'transform',
          }}
        >
          {projects.map((p, idx) => {
            const dist = Math.abs(idx - activeIdx);
            const isActive = p.id === activeId;
            const opacity = isActive ? 1 : Math.max(0.03, 0.2 - dist * 0.06);
            const scale = isActive ? 1 : Math.max(0.7, 0.9 - dist * 0.07);
            const blur = isActive ? 0 : Math.min(12, 3 + dist * 2.5);
            return (
              <motion.div
                key={p.id}
                data-stack-card={p.id}
                ref={idx === 0 ? firstCardRef : null}
                animate={{ opacity, scale }}
                transition={{ duration: 0.4, ease: EASE }}
                onClick={() => (isActive ? onOpen?.(p) : onSelect(p.id))}
                onMouseEnter={() => setHoverId(p.id)}
                onMouseLeave={() => setHoverId((id) => (id === p.id ? null : id))}
                className="group relative w-full aspect-[5/4] rounded-2xl overflow-hidden bg-[#1C1C1E] cursor-pointer"
                style={{ transformOrigin: 'center', filter: `blur(${blur}px)`, willChange: 'transform, opacity' }}
              >
                {p.image || p.video ? (
                  <div className={`h-full w-full transition-[filter,transform] duration-500 ${p.video && !p.image ? `scale-110 blur-[10px] brightness-50 ${isActive ? 'group-hover:scale-100 group-hover:blur-0 group-hover:brightness-100' : ''}` : ''}`}>
                    <ProjectThumb image={p.image} video={p.video} title={p.title} />
                  </div>
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#242428] to-[#111113] p-8 text-center">
                    <span className="max-w-xs text-sm font-medium text-white/45">{p.title}</span>
                  </div>
                )}
                {isActive && (p.image || p.video) && (
                  <div className="pointer-events-none absolute bottom-2 right-2 z-10 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100">
                    <i className="bi bi-arrows-angle-expand text-[10px]" aria-hidden="true" />
                    <span>Click to expand</span>
                  </div>
                )}
                {p.video && isActive && <HoverVideo src={p.video} play={hoverId === p.id} />}
                {p.video && (
                  <div className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-300 ${isActive ? 'group-hover:opacity-0' : ''}`}>
                    <i className="bi bi-play-fill ml-2 text-7xl text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.45)]" aria-hidden="true" />
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Title of the selected project, sitting just above its card (outside the edge fade). */}
      {slot > 0 && activeProject && (
        <div
          className="pointer-events-none absolute inset-x-0 h-6"
          style={{ top: titleBottom, transform: 'translateY(-100%)' }}
        >
          <AnimatePresence initial={false}>
            <motion.p
              key={activeProject.id}
              initial={{ opacity: 0, y: 6, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -4, filter: 'blur(4px)', transition: { duration: 0.15, ease: 'easeOut' } }}
              // wait for the card stack to finish sliding (0.55s) before the new title shows up
              transition={{ duration: 0.35, ease: EASE, delay: 0.5 }}
              className="absolute inset-0 truncate px-4 text-center text-sm font-medium leading-6 text-[#F5F5F7]"
            >
              {activeProject.title}
            </motion.p>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
