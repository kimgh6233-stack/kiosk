// 홈 화면 사진 바탕 모드 시험: 가짜 홈 화면 → 앱 차례로 한 번 묻기 → 이름만 말하기 → 아이콘 배치 바꾼 사진에서 다시 찾기
const { chromium, devices } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..'); const out = process.argv[2];
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.webmanifest':'application/manifest+json' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(8766);
// 상표 없는 일반 아이콘: 색과 무늬로만 구분
const APPS = [['카톡','#c9b458','●'],['메모','#e3c06b','≡'],['크롬','#d9d4c7','◎'],['사진','#b58fd1','✿'],['네이버','#5fae80','N'],['설정','#9aa2a8','⚙'],['시계','#2b2f33','◷'],['날씨','#7fb0d9','☁'],['지도','#86c08a','▲'],['음악','#d96b8a','♪'],['mPOP','#4b6cb7','m'],['주차등록','#e07b39','P']];
async function makeHome(b, order, file) {
  const mk = await b.newPage({ viewport: { width: 428, height: 926 }, deviceScaleFactor: 3 });
  await mk.setContent(`<body style="margin:0;height:926px;background:linear-gradient(160deg,#2f5d4a,#c98f72);font-family:NanumGothic,sans-serif">
    <div style="height:47px;display:flex;justify-content:space-between;align-items:center;padding:0 32px;color:#fff;font-weight:700;font-size:16px"><span>9:41</span><span>100%</span></div>
    <div style="display:grid;grid-template-columns:repeat(4,64px);gap:26px 30px;justify-content:center;margin-top:28px">
    ${order.map((i) => `<div style="text-align:center;color:#fff;font-size:12px"><div data-n="${APPS[i][0]}" style="width:64px;height:64px;border-radius:15px;background:${APPS[i][1]};margin-bottom:6px;display:grid;place-items:center;font-size:34px;color:#fff">${APPS[i][2]}</div>${APPS[i][0]}</div>`).join('')}
    </div>
    <div style="position:absolute;left:14px;right:14px;bottom:10px;height:92px;border-radius:30px;background:rgba(255,255,255,.3);display:flex;justify-content:space-around;align-items:center">
      ${[0,1,2,3].map(() => '<div style="width:60px;height:60px;border-radius:14px;background:#fff8"></div>').join('')}</div></body>`);
  await mk.screenshot({ path: file });
  const boxes = Object.fromEntries(await mk.$$eval('div[data-n]', els => els.map(e => { const r = e.getBoundingClientRect(); return [e.dataset.n, { x: r.x + r.width/2, y: r.y + r.height/2 }]; })));
  await mk.close();
  return boxes;
}
(async () => {
  const b = await chromium.launch();
  const boxes = await makeHome(b, [0,1,2,3,4,5,6,7,8,9,10,11], out + '/fake-home.png');
  const ctx = await b.newContext({ ...devices['iPhone 13 Pro Max'], deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/phone/index.html');
  await p.waitForTimeout(800);
  await p.click('#open-settings'); await p.waitForTimeout(300);
  await p.setInputFiles('#shot-file', out + '/fake-home.png');
  await p.waitForTimeout(1500);
  await p.screenshot({ path: out + '/screen-1-pick.png' });
  // 차례로 묻는 앱: 사진에 있으면 누르고, 없으면 '없어요'
  const map = { '카카오톡': '카톡', 'Chrome': '크롬', '네이버': '네이버', 'mPOP': 'mPOP', '주차등록': '주차등록' };
  let asked = 0;
  for (let k = 0; k < 40; k++) {
    const t = await p.textContent('#bubble-text');
    const m = t.match(/^(.+?) 아이콘을 눌러 주세요/);
    if (!m) break;
    asked += 1;
    const n = map[m[1]];
    if (n) await p.mouse.click(boxes[n].x, boxes[n].y); else await p.click('#bubble-actions button:has-text("없어요")');
    await p.waitForTimeout(80);
  }
  console.log('asked:', asked, '| after pick:', await p.textContent('#bubble-text'));
  console.log('icons saved:', await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('mongle.icons')))));
  await p.waitForTimeout(1500);
  const ask = async (t, ms) => { await p.evaluate(() => document.body.classList.add('typing')); await p.fill('#ask-input', t); await p.press('#ask-input', 'Enter'); await p.waitForTimeout(ms); };
  await ask('엠팝', 700);
  await p.screenshot({ path: out + '/screen-3-landed.png' });
  console.log('mPOP:', await p.textContent('#bubble-text'));
  const pr = await p.locator('#pet').boundingBox();
  console.log('pet center x, bottom y:', Math.round(pr.x + pr.width/2), Math.round(pr.y + pr.height), '| mPOP icon:', Math.round(boxes['mPOP'].x), Math.round(boxes['mPOP'].y));
  await p.mouse.click(boxes['시계'].x, boxes['시계'].y); await p.waitForTimeout(250);
  console.log('wrong tap:', await p.textContent('#bubble-text'));
  await p.mouse.click(boxes['mPOP'].x, boxes['mPOP'].y); await p.waitForTimeout(300);
  console.log('after icon tap pending:', await p.evaluate(() => document.body.classList.contains('wait-tap')));
  await p.waitForTimeout(1500);
  await ask('넷플릭스', 500);
  console.log('netflix (skipped):', await p.textContent('#bubble-text'));
  await ask('당근마켓 열어줘', 500);
  console.log('unknown app:', await p.textContent('#bubble-text'));
  await ask('오늘 기분 어때', 500);
  console.log('no key talk:', await p.textContent('#bubble-text'));
  // 아이콘 배치를 바꾼 새 사진 → 기억한 아이콘 그림으로 자리 다시 찾기
  const boxes2 = await makeHome(b, [11,10,9,8,7,6,5,4,3,2,1,0], out + '/fake-home2.png');
  await p.click('#open-settings'); await p.waitForTimeout(300);
  await p.setInputFiles('#shot-file', out + '/fake-home2.png');
  await p.waitForTimeout(2500);
  console.log('after new photo:', await p.textContent('#bubble-text'));
  const ic = await p.evaluate(() => JSON.parse(localStorage.getItem('mongle.icons')));
  for (const [id, n] of [['kakaotalk','카톡'],['chrome','크롬'],['naver','네이버'],['mpop','mPOP'],['parking','주차등록']]) {
    console.log(' ', id, ic[id] ? `${Math.round(ic[id].x * 428)},${Math.round(ic[id].y * 926)}` : 'none', '→ 실제', Math.round(boxes2[n].x), Math.round(boxes2[n].y));
  }
  await p.screenshot({ path: out + '/screen-5-newphoto.png' });
  console.log('h-scroll:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  console.log('errors:', errs);
  await b.close(); srv.close();
})();
