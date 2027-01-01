/**
 * Renders a 30-second English YouTube Shorts vertical animation (1080×1920, 30fps, H.264 + AAC)
 * and companion YouTube upload metadata (without any GitHub URL).
 * Usage: node scripts/shorts/render.mjs C-03
 */
import { spawn } from 'node:child_process';
import { mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { generateAudioWav } from './audio.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = join(ROOT, 'shorts');
const FPS = 30;
const TOTAL_FRAMES = 900; // 30.0 seconds
const PORT = 4188;

const id = process.argv[2];
if (!id) {
  console.error('Usage: node scripts/shorts/render.mjs <Exercise ID, e.g. C-03>');
  process.exit(1);
}

mkdirSync(OUT_DIR, { recursive: true });

let server;
let SHORT_SPECS, LAB_CREDIT;

try {
  const { createServer } = await import('vite');
  server = await createServer({
    root: ROOT,
    server: { port: PORT, strictPort: true },
    logLevel: 'error',
  });
  await server.listen();
  ({ SHORT_SPECS, LAB_CREDIT } = await server.ssrLoadModule('/scripts/shorts/specs.ts'));
} catch {
  // Standalone fallback using bun build + node:http
  const { execSync } = await import('node:child_process');
  const { createServer: createHttpServer } = await import('node:http');
  const { readFileSync, existsSync } = await import('node:fs');
  const stageDir = '/tmp/shorts-stage';
  mkdirSync(stageDir, { recursive: true });
  execSync(`bun build ${join(ROOT, 'scripts/shorts/boot.tsx')} --outdir=${stageDir}`, { stdio: 'ignore' });
  const specsBundle = join(stageDir, 'specs.js');
  execSync(`bun build ${join(ROOT, 'scripts/shorts/specs.ts')} --outfile=${specsBundle}`, { stdio: 'ignore' });
  ({ SHORT_SPECS, LAB_CREDIT } = await import(specsBundle));

  const mime = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html' };
  const stageHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, initial-scale=1.0" />
    <link rel="icon" href="data:," />
    <link rel="stylesheet" href="/boot.css" />
    <title>Hydraulic Edu Lab — Shorts Studio</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/boot.js"></script>
  </body>
</html>`;

  server = createHttpServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    if (url.pathname === '/scripts/shorts/stage.html' || url.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      return res.end(stageHtml);
    }
    const p = join(stageDir, url.pathname.replace(/^\//, ''));
    if (existsSync(p)) {
      const ext = url.pathname.slice(url.pathname.lastIndexOf('.'));
      res.writeHead(200, { 'Content-Type': mime[ext] || 'text/plain' });
      return res.end(readFileSync(p));
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise((r) => server.listen(PORT, r));
}

const spec = SHORT_SPECS[id];
if (!spec) {
  console.error(`No Shorts spec found for ${id}. Add it to scripts/shorts/specs.ts first.`);
  if (server.close) await new Promise((r) => server.close(r));
  process.exit(1);
}

// Guardrails: no GitHub URLs in Shorts metadata
const allMeta = [spec.ytTitle, spec.ytDescription, spec.nextTeaser, ...(spec.ytTags || [])].join('\n');
if (/github\.(com|io)/i.test(allMeta)) {
  console.error('[Shorts] Error: GitHub URL detected in Shorts metadata. Remove all GitHub URLs.');
  if (server?.close) await new Promise((r) => server.close(r));
  process.exit(1);
}

const mp4Path = join(OUT_DIR, `${spec.slug}.mp4`);
const wavPath = join(OUT_DIR, `.tmp-${spec.slug}.wav`);
const mdPath = join(OUT_DIR, `${spec.slug}.md`);

console.log(`[Shorts] Synthesizing 30s stereo soundtrack & transition chimes...`);
generateAudioWav(wavPath);

const browser = await chromium.launch({
  ...(process.env.CHROME_EXECUTABLE ? { executablePath: process.env.CHROME_EXECUTABLE } : {}),
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});
const page = await browser.newPage({
  viewport: { width: 1080, height: 1920 },
  deviceScaleFactor: 1,
  locale: 'en-US',
});
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !m.text().includes('ERR_NAME_NOT_RESOLVED') && pageErrors.push(m.text()));

await page.goto(`http://localhost:${PORT}/scripts/shorts/stage.html?id=${encodeURIComponent(id)}`, {
  waitUntil: 'networkidle',
});
await page.waitForFunction(() => window.__ready === true, { timeout: 15000 });
await page.evaluate(() => document.fonts.ready);

