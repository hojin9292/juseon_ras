// 마음 도시 QA 시나리오 (기획서 10-2) + 교사 모드·가져오기·터치
const { choosePlan, generateArtwork, review, useStudyMode } = require('./studio.cjs');
const { chromium } = require('playwright');
const fs = require('fs');
const URL = process.env.URL || 'http://localhost:4173/';
const OUT = process.env.OUT || require('path').join(__dirname, 'out');
require('fs').mkdirSync(OUT, { recursive: true });
const results = [];
const ok = (n, pass, ev) => { results.push({ n, pass, ev }); console.log(`${pass ? '✅' : '❌'} ${n} — ${ev}`); };

let lastCtx = null;
async function newPage(browser, vp = { width: 1366, height: 650 }) {
  // 이전 시나리오 페이지를 닫아 WebGL 렌더링이 겹쳐 느려지지 않게
  if (lastCtx) await lastCtx.close().catch(() => {});
  const ctx = await browser.newContext({ viewport: vp, acceptDownloads: true, hasTouch: true });
  lastCtx = ctx;
  const page = await ctx.newPage();
  await useStudyMode(page);
  page._errors = []; page._ext = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver Message')) page._errors.push(m.text()); });
  page.on('pageerror', (e) => page._errors.push(e.message));
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith('http://localhost') && !u.startsWith('data:') && !u.startsWith('blob:')) page._ext.push(u); });
  return { ctx, page };
}
async function startNew(page, code) {
  await page.goto(URL);
  await page.getByRole('button', { name: /마음 도시/ }).click();
  await page.getByPlaceholder('예: 하늘고래').fill(code);
  await page.getByRole('button', { name: /새로 시작/ }).click();
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: '다음 →' }).click();
  await page.getByRole('button', { name: /시작하기/ }).click();
  await page.getByRole('button', { name: /동네 둘러보기/ }).click(); // 챕터 1 소개
}
async function playUntilResponse(page) {
  await page.locator('button.story-marker').click({ force: true });
  const skip = page.getByRole('button', { name: /건너뛰기/ });
  if (await skip.count()) await skip.click({ timeout: 1500 }).catch(() => {});
  await page.getByRole('button', { name: '다음 →' }).click();
  await page.locator('.emotion-card').first().click();
  await page.locator('.evidence-btn').first().click();
  await page.locator('.hypothesis-btn').first().click();
  await page.getByRole('button', { name: '설계안 비교 →' }).click();
}
async function finishRound(page, respIdx) {
  await choosePlan(page, respIdx);
  await page.getByRole('button', { name: /가까운 빈 자리/ }).click();
  await generateArtwork(page);
  await page.getByRole('button', { name: '도시에 적용' }).click();
  await page.getByRole('button', { name: /반응을 다 봤어요/ }).click({ timeout: 10000 });
  await page.locator('textarea').fill(review);
  await page.getByRole('button', { name: /제출/ }).click();
  await page.waitForTimeout(300);
}
const noScroll = (page) => page.evaluate(() => { const m = document.querySelector('.modal'); return m ? m.scrollHeight <= m.clientHeight + 1 : true; });

