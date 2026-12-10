import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { isFavorite, toggleFavorite } from '@/lib/favorites';

const press = (key) => window.dispatchEvent(new KeyboardEvent('keydown', { key }));
const copy = (text) => navigator.clipboard.writeText(text);
const grab = (src) => fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject()));

// Clipboards only take PNG, so redraw the image first.
const toPng = async (src) => {
  const bmp = await createImageBitmap(await grab(src));
  const canvas = Object.assign(document.createElement('canvas'), { width: bmp.width, height: bmp.height });
  canvas.getContext('2d').drawImage(bmp, 0, 0);
  return new Promise((done) => canvas.toBlob(done, 'image/png'));
};
const copyImage = (src) => navigator.clipboard.write([new ClipboardItem({ 'image/png': toPng(src) })]);

const saveImage = async (src) => {
  const url = URL.createObjectURL(await grab(src));
  const name = new URL(src, location.href).pathname.split('/').pop();
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const saveVideo = (video) => {
  const src = video.currentSrc || video.src;
  const name = new URL(src, location.href).pathname.split('/').pop() || 'video';
  Object.assign(document.createElement('a'), { href: src, download: name }).click();
};

// Returns groups of [icon, label, action, key]
const itemsFor = (e) => {
  const box = document.querySelector('[data-lightbox]');
  const zoom = box?.querySelector('[data-zoom]');
  const hit = e.target.closest('button, a') || e.target;
  const img = box
    ? zoom?.contains(e.target) && zoom.querySelector('img')
    : document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.tagName === 'IMG' && hit.contains(el));
  const link = e.target.closest('a[href]');
  const video = e.target.closest('[data-video-player]')?.querySelector('video');
  const text = window.getSelection().toString();
  // Project rows, preview cards and the fullscreen view all say which project they are.
  const hitProject = e.target.closest('[data-project-id], [data-stack-card]');
  const project = hitProject && (hitProject.dataset.projectId || hitProject.dataset.stackCard);
  return [
    video && [
      [video.paused ? 'bi-play-fill' : 'bi-pause-fill', video.paused ? 'Play' : 'Pause', () => video.paused ? video.play() : video.pause()],
      [video.muted ? 'bi-volume-up-fill' : 'bi-volume-mute-fill', video.muted ? 'Unmute' : 'Mute', () => { video.muted = !video.muted; }],
      [video.loop ? 'bi-repeat' : 'bi-repeat', video.loop ? 'Disable loop' : 'Enable loop', () => { video.loop = !video.loop; }],
      ['bi-box-arrow-up-right', 'Open video in new tab', () => window.open(video.currentSrc || video.src, '_blank', 'noopener')],
      ['bi-download', 'Save video as', () => saveVideo(video)],
      ['bi-link-45deg', 'Copy video address', () => copy(video.currentSrc || video.src)],
    ],
    text && [['bi-clipboard', 'Copy', () => copy(text)]],
    img && [
      ['bi-image', 'Copy image', () => copyImage(img.src)],
      ['bi-download', 'Save image', () => saveImage(img.src)],
      ['bi-box-arrow-up-right', 'Open in new tab', () => window.open(img.src, '_blank', 'noopener')],
    ],
    project && [
      isFavorite(project)
        ? ['bi-heart-fill', 'Remove from favorites', () => toggleFavorite(project)]
        : ['bi-heart', 'Add to favorites', () => toggleFavorite(project)],
    ],
    zoom && [
      ['bi-zoom-in', 'Zoom in', () => press('+'), '+'],
      ['bi-zoom-out', 'Zoom out', () => press('-'), '−'],
      ['bi-arrow-counterclockwise', 'Reset zoom', () => press('0'), '0'],
    ],
    [
      link && ['bi-link-45deg', 'Copy link', () => copy(link.href)],
      ['bi-share', 'Copy page link', () => copy(location.href)],
      box && ['bi-x-lg', 'Close', () => press('Escape'), 'Esc'],
    ].filter(Boolean),
  ].filter(Boolean);
};

// Our own right-click menu. Shift + right-click still opens the browser's one.
export default function ContextMenu() {
  const [menu, setMenu] = useState(null);
  const card = useRef(null);

  useEffect(() => {
    const open = (e) => {
      const skip = e.shiftKey || e.target.closest('input, textarea, .manage-page');
      if (skip || !window.matchMedia('(pointer: fine)').matches) return setMenu(null);
      e.preventDefault();
      if (card.current?.parentElement.contains(e.target)) return setMenu(null);
      setMenu({ x: e.clientX, y: e.clientY, groups: itemsFor(e) });
    };
    document.addEventListener('contextmenu', open);
    return () => document.removeEventListener('contextmenu', open);
  }, []);

  // Keep it on screen, and close it on Esc, any other key, scroll or resize.
  useLayoutEffect(() => {
    if (!menu) return;
    const el = card.current;
    el.style.left = `${Math.max(8, Math.min(menu.x, window.innerWidth - el.offsetWidth - 8))}px`;
    el.style.top = `${Math.max(8, Math.min(menu.y, window.innerHeight - el.offsetHeight - 8))}px`;
    const close = () => setMenu(null);
    const onKey = (e) => {
      if (!e.isTrusted) return;
      if (e.key === 'Escape') e.stopPropagation(); // don't close the image too
      close();
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('wheel', close);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('wheel', close);
      window.removeEventListener('resize', close);
    };
  }, [menu]);

  if (!menu) return null;
  const run = (action) => {
    setMenu(null);
    Promise.resolve(action()).catch(() => window.alert("That didn't work. Shift + right-click for the browser menu."));
  };

  return (
    <div className="fixed inset-0 z-[200]" onClick={() => setMenu(null)}>
      <div ref={card} role="menu" onClick={(e) => e.stopPropagation()} className="fixed w-52 rounded-xl bg-[#1C1C1E] p-1 text-xs font-medium text-[#F5F5F7] shadow-xl shadow-black/60">
        {menu.groups.map((group, i) => (
          <div key={i} className={i ? 'mt-1 border-t border-white/10 pt-1' : ''}>
            {group.map(([icon, label, action, key]) => (
              <button key={label} role="menuitem" onClick={() => run(action)} className="flex h-8 w-full items-center gap-2.5 rounded-lg px-2 text-left hover:bg-white/10">
                <i className={`bi ${icon}`} aria-hidden="true" />
                <span className="flex-1">{label}</span>
                {key && <kbd className="font-sans text-[11px] font-normal text-[#8E8E93]">{key}</kbd>}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
