const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const url = process.env.URL || 'http://localhost:4173/';
const marker = 'button.story-marker';
const webgl = process.env.EXPECT_WEBGL === '1';

const position = (page) => page.locator(marker).evaluate((el) => {
  const { x, y } = el.getBoundingClientRect();
  return { x, y };
});

async function openMap(browser, viewport) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce', hasTouch: true });
  await page.addInitScript(() => {
    const playerCode = '지도별';
    const key = `heartcity:v1:${playerCode}`;
    localStorage.setItem('heartcity-index:v1', JSON.stringify([{ code: playerCode, updatedAt: Date.now() }]));
    localStorage.setItem(key, JSON.stringify({
      version: 1, playerCode, energy: 30, rounds: [], unlocked: [], completed: [],
      cityStateRef: `${key}:city`, chapter: 'C1', tutorialSeen: true, chapterIntroSeen: ['C1'],
    }));
  });
  await page.goto(url);
  await page.getByRole('button', { name: /마음 도시 시작하기/ }).click();
  await page.getByRole('button', { name: /^지도별/ }).click();
  if (webgl) await page.locator('.map-in-three').waitFor();
  await page.locator(marker).click({ trial: true });
  return page;
}

async function zoomIn(page) {
  const zoom = page.getByRole('button', { name: '지도 확대' });
  for (let i = 0; i < 3; i++) await zoom.click();
  if (!webgl) {
    // 렌더 루프가 마지막 확대 요청까지 반영한 뒤 드래그 기준점을 잰다.
    await page.waitForFunction(() => {
      const area = document.querySelector('.city-wrap');
      const expected = Math.min(area.clientWidth / 1152, area.clientHeight / 672) * .97 * 1.2 ** 3;
      const transform = getComputedStyle(document.querySelector('.overlay-world')).transform;
      return Math.abs(new DOMMatrix(transform).a - expected) < .001;
    }, undefined, { timeout: 5000 });
  }
}

async function canvasPoint(page) {
  return page.locator('canvas.city-canvas').evaluate((canvas) => {
    const area = canvas.getBoundingClientRect();
    for (const fraction of [.5, .65, .35]) {
      const point = { x: area.left + area.width / 2, y: area.top + area.height * fraction };
      if (document.elementFromPoint(point.x, point.y) === canvas) return point;
    }
    throw new Error('드래그할 지도 영역이 없어요.');
  });
}

async function waitForShift(page, before, dx, dy = 0) {
  await page.waitForFunction(({ marker, before, dx, dy }) => {
    const { x, y } = document.querySelector(marker).getBoundingClientRect();
    return x - before.x > dx && (dy === 0 || y - before.y > dy);
  }, { marker, before, dx, dy }, { timeout: 5000 });
}

async function run() {
  const browser = await chromium.launch();
  try {
    const desktop = await openMap(browser, { width: 1100, height: 740 });
    const initial = await position(desktop);
    await zoomIn(desktop);
    if (webgl) await desktop.getByRole('button', { name: '오른쪽으로 회전' }).click();
    const start = await canvasPoint(desktop);
    await desktop.mouse.move(start.x, start.y);
    const before = await position(desktop);
    await desktop.mouse.down();
    await desktop.mouse.move(start.x + 70, start.y + 45, { steps: 8 });
    await desktop.mouse.up();
    await waitForShift(desktop, before, 35, 20);
    assert.equal(await desktop.getByRole('dialog').count(), 0);
    await desktop.getByRole('button', { name: '지도 시점 초기화' }).click();
    await desktop.waitForFunction(({ marker, initial }) => {
      const { x, y } = document.querySelector(marker).getBoundingClientRect();
      return Math.hypot(x - initial.x, y - initial.y) < 2;
    }, { marker, initial }, { timeout: 5000 });
    await desktop.setViewportSize({ width: 390, height: 844 });
    await desktop.waitForFunction(() => document.querySelector('.city-canvas').getBoundingClientRect().width === 390);
    await desktop.close();

    const mobile = await openMap(browser, { width: 390, height: 844 });
    await zoomIn(mobile);
    const touchStart = await canvasPoint(mobile);
    const beforeTouch = await position(mobile);
    const touch = await mobile.context().newCDPSession(mobile);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [touchStart] });
    for (const shift of [16, 34, 58]) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: touchStart.x + shift, y: touchStart.y }] });
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await waitForShift(mobile, beforeTouch, 20);
    assert.equal(await mobile.getByRole('dialog').count(), 0);
    await mobile.getByRole('button', { name: '지도 시점 초기화' }).click();
    await mobile.locator(marker).click();
    await mobile.getByRole('dialog', { name: /강변 할머니/ }).waitFor({ timeout: 5000 });
    console.log(`${webgl ? '3D' : '2D'} 지도 마우스·터치 이동, 시점 초기화, 화면 크기 변경, 주민 선택 통과`);
  } finally {
    await browser.close();
  }
}

run().catch((error) => { console.error(error); process.exit(1); });
