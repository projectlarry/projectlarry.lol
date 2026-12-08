// Builds public/og.png (the Discord / Twitter link preview) from your showcase images.
// Runs before every build, so the preview updates on its own when you add projects.
// Uses the projects from Supabase when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are set,
// otherwise the images in src/assets. If anything fails, the existing og.png is kept.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'public/og.png');
const W = 1200;
const H = 630;
const BG = '#0A0A0B';

// Wall of cards, tilted. Big enough to read at Discord's small embed size.
const CARD_W = 470;
const CARD_H = Math.round((CARD_W * 9) / 16);
const GAP = 22;
const RADIUS = 20;
const ROWS = 3;
const COLS = 4;
const TILT = -7; // degrees

const env = { ...process.env };
try {
  const text = await fs.readFile(path.join(ROOT, '.env'), 'utf8');
  for (const line of text.split('\n')) {
    const m = line.match(/^\s*([\w.]+)\s*=\s*(.*)\s*$/);
    if (m && !env[m[1]]) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
} catch {}

async function fetchBuffer(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

async function loadSources() {
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (url && key) {
    try {
      const res = await fetch(`${url}/rest/v1/projects?select=id,image,position&order=position`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(15000),
      });
      const rows = await res.json();
      const urls = rows.map((r) => r.image).filter((u) => u && /^https?:/.test(u));
      if (urls.length) return urls.slice(0, COLS * ROWS).map((u) => () => fetchBuffer(u));
    } catch (e) {
      console.warn('[og] Supabase load failed, using local assets:', e.message);
    }
  }
  const dir = path.join(ROOT, 'src/assets');
  const files = (await fs.readdir(dir)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
  return files.map((f) => () => fs.readFile(path.join(dir, f)));
}

const roundMask = Buffer.from(
  `<svg width="${CARD_W}" height="${CARD_H}"><rect width="${CARD_W}" height="${CARD_H}" rx="${RADIUS}" fill="#fff"/></svg>`
);

async function makeCard(buf) {
  const img = await sharp(buf).resize(CARD_W, CARD_H, { fit: 'cover', position: 'centre' }).png().toBuffer();
  return sharp(img).composite([{ input: roundMask, blend: 'dest-in' }]).png().toBuffer();
}

async function main() {
  const loaders = await loadSources();
  const cards = [];
  for (const load of loaders) {
    try {
      cards.push(await makeCard(await load()));
    } catch (e) {
      console.warn('[og] skipped an image:', e.message);
    }
  }
  if (!cards.length) throw new Error('no images');

  // Lay the wall out flat, every other row shifted half a card, then tilt it.
  const wallW = COLS * CARD_W + (COLS - 1) * GAP + CARD_W / 2 + GAP;
  const wallH = ROWS * CARD_H + (ROWS - 1) * GAP;
  const layers = [];
  // Middle row gets the first projects (the ones you put on top), then the top row, then the bottom.
  let i = 0;
  for (const r of [1, 0, 2]) {
    for (let c = 0; c < COLS; c++) {
      const left = Math.round(c * (CARD_W + GAP) + (r % 2 ? 0 : (CARD_W + GAP) / 2));
      const top = r * (CARD_H + GAP);
      layers.push({ input: cards[i++ % cards.length], left, top });
    }
  }
  const wall = await sharp({ create: { width: Math.round(wallW), height: wallH, channels: 4, background: '#00000000' } })
    .composite(layers)
    .png()
    .toBuffer();
  const rotated = await sharp(wall).rotate(TILT, { background: '#00000000' }).png().toBuffer();
  const rm = await sharp(rotated).metadata();
  const tilted = await sharp(rotated)
    .extract({ left: Math.round((rm.width - W) / 2), top: Math.round((rm.height - H) / 2), width: W, height: H })
    .png()
    .toBuffer();

  // Soft edge fade + vignette so the wall melts into the background, and a brand chip.
  const overlay = Buffer.from(`
<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="v" cx="50%" cy="50%" r="75%">
      <stop offset="55%" stop-color="${BG}" stop-opacity="0"/>
      <stop offset="100%" stop-color="${BG}" stop-opacity="0.85"/>
    </radialGradient>
    <linearGradient id="b" x1="0" y1="0" x2="0" y2="1">
      <stop offset="60%" stop-color="${BG}" stop-opacity="0"/>
      <stop offset="100%" stop-color="${BG}" stop-opacity="0.9"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#v)"/>
  <rect width="${W}" height="${H}" fill="url(#b)"/>
  <g transform="translate(40 ${H - 40 - 56})">
    <rect width="396" height="56" rx="28" fill="${BG}" fill-opacity="0.82" stroke="#ffffff" stroke-opacity="0.14"/>
    <text x="28" y="36" font-family="Inter, 'Helvetica Neue', Arial, sans-serif" font-size="24" font-weight="700" fill="#F5F5F7">project larry.</text>
    <text x="208" y="36" font-family="Inter, 'Helvetica Neue', Arial, sans-serif" font-size="20" font-weight="500" fill="#F5F5F7" fill-opacity="0.55">Roblox UI Design</text>
  </g>
</svg>`);

  await sharp({ create: { width: W, height: H, channels: 4, background: BG } })
    .composite([
      { input: tilted, left: 0, top: 0 },
      { input: overlay, left: 0, top: 0 },
    ])
    .png({ compressionLevel: 9, palette: false })
    .toFile(OUT);
  console.log(`[og] wrote public/og.png from ${cards.length} image(s)`);
}

main().catch((e) => console.warn('[og] kept the existing og.png:', e.message));
