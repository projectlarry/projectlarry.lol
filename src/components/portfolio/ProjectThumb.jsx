import { useState } from 'react';
import { useVideoThumb } from '@/lib/videoThumb';

// Starts soft and slightly zoomed, then sharpens into place once it has loaded.
const FADE = 'transition-[opacity,filter,transform] duration-500 ease-out';
const IN = 'opacity-100 blur-0 scale-100';
const OUT = 'opacity-0 blur-lg scale-105';

// Shows the project's image, or the middle frame of its video when there's no image.
export default function ProjectThumb({ image, video, title }) {
  const thumb = useVideoThumb(image ? null : video);
  const [shown, setShown] = useState(false);
  const [loadedImage, setLoadedImage] = useState(null);

  if (image) {
    return (
      <div className="relative h-full w-full">
        {loadedImage !== image && <div className="shimmer absolute inset-0" />}
        <img
          src={image}
          alt={title}
          onLoad={() => setLoadedImage(image)}
          onError={() => setLoadedImage(image)}
          className={`relative h-full w-full object-cover ${FADE} ${loadedImage === image ? IN : OUT}`}
        />
      </div>
    );
  }

  if (thumb) {
    return (
      <img
        src={thumb}
        alt={title}
        onLoad={() => setShown(true)}
        className={`h-full w-full object-cover ${FADE} ${shown ? IN : OUT}`}
      />
    );
  }

  // Couldn't grab a frame (host blocks CORS): show the video itself paused on its middle frame.
  if (thumb === null) {
    return (
      <video
        src={video}
        muted
        playsInline
        preload="metadata"
        aria-label={title}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (isFinite(v.duration)) v.currentTime = v.duration / 2;
        }}
        onSeeked={() => setShown(true)}
        className={`pointer-events-none h-full w-full object-cover ${FADE} ${shown ? IN : OUT}`}
      />
    );
  }

  // Still working on it.
  return <div className="shimmer h-full w-full" />;
}
