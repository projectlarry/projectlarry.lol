import { useState, useEffect } from 'react';
import { motion, useIsPresent } from 'framer-motion';
import { X } from 'lucide-react';
import VideoPlayer from './VideoPlayer';

const EASE = [0.16, 1, 0.3, 1];

// The thumbnail is already on the page, so its size is usually known instantly.
const readRatio = (src) => {
  if (!src || typeof Image === 'undefined') return null;
  const img = new Image();
  img.src = src;
  return img.complete && img.naturalWidth ? img.naturalWidth / img.naturalHeight : null;
};

export default function Lightbox({ image, title, video, origin, onClose }) {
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

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: EASE }}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/90"
    >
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
        {image && (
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
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.1 } }}
        transition={{ duration: 0.3, delay: 0.25, ease: EASE }}
        style={{ left: tLeft + tW - 48, top: tTop + 12 }}
        className="absolute z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white backdrop-blur-md transition-colors hover:bg-black/70"
      >
        <X className="h-4 w-4" />
      </motion.button>
    </motion.div>
  );
}