// Verify no Chinese characters or GitHub URLs leak onto the Shorts stage across chapters
for (const checkFrame of [30, 180, 420, 690, 840]) {
  await page.evaluate((idx) => window.__renderFrame(idx), checkFrame);
  const text = await page.evaluate(() => document.body.innerText);
  if (/[\u3400-\u9fff]/.test(text)) {
    const line = text.split('\n').find((l) => /[\u3400-\u9fff]/.test(l));
    pageErrors.push(`Chinese text detected on English Short (frame ${checkFrame}): ${line}`);
  }
  if (/github\.(com|io)/i.test(text)) {
    pageErrors.push(`GitHub URL detected on Short (frame ${checkFrame})`);
  }
}

console.log(`[Shorts] Rendering ${TOTAL_FRAMES} frames (1080×1920 @ ${FPS}fps) → ${mp4Path}`);

await page.evaluate((idx) => window.__renderFrame(idx), 0);
const firstJpg = await page.screenshot({ type: 'jpeg', quality: 92 });

const ffmpeg = spawn(
  'ffmpeg',
  [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-s', '1080x1920',
    '-framerate', String(FPS),
    '-i', 'pipe:0',
    '-i', wavPath,
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '21',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-ar', '44100',
    '-movflags', '+faststart',
    '-shortest',
    mp4Path,
  ],
  { stdio: ['pipe', 'ignore', 'pipe'] }
);

let ffmpegErr = '';
ffmpeg.stderr.on('data', (d) => {
  ffmpegErr += d.toString();
});

ffmpeg.stdin.write(firstJpg);

const t0 = Date.now();
for (let f = 1; f < TOTAL_FRAMES; f++) {
  await page.evaluate((idx) => window.__renderFrame(idx), f);
  const jpg = await page.screenshot({ type: 'jpeg', quality: 92 });
  if (!ffmpeg.stdin.write(jpg)) {
    await new Promise((r) => ffmpeg.stdin.once('drain', r));
  }
  if ((f + 1) % 150 === 0 || f === TOTAL_FRAMES - 1) {
    const pct = Math.round(((f + 1) / TOTAL_FRAMES) * 100);
    const sec = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`  ${pct}% (${f + 1}/${TOTAL_FRAMES}) - ${sec}s`);
  }
}
ffmpeg.stdin.end();

const exitCode = await new Promise((resolve) => ffmpeg.on('close', resolve));
await browser.close();
if (server?.close) await new Promise((r) => server.close(r));
try {
  unlinkSync(wavPath);
} catch {}

if (pageErrors.length) {
  console.error('[Shorts] Errors detected:\n' + pageErrors.join('\n'));
  process.exit(1);
}
if (exitCode !== 0) {
  console.error(`[Shorts] ffmpeg failed (code ${exitCode}):\n${ffmpegErr.slice(-1200)}`);
  process.exit(1);
}

const md = [
  `# ${spec.id} ${spec.title} — YouTube Shorts Upload Info`,
  '',
  `- **Video File**: \`shorts/${spec.slug}.mp4\``,
  `- **Specs**: 1080 × 1920 (9:16 Vertical), 30 fps, 30.0s, H.264 + AAC Stereo`,
  `- **Language**: English`,
  `- **Credits**: ${LAB_CREDIT.lab}, ${LAB_CREDIT.dept}, ${LAB_CREDIT.univ}`,
  '',
  '## Suggested Title',
  '',
  spec.ytTitle,
  '',
  '## Suggested Description',
  '',
  spec.ytDescription,
  '',
  '## Tags',
  '',
  spec.ytTags.map((t) => `#${t}`).join(' '),
  '',
  '## 30-Second Storyboard',
  '',
  `| Time | Section | On-Screen Highlight |`,
  `| --- | --- | --- |`,
  `| 0.0–4.5s | Hook | ${spec.hookTitle.replace(/\n/g, ' ')} — ${spec.hookSub} |`,
  `| 4.5–11.5s | Circuit Wiring | ${spec.wiringBadge} — ${spec.wiringCaption} |`,
  `| 11.5–${spec.simMidAt.toFixed(1)}s | Live Simulation (Part 1) | ${spec.simIntroCaption} |`,
  `| ${spec.simMidAt.toFixed(1)}–20.5s | Live Simulation (Part 2) | ${spec.simMidCaption} |`,
  `| 20.5–26.5s | Comparison | ${spec.compareTitle} — ${spec.takeaway} |`,
  `| 26.5–30.0s | Outro & Credits | ${LAB_CREDIT.lab} · ${LAB_CREDIT.dept} · ${LAB_CREDIT.univ} |`,
  '',
].join('\n');

writeFileSync(mdPath, md, 'utf8');
console.log(`[Shorts] Done! Video: ${mp4Path} | Metadata: ${mdPath}`);
