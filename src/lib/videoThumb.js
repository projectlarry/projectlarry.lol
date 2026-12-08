import { useEffect, useState } from 'react';

// Grabs the middle frame of a video as a JPEG data URL (needs the video host to allow CORS).
// Results are cached per URL, and only a couple of videos are processed at a time.

const pending = new Map(); // url -> Promise<string|null>
const done = new Map(); // url -> string|null
const queue = [];
let active = 0;
const MAX_ACTIVE = 2;

function runNext() {
  if (active >= MAX_ACTIVE || !queue.length) return;
  active++;
  const { url, resolve } = queue.shift();
  grabMiddleFrame(url).then((result) => {
    done.set(url, result);
    resolve(result);
    active--;
    runNext();
  });
}

function grabMiddleFrame(url) {
  return new Promise((resolve) => {
    const v = document.createElement('video');
    let finished = false;
    const finish = (result) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      v.removeAttribute('src');
      v.load();
      resolve(result);
    };
    const timer = setTimeout(() => finish(null), 20000);

    v.crossOrigin = 'anonymous';
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.addEventListener('error', () => finish(null), { once: true });
    v.addEventListener(
      'loadedmetadata',
      () => {
        v.currentTime = isFinite(v.duration) && v.duration > 0 ? v.duration / 2 : 0;
      },
      { once: true }
    );
    v.addEventListener(
      'seeked',
      () => {
        const draw = () => {
          try {
            const w = v.videoWidth;
            const h = v.videoHeight;
            if (!w || !h) return finish(null);
            const scale = Math.min(1, 1280 / w);
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(w * scale);
            canvas.height = Math.round(h * scale);
            canvas.getContext('2d').drawImage(v, 0, 0, canvas.width, canvas.height);
            finish(canvas.toDataURL('image/jpeg', 0.85));
          } catch {
            finish(null); // host doesn't allow CORS -> canvas is blocked
          }
        };
        // Wait for the seeked frame to actually be painted when the browser supports it.
        if (v.requestVideoFrameCallback) {
          v.requestVideoFrameCallback(() => draw());
          setTimeout(draw, 500);
        } else {
          draw();
        }
      },
      { once: true }
    );
    v.src = url;
  });
}

export function getVideoThumb(url) {
  if (!url) return Promise.resolve(null);
  if (!pending.has(url)) {
    pending.set(url, new Promise((resolve) => queue.push({ url, resolve })));
    runNext();
  }
  return pending.get(url);
}

// Synchronous peek: the data URL if it's already been made, otherwise null.
export const peekVideoThumb = (url) => done.get(url) ?? null;

// undefined = still working, null = couldn't make one, string = data URL.
export function useVideoThumb(url) {
  const [thumb, setThumb] = useState(() => (url && done.has(url) ? done.get(url) : undefined));
  useEffect(() => {
    if (!url) return;
    let alive = true;
    if (done.has(url)) setThumb(done.get(url));
    else getVideoThumb(url).then((t) => alive && setThumb(t));
    return () => {
      alive = false;
    };
  }, [url]);
  return thumb;
}
