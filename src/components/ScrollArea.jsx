import { useCallback, useEffect, useRef, useState } from 'react';

// Scrolls with the wheel, trackpad or touch, with no scrollbar at all.
// The edges only fade where there is more content to scroll to.
export default function ScrollArea({ children, className = '', scrollRef = null }) {
  const ref = useRef(null);
  const [edges, setEdges] = useState({ top: false, bottom: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    setEdges({ top: el.scrollTop > 2, bottom: max > 1 && el.scrollTop < max - 2 });
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [update]);

  const mask = `linear-gradient(to bottom, transparent 0, black ${edges.top ? 24 : 0}px, black calc(100% - ${edges.bottom ? 28 : 0}px), transparent 100%)`;

  return (
    <div className={className}>
      <div
        ref={(node) => {
          ref.current = node;
          if (scrollRef) scrollRef.current = node;
        }}
        onScroll={update}
        className="scrollbar-hide max-h-[inherit] overflow-y-auto overscroll-contain"
        style={{ WebkitMaskImage: mask, maskImage: mask }}
      >
        {children}
      </div>
    </div>
  );
}
