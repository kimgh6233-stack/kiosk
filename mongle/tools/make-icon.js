// 트레이·앱 아이콘 PNG 생성 (몽글이 기본 표정)
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 256, height: 256 } });
  const svg = fs.readFileSync(path.resolve(__dirname, '../src/renderer/mongle-svg.js'), 'utf8').match(/`([\s\S]*)`/)[1]
    .replace('viewBox="0 10 200 185"', 'viewBox="20 12 160 172" width="256" height="256"').replace(/<g class="face f-(?!idle)[\s\S]*?<\/g>\s*(?=\n\n|\n  <!--|\n<\/svg>)/g, '');
  await p.setContent(`<body style="margin:0;background:transparent">${svg}<style>.face:not(.f-idle){display:none}</style></body>`);
  for (const s of [256, 32, 16]) {
    await p.setViewportSize({ width: s, height: s });
    await p.evaluate((s) => { const e = document.querySelector('svg'); e.setAttribute('width', s); e.setAttribute('height', s); }, s);
    await p.screenshot({ path: path.resolve(__dirname, `../assets/${s === 256 ? 'icon' : 'tray' + (s === 32 ? '@2x' : '')}.png`), omitBackground: true });
  }
  await b.close();
})();
