import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import VideoPlayer from './VideoPlayer';

const EASE = [0.16, 1, 0.3, 1];

export default function Lightbox({ image, title, video, origin, onClose }) {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1000;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const tW = vw * 0.96;
  const tH = vh * 0.94;
  const tLeft = (vw - tW) / 2;
  const tTop = (vh - tH) / 2;

  const hasOrigin = origin && origin.width > 0;
  const startW = hasOrigin ? origin.width : tW * 0.9;
  const startH = hasOrigin ? origin.height : tH * 0.9;
  const startX = hasOrigin ? origin.left : tLeft + (tW - startW) / 2;
  const startY = hasOrigin ? origin.top : tTop + (tH - startH) / 2;
  const startOpacity = hasOrigin ? 1 : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: EASE }}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/90"
    >
      <button
        onClick={onClose}
        className="absolute top-5 right-5 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 border border-white/20 text-white transition-colors hover:bg-white/20"
      >
        <X className="h-5 w-5" />
      </button>
      <motion.div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          borderRadius: 16,
          overflow: 'hidden',
          willChange: 'transform',
        }}
        initial={{ x: startX, y: startY, width: startW, height: startH, opacity: startOpacity }}
        animate={{ x: tLeft, y: tTop, width: tW, height: tH, opacity: 1 }}
        exit={{ x: startX, y: startY, width: startW, height: startH, opacity: startOpacity }}
        transition={{ duration: 0.5, ease: EASE }}
        onClick={(e) => {
          // For videos, clicking the empty space around the player closes the lightbox.
          if (!video) e.stopPropagation();
        }}
      >
        {video ? (
          <VideoPlayer src={video} poster={image} title={title} />
        ) : (
          <img src={image} alt={title} className="h-full w-full object-cover" />
        )}
      </motion.div>
    </motion.div>
  );
}

