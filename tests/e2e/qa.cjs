// 마음 도시 QA 시나리오 (기획서 10-2) + 교사 모드·가져오기·터치
const { chromium } = require('playwright');
const fs = require('fs');
const URL = 'http://localhost:4173/';
const OUT = process.env.OUT || require('path').join(__dirname, 'out');
require('fs').mkdirSync(OUT, { recursive: true });
const results = [];
const ok = (n, pass, ev) => { results.push({ n, pass, ev }); console.log(`${pass ? '✅' : '❌'} ${n} — ${ev}`); };

async function newPage(browser, vp = { width: 1366, height: 650 }) {
  const ctx = await browser.newContext({ viewport: vp, acceptDownloads: true, hasTouch: true });
  const page = await ctx.newPage();
  page._errors = []; page._ext = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) page._errors.push(m.text()); });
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
}
async function playUntilResponse(page) {
  await page.locator('button.story-marker').click();
  const skip = page.getByRole('button', { name: /건너뛰기/ });
  if (await skip.count()) await skip.click({ timeout: 1500 }).catch(() => {});
  await page.getByRole('button', { name: '다음 →' }).click();
  await page.locator('.emotion-card').first().click();
  await page.locator('.evidence-btn').first().click();
  await page.getByRole('button', { name: '다음 →' }).click();
}
async function finishRound(page, respIdx) {
  await page.locator('.response-card').nth(respIdx).click();
  await page.getByRole('button', { name: /가까운 빈 자리/ }).click();
  if (await page.locator('.grid').count()) {
    const g = await page.locator('.grid').boundingBox();
    await page.mouse.click(g.x + 20, g.y + 20);
  } else {
    for (const n of [0, 1, 2]) await page.locator('.picker-layout .swatch').nth(n).click();
  }
  await page.getByRole('button', { name: /완성/ }).click();
  await page.getByRole('button', { name: /반응을 다 봤어요/ }).click({ timeout: 10000 });
  await page.locator('textarea').fill('열 글자가 넘는 성찰 문장을 써 봅니다.');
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
    await page.locator('.response-card').nth(1).click();
    await page.getByRole('button', { name: /가까운 빈 자리/ }).click();
    const g = await page.locator('.grid').boundingBox();
    await page.mouse.click(g.x + 20, g.y + 20);
    await page.getByRole('button', { name: /완성/ }).click();
    await page.getByRole('button', { name: /반응을 다 봤어요/ }).click({ timeout: 10000 });
    const guide = await page.locator('.guide-bubble').innerText();
    const preview = await page.locator('.story-marker.preview').count();
    await page.screenshot({ path: `${OUT}/qa1-unlock.png` });
    await page.locator('textarea').fill('열 글자가 넘는 성찰 문장입니다.');
    await page.getByRole('button', { name: /제출/ }).click();
    const marker = await page.locator('button.story-marker').getAttribute('aria-label');
    ok('1 S01-r2 → S02', guide.includes('다른 이웃도') && preview === 1 && marker.includes('가게 주인'), `안내="${guide.trim().slice(0, 22)}", 미리보기 마커 ${preview}, 다음 마커="${marker}"`);

    // ---- 4. 성찰 9자 (S02 라운드에서)
    await playUntilResponse(page);
    await page.locator('.response-card').first().click();
    await page.getByRole('button', { name: /가까운 빈 자리/ }).click();
    const g2 = await page.locator('.grid').boundingBox();
    await page.mouse.click(g2.x + 20, g2.y + 20);
    await page.getByRole('button', { name: /완성/ }).click();
    await page.getByRole('button', { name: /반응을 다 봤어요/ }).click({ timeout: 10000 });
    await page.locator('textarea').fill('아홉글자입니다요');
    const dis = await page.getByRole('button', { name: /제출/ }).isDisabled();
    const hint = await page.locator('.count').innerText();
    ok('4 성찰 9자', dis && hint.includes('한 문장이면 충분해요'), `제출 비활성=${dis}, 힌트="${hint}"`);
    await page.locator('textarea').fill('열 글자가 넘는 성찰 문장입니다.');
    await page.getByRole('button', { name: /제출/ }).click();
    await page.waitForTimeout(300);

    // ---- 5. 디자인 중 새로고침
    await playUntilResponse(page);
    await page.locator('.response-card').first().click();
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
    await page.locator('button.story-marker').click();
    steps.push(['story', await noScroll(page)]);
    await page.getByRole('button', { name: /건너뛰기/ }).click();
    await page.getByRole('button', { name: '다음 →' }).click();
    steps.push(['emotion', await noScroll(page)]);
    await page.locator('.emotion-card').first().click();
    await page.locator('.evidence-btn').first().click();
    await page.getByRole('button', { name: '다음 →' }).click();
    steps.push(['response', await noScroll(page)]);
    await page.locator('.response-card').nth(1).click(); // 공동 벽화(16×8)
    await page.getByRole('button', { name: /가까운 빈 자리/ }).click();
    steps.push(['design-mural', await noScroll(page)]);
    const cell = await page.locator('.grid .cell').first().boundingBox();
    await page.screenshot({ path: `${OUT}/qa8-design-650.png` });
    // 터치 드래그 (pointerType=touch)
    const g3 = await page.locator('.grid').boundingBox();
    await page.evaluate(({ x, y, w }) => {
      const grid = document.querySelector('.grid');
      const ev = (type, cx) => grid.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: cx, clientY: y }));
      ev('pointerdown', x);
      for (let i = 1; i <= 10; i++) ev('pointermove', x + (w * i) / 12);
      ev('pointerup', x + w * 0.85);
    }, { x: g3.x + 5, y: g3.y + 5, w: g3.width });
    const painted = await page.locator('.grid .cell[style]').count();
    ok('터치 드래그 칠하기', painted >= 8, `pointerType=touch 드래그 후 칠해진 칸 ${painted}개, 셀 크기 ${Math.round(cell.width)}px(최소 28)`);
    await page.getByRole('button', { name: /완성/ }).click();
    await page.getByRole('button', { name: /반응을 다 봤어요/ }).click({ timeout: 10000 });
    steps.push(['reflect', await noScroll(page)]);
    ok('8 1366×768 스크롤 없음', steps.every((s) => s[1]), steps.map((s) => `${s[0]}:${s[1] ? 'OK' : '스크롤'}`).join(', '));
    await page.locator('textarea').fill('열 글자가 넘는 성찰 문장입니다.');
    await page.getByRole('button', { name: /제출/ }).click();

    // ---- 3. 에너지 0 → 비활성 + 안내 → 일기장 보완으로 회복
    await page.evaluate(() => { const k = 'heartcity:v1:qa1'; const s = JSON.parse(localStorage.getItem(k)); s.energy = 0; localStorage.setItem(k, JSON.stringify(s)); });
    await page.reload();
    await page.getByRole('button', { name: /마음 도시/ }).click();
    await page.getByRole('button', { name: /^qa1/ }).click();
    const g0 = await page.locator('.guide-bubble').innerText();
    await playUntilResponse(page);
    const allDisabled = await page.locator('.response-card').evaluateAll((els) => els.every((e) => e.disabled));
    const notice = await page.locator('.notice').innerText();
    await page.screenshot({ path: `${OUT}/qa3-energy0.png` });
    await page.getByRole('button', { name: /마음 일기장 열기/ }).click();
    await page.getByRole('button', { name: /한 줄 덧붙이기/ }).first().click();
    await page.getByLabel('덧붙일 성찰').fill('다시 생각해 보니 할머니는 추억을 잃었어요');
    await page.getByRole('button', { name: '저장', exact: true }).click();
    await page.waitForTimeout(200);
    const e1 = await page.evaluate(() => JSON.parse(localStorage.getItem('heartcity:v1:qa1')).energy);
    const btnLeft = await page.getByRole('button', { name: /한 줄 덧붙이기/ }).count();
    ok('3 에너지 0', allDisabled && notice.includes('성찰을 더 써 볼까요') && g0.includes('에너지가 부족') && e1 === 5, `응답 전부 비활성=${allDisabled}, 안내 OK, 보완 후 에너지 ${e1}, 남은 보완 버튼 ${btnLeft}개(라운드당 1회)`);
    await page.getByRole('button', { name: '닫기', exact: true }).click();

    // ---- 7. heart → economy
    await page.getByRole('button', { name: /메뉴/ }).click();
    await page.getByRole('button', { name: /도시 경영/ }).click();
    const t0 = await page.locator('.hud').innerText();
    await page.waitForTimeout(4500);
    const t1 = await page.locator('.hud').innerText();
    const hasCoin = t0.includes('🪙') && t0.includes('⚡');
    const ecoHeart = await page.evaluate(() => { const c = localStorage.getItem('seoulcity:v3:economy'); return c ? JSON.parse(c).buildings.filter((b) => b.heart).length : 0; });
    ok('7 heart → economy', hasCoin && t0 !== t1 && ecoHeart === 0, `경제 HUD 표시, 시간 흐름 "${t0.match(/\d+년 \d+월/)}"→"${t1.match(/\d+년 \d+월/)}", 경제 도시의 마음 건물 ${ecoHeart}개(도시 분리)`);
    await page.screenshot({ path: `${OUT}/qa7-economy.png` });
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
    for (let i = 0; i < 8; i++) {
      const m = page.locator('button.story-marker');
      if (!(await m.count())) break;
      order.push((await m.getAttribute('aria-label')).replace('의 이야기 듣기', ''));
      await playUntilResponse(page);
      await finishRound(page, 0);
      if (order[order.length - 1].includes('나')) break;
    }
    ok('교사 4사연 제한 → S08이 5번째', order.length === 5 && order[4].includes('나'), order.join(' → '));
  }

  await browser.close();
  fs.writeFileSync(`${OUT}/qa-results.json`, JSON.stringify(results, null, 2));
  console.log(`\n통과 ${results.filter((r) => r.pass).length} / ${results.length}`);
})().catch((e) => { console.error('실패:', e); process.exit(1); });
