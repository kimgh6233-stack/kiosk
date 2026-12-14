// 홈 화면 사진 바탕 모드 시험: 실제와 비슷한 캡처 → 아이콘 이름 읽기 → 하나씩 확인 → 이름만 말하기 → 처음 듣는 앱 배우기 → 배치 바꾼 사진에서 다시 찾기
const { chromium, devices } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..'); const out = process.argv[2];
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.gz':'application/gzip', '.webmanifest':'application/manifest+json' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(8766);
const NAMES = ['카카오톡','사진','카메라','설정','네이버','주차등록','mPOP','넷플릭스','이번정거장','YouTube 스튜디오','Claude','Gemini','캘린더','메모','시계','날씨','HeyZyla','KLINGAI','유니브 AI','컬리'];
const COLORS = ['#f4d23c','#fff','#555','#888','#2db400','#e07b39','#3355aa','#111','#7a5','#c00','#d97757','#4a7cf0','#eee','#ffd94d','#222','#4fa3e0','#6c3','#000','#90f','#5f0080'];
const DOCK = ['#3c3','#1e90ff','#2c2','#f44'];
// 상표 없는 일반 아이콘(색 + 글자)으로 만든 홈 화면
async function makeHome(b, order, file) {
  const p = await b.newPage({ viewport: { width: 428, height: 926 }, deviceScaleFactor: 3 });
  await p.setContent(`<body style="margin:0;height:926px;background:radial-gradient(circle at 30% 20%,#9bc7e8,#3f6d8f 40%,#1d2b3a 80%);font-family:'Noto Sans CJK KR',sans-serif">
  <div style="height:54px;display:flex;justify-content:space-between;align-items:center;padding:0 34px;color:#fff;font:600 17px sans-serif"><span>9:41</span><span>100</span></div>
  <div style="display:grid;grid-template-columns:repeat(4,64px);gap:22px 34px;justify-content:center;margin-top:12px">
  ${order.map((i) => `<div style="text-align:center;width:64px"><div data-n="${NAMES[i]}" style="width:64px;height:64px;border-radius:15px;background:${COLORS[i]};margin-bottom:5px;display:grid;place-items:center;font:700 26px sans-serif;color:#fff">${String.fromCharCode(65 + i)}</div><div style="color:#fff;font-size:12px;white-space:nowrap;margin:0 -14px;text-shadow:0 0 3px rgba(0,0,0,.4)">${NAMES[i]}</div></div>`).join('')}
  </div>
  <div style="position:absolute;left:12px;right:12px;bottom:12px;height:94px;border-radius:32px;background:rgba(255,255,255,.28);display:flex;justify-content:space-around;align-items:center;padding:0 12px">
  ${DOCK.map((c, i) => `<div data-n="dock${i}" style="width:62px;height:62px;border-radius:15px;background:${c}"></div>`).join('')}</div></body>`);
  await p.screenshot({ path: file });
  const boxes = Object.fromEntries(await p.$$eval('div[data-n]', els => els.map(e => { const r = e.getBoundingClientRect(); return [e.dataset.n, { x: r.x + r.width / 2, y: r.y + r.height / 2 }]; })));
  await p.close();
  return boxes;
}
(async () => {
  const b = await chromium.launch();
  const order = [...Array(20).keys()];
  const boxes = await makeHome(b, order, out + '/fake-home.png');
  const ctx = await b.newContext({ ...devices['iPhone 13 Pro Max'], deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/phone/index.html');
  await p.waitForTimeout(800);
  const text = () => p.textContent('#bubble-text');
  await p.click('#open-settings'); await p.waitForTimeout(300);
  await p.setInputFiles('#shot-file', out + '/fake-home.png');
  // 사진만 올리면: 묻지 않고 이름 읽힌 아이콘은 바로 기억
  for (let k = 0; k < 60 && !/맞췄어요/.test(await text()); k++) await p.waitForTimeout(500);
  console.log('upload →', (await text()).replace(/\n/g, ' '));
  console.log('auto-saved:', Object.values(await p.evaluate(() => JSON.parse(localStorage.getItem('mongle.icons') || '{}'))).map((i) => i.name).join(', '));
  await p.waitForTimeout(500);
  // 설정의 '처음부터'로 하나씩 묻기도 확인
  await p.click('#open-settings'); await p.waitForTimeout(300); await p.click('#pick-icons');
  for (let k = 0; k < 60 && !/맞죠|이름이 뭐예요/.test(await text()); k++) await p.waitForTimeout(500);
  await p.screenshot({ path: out + '/screen-1-ask.png' });
  // 하나씩: 이름이 맞으면 동그라미 아이콘 누르기, 독은 이름 쓰기
  const seen = [];
  for (let k = 0; k < 40; k++) {
    const t = await text();
    const ring = await p.evaluate(() => { const r = document.querySelector('.focus-ring'); return { x: parseFloat(r.style.left), y: parseFloat(r.style.top) }; });
    if (/맞죠/.test(t)) {
      const label = t.match(/'(.+?)'/)[1];
      seen.push(label);
      if (k === 0) {   // 처음 한 번은 엉뚱한 곳을 눌러 봄 → 기억하지 않고 다시 안내해야 함
        await p.mouse.click(boxes['날씨'].x, boxes['날씨'].y); await p.waitForTimeout(200);
        console.log('wrong tap in quiz:', (await text()).split('\n')[0]);
      }
      await p.mouse.click(ring.x, ring.y);
    } else if (/이름이 뭐예요/.test(t)) {
      seen.push('(이름 물음)');
      await p.fill('.bubble-field input', '독앱' + k); await p.press('.bubble-field input', 'Enter');
    } else break;
    await p.waitForTimeout(650);
  }
  console.log('asked', seen.length, ':', seen.join(', '));
  console.log('done:', await text());
  const icons = await p.evaluate(() => JSON.parse(localStorage.getItem('mongle.icons')));
  console.log('remembered:', Object.values(icons).map((i) => i.name).join(', '));
  await p.waitForTimeout(1500);
  const ask = async (t, ms = 2600) => { await p.evaluate(() => document.body.classList.add('typing')); await p.fill('#ask-input', t); await p.press('#ask-input', 'Enter'); await p.waitForTimeout(ms); };
  await ask('갤러리');
  console.log('갤러리 →', await text());
  await p.mouse.click(boxes['사진'].x, boxes['사진'].y); await p.waitForTimeout(1600);
  await ask('카톡');
  await p.screenshot({ path: out + '/screen-3-landed.png' });
  console.log('카톡 →', await text());
  await p.mouse.click(boxes['네이버'].x, boxes['네이버'].y); await p.waitForTimeout(250);
  console.log('wrong tap →', await text(), '| still waiting:', await p.evaluate(() => document.body.classList.contains('wait-tap')));
  await p.mouse.click(boxes['카카오톡'].x, boxes['카카오톡'].y); await p.waitForTimeout(1600);
  await ask('엠팝');
  console.log('엠팝 →', await text());
  await p.waitForTimeout(8500);
  await ask('배민 열어줘');
  console.log('배민 열어줘 →', await text());
  await p.mouse.click(boxes['dock3'].x, boxes['dock3'].y); await p.waitForTimeout(400);
  console.log('after tap →', await text());
  await p.waitForTimeout(3600);
  await ask('배민');
  console.log('배민 →', await text());
  await p.waitForTimeout(8500);
  // 배치를 바꾼 새 사진
  const boxes2 = await makeHome(b, [...order].reverse(), out + '/fake-home2.png');
  await p.click('#open-settings'); await p.waitForTimeout(300);
  await p.setInputFiles('#shot-file', out + '/fake-home2.png');
  for (let k = 0; k < 60 && !/맞췄어요|기억했어요|맞죠|이름이 뭐예요/.test(await text()); k++) await p.waitForTimeout(500);
  console.log('new photo →', (await text()).replace(/\n/g, ' '));
  const ic2 = await p.evaluate(() => JSON.parse(localStorage.getItem('mongle.icons')));
  for (const n of ['카카오톡', '사진', 'mPOP', '주차등록']) {
    const ic = Object.values(ic2).find((i) => i.name === n);
    console.log(' ', n, ic ? `${Math.round(ic.x * 428)},${Math.round(ic.y * 926)}` : 'none', '→ 실제', Math.round(boxes2[n].x), Math.round(boxes2[n].y));
  }
  console.log('h-scroll:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  console.log('errors:', errs);
  await b.close(); srv.close();
})();
