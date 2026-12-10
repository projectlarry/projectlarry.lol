import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useIsPresent } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import VideoPlayer from './VideoPlayer';
import ZoomImage from './ZoomImage';

const EASE = [0.16, 1, 0.3, 1];

// The thumbnail is already on the page, so its size is usually known instantly.
const readRatio = (src) => {
  if (!src || typeof Image === 'undefined') return null;
  const img = new Image();
  img.src = src;
  return img.complete && img.naturalWidth ? img.naturalWidth / img.naturalHeight : null;
};

function LightboxMedia({ image, title, video, origin, onClose, onBox }) {
  const isPresent = useIsPresent();
  const [ratio, setRatio] = useState(() => readRatio(image) || 16 / 9);
  const [opened, setOpened] = useState(false); // open animation finished
  const [ready, setReady] = useState(false); // video has a frame to show

  useEffect(() => {
    if (!image) return;
    const img = new Image();
    img.onload = () => img.naturalWidth && setRatio(img.naturalWidth / img.naturalHeight);
    img.src = image;
  }, [image]);

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1000;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const maxW = vw * 0.96;
  const maxH = vh * 0.94;

  // Target box hugs the media's real shape instead of filling the whole screen.
  let tW = maxW;
  let tH = maxW / ratio;
  if (tH > maxH) {
    tH = maxH;
    tW = maxH * ratio;
  }
  const tLeft = (vw - tW) / 2;
  const tTop = (vh - tH) / 2;

  const hasOrigin = origin && origin.width > 0;
  const startW = hasOrigin ? origin.width : tW * 0.9;
  const startH = hasOrigin ? origin.height : tH * 0.9;
  const startX = hasOrigin ? origin.left : tLeft + (tW - startW) / 2;
  const startY = hasOrigin ? origin.top : tTop + (tH - startH) / 2;
  const startOpacity = hasOrigin ? 1 : 0;

  const showVideo = video && opened && ready;
  useEffect(() => onBox({ left: tLeft, top: tTop + 12, width: tW }), [tLeft, tTop, tW]);

  return (
    <>
      <motion.div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          borderRadius: 16,
          overflow: 'hidden',
          willChange: 'transform',
          backgroundColor: '#000',
        }}
        initial={{ x: startX, y: startY, width: startW, height: startH, opacity: startOpacity }}
        animate={{ x: tLeft, y: tTop, width: tW, height: tH, opacity: 1 }}
        exit={{ x: startX, y: startY, width: startW, height: startH, opacity: startOpacity }}
        transition={{ duration: 0.5, ease: EASE }}
        onAnimationComplete={() => setOpened(true)}
        onClick={(e) => e.stopPropagation()}
      >
        {/* The thumbnail morphs into place first, exactly like the card it came from */}
        {image && <div className="shimmer absolute inset-0" />}
        {image && !video && <ZoomImage src={image} alt={title} closing={!isPresent} />}
        {image && video && (
          <img src={image} alt={title} draggable={false} className="absolute inset-0 h-full w-full object-cover" />
        )}

        {video && (
          <>
            {opened && !ready && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/25 border-t-white" />
              </div>
            )}
            {/* Player loads underneath, then crossfades in once the morph is done and a frame is ready */}
            <motion.div
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: showVideo ? 1 : 0 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={{ duration: 0.35, ease: EASE }}
              style={{ pointerEvents: showVideo ? 'auto' : 'none' }}
            >
              <VideoPlayer
                src={video}
                poster={image}
                title={title}
                autoPlay={opened}
                onReady={() => setReady(true)}
                closing={!isPresent}
              />
            </motion.div>
          </>
        )}
      </motion.div>
      <motion.button
        onClick={onClose}
        aria-label="Close"
        data-tip="Close" data-tip-text="Or press Esc."
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.1 } }}
        transition={{ duration: 0.3, delay: 0.25, ease: EASE }}
        style={{ left: tLeft + tW - 48, top: tTop + 12 }}
        className="absolute z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white backdrop-blur-md transition-colors hover:bg-black/70"
      >
        <X className="h-4 w-4" />
      </motion.button>
    </>
  );
}

// Keyboard shortcuts for whatever is open. Fades in after the open animation, hides after a few
// idle seconds and comes back when the mouse moves, like video controls. Desktop only.
const SHORTCUTS = {
  image: (browse) => [
    browse && [['←', '→'], 'Browse'],
    [['+', '−'], 'Zoom'],
    [['0'], 'Reset'],
    [['Esc'], 'Close'],
  ],
  video: () => [
    [['Space'], 'Play'],
    [['←', '→'], 'Seek'],
    [['M'], 'Mute'],
    [['F'], 'Fullscreen'],
    [['Esc'], 'Close'],
  ],
};

const Kbd = ({ children }) => (
  <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-white/10 bg-white/[0.07] px-1.5 text-[11px] font-semibold leading-none text-white shadow-[0_1px_0_rgba(255,255,255,0.08)]">
    {children}
  </kbd>
);

