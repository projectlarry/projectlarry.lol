// Builds the social preview from the first real portfolio showcase image.
// The PNG is the static fallback; the GIF adds a very subtle zoom loop for platforms
// that animate Open Graph GIF images.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'public/og.png');
const GIF_OUT = path.join(ROOT, 'public/og.gif');
const W = 1200;
const H = 630;
const BG = '#0A0A0B';
const SHOT_X = 315;
const SHOT_Y = 105;
const SHOT_W = 835;
const SHOT_H = 420;
const FRAMES = 12;
const FRAME_DELAY = 240;

const env = { ...process.env };
try {
  const dotenv = await fs.readFile(path.join(ROOT, '.env'), 'utf8');
  for (const line of dotenv.split('\n')) {
    const match = line.match(/^\s*([\w.]+)\s*=\s*(.*)\s*$/);
    if (match && !env[match[1]]) env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
} catch {}

async function fetchBuffer(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(response.status + ' ' + url);
  return Buffer.from(await response.arrayBuffer());
}

async function loadShowcase() {
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_ANON_KEY;

  if (url && key) {
    try {
      const response = await fetch(
        url + '/rest/v1/projects?select=image,position&order=position',
        {
          headers: { apikey: key, Authorization: 'Bearer ' + key },
          signal: AbortSignal.timeout(15000),
        }
      );
      if (!response.ok) throw new Error('Supabase returned ' + response.status);
      const rows = await response.json();
      const firstImage = rows.find((row) => row.image && /^https?:/i.test(row.image));
      if (firstImage) return await fetchBuffer(firstImage.image);
    } catch (error) {
      console.warn('[og] Supabase image unavailable; trying local showcase:', error.message);
    }
  }

  return fs.readFile(path.join(ROOT, 'src/assets/bad-piggies-inspired-ui.webp'));
}

function svgOverlay() {
  return Buffer.from(
    '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">' +
      '<text x="70" y="278" fill="#F5F5F7" font-family="Arial, Helvetica, sans-serif" font-size="45" font-weight="700" letter-spacing="-1.5">project larry.</text>' +
      '<text x="72" y="324" fill="#929297" font-family="Arial, Helvetica, sans-serif" font-size="21" font-weight="400">Roblox UI Designer</text>' +
      '<line x1="72" y1="365" x2="258" y2="365" stroke="#FFFFFF" stroke-opacity="0.18"/>' +
      '<text x="72" y="395" fill="#77777D" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="600" letter-spacing="2.2">SELECTED WORK</text>' +
    '</svg>'
  );
}

async function makeShowcase(source, scale) {
  const scaledWidth = Math.round(SHOT_W * scale);
  const scaledHeight = Math.round(SHOT_H * scale);
  const resized = await sharp(source)
    .resize(scaledWidth, scaledHeight, { fit: 'cover', position: 'centre' })
    .extract({
      left: Math.max(0, Math.floor((scaledWidth - SHOT_W) / 2)),
      top: Math.max(0, Math.floor((scaledHeight - SHOT_H) / 2)),
      width: SHOT_W,
      height: SHOT_H,
    })
    .png()
    .toBuffer();

  const mask = Buffer.from(
    '<svg width="' + SHOT_W + '" height="' + SHOT_H + '"><rect width="' + SHOT_W + '" height="' + SHOT_H + '" rx="18" fill="#fff"/></svg>'
  );
  return sharp(resized)
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

async function renderFrame(source, scale) {
  const shot = await makeShowcase(source, scale);
  const border = Buffer.from(
    '<svg width="' + W + '" height="' + H + '"><rect x="' + SHOT_X + '" y="' + SHOT_Y + '" width="' + SHOT_W + '" height="' + SHOT_H + '" rx="18" fill="none" stroke="#FFFFFF" stroke-opacity=".16" stroke-width="2"/></svg>'
  );
  return sharp({ create: { width: W, height: H, channels: 4, background: BG } })
    .composite([
      { input: svgOverlay(), left: 0, top: 0 },
      { input: shot, left: SHOT_X, top: SHOT_Y },
      { input: border, left: 0, top: 0 },
    ])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

async function main() {
  const source = await loadShowcase();
  const still = await renderFrame(source, 1);
  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.writeFile(OUT, still);
  console.log('[og] wrote public/og.png from the first real showcase image');

  try {
    const frames = [];
    for (let index = 0; index < FRAMES; index++) {
      const progress = index / (FRAMES - 1);
      const zoom = 1 + 0.025 * (1 - Math.abs(progress * 2 - 1));
      frames.push(await renderFrame(source, zoom));
    }

    await sharp(frames, { join: { animated: true } })
      .gif({
        loop: 0,
        delay: Array(FRAMES).fill(FRAME_DELAY),
        colours: 128,
        effort: 7,
        dither: 0.5,
      })
      .toFile(GIF_OUT);
    console.log('[og] wrote public/og.gif with a subtle, looping showcase zoom');
  } catch (error) {
    console.warn('[og] GIF generation failed; the static PNG is still available:', error.message);
  }
}

main().catch((error) => {
  console.warn('[og] preview generation failed:', error.message);
});
