// 用真的瀏覽器把整個流程走一遍：npm run build 之後執行 npm run smoke
// 走的是 dist/ 裡建置好的網站。中文、英文、桌機、手機都跑。
import { chromium } from 'playwright';

const PORT = 4178;
const base = `http://localhost:${PORT}/`;
const IDS = ['A-01', 'A-02', 'B-01', 'B-02', 'B-03', 'C-01', 'C-02', 'C-03', 'C-04', 'C-05', 'D-01', 'E-01', 'E-02', 'E-03', 'E-04', 'F-01'];

let server;
try {
  const { preview } = await import('vite');
  server = await preview({ preview: { port: PORT, strictPort: true }, logLevel: 'silent' });
} catch {
  const { createServer } = await import('node:http');
  const { createReadStream, existsSync, statSync } = await import('node:fs');
  const { join, extname } = await import('node:path');
  const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
  const srv = createServer((req, res) => {
    let url = req.url.split('?')[0];
    let filePath = join('./dist', url === '/' ? 'index.html' : url);
    if (!existsSync(filePath) || statSync(filePath).isDirectory()) filePath = join('./dist', 'index.html');
    res.writeHead(200, { 'Content-Type': mime[extname(filePath)] || 'application/octet-stream' });
    createReadStream(filePath).pipe(res);
  });
  await new Promise((resolve) => srv.listen(PORT, resolve));
  server = { close: (cb) => srv.close(cb) };
}
const browser = await chromium.launch({
  ...(process.env.CHROME_EXECUTABLE ? { executablePath: process.env.CHROME_EXECUTABLE } : {}),
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});
const fails = [];
let checks = 0;
const ok = (cond, what) => {
  checks += 1;
  if (!cond) fails.push(what);
};

async function open(locale, width, height) {
  const ctx = await browser.newContext({ locale, viewport: { width, height }, deviceScaleFactor: 1, hasTouch: width < 600 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fails.push(`[${locale} ${width}] 頁面錯誤：${e.message}`));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('ERR_NAME_NOT_RESOLVED') && fails.push(`[${locale} ${width}] console：${m.text()}`));
  return page;
}
const go = async (page, hash) => {
  await page.goto(base + hash);
  await page.waitForSelector(hash === '#home' ? '.home' : '.ws');
};
const connect = async (page, a, b) => {
  await page.locator(`[data-port="${a}"]`).click();
  await page.locator(`[data-port="${b}"]`).click();
};
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const loadSolution = async (page) => {
  await page.locator('.ws-tools button').nth(1).click();
  await page.locator('.ws-tools button').nth(0).click();
};

