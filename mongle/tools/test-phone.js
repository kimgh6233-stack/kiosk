// 아이폰 13 Pro Max 화면으로 폰 버전 동작 확인 (Claude 응답은 가짜로 대체)
const { chromium, devices } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(__dirname, '..'); const out = process.argv[2];
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.webmanifest':'application/manifest+json' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(8765);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13 Pro Max'], deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let apiBody = null;
  await p.route('https://api.anthropic.com/**', async (route) => {
    apiBody = JSON.parse(route.request().postData());
    const json = { reply: '저는 몽글이에요. 실시간 날씨는 확인할 수 없어요, 검색해 드릴까요?', face: 'happy', action: 'none', app: '', query: '', recipient: '', message: '' };
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ id: 'msg_test', type: 'message', role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', stop_sequence: null,
        content: [{ type: 'text', text: JSON.stringify(json) }], usage: { input_tokens: 1, output_tokens: 1 } }) });
  });
  // 앱 바로가기 주소로 실제 이동은 막고 기록만
  await p.addInitScript(() => { window.__nav = []; });
  await p.goto('http://localhost:8765/phone/index.html');
  await p.evaluate(() => { const o = window.location; });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: out + '/phone-1-home.png' });

  const ask = async (t, wait = 400) => { await p.fill('#ask-input', t); await p.press('#ask-input', 'Enter'); await p.waitForTimeout(wait); };
  // 카톡 확인
  await ask('카카오톡으로 엄마한테 오늘 늦는다고 보내줘');
  await p.screenshot({ path: out + '/phone-2-kakao-confirm.png' });
  console.log('kakao bubble:', await p.textContent('#bubble-text'), '| buttons:', await p.$$eval('#bubble-actions button', bs => bs.map(b => b.textContent)));
  await p.click('#bubble-actions button:has-text("취소")'); await p.waitForTimeout(300);
  console.log('after cancel:', await p.textContent('#bubble-text'));
  // 키 없이 대화
  await ask('안녕 몽글아');
  console.log('no key:', await p.textContent('#bubble-text'));
  // 설정 화면
  await p.click('#open-settings'); await p.waitForTimeout(350);
  await p.fill('#key', 'sk-ant-test-0000'); await p.click('#save-key');
  await p.screenshot({ path: out + '/phone-3-settings.png' });
  console.log('key state:', await p.textContent('#key-state'), '| field:', await p.inputValue('#key'));
  await p.click('#close-settings'); await p.waitForTimeout(300);
  // 키 넣고 대화 (가짜 응답)
  await ask('오늘 날씨 어때?', 1500);
  console.log('claude reply:', await p.textContent('#bubble-text'));
  console.log('request model/effort/fallbacks:', apiBody && apiBody.model, apiBody && apiBody.output_config.effort, apiBody && apiBody.fallbacks);
  await p.screenshot({ path: out + '/phone-4-reply.png' });
  // 이름만 부르기, 네이버, 버스
  await ask('몽글아', 300);
  console.log('wake:', await p.textContent('#bubble-text'));
  await p.waitForTimeout(2200);
  await ask('네이버', 400);
  console.log('naver:', await p.textContent('#bubble-text'), '| buttons:', await p.$$eval('#bubble-actions button', bs => bs.map(b => b.textContent)));
  await p.screenshot({ path: out + '/phone-5-naver.png' });
  await p.click('#bubble-actions button:has-text("취소")'); await p.waitForTimeout(300);
  await ask('5627 언제 도착해?', 400);
  console.log('bus:', await p.textContent('#bubble-text'), '| buttons:', await p.$$eval('#bubble-actions button', bs => bs.map(b => b.textContent)));
  await p.screenshot({ path: out + '/phone-6-bus.png' });
  // 가로 스크롤 여부
  console.log('h-scroll:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  console.log('errors:', errs);
  await b.close(); srv.close();
})();
