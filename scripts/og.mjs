// Builds a clean social preview from the first real portfolio showcase image.
// Outputs both a static fallback (og.png) and a genuinely animated GIF (og.gif).
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const W = 1200;
const H = 630;
const BG = '#0A0A0B';
const SHOT_X = 420;
const SHOT_Y = 110;
const SHOT_W = 720;
const SHOT_H = 410;
const FRAMES = 12;
const FRAME_DELAY = 180;

async function loadShowcase() {
  const env = { ...process.env };
  try {
    const dotenv = await fs.readFile(path.join(ROOT, '.env'), 'utf8');
    for (const line of dotenv.split('\n')) {
      const match = line.match(/^\s*([\w.]+)\s*=\s*(.*)\s*$/);
      if (match && !env[match[1]]) env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  } catch {}

  if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY) {
    try {
      const response = await fetch(
        env.VITE_SUPABASE_URL + '/rest/v1/projects?select=image,position&order=position',
        {
          headers: {
            apikey: env.VITE_SUPABASE_ANON_KEY,
            Authorization: 'Bearer ' + env.VITE_SUPABASE_ANON_KEY,
          },
          signal: AbortSignal.timeout(15000),
        }
      );
      if (!response.ok) throw new Error('Supabase returned ' + response.status);
      const projects = await response.json();
      const first = projects.find((project) => project.image && /^https?:/i.test(project.image));
      if (first) {
        const imageResponse = await fetch(first.image, { signal: AbortSignal.timeout(15000) });
        if (!imageResponse.ok) throw new Error('Showcase image returned ' + imageResponse.status);
        return Buffer.from(await imageResponse.arrayBuffer());
      }
    } catch (error) {
      console.warn('[og] Could not load the live first project image:', error.message);
    }
  }

  return fs.readFile(path.join(ROOT, 'src/assets/bad-piggies-inspired-ui.webp'));
}

function overlay() {
  return Buffer.from(
    '<svg width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg">' +
      '<text x="70" y="286" fill="#F5F5F7" font-family="Arial,Helvetica,sans-serif" font-size="36" font-weight="700" letter-spacing="-0.8">Project Larry</text>' +
      '<text x="72" y="330" fill="#929297" font-family="Arial,Helvetica,sans-serif" font-size="21">Roblox UI Designer</text>' +
      '<line x1="72" y1="370" x2="290" y2="370" stroke="#FFFFFF" stroke-opacity=".18"/>' +
      '<text x="72" y="402" fill="#77777D" font-family="Arial,Helvetica,sans-serif" font-size="12" font-weight="600" letter-spacing="2">SELECTED WORK</text>' +
    '</svg>'
  );
}

async function renderFrame(source, zoom = 1) {
  const width = Math.round(SHOT_W * zoom);
  const height = Math.round(SHOT_H * zoom);
  const left = Math.floor((width - SHOT_W) / 2);
  const top = Math.floor((height - SHOT_H) / 2);

  const showcase = await sharp(source)
    .resize(width, height, { fit: 'cover', position: 'centre' })
    .extract({ left, top, width: SHOT_W, height: SHOT_H })
    .png()
    .toBuffer();

  const mask = Buffer.from(
    '<svg width="' + SHOT_W + '" height="' + SHOT_H + '"><rect width="' + SHOT_W + '" height="' + SHOT_H + '" rx="16" fill="white"/></svg>'
  );
  const roundedShowcase = await sharp(showcase)
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();

  const frame = await sharp({
    create: { width: W, height: H, channels: 4, background: BG },
  })
    .composite([
      { input: overlay(), left: 0, top: 0 },
      { input: roundedShowcase, left: SHOT_X, top: SHOT_Y },
    ])
    .png()
    .toBuffer();

  return sharp(frame).ensureAlpha().raw().toBuffer();
}

async function main() {
  const source = await loadShowcase();
  const still = await renderFrame(source, 1);
  await sharp(still, { raw: { width: W, height: H, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(ROOT, 'public/og.png'));

  const rawFrames = [];
  for (let frame = 0; frame < FRAMES; frame++) {
    const phase = (frame / FRAMES) * Math.PI * 2;
    const zoom = 1.012 + (Math.sin(phase) + 1) * 0.009;
    rawFrames.push(await renderFrame(source, zoom));
  }

  const animatedRaw = Buffer.concat(rawFrames);
  const rawInput = {
    raw: {
      width: W,
      height: H * FRAMES,
      channels: 4,
      pageHeight: H,
    },
  };

  await sharp(animatedRaw, rawInput)
    .gif({
      loop: 0,
      delay: Array(FRAMES).fill(FRAME_DELAY),
      colours: 128,
      effort: 7,
      dither: 0.4,
      keepDuplicateFrames: true,
    })
    .toFile(path.join(ROOT, 'public/og.gif'));

  await sharp(animatedRaw, rawInput)
    .webp({
      loop: 0,
      delay: Array(FRAMES).fill(FRAME_DELAY),
      quality: 88,
      effort: 5,
      smartSubsample: true,
    })
    .toFile(path.join(ROOT, 'public/og.webp'));

  const gifMeta = await sharp(path.join(ROOT, 'public/og.gif'), { animated: true }).metadata();
  const webpMeta = await sharp(path.join(ROOT, 'public/og.webp'), { animated: true }).metadata();
  if (gifMeta.format !== 'gif' || gifMeta.pages < 2) {
    throw new Error('GIF verification failed: expected multiple animation frames.');
  }
  if (webpMeta.format !== 'webp' || webpMeta.pages < 2) {
    throw new Error('Animated WebP verification failed: expected multiple animation frames.');
  }
  console.log('[og] generated 1200x630 PNG, ' + gifMeta.pages + '-frame GIF, and ' + webpMeta.pages + '-frame animated WebP.');
}

main().catch((error) => {
  console.error('[og] Preview generation failed:', error);
  process.exitCode = 1;
});
