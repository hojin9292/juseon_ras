// 마음 도시 E2E: 전 라운드 진행 (S01-r2 → S02, S04-r1 → S05), 콘솔·네트워크 감시
const assert = require('node:assert/strict');
const { choosePlan, generateArtwork, review, stroke, useStudyMode } = require('./studio.cjs');
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:4173/';
const OUT = process.env.OUT || require('path').join(__dirname, 'out');
require('fs').mkdirSync(OUT, { recursive: true });
const PATH = { S01: 1, S02: 1, S03: 0, S04: 0, S05: 2, S06: 0, S07: 2, S08: 1 }; // 응답 인덱스

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 650 }, acceptDownloads: true });
  const page = await ctx.newPage();
  await useStudyMode(page);
  const errors = [];
  const external = [];
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message')) errors.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) external.push(r.url()); });
  const log = (...a) => console.log(...a);
  const hud = async () => (await page.locator('.hud').innerText()).replace(/\s+/g, ' ');

  await page.goto(URL);
  await page.getByRole('button', { name: /마음 도시/ }).click();
  await page.getByPlaceholder('예: 하늘고래').fill('테스트01');
  await page.getByRole('button', { name: /새로 시작/ }).click();
  // 튜토리얼 3컷
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: '다음 →' }).click();
  await page.getByRole('button', { name: /시작하기/ }).click();
  await page.getByRole('button', { name: /동네 둘러보기/ }).click(); // 챕터 1 소개
  log('HUD 시작:', await hud());
  await page.screenshot({ path: `${OUT}/01-heart-start.png` });

  const order = [];
  for (let round = 0; round < 10; round++) {
    const marker = page.locator('button.story-marker');
    if ((await marker.count()) === 0) break;
    const label = await marker.getAttribute('aria-label');
    await marker.click({ force: true });
    const title = await page.locator('.modal-head h2').innerText();
    const sid = Object.keys(PATH).find((k) => true) && title;
    // ① 사연
    const skip = page.getByRole('button', { name: /건너뛰기/ });
    if (await skip.count()) await skip.click({ timeout: 1500 }).catch(() => {});
    if (round === 0) await page.screenshot({ path: `${OUT}/02-story.png` });
    await page.getByRole('button', { name: '다음 →' }).click();
    // ② 감정: 다음 버튼 비활성 확인
    const nextBtn = page.getByRole('button', { name: '설계안 비교 →' });
    if (!(await nextBtn.isDisabled())) throw new Error('감정 미선택인데 다음이 활성');
    await page.locator('.emotion-card').nth(round % 7).click();
    if (!(await nextBtn.isDisabled())) throw new Error('근거 미선택인데 다음이 활성');
    await page.locator('.evidence-btn').nth(round % 3).click();
    assert(await nextBtn.isDisabled(), '가설 미선택인데 다음이 활성');
    await page.locator('.hypothesis-btn').nth(round % 3).click();
    assert(await page.getByText('추가로 확인할 자료').isVisible());
    if (round === 0) await page.screenshot({ path: `${OUT}/03-emotion.png` });
    await nextBtn.click();
    // ③ 응답 — 어떤 사연인지 resp label로 판단
    const respLabels = await page.locator('.resp-label').allInnerTexts();
    const storyId = guessStory(respLabels);
    order.push(storyId);
    const idx = PATH[storyId];
    if (round === 0) await page.screenshot({ path: `${OUT}/04-response.png` });
    await choosePlan(page, idx);
    // 배치: 첫 라운드는 실제 캔버스 클릭, 이후는 키보드용 버튼
    await page.waitForSelector('.placing-banner');
    await page.waitForTimeout(900);
    if (round === 0 && process.env.CANVAS_CLICK) {
      await page.screenshot({ path: `${OUT}/05-placing.png` });
      const box = await page.locator('canvas.city-canvas').boundingBox();
      let placed = false;
      outer: for (let r = 0; r < 8; r++) {
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, -1], [0, 1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          await page.mouse.click(box.x + box.width / 2 + dx * r * 40, box.y + box.height / 2 + dy * r * 40);
          await page.waitForTimeout(80);
          if ((await page.locator('.placing-banner').count()) === 0) { placed = true; break outer; }
        }
      }
      if (!placed) throw new Error('캔버스 클릭 배치 실패');
    } else {
      await page.getByRole('button', { name: /가까운 빈 자리/ }).click();
    }
    // ④ 디자인
    await page.waitForSelector('.step-design');
    if (round === 0) {
      await page.getByLabel('구도', { exact: true }).selectOption('tiles');
      await page.getByLabel('시드', { exact: true }).fill('481');
      await generateArtwork(page);
      const layer = page.locator('.studio-ink');
      const blank = await layer.evaluate((canvas) => canvas.toDataURL());
      await stroke(page);
      const painted = await layer.evaluate((canvas) => canvas.toDataURL());
      assert.notEqual(painted, blank, '펜 드로잉이 그려져야 함');
      await page.getByRole('button', { name: '되돌리기', exact: true }).click();
      assert.equal(await layer.evaluate((canvas) => canvas.toDataURL()), blank);
      await page.getByRole('button', { name: '다시 실행', exact: true }).click();
      assert.equal(await layer.evaluate((canvas) => canvas.toDataURL()), painted);
      await page.getByLabel('작품 설명').fill('강변의 반복 리듬과 보행 경로를 겹친 구도');
      const [art] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'PNG 저장', exact: true }).click(),
      ]);
      assert.equal(art.suggestedFilename(), 'maeum-city-artwork.png');
      await page.screenshot({ path: `${OUT}/06-design.png` });
    } else {
      await generateArtwork(page);
    }
    await page.getByRole('button', { name: '도시에 적용', exact: true }).click();
    // ⑤ 반응 → 성찰
    const cont = page.getByRole('button', { name: /반응을 다 봤어요/ });
    await cont.waitFor({ timeout: 10000 });
    await page.screenshot({ path: `${OUT}/07-reaction-${storyId}.png` });
    await cont.click();
    const ta = page.locator('textarea');
    await ta.fill('아홉글자입니다요');
    if (!(await page.getByRole('button', { name: /제출/ }).isDisabled())) throw new Error('9자 제출 가능');
    await ta.fill(review);
    await page.getByRole('button', { name: /제출/ }).click();
    await page.waitForTimeout(400);
    log(`라운드 ${round + 1} ${storyId}(${label}) →`, await hud());
    if (storyId === 'S08') break;
  }
  log('진행 순서:', order.join(' → '));
  // 엔딩
  await page.waitForSelector('.ending', { timeout: 20000 });
  await page.screenshot({ path: `${OUT}/08-ending.png` });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.ending').getByRole('button', { name: /갤러리 이미지로 저장/ }).click()]);
  await dl.saveAs(`${OUT}/gallery.png`);
  log('갤러리 PNG:', dl.suggestedFilename());
  await page.locator('.ending').getByRole('button', { name: /동네 둘러보기/ }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/09-city-final.png` });
  // 일기장
  await page.getByRole('button', { name: /마음 일기장/ }).click();
  await page.screenshot({ path: `${OUT}/10-diary.png` });
  const [ex] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /내 기록 파일로 저장/ }).click()]);
  await ex.saveAs(`${OUT}/export.json`);
  log('내보내기:', ex.suggestedFilename());
  await page.getByRole('button', { name: '닫기', exact: true }).click();
  await page.getByRole('button', { name: /갤러리/ }).first().click();
  await page.screenshot({ path: `${OUT}/11-gallery.png` });
  await page.getByRole('button', { name: '닫기', exact: true }).click();
  // 새로고침 후 텍스처 유지 확인
  await page.reload();
  await page.getByRole('button', { name: /마음 도시/ }).click();
  await page.getByRole('button', { name: /테스트01/ }).click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/12-after-reload.png` });
  log('새로고침 후 HUD:', await hud());
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('heartcity:v1:테스트01:city')).buildings.filter((b) => b.heart).map((b) => `${b.type}:${b.art && b.art.texture ? 'tex' : 'tint'}`));
  log('저장된 마음 건물:', stored.join(', '));
  const rounds = await page.evaluate(() => JSON.parse(localStorage.getItem('heartcity:v1:테스트01')).rounds);
  assert.equal(rounds.length, 8);
  assert(rounds.every((round) => Number.isInteger(round.hypothesisIdx) && round.decisionNote.length >= 16 && round.design.dataUrl.startsWith('data:image/')));
  assert(stored.every((building) => building.endsWith(':tex')));
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  log('콘솔 에러/경고:', errors.length ? errors : 0);
  log('외부 요청:', external.length ? external : 0);
  await browser.close();
})().catch((e) => { console.error('실패:', e); process.exit(1); });

function guessStory(labels) {
  const t = labels.join('|');
  if (t.includes('냄새 막는')) return 'S01';
  if (t.includes('조용히 감상')) return 'S02';
  if (t.includes('말 걸기')) return 'S03';
  if (t.includes('아주 밝은')) return 'S04';
  if (t.includes('각도 낮추기')) return 'S05';
  if (t.includes('경사로')) return 'S06';
  if (t.includes('놀이터')) return 'S07';
  if (t.includes('나만의')) return 'S08';
  return '??';
}
