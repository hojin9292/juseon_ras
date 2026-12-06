const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const url = process.env.URL || 'http://localhost:4173/';
const out = process.env.OUT || path.join(__dirname, 'out');
const saveKey = 'heartcity:v1:별빛1';
const cityKey = `${saveKey}:city`;

async function readRecord(page, key) {
  return page.evaluate((storageKey) => JSON.parse(localStorage.getItem(storageKey)), key);
}

async function finishRound(page, decorate = false, compare = false) {
  await page.getByRole('button', { name: '가까운 빈 자리에 놓기', exact: true }).click();
  const studio = page.getByRole('dialog');
  assert.equal(await studio.getByRole('textbox').count(), 0);
  if (decorate) {
    const whitePaper = studio.getByRole('button', { name: '하얀 도화지' });
    assert.equal(await whitePaper.getAttribute('aria-pressed'), 'true');
    const base = studio.locator('.studio-paper canvas').first();
    const blankBase = await base.evaluate((canvas) => canvas.toDataURL());
    assert.deepEqual(await base.evaluate((canvas) => [...canvas.getContext('2d').getImageData(5, 5, 1, 1).data]), [255, 255, 255, 255]);
    const ink = studio.getByLabel('작품 그리기');
    const blank = await ink.evaluate((canvas) => canvas.toDataURL());
    const area = await ink.boundingBox();
    const touch = await page.context().newCDPSession(page);
    const points = [.18, .27, .38, .52].map((fraction, index) => ({ x: area.x + area.width * fraction, y: area.y + area.height * (.36 + index * .08) }));
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [points[0]] });
    for (const point of points.slice(1)) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const drawn = await ink.evaluate((canvas) => canvas.toDataURL());
    assert.notEqual(drawn, blank);
    const stamp = studio.getByRole('button', { name: '별 도장' });
    await stamp.tap();
    assert.equal(await stamp.getAttribute('aria-pressed'), 'true');
    await studio.getByRole('button', { name: '노랑' }).tap();
    await ink.tap({ position: { x: area.width * .72, y: area.height * .4 } });
    const stamped = await ink.evaluate((canvas) => canvas.toDataURL());
    assert.notEqual(stamped, drawn);
    await studio.getByRole('button', { name: '되돌리기' }).tap();
    assert.equal(await ink.evaluate((canvas) => canvas.toDataURL()), drawn);
    await studio.getByRole('button', { name: '다시 실행' }).tap();
    assert.equal(await ink.evaluate((canvas) => canvas.toDataURL()), stamped);
    const pattern = studio.getByRole('button', { name: '별빛 타일' });
    assert.equal(await pattern.isVisible(), false);
    await studio.getByText('다른 바탕 무늬', { exact: true }).click();
    await pattern.click();
    assert.equal(await pattern.getAttribute('aria-pressed'), 'true');
    assert.notEqual(await base.evaluate((canvas) => canvas.toDataURL()), blankBase);
    await whitePaper.tap();
    assert.equal(await whitePaper.getAttribute('aria-pressed'), 'true');
    assert.equal(await base.evaluate((canvas) => canvas.toDataURL()), blankBase);
    assert.equal(await ink.evaluate((canvas) => canvas.toDataURL()), stamped);
    await page.screenshot({ path: path.join(out, 'play-paint.png') });
    await studio.getByRole('button', { name: '그림 붙이기' }).tap();
    const reaction = page.getByRole('complementary', { name: '이웃의 반응' });
    assert(await reaction.getByText(/그림은 참 곱구나/).isVisible());
    await reaction.getByRole('button', { name: '자리 바꾸기' }).tap();
    await page.getByRole('button', { name: '원래 자리에 두기' }).tap();
    await reaction.getByRole('button', { name: '자리 바꾸기' }).tap();
    await page.getByRole('button', { name: '가까운 빈 자리로 옮기기' }).tap();
    assert(await reaction.getByText(/그림은 참 곱구나/).isVisible());
  } else {
    await studio.getByRole('button', { name: '그대로 둘래요' }).click();
  }
  if (compare) {
    const reaction = page.getByRole('complementary', { name: '이웃의 반응' });
    assert(await reaction.getByText(/처음으로 제 얘기를/).isVisible());
    await reaction.getByRole('button', { name: '다른 이웃 말' }).tap();
    assert(await reaction.getByText(/이웃끼리 얼굴 보니/).isVisible());
    await reaction.getByRole('button', { name: '첫 이웃 말' }).tap();
  }
  await page.getByRole('button', { name: /완성!/ }).click();
}

