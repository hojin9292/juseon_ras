// 수업용 플레이의 모든 챕터를 45분 프리셋으로 검증한다.
const { choosePlan, generateArtwork, review } = require('./studio.cjs');
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:4173/';
const OUT = process.env.OUT || require('path').join(__dirname, 'out');
require('fs').mkdirSync(OUT, { recursive: true });
const results = [];
const ok = (n, pass, ev) => { results.push({ n, pass, ev }); console.log(`${pass ? '✅' : '❌'} ${n} — ${ev}`); };

const CHAPTERS = [
  { id: 'C1', title: '강변 마을', key: 'heartcity:v1:ch1:city', theme: undefined },
  { id: 'C2', title: '학교 앞 골목', key: 'heartcity:v1:ch1:city:C2', theme: 'autumn' },
  { id: 'C3', title: '바닷가 마을', key: 'heartcity:v1:ch1:city:C3', theme: 'summer' },
  { id: 'C4', title: '겨울 시장 골목', key: 'heartcity:v1:ch1:city:C4', theme: 'winter' },
  { id: 'C5', title: '솔바람 숲 캠핑장', key: 'heartcity:v1:ch1:city:C5', theme: 'autumn' },
  { id: 'C6', title: '무지개 언덕 놀이터', key: 'heartcity:v1:ch1:city:C6', theme: 'spring' },
  { id: 'C7', title: '연못 등불 마을', key: 'heartcity:v1:ch1:city:C7', theme: 'summer' },
  { id: 'C8', title: '꽃씨 온실 마을', key: 'heartcity:v1:ch1:city:C8', theme: 'spring' },
  { id: 'C9', title: '기차역 무지개 골목', key: 'heartcity:v1:ch1:city:C9', theme: 'autumn' },
  { id: 'C10', title: '별빛 천문대 마을', key: 'heartcity:v1:ch1:city:C10', theme: 'winter' },
];

async function playRound(page) {
  const marker = page.locator('button.story-marker');
  const label = await marker.getAttribute('aria-label');
  await marker.click({ force: true });
  const skip = page.getByRole('button', { name: /건너뛰기/ });
  if (await skip.count()) await skip.click({ timeout: 1500 }).catch(() => {});
  await page.getByRole('button', { name: '다음 →' }).click();
  await page.locator('.emotion-card').first().click();
  await page.locator('.evidence-btn').first().click();
  await page.locator('.hypothesis-btn').first().click();
  await page.getByRole('button', { name: '설계안 비교 →' }).click();
  // 에너지로 고를 수 있는 첫 응답 (정답 없음 — 진행 확인용)
  const cards = page.locator('.response-card');
  await cards.first().waitFor();
  const n = await cards.count();
  let idx = 0;
  for (let k = 0; k < n; k++) if (await cards.nth(k).isEnabled()) { idx = k; break; }
  await choosePlan(page, idx);
  await page.getByRole('button', { name: /가까운 빈 자리/ }).click();
  await generateArtwork(page);
  await page.getByRole('button', { name: '도시에 적용' }).click();
  await page.getByRole('button', { name: /반응을 다 봤어요/ }).click({ timeout: 10000 });
  await page.locator('textarea').fill(review);
  await page.getByRole('button', { name: /제출/ }).click();
  await page.waitForTimeout(300);
  if (process.env.DEBUG) console.log('  · 라운드 완료:', label, await page.evaluate(() => JSON.stringify({ heap: Math.round(performance.memory.usedJSHeapSize / 1e6), canvases: document.querySelectorAll('canvas').length, imgs: document.images.length })));
  return label;
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver Message')) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('crash', () => console.log('PAGE CRASH'));

  await page.goto(URL);
  await page.evaluate(() => localStorage.setItem('heartcity-admin:v1', JSON.stringify({ preset: '45', maxStories: 3, chapterMode: 'sequential', roundMode: 'study' })));
  await page.reload();
  await page.getByRole('button', { name: /마음 도시/ }).click();
  await page.getByPlaceholder('예: 하늘고래').fill('ch1');
  await page.getByRole('button', { name: /새로 시작/ }).click();
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: '다음 →' }).click();
  await page.getByRole('button', { name: /시작하기/ }).click();
  page.setDefaultTimeout(15000);

  for (const [i, ch] of CHAPTERS.entries()) {
    const introTitle = await page.locator('.chapter-intro h2, .chapter-intro .modal-title').first().innerText().catch(() => '');
    await page.getByRole('button', { name: /동네 둘러보기/ }).click();
    const hud = (await page.locator('.hud').innerText()).replace(/\s+/g, ' ');
    const labels = [];
    for (let r = 0; r < 4; r++) {
      try { labels.push(await playRound(page)); } catch (e) { await page.screenshot({ path: `${OUT}/ch-${ch.id}-fail.png` }); console.log('HUD:', hud, 'html:', (await page.locator('.modal').allInnerTexts()).join('|').slice(0, 300)); throw e; }
    }
    await page.waitForSelector('.ending', { timeout: 10000 });
    const endTitle = await page.locator('.ending-card').getByRole('heading').first().innerText().catch(() => '');
    const mosaic = await page.locator('.ending-mosaic li').count();
    const city = await page.evaluate((k) => { const c = JSON.parse(localStorage.getItem(k) || 'null'); return c && { heart: c.buildings.filter((b) => b.heart).length, theme: c.theme }; }, ch.key);
    await page.screenshot({ path: `${OUT}/ch-${ch.id}-ending.png` });
    ok(`${ch.id} ${ch.title}`, introTitle.includes(ch.title) && hud.includes(ch.title) && hud.includes('30') && mosaic === 4 && city && city.heart === 4 && (ch.theme ? city.theme === ch.theme : true) && labels[3].includes('나'),
      `소개 "${introTitle}", 사연 ${labels.join(' → ')}, 엔딩 "${endTitle}" 모자이크 ${mosaic}, 마음 건물 ${city && city.heart}, 테마 ${city && city.theme}`);
    if (i < CHAPTERS.length - 1) {
      await page.getByRole('button', { name: new RegExp(`다음 챕터: ${CHAPTERS[i + 1].title}`) }).click();
    }
  }
  const journey = await page.locator('.ending-journey li').count();
  const allTitle = await page.locator('.ending-card').innerText();
  ok('모두 완성 엔딩', journey === CHAPTERS.length && allTitle.includes('모두 완성'), `여정 ${journey}개`);
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('heartcity:v1:ch1')));
  ok('저장 구조', save.completed.length === CHAPTERS.length * 4 && save.chapter === 'C10', `완료 ${save.completed.length}, 현재 챕터 ${save.chapter}`);
  ok('콘솔 에러·경고 0', errors.length === 0, errors.slice(0, 3).join(' | ') || '없음');

  await browser.close();
  const fail = results.filter((r) => !r.pass).length;
  console.log(`\n${results.length - fail}/${results.length} 통과`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