(async () => {
  const browser = await chromium.launch();

  // ---- 1. S01 r2 → S02 마커 + 안내
  {
    const { page } = await newPage(browser);
    await startNew(page, 'qa1');
    await playUntilResponse(page);
    await choosePlan(page, 1);
    await page.getByRole('button', { name: /가까운 빈 자리/ }).click();
    await generateArtwork(page);
    await page.getByRole('button', { name: '도시에 적용' }).click();
    await page.getByRole('button', { name: /반응을 다 봤어요/ }).click({ timeout: 10000 });
    const guide = await page.locator('.guide-bubble').innerText();
    const preview = await page.locator('.story-marker.preview').count();
    await page.screenshot({ path: `${OUT}/qa1-unlock.png` });
    await page.locator('textarea').fill(review);
    await page.getByRole('button', { name: /제출/ }).click();
    const marker = await page.locator('button.story-marker').getAttribute('aria-label');
    ok('1 S01-r2 → S02', guide.includes('다른 이웃도') && preview === 1 && marker.includes('가게 주인'), `안내="${guide.trim().slice(0, 22)}", 미리보기 마커 ${preview}, 다음 마커="${marker}"`);

    // ---- 4. 성찰 9자 (S02 라운드에서)
    await playUntilResponse(page);
    await choosePlan(page, 0);
    await page.getByRole('button', { name: /가까운 빈 자리/ }).click();
    await generateArtwork(page);
    await page.getByRole('button', { name: '도시에 적용' }).click();
    await page.getByRole('button', { name: /반응을 다 봤어요/ }).click({ timeout: 10000 });
    await page.locator('textarea').fill('아홉글자입니다요');
    const dis = await page.getByRole('button', { name: /제출/ }).isDisabled();
    const hint = await page.locator('.count').innerText();
    ok('4 성찰 9자', dis && hint.includes('최소 30자'), `제출 비활성=${dis}, 힌트="${hint}"`);
    await page.locator('textarea').fill(review);
    await page.getByRole('button', { name: /제출/ }).click();
    await page.waitForTimeout(300);

    // ---- 5. 디자인 중 새로고침
    await playUntilResponse(page);
    await choosePlan(page, 0);
    await page.getByRole('button', { name: /가까운 빈 자리/ }).click();
    await page.waitForSelector('.step-design');
    const before = await page.evaluate(() => JSON.parse(localStorage.getItem('heartcity:v1:qa1')).completed.length);
    await page.reload();
    await page.getByRole('button', { name: /마음 도시/ }).click();
    await page.getByRole('button', { name: /^qa1/ }).click();
    await page.waitForTimeout(500);
    const label = await page.locator('button.story-marker').getAttribute('aria-label');
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem('heartcity:v1:qa1')).completed.length);
    const heartBuildings = await page.evaluate(() => JSON.parse(localStorage.getItem('heartcity:v1:qa1:city')).buildings.filter((b) => b.heart).length);
    ok('5 디자인 중 새로고침', label.includes('중학생') && before === after && heartBuildings === 2 && page._errors.length === 0, `재접속 마커="${label}", 완료 수 ${before}→${after}, 저장 건물 ${heartBuildings}개(미완료 배치 미저장), 에러 ${page._errors.length}`);

    // ---- 8. 1366×768(창 내부 650) 스크롤 없음 — 각 단계
    const steps = [];
    await page.locator('button.story-marker').click({ force: true });
    steps.push(['story', await noScroll(page)]);
    const skip = page.getByRole('button', { name: /건너뛰기/ });
    if (await skip.count()) await skip.click({ timeout: 1500 }).catch(() => {});
    await page.getByRole('button', { name: '다음 →' }).click();
    steps.push(['emotion', await noScroll(page)]);
    await page.locator('.emotion-card').first().click();
    await page.locator('.evidence-btn').first().click();
    await page.locator('.hypothesis-btn').first().click();
    await page.getByRole('button', { name: '설계안 비교 →' }).click();
    steps.push(['response', await noScroll(page)]);
    await choosePlan(page, 1);
    await page.getByRole('button', { name: /가까운 빈 자리/ }).click();
    steps.push(['design-mural', await noScroll(page)]);
    await page.screenshot({ path: `${OUT}/qa8-design-650.png` });
    const ink = page.locator('.studio-ink');
    const blank = await ink.evaluate((canvas) => canvas.toDataURL());
    const box = await ink.boundingBox();
    const touch = await page.context().newCDPSession(page);
    const x = Math.round(box.x + box.width * .14);
    const y = Math.round(box.y + box.height * .34);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 10; i++) await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove', touchPoints: [{ x: x + i * 12, y: y + i * 3 }],
    });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const painted = await ink.evaluate((canvas) => canvas.toDataURL());
    ok('터치 드래그 그리기', blank !== painted, '터치 전후의 드로잉 레이어 비교');
    await page.getByRole('button', { name: '도시에 적용' }).click();
    await page.getByRole('button', { name: /반응을 다 봤어요/ }).click({ timeout: 10000 });
    steps.push(['reflect', await noScroll(page)]);
    ok('8 1366×768 스크롤 없음', steps.every((s) => s[1]), steps.map((s) => `${s[0]}:${s[1] ? 'OK' : '스크롤'}`).join(', '));
    await page.locator('textarea').fill(review);
    await page.getByRole('button', { name: /제출/ }).click();

    // ---- 3. 에너지 0 → 비활성 + 안내 → 일기장 보완으로 회복
    await page.evaluate(() => { const k = 'heartcity:v1:qa1'; const s = JSON.parse(localStorage.getItem(k)); s.energy = 0; localStorage.setItem(k, JSON.stringify(s)); });
    await page.reload();
    await page.getByRole('button', { name: /마음 도시/ }).click();
    await page.getByRole('button', { name: /^qa1/ }).click();
    const g0 = await page.locator('.guide-bubble').innerText();
    await playUntilResponse(page);
    const overBudget = (await page.locator('.resp-cost').allInnerTexts()).every((cost) => cost.includes('예산 초과'));
    await page.locator('.response-card').first().click();
    await page.getByRole('textbox', { name: '설계 판단 기록' }).fill(review);
    const allDisabled = overBudget && await page.getByRole('button', { name: '지도에서 배치 →' }).isDisabled();
    const notice = await page.locator('.notice').innerText();
    await page.screenshot({ path: `${OUT}/qa3-energy0.png` });
    await page.getByRole('button', { name: '일기장 열기' }).click();
    await page.getByRole('button', { name: /한 줄 덧붙이기/ }).first().click();
    await page.getByLabel('덧붙일 성찰').fill('다시 생각해 보니 할머니는 추억을 잃었어요');
    await page.getByRole('button', { name: '저장', exact: true }).click();
    await page.waitForTimeout(200);
    const e1 = await page.evaluate(() => JSON.parse(localStorage.getItem('heartcity:v1:qa1')).energy);
    const btnLeft = await page.getByRole('button', { name: /한 줄 덧붙이기/ }).count();
    ok('3 에너지 0', allDisabled && notice.includes('평가를 보완') && g0.includes('에너지가 부족') && e1 === 5, `응답 전부 비활성=${allDisabled}, 안내 OK, 보완 후 에너지 ${e1}, 남은 보완 버튼 ${btnLeft}개(라운드당 1회)`);
    await page.getByRole('button', { name: '닫기', exact: true }).click();

    // ---- 7. 챕터: 순서대로 잠김 → 모두 열기에서 이동, 챕터별 도시·에너지 분리
    await page.locator('.chapter-chip').click();
    const lockedC2 = await page.locator('.chapter-item').nth(1).getByRole('button').isDisabled();
    await page.getByRole('button', { name: '닫기', exact: true }).click();
    await page.evaluate(() => { const k = 'heartcity-admin:v1'; const s = JSON.parse(localStorage.getItem(k) || '{}'); s.chapterMode = 'open'; localStorage.setItem(k, JSON.stringify(s)); });
    await page.reload();
    await page.getByRole('button', { name: /마음 도시/ }).click();
    await page.getByRole('button', { name: /^qa1/ }).click();
    await page.locator('.chapter-chip').click();
    await page.locator('.chapter-item').nth(1).getByRole('button').click();
    await page.getByRole('button', { name: /동네 둘러보기/ }).click();
    const hudC2 = (await page.locator('.hud').innerText()).replace(/\s+/g, ' ');
    const markerC2 = await page.locator('button.story-marker').getAttribute('aria-label');
    const cities = await page.evaluate(() => ({
      c1: JSON.parse(localStorage.getItem('heartcity:v1:qa1:city')).buildings.filter((b) => b.heart).length,
      c2: JSON.parse(localStorage.getItem('heartcity:v1:qa1:city:C2')).buildings.filter((b) => b.heart).length,
      theme: JSON.parse(localStorage.getItem('heartcity:v1:qa1:city:C2')).theme,
    }));
    await page.screenshot({ path: `${OUT}/qa7-chapter2.png` });
    await page.locator('.chapter-chip').click();
    await page.locator('.chapter-item').nth(0).getByRole('button').click();
    const hudBack = (await page.locator('.hud').innerText()).replace(/\s+/g, ' ');
    ok('7 챕터 잠김·이동·분리', lockedC2 && hudC2.includes('학교 앞 골목') && hudC2.includes('30') && markerC2.includes('수어') && cities.c1 >= 2 && cities.c2 === 0 && cities.theme === 'autumn' && hudBack.includes('강변 마을') && hudBack.includes(`💗 마음 에너지 ${e1}`),
      `순서대로 모드 C2 잠김=${lockedC2}, C2 HUD "${hudC2.slice(0, 30)}", 첫 주민 "${markerC2}", 마음 건물 C1 ${cities.c1}개 / C2 ${cities.c2}개, C2 테마 ${cities.theme}, 복귀 후 에너지 유지`);
    await page.evaluate(() => { const k = 'heartcity-admin:v1'; const s = JSON.parse(localStorage.getItem(k) || '{}'); s.chapterMode = 'sequential'; localStorage.setItem(k, JSON.stringify(s)); });
    ok('9 콘솔 에러·경고 0', page._errors.length === 0, `${page._errors.length}건 ${page._errors.slice(0, 2).join(' | ')}`);
    ok('10 외부 전송 0', page._ext.length === 0, `${page._ext.length}건`);
  }

  // ---- 2. S04-r2 → S05 미등장 (끝까지)
  {
    const { page } = await newPage(browser);
    await startNew(page, 'qa2');
    const order = [];
    for (let i = 0; i < 10; i++) {
      const m = page.locator('button.story-marker');
      if (!(await m.count())) break;
      order.push((await m.getAttribute('aria-label')).replace('의 이야기 듣기', ''));
      const isS04 = order[order.length - 1].includes('배달');
      await playUntilResponse(page);
      await finishRound(page, isS04 ? 1 : 0);
      if (await page.locator('.ending, .modal-backdrop').count()) break;
    }
    ok('2 S04-r2 → S05 없음', !order.some((t) => t.includes('수험생')) && order[order.length - 1].includes('나'), order.join(' → '));
    // 엔딩 (시나리오 6 보조)
    await page.waitForSelector('.ending', { timeout: 20000 });
    ok('6 엔딩 도달', true, (await page.locator('.ending-stats').innerText()).trim());
  }

  // ---- 가져오기: 다른 브라우저 프로필 + 잘못된 json
  {
    const { page } = await newPage(browser);
    await page.goto(URL);
    await page.getByRole('button', { name: /마음 도시/ }).click();
    fs.writeFileSync(`${OUT}/bad.json`, '{"hello": 1}');
    await page.locator('input[type=file]').setInputFiles(`${OUT}/bad.json`);
    const err = await page.locator('.error').innerText();
    fs.writeFileSync(`${OUT}/broken.json`, '{ 이건 json이 아님');
    await page.locator('input[type=file]').setInputFiles(`${OUT}/broken.json`);
    const err2 = await page.locator('.error').innerText();
    ok('잘못된 json → 친절한 오류', err.includes('마음 도시 기록 파일이 아니에요') && err2.includes('읽을 수 없어요') && page._errors.length === 0, `"${err.slice(0, 30)}…" / "${err2.slice(0, 25)}…"`);
    if (fs.existsSync(`${process.env.EXPORT_JSON || OUT + '/export.json'}`)) {
      await page.locator('input[type=file]').setInputFiles(`${process.env.EXPORT_JSON || OUT + '/export.json'}`);
      const info = await page.locator('.info').innerText();
      await page.getByRole('button', { name: /^테스트01/ }).click();
      await page.waitForTimeout(600);
      const h = (await page.locator('.hud').innerText()).replace(/\s+/g, ' ');
      ok('json 가져오기 (새 프로필)', info.includes('불러왔어요') && h.includes('8 / 8'), `${info} / HUD: ${h.slice(0, 40)}`);
      await page.screenshot({ path: `${OUT}/qa-import.png` });
    }
  }

  // ---- 교사 모드: PIN + 4사연 제한 + heart 시간 정지(30초)
  {
    const { page } = await newPage(browser);
    await page.goto(URL);
    await page.getByRole('button', { name: /교사 모드/ }).click();
    const pins = page.locator('input[type=password]');
    await pins.nth(0).fill('1234');
    await pins.nth(1).fill('1234');
    await page.getByRole('button', { name: /PIN 설정/ }).click();
    await page.getByRole('button', { name: /45분/ }).click();
    const stored = await page.evaluate(() => localStorage.getItem('heartcity-admin:v1'));
    await page.screenshot({ path: `${OUT}/qa-teacher.png` });
    await page.getByRole('button', { name: /잠그고/ }).click();
    await page.getByRole('button', { name: /교사 모드/ }).click();
    await page.locator('input[type=password]').fill('9999');
    await page.getByRole('button', { name: '들어가기' }).click();
    const denied = await page.locator('.error').innerText();
    const panelVisible = await page.getByText('수업 모드 프리셋').count();
    ok('PIN 없이 진입 불가', denied.includes('맞지 않아요') && panelVisible === 0 && !stored.includes('1234'), `틀린 PIN 거부, 저장값은 해시(${JSON.parse(stored).pinHash.slice(0, 14)}…)`);
    await page.getByRole('button', { name: /처음 화면/ }).click();
    await startNew(page, 'qa4');
    const hud0 = await page.locator('.hud').innerText();
    await page.waitForTimeout(30000);
    const hud30 = await page.locator('.hud').innerText();
    ok('heart 모드 시간 정지(30초)', hud0 === hud30 && !hud0.includes('⏸'), '30초 전후 HUD 동일, 재생/배속 버튼 없음');
    const order = [];
    for (let i = 0; i < 6; i++) {
      const m = page.locator('button.story-marker');
      if (!(await m.count())) break;
      order.push((await m.getAttribute('aria-label')).replace('의 이야기 듣기', ''));
      await playUntilResponse(page);
      await finishRound(page, 0);
      if (order[order.length - 1].includes('나')) break;
    }
    ok('교사 45분(챕터당 3사연) → 마지막 사연이 4번째', order.length === 4 && order[3].includes('나'), order.join(' → '));
  }

  await browser.close();
  fs.writeFileSync(`${OUT}/qa-results.json`, JSON.stringify(results, null, 2));
  console.log(`\n통과 ${results.filter((r) => r.pass).length} / ${results.length}`);
})().catch((e) => { console.error('실패:', e); process.exit(1); });