// ---------- 桌機、中文：照引導一條一條接，做完第一題 ----------
{
  const page = await open('zh-TW', 1440, 900);
  await go(page, '#home');
  ok((await page.locator('.hm-cards a').count()) === IDS.length, '首頁要列出 8 題');
  ok((await page.locator('.hm-foot').innerText()).includes('不能當作實機設計'), '首頁要有安全聲明');
  await page.locator('.hm-cards a').first().click();
  await page.waitForSelector('.ws');
  ok((await page.locator('.ws-top h1').innerText()).includes('A-01'), '點第一張卡片要進到 A-01');
  ok(await page.locator('.ws-safety').isVisible(), '工作台的安全聲明要看得到');
  ok((await page.locator('.bn-port-ring').count()) === 2, '引導的第一步要標出兩個油口');

  // 什麼都沒接就啟動：油沒有出路，超壓跳脫，要按復歸
  await page.locator('.ctl-pump').click();
  await page.waitForTimeout(500);
  ok((await page.locator('.rig-status.warn').count()) === 1, '沒有溢流閥就啟動要超壓跳脫');
  ok((await page.locator('.ctl-pump').innerText()).includes('復歸'), '跳脫後按鈕變成「復歸」');
  await page.locator('.ctl-pump').click();
  await page.waitForTimeout(300);
  ok((await page.locator('.rig-status.warn').count()) === 0, '復歸後故障清除');

  await connect(page, 'PU.P', 'RV.P');
  await connect(page, 'RV.T', 'PU.T');
  await connect(page, 'G1.P', 'PU.P');
  ok((await page.locator('.bn-hose').count()) === 3, '接完三條油管');
  ok((await page.locator('.ws-guide li.done').count()) === 3, '引導前三步打勾');

  await page.locator('.ctl-pump').click();
  await page.waitForTimeout(900);
  const before = parseFloat(await page.locator('.rig-meter dd').first().innerText());
  ok(before > 27 && before < 33, `泵啟動後系統壓力應該在溢流閥的 30 bar 附近，量到 ${before}`);
  await page.locator('#knob-RV').fill('50');
  await page.waitForTimeout(900);
  const after = parseFloat(await page.locator('.rig-meter dd').first().innerText());
  ok(after > 48 && after < 53, `調到 50 bar 後系統壓力量到 ${after}`);
  ok((await page.locator('.rig-status').innerText()).includes('溢流閥打開'), '機台狀態要說溢流閥打開');

  // 泵還在轉就動油管：要自動停泵並提醒
  await page.locator('.bn-hose-hit').nth(2).click({ force: true });
  await page.locator('.bn-cut').click();
  ok((await page.locator('.bn-hose').count()) === 2, '點油管再按「拆掉」可以拆管');
  ok((await page.locator('.ws-toast').innerText()).includes('停泵'), '運轉中拆管要提醒先停泵');
  ok((await page.locator('.ctl-pump').getAttribute('aria-pressed')) === 'false', '運轉中拆管後泵要停下來');

  // 少一條管就檢查：不通過，而且說得出原因
  await page.locator('.ws-check').click();
  await page.waitForSelector('.ws-results');
  ok((await page.locator('.ws-result p.no').count()) > 0, '少接一條時檢查要列出沒過的項目');
  ok(!(await page.locator('.ws-cheer').isVisible()), '少接一條時不能過關');

  await connect(page, 'G1.P', 'PU.P');
  await page.locator('.ws-check').click();
  await page.waitForSelector('.ws-cheer');
  ok((await page.locator('.ws-cheer h2').innerText()).includes('過關'), '接對、調對之後過關');
  await page.locator('.cheer-actions a').click();
  await page.waitForFunction(() => location.hash === '#A-02');
  await go(page, '#home');
  ok((await page.locator('.hm-cta span').innerText()).includes(`1 / ${IDS.length}`), `首頁進度變成 1 / ${IDS.length}`);
  ok((await page.locator('.hm-cards a.done').count()) === 1, 'A-01 的卡片標成已通過');

  // 重新整理後接法還在
  await go(page, '#A-01');
  ok((await page.locator('.bn-hose').count()) === 3, '重新整理後油管還在');
  await page.close();
}

// ---------- 每一題：載入參考接法、實際操作、按檢查要過關 ----------
for (const locale of ['zh-TW', 'en-US']) {
  const page = await open(locale, 1440, 900);
  for (const id of IDS) {
    await go(page, `#${id}`);
    await page.locator('.ws-check').click();
    await page.waitForSelector('.ws-results');
    ok(!(await page.locator('.ws-cheer').isVisible()) && (await page.locator('.ws-result p.no').count()) > 0, `[${locale}] ${id} 沒接完時不能過關`);
    await loadSolution(page);
    await page.locator('.ctl-pump').click();
    if (id === 'F-01') {
      const startBtn = page.locator('.ctl-start');
      await startBtn.dispatchEvent('pointerdown', { pointerId: 1 });
      await page.waitForTimeout(300);
      await startBtn.dispatchEvent('pointerup', { pointerId: 1 });
    } else {
      // B-03 有兩顆閥，參考接法用的是第二顆
      const seg = page.locator('.ctl-seg').nth(id === 'B-03' ? 1 : 0);
      const lever = (await seg.count()) ? seg.locator('button').first() : page.locator('.ctl-hold').first();
      if (await lever.count()) await lever.click();
    }
    await page.waitForTimeout(700);
    if (id !== 'A-01') {
      const pos = await page.locator('.rig-meter div:nth-child(5) dd').innerText();
      ok(parseFloat(pos) > 3, `[${locale}] ${id} 參考接法下扳手把，缸要動（位置 ${pos}）`);
    }
    await page.locator('.ws-check').click();
    await page.waitForSelector('.ws-cheer', { timeout: 20000 });
    ok(true, `${id} 過關`);
    if (locale === 'en-US') {
      const text = await page.evaluate(() => document.body.innerText);
      const hit = text.split('\n').find((line) => /[\u3400-\u9fff]/.test(line) && line.trim() !== '中文');
      ok(!hit, `[en] ${id} 畫面上還有中文：${hit}`);
    }
  }
  if (locale === 'en-US') {
    await go(page, '#home');
    const text = await page.evaluate(() => document.body.innerText);
    const hit = text.split('\n').find((line) => /[\u3400-\u9fff]/.test(line) && line.trim() !== '中文');
    ok(!hit, `[en] 首頁還有中文：${hit}`);
    ok((await page.title()).startsWith('Hydraulic Edu Lab'), '[en] 分頁標題');
  }
  await page.close();
}

