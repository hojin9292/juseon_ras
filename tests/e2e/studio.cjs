const memo = '강변을 걷는 주민의 접근을 우선하지만 야간의 운영과 동선 문제는 계속 조사해야 합니다.';
const review = '주민 반응에서 개선된 지점을 확인했고, 다음에는 다른 시간대의 이용자 수와 불편 신고를 비교할 계획입니다.';

async function useStudyMode(page) {
  await page.addInitScript(() => {
    const key = 'heartcity-admin:v1';
    const settings = JSON.parse(localStorage.getItem(key) || '{}');
    localStorage.setItem(key, JSON.stringify({ ...settings, roundMode: 'study' }));
  });
}

async function choosePlan(page, index) {
  await page.locator('.response-card').nth(index).click();
  await page.getByRole('textbox', { name: '설계 판단 기록' }).fill(memo);
  await page.getByRole('button', { name: '지도에서 배치 →' }).click();
}

async function generateArtwork(page) {
  await page.getByRole('button', { name: '바탕 생성', exact: true }).click();
}

async function stroke(page) {
  const canvas = page.locator('.studio-ink');
  await canvas.scrollIntoViewIfNeeded();
  const g = await canvas.boundingBox();
  await page.mouse.move(g.x + g.width * .15, g.y + g.height * .28);
  await page.mouse.down();
  await page.mouse.move(g.x + g.width * .74, g.y + g.height * .73, { steps: 10 });
  await page.mouse.up();
}

module.exports = { choosePlan, generateArtwork, review, stroke, useStudyMode };
