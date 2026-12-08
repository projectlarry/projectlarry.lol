// Files uploaded on /manage have their upload time in the name (image-1733660000000-name.png),
// so the newest one tells when the work was last updated. Nothing to maintain by hand.
const UPLOADED = /\/(?:image|video)-(\d{13})-/;

export function lastUpdated(projects) {
  const times = projects
    .flatMap((p) => [p.image, p.video])
    .map((url) => Number(UPLOADED.exec(url || '')?.[1] || 0));
  const newest = Math.max(0, ...times);
  return newest ? new Date(newest).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : null;
}
