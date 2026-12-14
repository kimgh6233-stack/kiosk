// 홈 화면 사진 바탕 모드 시험: 가짜 홈 화면 캡처 → 아이콘 위치 지정 → "카톡 열어줘" → 점프·툭
const { chromium, devices } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..'); const out = process.argv[2];
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.webmanifest':'application/manifest+json' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(8766);
(async () => {
  const b = await chromium.launch();
  // 1) 가짜 홈 화면 캡처 만들기 (상표 없는 일반 아이콘)
  const mk = await b.newPage({ viewport: { width: 428, height: 926 }, deviceScaleFactor: 3 });
  const names = ['카톡','사파리','크롬','유튜브','네이버','메모','사진','설정','시계','날씨','지도','음악'];
  const colors = ['#c9b458','#5a8fc9','#d9d4c7','#c96a5a','#5fae80','#e3c06b','#b58fd1','#9aa2a8','#2b2f33','#7fb0d9','#86c08a','#d96b8a'];
  await mk.setContent(`<body style="margin:0;height:926px;background:linear-gradient(160deg,#2f5d4a,#c98f72);font-family:NanumGothic,sans-serif">
    <div style="height:47px;display:flex;justify-content:space-between;align-items:center;padding:0 32px;color:#fff;font-weight:700;font-size:16px"><span>9:41</span><span>●●● 100%</span></div>
    <div style="display:grid;grid-template-columns:repeat(4,64px);gap:26px 30px;justify-content:center;margin-top:28px">
    ${names.map((n,i)=>`<div style="text-align:center;color:#fff;font-size:12px"><div style="width:64px;height:64px;border-radius:15px;background:${colors[i]};margin-bottom:6px"></div>${n}</div>`).join('')}
    </div></body>`);
  await mk.screenshot({ path: out + '/fake-home.png' });
  const boxes = await mk.$$eval('div[style*="border-radius:15px"]', els => els.map(e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width/2, y: r.y + r.height/2 }; }));
  await mk.close();

  const ctx = await b.newContext({ ...devices['iPhone 13 Pro Max'], deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8766/phone/index.html');
  await p.waitForTimeout(800);
  // 2) 설정에서 사진 고르기
  await p.click('#open-settings'); await p.waitForTimeout(300);
  await p.setInputFiles('#shot-file', out + '/fake-home.png');
  await p.waitForTimeout(1200);
  console.log('screen-mode:', await p.evaluate(() => document.body.classList.contains('screen-mode')), '| bubble:', await p.textContent('#bubble-text'));
  await p.screenshot({ path: out + '/screen-1-pick.png' });
  // 3) 아이콘 위치 지정: 카톡·사파리·크롬·유튜브·네이버 순서
  for (let i = 0; i < 5; i++) { await p.mouse.click(boxes[i].x, boxes[i].y); await p.waitForTimeout(250); }
  console.log('after pick:', await p.textContent('#bubble-text'));
  console.log('icons saved:', await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('mongle.icons')))));
  await p.waitForTimeout(600);
  await p.screenshot({ path: out + '/screen-2-ready.png' });
  // 4) "카톡 열어줘" (입력칸으로 대신 말하기)
  await p.evaluate(() => document.body.classList.add('typing'));
  await p.fill('#ask-input', '카톡 열어줘'); await p.press('#ask-input', 'Enter');
  await p.waitForTimeout(560);
  await p.screenshot({ path: out + '/screen-3-landed.png' });
  console.log('landed bubble:', await p.textContent('#bubble-text'));
  const pr = await p.locator('#pet').boundingBox();
  console.log('pet center x,y:', Math.round(pr.x + pr.width/2), Math.round(pr.y + pr.height), '| kakao icon:', Math.round(boxes[0].x), Math.round(boxes[0].y));
  await p.waitForTimeout(760);
  await p.screenshot({ path: out + '/screen-4-bonk.png' });
  console.log('final bubble:', await p.textContent('#bubble-text'), '| buttons:', await p.$$eval('#bubble-actions button', bs => bs.map(x => x.textContent)));
  console.log('h-scroll:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  console.log('errors:', errs);
  await b.close(); srv.close();
})();
