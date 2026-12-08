import { useState, useRef, useEffect, useCallback } from 'react';
import { createFader } from '@/lib/audioFade';

const fmt = (s) => {
  if (!isFinite(s) || isNaN(s)) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
};

export default function VideoPlayer({ src, poster, title, autoPlay = true, onReady, closing = false }) {
  const videoRef = useRef(null);
  const boxRef = useRef(null);
  const trackRef = useRef(null);
  const fillRef = useRef(null);
  const bufRef = useRef(null);
  const knobRef = useRef(null);
  const timeRef = useRef(null);
  const hideTimer = useRef(null);
  const scrubbing = useRef(false);
  const lastSec = useRef(-1);
  const faderRef = useRef(null);
  const [cors, setCors] = useState(true);

  const ensureFader = () => {
    const v = videoRef.current;
    if (!v) return null;
    if (!faderRef.current || faderRef.current.el !== v) {
      faderRef.current = createFader(v, () => 1, { requireRunning: true });
    }
    return faderRef.current;
  };

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [dur, setDur] = useState(0);
  const [ratio, setRatio] = useState(16 / 9);
  const [show, setShow] = useState(true);
  const [waiting, setWaiting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [isFs, setIsFs] = useState(false);

  // Writes progress straight to the DOM so it can run every frame without re-rendering React.
  const paint = useCallback((time) => {
    const v = videoRef.current;
    if (!v) return;
    const d = v.duration || 0;
    const cur = time ?? v.currentTime;
    const p = d ? Math.min(1, Math.max(0, cur / d)) : 0;
    if (fillRef.current) fillRef.current.style.transform = `scaleX(${p})`;
    if (knobRef.current) knobRef.current.style.left = `${p * 100}%`;
    const s = Math.floor(cur);
    if (s !== lastSec.current && timeRef.current) {
      lastSec.current = s;
      timeRef.current.textContent = fmt(cur);
    }
  }, []);

  // Smooth progress: update every animation frame while playing.
  useEffect(() => {
    if (!playing) return;
    let id;
    const loop = () => {
      if (!scrubbing.current) paint();
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [playing, paint]);

  // Autoplay; if the browser blocks sound, fall back to muted autoplay.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !autoPlay) return;
    lastSec.current = -1;
    v.play().catch(() => {
      v.muted = true;
      setMuted(true);
      v.play().catch(() => {});
    });
    boxRef.current?.focus({ preventScroll: true });
  }, [src, autoPlay, cors]);

  // Lightbox is closing: fade the video's sound out instead of cutting it.
  useEffect(() => {
    if (!closing) return;
    ensureFader()?.fade(0, 350, () => videoRef.current?.pause());
  }, [closing]);

  useEffect(() => {
    const onFs = () =>
      setIsFs((document.fullscreenElement || document.webkitFullscreenElement) === boxRef.current);
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
      clearTimeout(hideTimer.current);
    };
  }, []);

  const toggle = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, []);

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  }, []);

  const fullscreen = useCallback(() => {
    const el = boxRef.current;
    if (!el) return;
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
    } else if (el.requestFullscreen) el.requestFullscreen();
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    else videoRef.current?.webkitEnterFullscreen?.(); // iOS Safari
  }, []);

  const seekTo = (p, exact = true) => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    const time = p * v.duration;
    if (!exact && v.fastSeek) v.fastSeek(time);
    else v.currentTime = time;
    paint(time);
  };

  const ratioFromEvent = (e) => {
    const r = trackRef.current.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  };

  const onTrackDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    scrubbing.current = true;
    setDragging(true);
    seekTo(ratioFromEvent(e), false);
  };
  const onTrackMove = (e) => {
    if (scrubbing.current) seekTo(ratioFromEvent(e), false);
  };
  const onTrackUp = (e) => {
    if (!scrubbing.current) return;
    scrubbing.current = false;
    setDragging(false);
    seekTo(ratioFromEvent(e), true);
  };

  const onProgress = () => {
    const v = videoRef.current;
    if (!v || !v.duration || !v.buffered.length || !bufRef.current) return;
    const end = v.buffered.end(v.buffered.length - 1);
    bufRef.current.style.transform = `scaleX(${Math.min(1, end / v.duration)})`;
  };

  const ping = () => {
    setShow(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setShow(false), 2500);
  };

  const onKey = (e) => {
    const v = videoRef.current;
    if (!v) return;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'k') toggle();
    else if (k === 'm') toggleMute();
    else if (k === 'f') fullscreen();
    else if (k === 'arrowright' || k === 'arrowleft') {
      const d = v.duration || 0;
      if (!d) return;
      seekTo(Math.max(0, Math.min(d, v.currentTime + (k === 'arrowright' ? 5 : -5))) / d);
    } else return;
    e.preventDefault();
    ping();
  };

  const controlsVisible = show || !playing || dragging;

  const btn =
    'flex h-8 w-8 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15';

  return (
    // Outer area is just a sizing container; the player itself hugs the video's real shape.
    <div className="flex h-full w-full items-center justify-center" style={{ containerType: 'size' }}>
      <div
        ref={boxRef}
        data-video-player
        tabIndex={0}
        aria-label={title ? `${title} video` : 'Video player'}
        onClick={(e) => {
          e.stopPropagation();
          toggle();
        }}
        onPointerMove={ping}
        onMouseLeave={() => setShow(false)}
        onKeyDown={onKey}
        className={`relative overflow-hidden bg-black outline-none ${
          isFs ? '' : 'rounded-2xl shadow-2xl ring-1 ring-white/10'
        } ${controlsVisible ? '' : 'cursor-none'}`}
        style={
          isFs
            ? { width: '100%', height: '100%' }
            : {
                aspectRatio: ratio,
                width: `min(100cqw, calc(100cqh * ${ratio}))`,
                transform: 'translateZ(0)', // keeps the rounded clip working on Safari
              }
        }
      >
        <video
          key={cors ? 'video-cors' : 'video-plain'}
          ref={videoRef}
          crossOrigin={cors ? 'anonymous' : undefined}
          onError={() => cors && setCors(false)}
          src={src}
          poster={poster}
          playsInline
          loop
          preload="auto"
          onLoadedData={() => onReady?.()}
          onLoadedMetadata={() => {
            const v = videoRef.current;
            if (!v) return;
            setDur(v.duration || 0);
            if (v.videoWidth && v.videoHeight) setRatio(v.videoWidth / v.videoHeight);
            paint();
          }}
          onTimeUpdate={() => !playing && !scrubbing.current && paint()}
          onSeeked={() => !scrubbing.current && paint()}
          onProgress={onProgress}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onWaiting={() => setWaiting(true)}
          onPlaying={() => {
            setWaiting(false);
            ensureFader();
          }}
          onCanPlay={() => {
            setWaiting(false);
            onReady?.();
          }}
          onVolumeChange={() => setMuted(videoRef.current?.muted ?? false)}
          className="block h-full w-full object-contain"
        />

        {/* Center play / loading indicator */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {waiting && playing ? (
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/25 border-t-white" />
          ) : (
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm transition-all duration-200 ${
                playing ? 'scale-75 opacity-0' : 'scale-100 opacity-100'
              }`}
            >
              <i className="bi bi-play-fill ml-1 text-3xl text-white" aria-hidden="true" />
            </div>
          )}
        </div>

        {/* Controls overlay, sits on top of the video */}
        <div
          onClick={(e) => e.stopPropagation()}
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-3 pb-2 pt-12 transition-opacity duration-300 ${
            controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          <div
            ref={trackRef}
            onPointerDown={onTrackDown}
            onPointerMove={onTrackMove}
            onPointerUp={onTrackUp}
            onPointerCancel={onTrackUp}
            className="group/track relative mx-1 cursor-pointer touch-none py-2"
          >
            <div
              className={`relative w-full overflow-hidden rounded-full bg-white/20 transition-[height] duration-150 ${
                dragging ? 'h-1.5' : 'h-1 group-hover/track:h-1.5'
              }`}
            >
              <div ref={bufRef} className="absolute inset-0 origin-left bg-white/25" style={{ transform: 'scaleX(0)' }} />
              <div ref={fillRef} className="absolute inset-0 origin-left bg-white" style={{ transform: 'scaleX(0)' }} />
            </div>
            <div
              ref={knobRef}
              className={`pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-md transition-transform duration-150 ${
                dragging ? 'scale-100' : 'scale-0 group-hover/track:scale-100'
              }`}
              style={{ left: 0 }}
            />
          </div>

          <div className="flex items-center gap-1">
            <button onClick={toggle} className={btn} aria-label={playing ? 'Pause' : 'Play'}>
              <i className={`bi ${playing ? 'bi-pause-fill' : 'bi-play-fill'} text-xl`} aria-hidden="true" />
            </button>
            <button onClick={toggleMute} className={btn} aria-label={muted ? 'Unmute' : 'Mute'}>
              <i className={`bi ${muted ? 'bi-volume-mute-fill' : 'bi-volume-up-fill'} text-xl`} aria-hidden="true" />
            </button>
            <span className="ml-1 select-none text-xs tabular-nums text-white/90">
              <span ref={timeRef}>0:00</span> / {fmt(dur)}
            </span>
            <div className="flex-1" />
            <button onClick={fullscreen} className={btn} aria-label={isFs ? 'Exit fullscreen' : 'Fullscreen'}>
              <i className={`bi ${isFs ? 'bi-fullscreen-exit' : 'bi-fullscreen'} text-base`} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
