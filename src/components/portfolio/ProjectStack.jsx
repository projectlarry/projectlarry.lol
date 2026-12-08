import { useRef, useState, useLayoutEffect } from 'react';
import { motion } from 'framer-motion';
import ProjectThumb from './ProjectThumb';


export default function ProjectStack({ projects, activeId, onSelect, onOpen }) {
  const containerRef = useRef(null);
  const firstCardRef = useRef(null);
  const [slot, setSlot] = useState(0);
  const [containerH, setContainerH] = useState(0);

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
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const activeIdx = Math.max(0, projects.findIndex((p) => p.id === activeId));
  const translateY = slot ? containerH / 2 - slot / 2 - activeIdx * slot : 0;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[64vh] overflow-hidden"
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
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => (isActive ? onOpen?.(p) : onSelect(p.id))}
              className="relative w-full aspect-[5/4] rounded-2xl overflow-hidden bg-[#1C1C1E] cursor-pointer"
              style={{ transformOrigin: 'center', filter: `blur(${blur}px)`, willChange: 'transform, opacity' }}
            >
              {p.image || p.video ? (
                <ProjectThumb image={p.image} video={p.video} title={p.title} />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#242428] to-[#111113] p-8 text-center">
                  <span className="max-w-xs text-sm font-medium text-white/45">{p.title}</span>
                </div>
              )}
              {p.video && (
                <div className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                  <i className="bi bi-play-fill text-sm text-white" aria-hidden="true" />
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}