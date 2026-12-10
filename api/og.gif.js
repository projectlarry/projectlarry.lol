import sharp from 'sharp';

const W = 1200;
const H = 630;
const TILE_W = 348;
const TILE_H = 194;
const POSITIONS = [
  { left: 405, top: 105 },
  { left: 770, top: 105 },
  { left: 405, top: 313 },
  { left: 770, top: 313 },
];
const FRAME_DELAY = 130;
const FRAMES_PER_SCENE = 8;
const HOLD_FRAMES = 5;

const branding = Buffer.from(
  '<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">' +
  '<text x="64" y="282" fill="#F5F5F7" font-family="Arial,Helvetica,sans-serif" font-size="38" font-weight="700" letter-spacing="-1">Project Larry</text>' +
  '<text x="66" y="328" fill="#929297" font-family="Arial,Helvetica,sans-serif" font-size="21">Roblox UI Designer</text>' +
  '<line x1="66" y1="370" x2="286" y2="370" stroke="#FFFFFF" stroke-opacity=".18"/>' +
  '<text x="66" y="402" fill="#77777D" font-family="Arial,Helvetica,sans-serif" font-size="12" font-weight="600" letter-spacing="2">SELECTED WORK</text></svg>'
);

async function loadProjectImages() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Supabase environment variables are not configured.');

  const response = await fetch(url + '/rest/v1/projects?select=id,title,image,position&order=position.asc', {
    headers: { apikey: key, Authorization: 'Bearer ' + key },
  });
  if (!response.ok) throw new Error('Supabase projects query failed: ' + response.status);
  const projects = await response.json();
  const contentResponse = await fetch(url + '/rest/v1/site_content?select=data&id=eq.1', {
    headers: { apikey: key, Authorization: 'Bearer ' + key },
  });
  const contentRows = contentResponse.ok ? await contentResponse.json() : [];
  const hidden = new Set(contentRows[0]?.data?.hidden || []);
  const images = projects.filter((project) =>
    !hidden.has(project.id) &&
    typeof project.image === 'string' &&
    /^https?:\/\//i.test(project.image)
  );

  if (!images.length) throw new Error('No projects with image URLs were found.');
  return Promise.all(images.map(async (project) => {
    const imageResponse = await fetch(project.image);
    if (!imageResponse.ok) throw new Error('Could not fetch image for ' + project.title);
    return Buffer.from(await imageResponse.arrayBuffer());
  }));
}

async function makeTile(source) {
  const image = await sharp(source)
    .resize(TILE_W, TILE_H, { fit: 'cover', position: 'centre' })
    .png()
    .toBuffer();
  const mask = Buffer.from('<svg width="' + TILE_W + '" height="' + TILE_H + '"><rect width="100%" height="100%" rx="11" fill="white"/></svg>');
  return sharp(image).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
}

async function makeScene(tiles, start) {
  const composites = [{ input: branding, left: 0, top: 0 }];
  for (let slot = 0; slot < 4; slot++) {
    const tile = tiles[start + slot];
    if (!tile) continue;
    const p = POSITIONS[slot];
    composites.push({ input: tile, left: p.left, top: p.top });
    const outline = Buffer.from('<svg width="' + TILE_W + '" height="' + TILE_H + '"><rect x=".75" y=".75" width="' + (TILE_W - 1.5) + '" height="' + (TILE_H - 1.5) + '" rx="11" fill="none" stroke="#FFFFFF" stroke-opacity=".17" stroke-width="1.5"/></svg>');
    composites.push({ input: outline, left: p.left, top: p.top });
  }
  return sharp({ create: { width: W, height: H, channels: 4, background: '#0A0A0B' } })
    .composite(composites).png().toBuffer();
}

export default async function handler(req, res) {
  try {
    const images = await loadProjectImages();
    const tiles = await Promise.all(images.map(makeTile));
    const scenes = [];
    for (let i = 0; i < tiles.length; i += 4) scenes.push(await makeScene(tiles, i));

    const frames = [];
    for (let i = 0; i < scenes.length; i++) {
      const current = scenes[i];
      const next = scenes[(i + 1) % scenes.length];
      for (let frame = 0; frame < FRAMES_PER_SCENE; frame++) {
        if (scenes.length === 1 || frame < HOLD_FRAMES) {
          frames.push(current);
        } else {
          const opacity = (frame - HOLD_FRAMES + 1) / (FRAMES_PER_SCENE - HOLD_FRAMES);
          frames.push(await sharp({
            create: { width: W, height: H, channels: 4, background: '#0A0A0B' },
          }).composite([
            { input: current, left: 0, top: 0, opacity: 1 - opacity },
            { input: next, left: 0, top: 0, opacity },
          ]).png().toBuffer());
        }
      }
    }

    const rawFrames = await Promise.all(frames.map((frame) => sharp(frame).ensureAlpha().raw().toBuffer()));
    const gif = await sharp(Buffer.concat(rawFrames), {
      raw: { width: W, height: H * frames.length, channels: 4, pageHeight: H },
    }).gif({
      loop: 0,
      delay: Array(frames.length).fill(FRAME_DELAY),
      colours: 160,
      effort: 8,
      dither: 0.45,
      keepDuplicateFrames: true,
    }).toBuffer();

    res.setHeader('Content-Type', 'image/gif');
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=15');
    res.setHeader('X-Portfolio-Projects', String(images.length));
    res.status(200).send(gif);
  } catch (error) {
    console.error('[og.gif]', error);
    res.setHeader('Cache-Control', 'no-store');
    res.status(500).json({ error: 'Could not generate portfolio preview.' });
  }
}