function KeyHints({ video, browse, box }) {
  const [desktop] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches
  );
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!desktop) return;
    let hideTimer;
    const ping = () => {
      setShow(true);
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => setShow(false), 3000);
    };
    const first = setTimeout(ping, 550);
    window.addEventListener('mousemove', ping);
    return () => {
      clearTimeout(first);
      clearTimeout(hideTimer);
      window.removeEventListener('mousemove', ping);
    };
  }, [desktop]);

  if (!desktop || !box) return null;
  const items = (video ? SHORTCUTS.video() : SHORTCUTS.image(browse)).filter(Boolean);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key={video ? 'video' : 'image'}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.3, ease: EASE }}
          style={box}
          className="pointer-events-none absolute z-20 flex justify-center px-2"
        >
          <div
            aria-label="Keyboard shortcuts"
            className="flex max-w-full items-center justify-center gap-1 overflow-hidden rounded-xl border border-white/[0.06] bg-[#1C1C1E] px-1.5 py-1.5 text-xs font-medium text-[#F5F5F7] shadow-xl shadow-black/60"
          >
            {items.map(([keys, label], i) => (
              <div key={label} className="flex min-w-0 items-center">
                {i > 0 && <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-white/10" />}
                <span className="flex h-7 items-center gap-1.5 whitespace-nowrap rounded-lg px-1.5">
                  <span className="flex items-center gap-1">
                    {keys.map((k) => (
                      <Kbd key={k}>{k}</Kbd>
                    ))}
                  </span>
                  <span className="text-[11px] text-white/80">{label}</span>
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const ARROW =
  'absolute top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition-colors hover:bg-black/70';

export default function Lightbox({ id, onClose, onPrev, onNext, onShare, shared, onFavorite, favorited, playing, onPlayingChange, ...media }) {
  const touchStart = useRef(null);
  const [box, setBox] = useState(null);

  // Esc closes, left/right arrows change project (inside a video they still seek).
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ') onPlayingChange?.(false);
      if (e.defaultPrevented || document.fullscreenElement) return;
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') onPrev?.();
      else if (e.key === 'ArrowRight') onNext?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, onPrev, onNext, onPlayingChange]);

  // Swipe on phones. Dragging the video's progress bar doesn't count.
  const onTouchStart = (e) => {
    const t = e.touches[0];
    const skip = e.touches.length > 1 || e.target.closest('.touch-none');
    touchStart.current = skip ? null : { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
    if (dx < 0) onNext?.();
    else onPrev?.();
  };

  // Touching, clicking, scrolling or pressing a key stops the slideshow.
  const stopSlideshow = (e) => {
    if (playing && !e.target.closest?.('[data-toolbar]')) onPlayingChange?.(false);
  };
  // Same bar and buttons as the zoom controls.
  const tool = 'flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[#F5F5F7] transition-colors hover:bg-white/10';

  const arrow = (onClick) => (e) => {
    e.stopPropagation();
    onClick();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: EASE }}
      data-lightbox
      data-project-id={id}
      onClick={onClose}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onPointerDownCapture={stopSlideshow}
      onWheelCapture={stopSlideshow}
      className="fixed inset-0 z-50 bg-black/90"
    >
      <LightboxMedia key={id} onClose={onClose} onBox={setBox} {...media} />
      <KeyHints video={!!media.video} browse={!!onNext} box={box} />
      <div data-toolbar onClick={(e) => e.stopPropagation()} className="absolute left-3 top-3 z-10 flex items-center gap-1 rounded-xl bg-[#1C1C1E] p-1 shadow-xl shadow-black/60">
        {onPlayingChange && (
          <button onClick={() => onPlayingChange(!playing)} className={tool} aria-label={playing ? 'Pause slideshow' : 'Play slideshow'} data-tip={playing ? 'Pause slideshow' : 'Play slideshow'} data-tip-text={playing ? 'Stay on this project.' : 'Flips through every project on its own.'}>
            <i className={`bi ${playing ? 'bi-pause-fill' : 'bi-collection-play'} text-sm`} aria-hidden="true" />
          </button>
        )}
        {onShare && (
          <button onClick={onShare} className={tool} aria-label={shared ? 'Link copied' : 'Copy link to this project'} data-tip={shared ? 'Link copied' : 'Share'} data-tip-text="Copies a link that opens this project.">
            <i className={`bi ${shared ? 'bi-check2' : 'bi-share'} text-sm`} aria-hidden="true" />
          </button>
        )}
        {onFavorite && (
          <button onClick={onFavorite} className={tool} aria-pressed={favorited} aria-label={favorited ? 'Remove from favorites' : 'Add to favorites'} data-tip={favorited ? 'Favorited' : 'Favorite'} data-tip-text={favorited ? 'Click again to remove it from your favorites.' : 'Saves it to your favorites on the Work tab.'}>
            <i className={`bi ${favorited ? 'bi-heart-fill' : 'bi-heart'} text-sm`} aria-hidden="true" />
          </button>
        )}
      </div>
      {onPrev && (
        <button onClick={arrow(onPrev)} aria-label="Previous project" data-tip="Previous" data-tip-text="Or press the left arrow key." className={`${ARROW} left-3`}>
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}
      {onNext && (
        <button onClick={arrow(onNext)} aria-label="Next project" data-tip="Next" data-tip-text="Or press the right arrow key." className={`${ARROW} right-3`}>
          <ChevronRight className="h-5 w-5" />
        </button>
      )}
    </motion.div>
  );
}
