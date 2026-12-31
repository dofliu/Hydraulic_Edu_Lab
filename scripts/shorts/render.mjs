/**
 * 一鍵產出可上傳 YouTube Shorts 的 30 秒直式動畫影片（1080×1920、30fps、H.264 + AAC）與配套文案。
 * 用法：node scripts/shorts/render.mjs C-03
 */
import { spawn } from 'node:child_process';
import { mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { generateAudioWav } from './audio.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = join(ROOT, 'shorts');
const FPS = 30;
const TOTAL_FRAMES = 900; // 30.0 秒
const PORT = 4188;

const id = process.argv[2];
if (!id) {
  console.error('用法：node scripts/shorts/render.mjs <題號，例如 C-03>');
  process.exit(1);
}

mkdirSync(OUT_DIR, { recursive: true });

// 啟動 Vite 開發伺服器以載入 Stage.tsx（直接共用 src/ 的 Sim、Bench、2.5D 機台）
const server = await createServer({
  root: ROOT,
  server: { port: PORT, strictPort: true },
  logLevel: 'error',
});
await server.listen();

// 透過 Vite SSR 載入 specs.ts 取得文案與檔名
const { SHORT_SPECS } = await server.ssrLoadModule('/scripts/shorts/specs.ts');
const spec = SHORT_SPECS[id];
if (!spec) {
  console.error(`找不到 ${id} 的 Shorts 腳本，請先在 scripts/shorts/specs.ts 新增設定。`);
  await server.close();
  process.exit(1);
}

const mp4Path = join(OUT_DIR, `${spec.slug}.mp4`);
const wavPath = join(OUT_DIR, `.tmp-${spec.slug}.wav`);
const mdPath = join(OUT_DIR, `${spec.slug}.md`);

console.log(`[Shorts] 生成 30 秒配樂與轉場音效…`);
generateAudioWav(wavPath);

const browser = await chromium.launch(
  process.env.CHROME_EXECUTABLE ? { executablePath: process.env.CHROME_EXECUTABLE } : {}
);
const page = await browser.newPage({
  viewport: { width: 1080, height: 1920 },
  deviceScaleFactor: 1,
  locale: 'zh-TW',
});
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(e.message));
page.on('console', (m) => m.type() === 'error' && pageErrors.push(m.text()));

await page.goto(`http://localhost:${PORT}/scripts/shorts/stage.html?id=${encodeURIComponent(id)}`, {
  waitUntil: 'networkidle',
});
await page.waitForFunction(() => window.__ready === true, { timeout: 15000 });
await page.evaluate(() => document.fonts.ready);

console.log(`[Shorts] 開始渲染 ${TOTAL_FRAMES} 幀（1080×1920 @ ${FPS}fps）→ ${mp4Path}`);

const ffmpeg = spawn(
  'ffmpeg',
  [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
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

const t0 = Date.now();
for (let f = 0; f < TOTAL_FRAMES; f++) {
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
await server.close();
try {
  unlinkSync(wavPath);
} catch {}

if (pageErrors.length) {
  console.error('[Shorts] 頁面錯誤：\n' + pageErrors.join('\n'));
  process.exit(1);
}
if (exitCode !== 0) {
  console.error(`[Shorts] ffmpeg 失敗（code ${exitCode}）：\n${ffmpegErr.slice(-1200)}`);
  process.exit(1);
}

// 寫出配套 YouTube Shorts 上傳文案
const md = [
  `# ${spec.id} ${spec.title} — YouTube Shorts 上傳資訊`,
  '',
  `- **影片檔案**：\`shorts/${spec.slug}.mp4\``,
  `- **規格**：1080 × 1920（9:16 直式）、30 fps、30.0 秒、H.264 + AAC`,
  `- **互動練習連結**：https://dofliu.github.io/Hydraulic_Edu_Lab/#${spec.id}`,
  '',
  '## 建議標題',
  '',
  spec.ytTitle,
  '',
  '## 建議簡介',
  '',
  spec.ytDescription,
  '',
  '## 標籤（Tags）',
  '',
  spec.ytTags.map((t) => `#${t}`).join(' '),
  '',
  '## 30 秒分鏡與字幕摘要',
  '',
  `| 時間 | 段落 | 畫面重點 |`,
  `| --- | --- | --- |`,
  `| 0.0–4.5s | 開場鉤子 | ${spec.hookTitle.replace(/\n/g, ' ')}（${spec.hookSub}） |`,
  `| 4.5–11.5s | 迴路接法 | ${spec.wiringBadge} — ${spec.wiringCaption} |`,
  `| 11.5–16.2s | 即時模擬（前半） | ${spec.simIntroCaption} |`,
  `| 16.2–20.5s | 即時模擬（後半） | ${spec.simMidCaption} |`,
  `| 20.5–26.5s | 核心對比 | ${spec.compareTitle} — ${spec.takeaway} |`,
  `| 26.5–30.0s | 互動實作 CTA | Hydraulic Edu Lab 線上實習＋${spec.nextTeaser} |`,
  '',
].join('\n');

writeFileSync(mdPath, md, 'utf8');
console.log(`[Shorts] 完成！影片：${mp4Path}，文案：${mdPath}`);
