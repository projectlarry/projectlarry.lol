// Downloads and decodes images ahead of time. Each one is kept so it stays ready.
const ready = new Map();

export function preloadImage(src) {
  if (!src || ready.has(src)) return;
  const img = new Image();
  img.fetchPriority = 'high';
  img.src = src;
  ready.set(src, img);
  img.decode?.().catch(() => {});
}
