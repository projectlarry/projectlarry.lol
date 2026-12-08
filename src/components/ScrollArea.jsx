import { useCallback, useEffect, useRef, useState } from 'react';

// Scroll container with a slim custom thumb instead of the browser's default bar.
// The thumb fades in on hover or while scrolling, can be dragged, and the edges
// only fade out where there is more content to scroll to.
export default function ScrollArea({ children, className = '' }) {
  const ref = useRef(null);
  const timer = useRef(null);
  const drag = useRef(null);
  const [thumb, setThumb] = useState({ top: 0, height: 0, visible: false });
  const [edges, setEdges] = useState({ top: false, bottom: false });
  const [active, setActive] = useState(false);
  const [dragging, setDragging] = useState(false);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    const max = scrollHeight - clientHeight;
    const scrollable = max > 1;
    const height = Math.max(36, (clientHeight / scrollHeight) * clientHeight);
    const top = scrollable ? (scrollTop / max) * (clientHeight - height) : 0;
    setThumb({ top, height, visible: scrollable });
    setEdges({ top: scrollTop > 2, bottom: scrollable && scrollTop < max - 2 });
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => { ro.disconnect(); clearTimeout(timer.current); };
  }, [update]);

  const onScroll = () => {
    update();
    setActive(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setActive(false), 900);
  };

  const onThumbDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, scrollTop: ref.current.scrollTop };
    setDragging(true);
  };
  const onThumbMove = (e) => {
    if (!drag.current) return;
    const el = ref.current;
    const track = el.clientHeight - thumb.height;
    const max = el.scrollHeight - el.clientHeight;
    el.scrollTop = drag.current.scrollTop + ((e.clientY - drag.current.y) / track) * max;
  };
  const onThumbUp = () => { drag.current = null; setDragging(false); };

  const fadeTop = edges.top ? 24 : 0;
  const fadeBottom = edges.bottom ? 28 : 0;
  const mask = `linear-gradient(to bottom, transparent 0, black ${fadeTop}px, black calc(100% - ${fadeBottom}px), transparent 100%)`;

  return (
    <div className={`group relative ${className}`}>
      <div
        ref={ref}
        onScroll={onScroll}
        className="scrollbar-hide max-h-[inherit] overflow-y-auto overscroll-contain"
        style={{ WebkitMaskImage: mask, maskImage: mask }}
      >
        {children}
      </div>
      {thumb.visible && (
        <div
          className={`pointer-events-none absolute inset-y-0 -right-3 hidden w-3 transition-opacity duration-300 md:block ${
            active || dragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
          aria-hidden="true"
        >
          <div
            onPointerDown={onThumbDown}
            onPointerMove={onThumbMove}
            onPointerUp={onThumbUp}
            onPointerCancel={onThumbUp}
            style={{ transform: `translateY(${thumb.top}px)`, height: thumb.height }}
            className="pointer-events-auto absolute right-1 flex w-2 cursor-grab touch-none justify-end active:cursor-grabbing"
          >
            <div className={`h-full rounded-full transition-all duration-150 ${dragging ? 'w-[5px] bg-white/45' : 'w-[3px] bg-white/20 hover:w-[5px] hover:bg-white/40'}`} />
          </div>
        </div>
      )}
    </div>
  );
}
