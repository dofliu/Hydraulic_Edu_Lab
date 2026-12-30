// 開發用：把每一題載入參考接法後截圖，用來調整版面。不是測試。
import { createRequire } from 'node:module';
// Playwright 裝在全域（NODE_PATH），ESM 的 import 找不到，改用 require
const { chromium } = createRequire(import.meta.url)('playwright');
import { preview } from 'vite';

const out = process.argv[2] || 'tests';
const only = process.argv[3];
const server = await preview({ preview: { port: 4179, strictPort: true }, logLevel: 'silent' });
const base = 'http://localhost:4179/';
const browser = await chromium.launch();
const errors = [];
const shot = async (name, w, h, hash, prep) => {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`${name}: ${m.text()}`));
  await page.goto(base);
  if (prep) await page.evaluate(prep);
  await page.goto(base + hash);
  await page.reload();
  await page.waitForTimeout(700);
  return page;
};
const ids = ['A-01', 'A-02', 'B-01', 'B-02', 'B-03', 'C-01', 'C-02', 'D-01'].filter((i) => !only || only.split(',').includes(i));
if (!only || only === 'home') {
  const p = await shot('home', 1440, 900, '#home');
  await p.screenshot({ path: `${out}/_home.png` });
  await p.close();
}
for (const id of ids) {
  const p = await shot(id, 1440, 900, `#${id}`);
  await p.screenshot({ path: `${out}/_${id}_empty.png` });
  await p.getByRole('button', { name: '看參考接法' }).click();
  await p.getByRole('button', { name: '確定載入' }).click();
  await p.getByRole('button', { name: '啟動' }).click();
  const plus = p.locator('.ctl-seg button, .ctl-hold').first();
  if (await plus.count()) await plus.click();
  await p.waitForTimeout(1800);
  await p.screenshot({ path: `${out}/_${id}_run.png` });
  await p.close();
}
if (process.argv[4]) {
  // 手機：三個分頁各截一張
  for (const [w, h] of [[360, 640], [390, 844]]) {
    for (const id of process.argv[4].split(',')) {
      const p = await shot(`${id}@${w}`, w, h, `#${id}`);
      const wide = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (wide > 0) errors.push(`${id}@${w}: 橫向多出 ${wide}px`);
      await p.screenshot({ path: `${out}/_m${w}_${id}_bench.png` });
      await p.getByRole('button', { name: '機台', exact: true }).click();
      await p.waitForTimeout(300);
      await p.screenshot({ path: `${out}/_m${w}_${id}_rig.png` });
      await p.getByRole('button', { name: '題目', exact: true }).click();
      await p.screenshot({ path: `${out}/_m${w}_${id}_task.png` });
      await p.close();
    }
    const p = await shot(`home@${w}`, w, h, '#home');
    const wide = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (wide > 0) errors.push(`home@${w}: 橫向多出 ${wide}px`);
    await p.screenshot({ path: `${out}/_m${w}_home.png` });
    await p.close();
  }
}
await browser.close();
await new Promise((r) => server.httpServer.close(r));
console.log(errors.length ? errors.join('\n') : 'no page errors');
