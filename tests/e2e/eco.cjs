const { chromium } = require('playwright');
require('fs').mkdirSync(require('path').join(__dirname, 'out'), { recursive: true });
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1366, height: 650 } })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://localhost:4173/');
  await p.getByRole('button', { name: /도시 경영/ }).click();
  await p.getByRole('button', { name: '일시정지' }).click();
  const coins = async () => Number((await p.locator('.stat[title="코인"] b').innerText()).replace(/,/g, ''));
  const c0 = await coins();
  await p.getByRole('button', { name: /주택/ }).click();
  const box = await p.locator('canvas.city-canvas').boundingBox();
  let built = 0;
  for (let i = 0; i < 20 && built < 2; i++) { const before = await coins(); await p.mouse.click(box.x + box.width * (0.22 + i * 0.03), box.y + box.height * 0.2); if ((await coins()) < before) built++; }
  const c1 = await coins();
  await p.waitForTimeout(3000);
  const c2 = await coins();
  await p.getByRole('button', { name: '재생' }).click();
  await p.waitForTimeout(4500);
  const c3 = await coins();
  console.log(`시작 ${c0} → 주택 ${built}채 건설 후 ${c1} (차감 ${c0 - c1}), 일시정지 3초 후 ${c2}, 재생 4.5초 후 ${c3}, 에러 ${errs.length}`);
  await p.screenshot({ path: require('path').join(__dirname, 'out', 'qa7-economy.png') });
  await b.close();
})();
