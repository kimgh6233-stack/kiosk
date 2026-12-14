// 홈 화면 아이콘 (아이보리 바탕, 투명 없음)
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const svg = fs.readFileSync(path.resolve(__dirname, '../src/renderer/mongle-svg.js'), 'utf8').match(/`([\s\S]*)`/)[1];
  for (const s of [180, 512]) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<body style="margin:0;background:#f3eee3;display:grid;place-items:center;height:100vh">
      <div style="width:${s * 0.78}px;height:${s * 0.78}px;margin-top:${s * 0.04}px">${svg.replace('viewBox="0 10 200 185"', 'viewBox="22 12 156 176" style="width:100%;height:100%"')}</div>
      <style>.face:not(.f-idle),.dots{display:none}</style></body>`);
    await p.screenshot({ path: path.resolve(__dirname, `../phone/icon-${s}.png`) });
  }
  await b.close();
})();
