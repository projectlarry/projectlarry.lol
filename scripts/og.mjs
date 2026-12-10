// Creates a multi-project social preview with a real animated showcase cycle.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const W = 1200, H = 630;
const BG = '#0A0A0B';
const TILE_W = 348, TILE_H = 194, GAP = 14;
const TILE_POSITIONS = [
  { left: 420, top: 105 },
  { left: 782, top: 105 },
  { left: 420, top: 313 },
  { left: 782, top: 313 },
];
const FRAMES = 32;
const FRAME_DELAY = 110;

async function loadEnv() {
  const env = { ...process.env };
  try {
    const dotenv = await fs.readFile(path.join(ROOT, '.env'), 'utf8');
    for (const line of dotenv.split('\n')) {
      const match = line.match(/^\s*([\w.]+)\s*=\s*(.*)\s*$/);
      if (match && !env[match[1]]) env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  } catch {}
  return env;
}

async function loadShowcases() {
  const env = await loadEnv();
  if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY) {
    try {
      const response = await fetch(
        env.VITE_SUPABASE_URL + '/rest/v1/projects?select=image,position&order=position',
        {
          headers: {
            apikey: env.VITE_SUPABASE_ANON_KEY,
            Authorization: 'Bearer ' + env.VITE_SUPABASE_ANON_KEY,
          },
          signal: AbortSignal.timeout(20000),
        }
      );
      if (!response.ok) throw new Error('Supabase returned ' + response.status);
      const projects = await response.json();
      const urls = [...new Set(projects
        .map((project) => project.image)
        .filter((url) => typeof url === 'string' && /^https?:\/\//i.test(url)))].slice(0, 4);
      const images = await Promise.all(urls.map(async (url) => {
        const result = await fetch(url, { signal: AbortSignal.timeout(20000) });
        if (!result.ok) throw new Error('Showcase image returned ' + result.status);
        return Buffer.from(await result.arrayBuffer());
      }));
      if (images.length >= 2) {
        console.log('[og] loaded ' + images.length + ' different project images from Supabase');
        return images;
      }
      console.warn('[og] Only ' + images.length + ' database showcase image(s) available.');
      if (images.length) return images;
    } catch (error) {
      console.warn('[og] Could not load database showcase images:', error.message);
    }
  }

  return [await fs.readFile(path.join(ROOT, 'src/assets/bad-piggies-inspired-ui.webp'))];
}

function branding() {
  return Buffer.from(
    '<svg width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg">' +
      '<text x="72" y="282" fill="#F5F5F7" font-family="Arial,Helvetica,sans-serif" font-size="39" font-weight="700" letter-spacing="-1">Project Larry</text>' +
      '<text x="74" y="328" fill="#929297" font-family="Arial,Helvetica,sans-serif" font-size="21">Roblox UI Designer</text>' +
      '<line x1="74" y1="370" x2="290" y2="370" stroke="#FFFFFF" stroke-opacity=".18"/>' +
      '<text x="74" y="402" fill="#77777D" font-family="Arial,Helvetica,sans-serif" font-size="12" font-weight="600" letter-spacing="2">SELECTED WORK</text>' +
    '</svg>'
  );
}

async function tileBuffer(source, zoom) {
  const width = Math.round(TILE_W * zoom);
  const height = Math.round(TILE_H * zoom);
  const resized = await sharp(source)
    .resize(width, height, { fit: 'cover', position: 'centre' })
    .extract({
      left: Math.max(0, Math.floor((width - TILE_W) / 2)),
      top: Math.max(0, Math.floor((height - TILE_H) / 2)),
      width: TILE_W,
      height: TILE_H,
    })
    .png()
    .toBuffer();
  const mask = Buffer.from(
    '<svg width="' + TILE_W + '" height="' + TILE_H + '"><rect width="100%" height="100%" rx="12" fill="white"/></svg>'
  );
  return sharp(resized)
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

async function renderFrame(images, frameIndex) {
  const composites = [{ input: branding(), left: 0, top: 0 }];
  const activeTile = Math.floor(frameIndex / 8) % Math.min(images.length, 4);
  const pulse = frameIndex % 8;
  const zoom = 1 + (pulse <= 4 ? pulse : 8 - pulse) * 0.012;

  for (let index = 0; index < Math.min(images.length, 4); index++) {
    const focused = index === activeTile;
    const tile = await tileBuffer(images[index], focused ? zoom : 1);
    const position = TILE_POSITIONS[index];
    composites.push({ input: tile, left: position.left, top: position.top });
    const border = Buffer.from(
      '<svg width="' + TILE_W + '" height="' + TILE_H + '"><rect x="1" y="1" width="' + (TILE_W - 2) + '" height="' + (TILE_H - 2) + '" rx="12" fill="none" stroke="#FFFFFF" stroke-opacity="' + (focused ? '.48' : '.14') + '" stroke-width="' + (focused ? '2' : '1') + '"/></svg>'
    );
    composites.push({ input: border, left: position.left, top: position.top });
  }

  return sharp({
    create: { width: W, height: H, channels: 4, background: BG },
  }).composite(composites).png().toBuffer();
}

async function main() {
  const images = await loadShowcases();
  const still = await renderFrame(images, 0);
  await fs.writeFile(path.join(ROOT, 'public/og.png'), still);

  const frames = [];
  for (let index = 0; index < FRAMES; index++) {
    frames.push(await renderFrame(images, index));
  }

  const frameHeight = H * FRAMES;
  const rawFrames = await Promise.all(frames.map((frame) =>
    sharp(frame).ensureAlpha().raw().toBuffer()
  ));
  const stacked = Buffer.concat(rawFrames);
  const rawInput = {
    raw: { width: W, height: frameHeight, channels: 4, pageHeight: H },
  };

  await sharp(stacked, rawInput)
    .gif({
      loop: 0,
      delay: Array(FRAMES).fill(FRAME_DELAY),
      colours: 192,
      effort: 8,
      dither: 0.6,
      keepDuplicateFrames: true,
    })
    .toFile(path.join(ROOT, 'public/og.gif'));

  await sharp(stacked, rawInput)
    .webp({
      loop: 0,
      delay: Array(FRAMES).fill(FRAME_DELAY),
      quality: 90,
      effort: 6,
    })
    .toFile(path.join(ROOT, 'public/og.webp'));

  const gifMeta = await sharp(path.join(ROOT, 'public/og.gif'), { animated: true }).metadata();
  if (gifMeta.format !== 'gif' || gifMeta.pages < 2) {
    throw new Error('Animated GIF verification failed.');
  }
  console.log('[og] Generated preview using ' + images.length + ' unique project image(s), with ' + gifMeta.pages + ' animated frames.');
  if (images.length < 2) {
    console.warn('[og] Add more project images in Manage to show multiple different UIs in the preview.');
  }
}

main().catch((error) => {
  console.error('[og] Preview generation failed:', error);
  process.exitCode = 1;
});
