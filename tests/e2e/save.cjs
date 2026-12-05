const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { choosePlan, generateArtwork, review, useStudyMode } = require('./studio.cjs');

const url = process.env.URL || 'http://localhost:4173/';
const out = process.env.OUT || path.join(__dirname, 'out');
const progressKey = 'heartcity:v1:저장별';
const cityKey = `${progressKey}:city`;

async function run() {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', acceptDownloads: true });
    await useStudyMode(page);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(url);
    await page.getByRole('button', { name: /마음 도시 시작하기/ }).click();
    await page.getByPlaceholder('예: 하늘고래').fill('저장별');
    await page.getByRole('button', { name: /새로 시작/ }).click();
    for (let i = 0; i < 2; i++) await page.getByRole('button', { name: '다음 →' }).click();
    await page.getByRole('button', { name: '시작하기', exact: true }).click();
    await page.getByRole('button', { name: /동네 둘러보기/ }).click();

    await page.locator('button.story-marker').click({ force: true });
    const skip = page.getByRole('button', { name: /건너뛰기/ });
    if (await skip.count()) await skip.click({ timeout: 1500 }).catch(() => {});
    await page.getByRole('button', { name: '다음 →' }).click();
    await page.locator('.emotion-card').first().click();
    await page.locator('.evidence-btn').first().click();
    await page.locator('.hypothesis-btn').first().click();
    await page.getByRole('button', { name: '설계안 비교 →' }).click();
    await choosePlan(page, 0);
    const map = page.getByRole('application', { name: '도시 지도' });
    await map.focus();
    assert.match(await page.locator('.map-keyboard-hint').innerText(), /설치 가능/);
    await map.press('Enter');

    const apply = page.getByRole('button', { name: '도시에 적용' });
    const reflect = page.getByRole('button', { name: /반응을 다 봤어요/ });
    await generateArtwork(page);
    await apply.click();
    await reflect.click();
    await page.locator('.step-reflect textarea').fill(review);
    await page.getByRole('button', { name: /디자인 다시 보기/ }).click();
    await apply.click();
    await reflect.click();
    assert.equal(await page.locator('.step-reflect textarea').inputValue(), review);

    const before = await page.evaluate(([progress, city]) => [localStorage.getItem(progress), localStorage.getItem(city)], [progressKey, cityKey]);
    await page.evaluate((key) => {
      const real = Storage.prototype.setItem;
      window.restoreStorage = () => { Storage.prototype.setItem = real; };
      Storage.prototype.setItem = function (name, value) {
        if (name === key) throw new DOMException('테스트 저장 한도', 'QuotaExceededError');
        real.call(this, name, value);
      };
    }, cityKey);

    const submit = page.getByRole('button', { name: '평가 제출' });
    await submit.click();
    assert(await page.getByRole('alert').getByText(/기기에 저장하지 못했어요/).isVisible());
    assert.equal(await page.locator('.step-reflect textarea').inputValue(), review);
    assert.deepEqual(await page.evaluate(([progress, city]) => [localStorage.getItem(progress), localStorage.getItem(city)], [progressKey, cityKey]), before);

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: '이 기록을 파일로 저장' }).click();
    const archive = path.join(out, 'reflection-backup.json');
    await (await download).saveAs(archive);
    const bundle = JSON.parse(fs.readFileSync(archive, 'utf8'));
    assert.equal(bundle.heart.rounds.length, 1);
    assert.equal(bundle.heart.rounds[0].reflection, review);
    assert.equal(bundle.city.buildings.filter((building) => building.heart).length, 1);
    assert.equal(bundle.cities.C1, undefined);

    await page.evaluate(() => window.restoreStorage());
    await submit.click();
    await submit.waitFor({ state: 'detached' });
    const after = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), progressKey);
    assert.deepEqual(after.completed, ['S01']);
    assert.deepEqual(errors, []);
    console.log('모바일 키보드 배치, 디자인 재방문 시 성찰 유지, 저장 실패 복구, 기록 파일, 재시도 통과');
  } finally {
    await browser.close();
  }
}

run().catch((error) => { console.error(error); process.exit(1); });
