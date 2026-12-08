import { useState, useRef, useEffect, useCallback } from 'react';


const fmt = (s) => {
  if (!isFinite(s) || isNaN(s)) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
};

export default function VideoPlayer({ src, poster, title }) {
  const ref = useRef(null);
  const wrapRef = useRef(null);
  const hideTimer = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [show, setShow] = useState(true);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.play().catch(() => {});
  }, []);

  const toggle = useCallback(() => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, []);

  const toggleMute = useCallback(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  }, []);

  const seek = (e) => {
    const v = ref.current;
    if (!v || !dur) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    v.currentTime = Math.max(0, Math.min(1, ratio)) * dur;
    setT(v.currentTime);
  };

  const fullscreen = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    if (el.requestFullscreen) el.requestFullscreen();
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  }, []);

  const ping = () => {
    setShow(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (ref.current && !ref.current.paused) setShow(false);
    }, 2600);
  };

  return (
    <div
      ref={wrapRef}
      className="relative h-full w-full bg-black"
      onMouseMove={ping}
      onMouseLeave={() => {
        if (ref.current && !ref.current.paused) setShow(false);
      }}
      onClick={toggle}
    >
      <video
        ref={ref}
        src={src}
        poster={poster}
        playsInline
        loop
        onTimeUpdate={() => setT(ref.current?.currentTime || 0)}
        onLoadedMetadata={() => setDur(ref.current?.duration || 0)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="h-full w-full object-contain"
      />

      {!playing && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm">
            <i className="bi bi-play-fill ml-1 text-3xl text-white" aria-hidden="true" />
          </div>
        </div>
      )}

      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pb-3 pt-8 transition-opacity duration-300 ${show ? 'opacity-100' : 'opacity-0'}`}
      >
        <div onClick={seek} className="mb-2 h-1.5 w-full cursor-pointer rounded-full bg-white/25">
          <div className="h-full rounded-full bg-white" style={{ width: `${dur ? (t / dur) * 100 : 0}%` }} />
        </div>
        <div className="flex items-center gap-3 text-white">
          <button onClick={toggle} className="hover:opacity-80">
            {playing ? <i className="bi bi-pause-fill text-xl" aria-hidden="true" /> : <i className="bi bi-play-fill text-xl" aria-hidden="true" />}
          </button>
          <button onClick={toggleMute} className="hover:opacity-80">
            {muted ? <i className="bi bi-volume-mute-fill text-xl" aria-hidden="true" /> : <i className="bi bi-volume-up-fill text-xl" aria-hidden="true" />}
          </button>
          <span className="text-xs tabular-nums">{fmt(t)} / {fmt(dur)}</span>
          <div className="flex-1" />
          <button onClick={fullscreen} className="hover:opacity-80">
            <i className="bi bi-fullscreen text-lg" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}