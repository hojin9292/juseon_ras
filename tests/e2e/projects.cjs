const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { choosePlan, generateArtwork, review } = require('./studio.cjs');

const url = process.env.URL || 'http://localhost:4173/';
const out = process.env.OUT || path.join(__dirname, 'out');
const code = '정원별명';
const cityKey = `heartcity:v1:${code}:city`;
const saveKey = `heartcity:v1:${code}`;
fs.mkdirSync(out, { recursive: true });

async function completeStory(page) {
  await page.locator('button.story-marker').click({ force: true });
  const skip = page.getByRole('button', { name: /건너뛰기/ });
  if (await skip.count()) await skip.click({ timeout: 1500 }).catch(() => {});
  await page.getByRole('button', { name: '다음 →' }).click();
  await page.locator('.emotion-card').first().click();
  await page.locator('.evidence-btn').first().click();
  await page.locator('.hypothesis-btn').first().click();
  await page.getByRole('button', { name: '설계안 비교 →' }).click();
  await choosePlan(page, 0);
  await page.getByRole('button', { name: /가까운 빈 자리/ }).click();
  await generateArtwork(page);
  await page.getByRole('button', { name: '도시에 적용' }).click();
  await page.getByRole('button', { name: /반응을 다 봤어요/ }).click();
  await page.locator('textarea').fill(review);
  await page.getByRole('button', { name: /제출/ }).click();
}

async function selectBlueprint(page, name) {
  const board = page.getByRole('dialog', { name: '동네 프로젝트' });
  await board.getByRole('button', { name: new RegExp(`^${name} `) }).click();
  const placement = page.getByRole('complementary', { name: '프로젝트 후보지' });
  await placement.getByRole('button', { name: '가까운 빈자리' }).click();
  const studio = page.getByRole('dialog', { name: `${name} 꾸미기` });
  await studio.waitFor();
  return studio;
}

async function installDefault(page, name) {
  const studio = await selectBlueprint(page, name);
  await studio.getByRole('button', { name: '기본 외형으로 설치' }).click();
  await page.getByRole('dialog', { name: '동네 프로젝트' }).waitFor();
}

async function enterGame(page) {
  await page.getByRole('button', { name: /마음 도시 시작하기/ }).click();
  await page.getByPlaceholder('예: 하늘고래').fill(code);
  await page.getByRole('button', { name: /새로 시작/ }).click();
  await page.getByRole('button', { name: '다음 →' }).click();
  await page.getByRole('button', { name: '다음 →' }).click();
  await page.getByRole('button', { name: '시작하기', exact: true }).click();
  await page.getByRole('button', { name: /동네 둘러보기/ }).click();
}

