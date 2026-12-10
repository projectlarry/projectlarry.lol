import { useState, useRef, useEffect } from 'react';

const MAX = 4;
const START = { s: 1, x: 0, y: 0 };

// Fullscreen image with zoom: wheel, pinch, double-click, drag, buttons and +/-/0 keys.
export default function ZoomImage({ src, alt, closing }) {
  const ref = useRef(null);
  const pointers = useRef(new Map());
  const [view, setView] = useState(START);
  const [dragging, setDragging] = useState(false);

  // Zooms by a factor while keeping the point under the cursor/fingers in place.
  const zoom = (factor, clientX, clientY, dx = 0, dy = 0) => {
    const box = ref.current.getBoundingClientRect();
    const cx = clientX === undefined ? 0 : clientX - box.left - box.width / 2;
    const cy = clientY === undefined ? 0 : clientY - box.top - box.height / 2;
    setView((v) => {
      const s = Math.min(MAX, Math.max(1, v.s * factor));
      const k = s / v.s;
      const limitX = (box.width * (s - 1)) / 2;
      const limitY = (box.height * (s - 1)) / 2;
      return {
        s,
        x: Math.min(limitX, Math.max(-limitX, cx - (cx - v.x) * k + dx)),
        y: Math.min(limitY, Math.max(-limitY, cy - (cy - v.y) * k + dy)),
      };
    });
  };

  useEffect(() => {
    const el = ref.current;
    const onWheel = (e) => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.002), e.clientX, e.clientY);
    };
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey) return;
      if (e.key === '+' || e.key === '=') zoom(1.5);
      else if (e.key === '-') zoom(1 / 1.5);
      else if (e.key === '0') setView(START);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (closing) setView(START);
  }, [closing]);

  const onDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setDragging(true);
  };

  const onMove = (e) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
    pointers.current.set(e.pointerId, next);
    if (other) {
      // pinch
      const before = Math.hypot(prev.x - other.x, prev.y - other.y);
      const after = Math.hypot(next.x - other.x, next.y - other.y);
      if (before) zoom(after / before, (next.x + other.x) / 2, (next.y + other.y) / 2, (next.x - prev.x) / 2, (next.y - prev.y) / 2);
    } else {
      zoom(1, undefined, undefined, next.x - prev.x, next.y - prev.y);
    }
  };

  const onUp = (e) => {
    pointers.current.delete(e.pointerId);
    if (!pointers.current.size) setDragging(false);
  };

  const zoomed = view.s > 1.001;
  const btn = 'flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[#F5F5F7] transition-colors hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-transparent';

  return (
    <>
      <div
        ref={ref}
        data-zoom
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onDoubleClick={(e) => (zoomed ? setView(START) : zoom(2.5, e.clientX, e.clientY))}
        // "touch-none" while zoomed also stops a drag from counting as a swipe to the next project
        className={`absolute inset-0 select-none overflow-hidden ${zoomed ? `touch-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'}` : 'cursor-default'}`}
        style={{ touchAction: 'none' }}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          className="h-full w-full object-cover"
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`,
            transition: dragging ? 'none' : 'transform 0.18s ease-out',
          }}
        />
      </div>
      <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-xl bg-[#1C1C1E] p-1 shadow-xl shadow-black/60">
        <button onClick={() => zoom(1 / 1.5)} disabled={!zoomed} className={btn} aria-label="Zoom out" data-tip="Zoom out" data-tip-text="Or press the - key.">
          <i className="bi bi-dash-lg text-sm" aria-hidden="true" />
        </button>
        <button onClick={() => setView(START)} className={`${btn} w-14 text-xs tabular-nums`} aria-label="Reset zoom" data-tip="Reset zoom" data-tip-text="Back to 100%. Or press 0.">
          {Math.round(view.s * 100)}%
        </button>
        <button onClick={() => zoom(1.5)} disabled={view.s >= MAX} className={btn} aria-label="Zoom in" data-tip="Zoom in" data-tip-text="Or scroll, pinch or double-click.">
          <i className="bi bi-plus-lg text-sm" aria-hidden="true" />
        </button>
      </div>
    </>
  );
}
