// Builds an automatically refreshed animated portfolio reel from every project image.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const W = 1200;
const H = 630;
const BG = '#0A0A0B';
const TILE_W = 348;
const TILE_H = 194;
const POSITIONS = [
  { left: 405, top: 105 },
  { left: 770, top: 105 },
  { left: 405, top: 313 },
  { left: 770, top: 313 },
];
const FRAMES_PER_SCENE = 8;
const HOLD_FRAMES = 5;
const FRAME_DELAY = 130;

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

async function loadProjects() {
  const env = await loadEnv();
  if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY) {
    const response = await fetch(
      env.VITE_SUPABASE_URL + '/rest/v1/projects?select=*&order=position.asc',
      {
        headers: {
          apikey: env.VITE_SUPABASE_ANON_KEY,
          Authorization: 'Bearer ' + env.VITE_SUPABASE_ANON_KEY,
        },
        signal: AbortSignal.timeout(25000),
      }
    );
    if (!response.ok) throw new Error('Supabase projects query failed: ' + response.status);
    const rows = await response.json();
    const eligible = rows.filter((project) =>
      typeof project.image === 'string' && /^https?:\/\//i.test(project.image)
    );
    const seen = new Set();
    const unique = eligible.filter((project) => {
      if (seen.has(project.image)) return false;
      seen.add(project.image);
      return true;
    });
    if (unique.length) {
      console.log('[og] Loading all ' + unique.length + ' unique project images out of ' + rows.length + ' projects.');
      return await Promise.all(unique.map(async (project) => {
        const imageResponse = await fetch(project.image, { signal: AbortSignal.timeout(25000) });
        if (!imageResponse.ok) throw new Error('Could not download project image: ' + imageResponse.status);
        return Buffer.from(await imageResponse.arrayBuffer());
      }));
    }
    throw new Error('No projects with image URLs were returned by Supabase.');
  }

  console.warn('[og] Supabase build credentials are missing; using the one local fallback image.');
  return [await fs.readFile(path.join(ROOT, 'src/assets/bad-piggies-inspired-ui.webp'))];
}

function branding() {
  return Buffer.from(
    '<svg width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg">' +
      '<text x="64" y="282" fill="#F5F5F7" font-family="Arial,Helvetica,sans-serif" font-size="38" font-weight="700" letter-spacing="-1">Project Larry</text>' +
      '<text x="66" y="328" fill="#929297" font-family="Arial,Helvetica,sans-serif" font-size="21">Roblox UI Designer</text>' +
      '<line x1="66" y1="370" x2="286" y2="370" stroke="#FFFFFF" stroke-opacity=".18"/>' +
      '<text x="66" y="402" fill="#77777D" font-family="Arial,Helvetica,sans-serif" font-size="12" font-weight="600" letter-spacing="2">SELECTED WORK</text>' +
    '</svg>'
  );
}

async function makeTile(source) {
  const image = await sharp(source)
    .resize(TILE_W, TILE_H, { fit: 'cover', position: 'centre' })
    .png()
    .toBuffer();
  const mask = Buffer.from(
    '<svg width="' + TILE_W + '" height="' + TILE_H + '"><rect width="100%" height="100%" rx="11" fill="white"/></svg>'
  );
  return sharp(image).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
}

async function makeScene(tiles, start) {
  const composites = [{ input: branding(), left: 0, top: 0 }];
  for (let slot = 0; slot < 4; slot++) {
    const tile = tiles[start + slot];
    if (!tile) continue;
    const { left, top } = POSITIONS[slot];
    composites.push({ input: tile, left, top });
    const outline = Buffer.from(
      '<svg width="' + TILE_W + '" height="' + TILE_H + '"><rect x=".75" y=".75" width="' + (TILE_W - 1.5) + '" height="' + (TILE_H - 1.5) + '" rx="11" fill="none" stroke="#FFFFFF" stroke-opacity=".17" stroke-width="1.5"/></svg>'
    );
    composites.push({ input: outline, left, top });
  }
  return sharp({
    create: { width: W, height: H, channels: 4, background: BG },
  }).composite(composites).png().toBuffer();
}

async function main() {
  const sources = await loadProjects();
  const tiles = await Promise.all(sources.map(makeTile));
  const scenes = [];
  for (let start = 0; start < tiles.length; start += 4) {
    scenes.push(await makeScene(tiles, start));
  }

  const still = scenes[0];
  await fs.writeFile(path.join(ROOT, 'public/og.png'), still);

  const frames = [];
  for (let sceneIndex = 0; sceneIndex < scenes.length; sceneIndex++) {
    const current = scenes[sceneIndex];
    const next = scenes[(sceneIndex + 1) % scenes.length];
    for (let frameIndex = 0; frameIndex < FRAMES_PER_SCENE; frameIndex++) {
      if (scenes.length === 1 || frameIndex < HOLD_FRAMES) {
        frames.push(current);
      } else {
        const progress = (frameIndex - HOLD_FRAMES + 1) / (FRAMES_PER_SCENE - HOLD_FRAMES);
        const frame = await sharp({
          create: { width: W, height: H, channels: 4, background: BG },
        }).composite([
          { input: current, left: 0, top: 0, blend: 'over', opacity: 1 - progress },
          { input: next, left: 0, top: 0, blend: 'over', opacity: progress },
        ]).png().toBuffer();
        frames.push(frame);
      }
    }
  }

  const rawFrames = await Promise.all(frames.map((frame) =>
    sharp(frame).ensureAlpha().raw().toBuffer()
  ));
  const stacked = Buffer.concat(rawFrames);
  const rawInput = {
    raw: { width: W, height: H * frames.length, channels: 4, pageHeight: H },
  };

  await sharp(stacked, rawInput)
    .gif({
      loop: 0,
      delay: Array(frames.length).fill(FRAME_DELAY),
      colours: 192,
      effort: 8,
      dither: 0.55,
      keepDuplicateFrames: true,
    })
    .toFile(path.join(ROOT, 'public/og.gif'));

  const metadata = await sharp(path.join(ROOT, 'public/og.gif'), { animated: true }).metadata();
  if (metadata.format !== 'gif' || metadata.pages !== frames.length) {
    throw new Error('GIF verification failed: expected ' + frames.length + ' frames.');
  }

  console.log('[og] Built ' + scenes.length + ' animated scenes from all ' + tiles.length +
    ' unique project images (' + frames.length + ' frames total).');
}

main().catch((error) => {
  console.error('[og] Preview generation failed:', error);
  process.exitCode = 1;
});