async function run() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', hasTouch: true });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.text().includes('GL Driver Message')) errors.push(message.text());
    });
    await page.addInitScript(() => {
      const key = 'heartcity-admin:v1';
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ maxStories: 2, preset: 'custom' }));
    });
    mkdirSync(out, { recursive: true });
    await page.goto(url);
    assert.equal(await page.locator('.chapter-card').count(), 10);
    await page.locator('.menu-hero-art').evaluate((img) => img.decode());
    await page.getByRole('button', { name: /마음 도시 시작하기/ }).click();
    await page.getByRole('button', { name: /바로 놀기/ }).tap();
    await page.getByRole('button', { name: '시작하기', exact: true }).tap();
    await page.getByRole('button', { name: /동네 둘러보기/ }).tap();
    const openTrail = page.getByRole('button', { name: '길 잇기' });
    await openTrail.tap();
    const trail = page.getByRole('dialog', { name: '쉬어 가는 강변길' });
    await trail.locator('img.game-icon').evaluateAll((images) => {
      if (!images.length) throw new Error('길 잇기 그림을 찾을 수 없어요.');
      return Promise.all(images.map((img) => img.decode()));
    });
    const tiles = trail.getByRole('group', { name: '마을 길 지도' });
    await tiles.locator('[data-tile="0"]').press('ArrowRight');
    await page.keyboard.press('Enter');
    await tiles.locator('[data-tile="2"]').tap();
    assert(await trail.getByText('계단 대신 평평한 길로 가요.').isVisible());
    await trail.getByRole('button', { name: /한 칸 힌트/ }).tap();
    assert(await trail.getByText('발자국이 보이는 칸을 눌러 보세요.').isVisible());
    for (const cell of [6, 11, 12, 13, 14, 19, 24]) await tiles.locator(`[data-tile="${cell}"]`).tap();
    await trail.getByRole('button', { name: '길잡이 배지 받기' }).tap();
    assert(await trail.getByText(/길잡이 배지 획득/).isVisible());
    await page.screenshot({ path: path.join(out, 'play-trail.png') });
    const trailRecord = (await readRecord(page, saveKey)).trailRoutes;
    assert.deepEqual(trailRecord.C1, [0, 1, 6, 11, 12, 13, 14, 19, 24]);
    await trail.getByRole('button', { name: '동네로 돌아가기' }).tap();
    const star = page.getByRole('button', { name: '숨은 별 조각 줍기' });
    await star.tap();
    assert.deepEqual((await readRecord(page, saveKey)).foundStars, ['C1']);
    const marker = page.locator('button.story-marker');
    const startingEnergy = (await readRecord(page, saveKey)).energy;
    await marker.tap({ force: true });
    const request = page.getByRole('dialog', { name: /강변 할머니/ });
    await request.waitFor();
    assert.equal(await request.locator('.play-choice').count(), 3);
    assert.equal(await request.getByRole('textbox').count(), 0);
    await page.screenshot({ path: path.join(out, 'play-friend.png') });
    await request.getByRole('button', { name: '강변 벽화', exact: true }).tap();
    await finishRound(page, true);

    const saved = await readRecord(page, saveKey);
    assert.equal(saved.rounds[0].play, true);
    assert.equal(saved.rounds[0].reflection, '');
    assert.equal(saved.rounds[0].emotion, undefined);
    assert.equal(saved.rounds[0].design.pattern, 'studio:manual');
    assert.equal(saved.rounds[0].design.palette[0], '#ffffff');
    assert.equal(saved.energy, startingEnergy);
    const city = await readRecord(page, cityKey);
    assert.equal(city.buildings.filter((building) => building.heart).length, 1);
    const mural = city.buildings.find((building) => building.heart);
    assert.equal(mural.label, '강변 벽화');
    assert.match(mural.art.texture, /^data:image\/(webp|png);base64,/);

    const stickerButton = page.getByRole('button', { name: /마을 스티커 1개/ });
    await stickerButton.tap();
    const book = page.getByRole('dialog', { name: '마을 스티커' });
    assert.equal(await book.locator('.earned').count(), 1);
    assert.equal(await book.locator('.missing').count(), 6);
    assert(await book.getByText('숨은 별 1 / 10개').isVisible());
    await book.getByRole('button', { name: '닫기' }).tap();

    await page.getByRole('button', { name: '동네 꾸미기', exact: true }).tap();
    const board = page.getByRole('dialog', { name: '동네 프로젝트' });
    await board.getByRole('button', { name: /^나무 마루 / }).tap();
    await page.getByRole('button', { name: '가까운 빈자리', exact: true }).tap();
    const project = page.getByRole('dialog', { name: '나무 마루 꾸미기' });
    const projectCanvas = project.getByLabel('작품 그리기');
    await project.getByRole('button', { name: '하트 도장' }).tap();
    await projectCanvas.press('Enter');
    await project.getByRole('button', { name: '위치 다시 고르기' }).tap();
    await page.getByRole('button', { name: '가까운 빈자리', exact: true }).tap();
    await project.getByRole('button', { name: '그림 붙이기' }).tap();
    await board.waitFor();
    assert.match((await readRecord(page, cityKey)).buildings.find((building) => building.project).art.texture, /^data:image\//);

    await page.reload();
    await page.getByRole('button', { name: /마음 도시 시작하기/ }).click();
    await page.getByRole('button', { name: /^별빛1/ }).tap();
    await stickerButton.waitFor();
    assert.match(await marker.getAttribute('aria-label'), /가게 주인/);
    assert.equal(await star.count(), 0);
    await openTrail.tap();
    assert(await trail.getByText(/길잡이 배지 획득/).isVisible());
    await trail.getByRole('button', { name: '동네로 돌아가기' }).tap();

    for (let chapter = 1; chapter <= 10; chapter += 1) {
      if (chapter === 5) {
        await star.tap();
        assert.deepEqual((await readRecord(page, saveKey)).foundStars, ['C1', 'C5']);
      }
      const count = chapter === 1 ? 2 : 3;
      for (let round = 0; round < count; round += 1) {
        try {
          await marker.tap({ timeout: 20000 });
          const compare = chapter === 1 && round === 0;
          await page.getByRole('dialog').locator('.play-choice').nth(compare ? 1 : 0).tap({ timeout: 20000 });
          await finishRound(page, false, compare);
        } catch (error) {
          await page.screenshot({ path: path.join(out, `play-chapter-${chapter}-round-${round + 1}-failed.png`) });
          throw error;
        }
      }
      if (chapter === 1) {
        await page.getByRole('button', { name: /모은 스티커/ }).tap();
        await book.getByRole('button', { name: '닫기' }).tap();
      }
      if (chapter < 10) {
        if (chapter === 4) {
          await page.reload();
          await page.getByRole('button', { name: /마음 도시 시작하기/ }).click();
          await page.getByRole('button', { name: /^별빛1/ }).tap();
          await page.getByRole('button', { name: '다음 동네' }).tap();
        } else await page.getByRole('button', { name: /다음 챕터/ }).tap();
        await page.getByRole('button', { name: /동네 둘러보기/ }).tap();
      }
    }
    const finalSave = await readRecord(page, saveKey);
    assert.equal(finalSave.rounds.length, 30);
    assert.equal(finalSave.chapter, 'C10');
    await page.getByRole('heading', { name: /마음 도시가 모두 완성/ }).waitFor();
    assert.equal(await page.locator('.ending-journey li').count(), 10);
    assert(finalSave.rounds.every(({ play }) => play === true));
    for (const id of ['S08', 'S16', 'S26', 'S36', 'S505', 'S605', 'S705', 'S805', 'S905', 'S1005']) assert(finalSave.completed.includes(id));
    await page.getByRole('button', { name: /이 챕터 다시 하기/ }).tap();
    await page.getByRole('button', { name: /네, 다시 할래요/ }).tap();
    assert.deepEqual((await readRecord(page, saveKey)).stickers, finalSave.stickers);
    assert.deepEqual((await readRecord(page, saveKey)).foundStars, finalSave.foundStars);
    assert.deepEqual(errors, []);
    console.log('기본 놀이: 길 미션·배지, 이웃 반응 비교, 손그림·자리 이동, 숨은 별, 프로젝트, 열 동네 완료');
  } finally {
    await browser.close();
  }
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