async function run() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce', acceptDownloads: true });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.text().includes('GL Driver Message')) errors.push(message.text());
    });
    await page.addInitScript(() => {
      localStorage.setItem('heartcity-admin:v1', JSON.stringify({ maxStories: 3, preset: '45', roundMode: 'study' }));
    });
    await page.goto(url);
    await enterGame(page);

    const open = page.getByRole('button', { name: '동네 프로젝트', exact: true });
    const board = page.getByRole('dialog', { name: '동네 프로젝트' });
    await open.click();
    assert(await board.getByText('이 동네에서 이야기 1개를 마치면 열려요.').isVisible());
    await board.getByRole('button', { name: '닫기' }).click();

    await completeStory(page);
    const previousStory = await page.evaluate((key) => localStorage.getItem(key), saveKey);
    await open.click();
    await page.screenshot({ path: path.join(out, 'project-board.png') });
    const studio = await selectBlueprint(page, '나무 마루');
    await generateArtwork(page);
    await studio.getByRole('button', { name: '위치 다시 고르기' }).click();
    await page.getByRole('button', { name: '가까운 빈자리' }).click();
    assert(await studio.getByRole('button', { name: '도시에 적용' }).isEnabled());

    await page.evaluate((key) => {
      const original = Storage.prototype.setItem;
      window.restoreStorage = () => { Storage.prototype.setItem = original; };
      Storage.prototype.setItem = function (name, value) {
        if (name === key) throw new DOMException('테스트 저장 한도', 'QuotaExceededError');
        return original.call(this, name, value);
      };
    }, cityKey);
    await studio.getByRole('button', { name: '도시에 적용' }).click();
    assert(await studio.getByRole('alert').getByText(/설치하지 못했어요/).isVisible());
    await page.evaluate(() => window.restoreStorage());
    await studio.getByRole('button', { name: '도시에 적용' }).click();

    const withFirstBuild = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), cityKey);
    const deck = withFirstBuild.buildings.find((b) => b.project?.id === 'riverside-walk');
    assert.equal(deck.type, 'deck');
    assert(deck.art.texture.startsWith('data:image/'));
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), saveKey), previousStory);

    await installDefault(page, '그림 안내판');
    assert(await board.getByText(/전보다 강을 보는 시간이 길어졌구나/).isVisible());
    await board.getByRole('button', { name: '완성한 곳 지도에서 보기' }).click();
    await page.getByRole('button', { name: '갤러리', exact: true }).click();
    const gallery = page.getByRole('dialog', { name: /나의 갤러리/ });
    assert(await gallery.getByText('강변 마을 · 강변 산책길', { exact: true }).isVisible());
    await gallery.getByRole('button', { name: '닫기' }).click();

    await completeStory(page);
    await completeStory(page);
    await completeStory(page);
    const ending = page.getByRole('dialog', { name: /완성!/ });
    await ending.getByRole('button', { name: /동네 프로젝트 계속하기/ }).click();

    await board.getByRole('button', { name: /^함께 오르는 공원 / }).click();
    await installDefault(page, '경사로');
    await installDefault(page, '지붕 쉼터');
    await board.getByRole('button', { name: /^저녁의 강변 정거장 / }).click();
    await installDefault(page, '낮은 길 조명');
    await installDefault(page, '나무 마루');
    await installDefault(page, '함께 가꾸는 화단');
    assert.equal((await board.locator('.project-cover-progress b').innerText()).trim(), '3 / 3');

    await board.getByRole('button', { name: /^자유 설계 / }).click();
    assert.equal(await board.locator('.blueprint-card').count(), 9);
    await installDefault(page, '놀이 마당');
    assert(await board.getByText('설치한 시설 1개').isVisible());
    await board.getByRole('button', { name: '마지막 자유 설치 되돌리기' }).click();
    await board.getByRole('button', { name: '되돌리기', exact: true }).click();
    assert(await board.getByText('설치한 시설 0개').isVisible());
    await installDefault(page, '작은 숲');
    await board.getByRole('button', { name: '닫기' }).click();

    const downloaded = page.waitForEvent('download');
    await page.getByRole('button', { name: '도시 사진 저장' }).click();
    await (await downloaded).saveAs(path.join(out, 'project-city.png'));
    assert(fs.statSync(path.join(out, 'project-city.png')).size > 1000);

    const after = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), cityKey);
    assert.equal(after.buildings.filter((b) => b.project).length, 8);
    assert(after.buildings.some((b) => b.type === 'planter' && b.project));
    assert.equal(after.buildings.find((b) => b.project?.id === 'free').type, 'green');
    assert.equal(new Set(after.buildings.map(({ x, y }) => `${x},${y}`)).size, after.buildings.length);

    await page.reload();
    await page.getByRole('button', { name: /마음 도시 시작하기/ }).click();
    await page.getByRole('button', { name: new RegExp(`^${code}`) }).click();
    await open.click();
    await board.getByRole('button', { name: /^자유 설계 / }).click();
    assert(await board.getByText('설치한 시설 1개').isVisible());
    assert.deepEqual(errors, []);
    console.log('동네 프로젝트: 잠금 → 7개 시설 → 자유 설계, 저장 실패 후 재시도, 전환·갤러리·사진·이어하기 통과');
  } finally {
    await browser.close();
  }
}

run().catch((error) => { console.error(error); process.exit(1); });
