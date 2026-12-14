// 표정 6종 + 말풍선 미리보기 이미지를 만듦 (확인용)
const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 520 }, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()));
  const url = 'file://' + path.resolve(__dirname, '../src/renderer/sheet.html');
  await p.goto(url); await p.waitForTimeout(900);
  await p.screenshot({ path: out + '/faces.png' });
  // 실제 화면 크기에서 걷는 모습 + 말풍선 (아이보리 바탕 위에 검수)
  const q = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  q.on('pageerror', e => errs.push(e.message));
  const idx = 'file://' + path.resolve(__dirname, '../src/renderer/index.html');
  await q.goto(idx + '?x=1100&y=560&say=' + encodeURIComponent('산책 중'));
  await q.evaluate(() => document.body.style.background = '#cfd8d2');
  await q.waitForTimeout(400); await q.screenshot({ path: out + '/edge-bubble.png' });
  await q.goto(idx + '?x=300&y=70&say=' + encodeURIComponent('화면 위쪽에서는 말풍선이 아래로 내려와요. 긴 문장도 줄바꿈 확인 몽글'));
  await q.evaluate(() => document.body.style.background = '#cfd8d2');
  await q.waitForTimeout(400); await q.screenshot({ path: out + '/top-bubble.png', clip:{x:150,y:0,width:500,height:320} });
  // 걷기 동작: 3.5초 뒤 위치가 바뀌었는지
  await q.goto(idx + '?x=600&y=500');
  const a = await q.evaluate(() => document.getElementById('pet').style.transform);
  await q.waitForTimeout(4500);
  const c = await q.evaluate(() => document.getElementById('pet').style.transform);
  console.log('walk', a, '->', c);
  // 클릭 → 놀람 → 기쁨
  const box = await q.locator('#pet').boundingBox();
  await q.mouse.click(box.x + 60, box.y + 70);
  await q.waitForTimeout(150);
  const f1 = await q.evaluate(() => document.querySelector('.mongle').className.baseVal);
  await q.waitForTimeout(600);
  const f2 = await q.evaluate(() => document.querySelector('.mongle').className.baseVal);
  console.log('click faces', f1, '|', f2);
  console.log('errors', errs);
  await b.close();
})();