// ---------- 手機：不能橫向溢出、三個分頁都能用、能點著接管 ----------
for (const locale of ['zh-TW', 'en-US'])
  for (const [w, h] of [
    [360, 640],
    [390, 844],
  ]) {
    const page = await open(locale, w, h);
    await go(page, '#home');
    ok((await overflow(page)) <= 0, `[${locale} ${w}] 首頁橫向溢出 ${await overflow(page)}px`);
    for (const id of ['A-01', 'B-03', 'C-02', 'D-01', 'E-01', 'F-01']) {
      await go(page, `#${id}`);
      ok((await overflow(page)) <= 0, `[${locale} ${w}] ${id} 實習台分頁橫向溢出 ${await overflow(page)}px`);
      ok(await page.locator('.ws-safety').isVisible(), `[${locale} ${w}] ${id} 安全聲明`);
      await page.locator('.ws-tabs button').nth(2).click();
      ok((await page.locator('.rig-canvas').isVisible()) && (await overflow(page)) <= 0, `[${locale} ${w}] ${id} 機台分頁`);
      await page.locator('.ws-tabs button').nth(0).click();
      ok((await page.locator('.ws-goals').isVisible()) && (await overflow(page)) <= 0, `[${locale} ${w}] ${id} 題目分頁`);
    }
    // 用手指點兩個油口接一條管
    await go(page, '#A-01');
    await page.locator('[data-port="PU.P"]').tap();
    await page.locator('[data-port="RV.P"]').tap();
    ok((await page.locator('.bn-hose').count()) === 1, `[${locale} ${w}] 手指點兩個油口可以接管`);
    await page.close();
  }

// ---------- 筆電與平板：版面不能溢出，三個區塊都要在 ----------
for (const [w, h] of [
  [1280, 720],
  [820, 1180],
]) {
  const page = await open('zh-TW', w, h);
  await go(page, '#home');
  ok((await overflow(page)) <= 0, `[${w}] 首頁橫向溢出 ${await overflow(page)}px`);
  await go(page, '#C-01');
  ok((await overflow(page)) <= 0, `[${w}] 工作台橫向溢出 ${await overflow(page)}px`);
  for (const part of ['.ws-task', '.ws-bench .bn', '.ws-ctl', '.rig-canvas', '.ws-safety']) ok(await page.locator(part).isVisible(), `[${w}] 看不到 ${part}`);
  const bench = await page.locator('.ws-bench .bn').boundingBox();
  ok(bench && bench.width >= 500, `[${w}] 實習台太小：${bench && Math.round(bench.width)}px`);
  await page.close();
}

await browser.close();
await new Promise((r) => (server.httpServer ?? server).close(r));
if (fails.length) {
  console.error(`${fails.length} 項沒過（共 ${checks} 項）：\n` + fails.map((f) => '  ✗ ' + f).join('\n'));
  process.exit(1);
}
console.log(`smoke OK：${checks} 項檢查全部通過`);
